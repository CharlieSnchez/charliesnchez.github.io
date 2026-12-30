// Ludo — Post-processing ("look"): bloom, colour grade, chromatic aberration.
//
// A scene opts in with a "look" entity (prefabs.js); like fog, the visible one is the scene's look.
// No look visible → the scene is drawn straight to the screen, as always (zero cost).
//
// How (and why this way): the scene is drawn into an 8-bit MSAA target that gets exactly what the screen would (three
// applies tone mapping and the sRGB transfer only to the screen or to an "XR" target: the target is flagged as one, and
// its format pinned to RGBA8 so the MSAA buffer and its texture match). No look: that frame is just blitted to the
// canvas (≈ the cost of the canvas's own MSAA, which the canvas then does not need). A look: one full-screen pass
// draws it back with bloom + grade. Every custom shader looks the same as without post-processing.
// Bloom works on display values (0..1): bloomThreshold 0.8 ≈ "near white"; quarter-resolution chain of 4 targets.
// Measured on an Iris Xe: a full-screen pass into an MSAA canvas cost 4 ms, into this non-MSAA canvas ≈ 0.4 ms; a
// half-float MSAA scene target cost +7 ms. Budget tier "low" skips bloom.

import * as THREE from 'three';

const VERT = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// soft threshold (knee), 4×4 source texels → quarter resolution
const PREFILTER = /* glsl */`uniform sampler2D tSrc; uniform vec2 texel; uniform float threshold, knee; varying vec2 vUv;
  vec3 bright(vec2 uv) {   // thresholded per tap, before averaging: thin bright lines (light trails, edges) keep their glow
    vec3 c = texture2D(tSrc, uv).rgb; float br = max(c.r, max(c.g, c.b));
    float soft = clamp(br - threshold + knee, 0.0, 2.0 * knee); soft = soft * soft / (4.0 * knee + 1e-4);
    return c * max(soft, br - threshold) / max(br, 1e-4);
  }
  void main() {
    gl_FragColor = vec4((bright(vUv + texel * vec2(-1.0, -1.0)) + bright(vUv + texel * vec2(1.0, -1.0))
                       + bright(vUv + texel * vec2(-1.0, 1.0)) + bright(vUv + texel * vec2(1.0, 1.0))) * 0.25, 1.0);
  }`;
// dual-filter downsample (5 taps)
const DOWN = /* glsl */`uniform sampler2D tSrc; uniform vec2 texel; varying vec2 vUv;
  void main() {
    vec3 s = texture2D(tSrc, vUv).rgb * 4.0;
    s += texture2D(tSrc, vUv - texel).rgb + texture2D(tSrc, vUv + texel).rgb;
    s += texture2D(tSrc, vUv + vec2(texel.x, -texel.y)).rgb + texture2D(tSrc, vUv - vec2(texel.x, -texel.y)).rgb;
    gl_FragColor = vec4(s / 8.0, 1.0);
  }`;
// dual-filter upsample (8 taps) + the finer level, weighted by radius
const UP = /* glsl */`uniform sampler2D tSrc, tFine; uniform vec2 texel; uniform float radius; varying vec2 vUv;
  void main() {
    vec3 s = texture2D(tSrc, vUv + vec2(-texel.x * 2.0, 0.0)).rgb + texture2D(tSrc, vUv + vec2(texel.x * 2.0, 0.0)).rgb
           + texture2D(tSrc, vUv + vec2(0.0, -texel.y * 2.0)).rgb + texture2D(tSrc, vUv + vec2(0.0, texel.y * 2.0)).rgb;
    s += (texture2D(tSrc, vUv + texel).rgb + texture2D(tSrc, vUv - texel).rgb
        + texture2D(tSrc, vUv + vec2(texel.x, -texel.y)).rgb + texture2D(tSrc, vUv - vec2(texel.x, -texel.y)).rgb) * 2.0;
    gl_FragColor = vec4(texture2D(tFine, vUv).rgb + s / 12.0 * radius, 1.0);
  }`;
// the frame as it was on screen + shot transition + bloom (screen blend: glows never clip to flat white) + grade,
// all in display values. Transitions mix the outgoing shot's last frame (tPrev) with the new one:
//   1 dissolve · 2 zoom (the old frame grows, as if flown through) · 3 luma (the new shot appears brightest-first)
//   4 whip (whip pan: both frames slide along trDir under a motion smear) · 5 burn (noise dissolve with a glowing edge)
//   6 warp (both frames bend through a flow field and the new one takes over in soft patches; trZoom = amount)
//   7 window (the new shot shows inside a frame of the old one, a mirror or a screen, and the camera flies into it; trRect = the frame's centre and size on screen)
// depth of field, as a lens does it (half resolution): every pixel spreads into a disc whose size grows with its
// distance from the focus plane (circle of confusion); each output pixel gathers the discs that reach it. Pixels behind
// a sharper one cannot spread over it (no blurred background bleeding onto the subject); an out-of-focus foreground
// does spread over what is behind it. Flat discs, plain average: no glow. a = how much of the blurred image to use.
const DOF = /* glsl */`uniform sampler2D tScene, tDepth; uniform mat4 projInv; uniform float aperture, focusDist, aspect, pxY;
  varying vec2 vUv;
  float viewZ(vec2 p) { vec4 v = projInv * vec4(p * 2.0 - 1.0, texture2D(tDepth, p).x * 2.0 - 1.0, 1.0); return max(-v.z / v.w, 1e-4); }
  // signed circle of confusion, as a radius in screen heights (- = in front of the focus plane)
  float coc(float z) { return clamp(aperture * (1.0 - focusDist / z), -1.6 * aperture, aperture) * 0.03; }
  void main() {
    float zc = viewZ(vUv), cc = coc(zc), rc = abs(cc), R = 0.048 * aperture;
    vec3 sum = texture2D(tScene, vUv).rgb; float wsum = 1.0, fg = 0.0, n = 0.0;
    for (int i = 0; i < 40; i++) {
      float k = sqrt((float(i) + 0.5) / 40.0), a = float(i) * 2.39996, d = k * R;
      vec2 p = clamp(vUv + vec2(cos(a) / aspect, sin(a)) * d, 0.0, 1.0);
      float zs = viewZ(p), cs = coc(zs), rs = abs(cs);
      if (zs > zc + 0.02 * zc) rs = min(rs, rc);                  // further away: it can't cover a nearer, sharper pixel
      float w = clamp((rs - d) / pxY + 1.0, 0.0, 1.0);             // its disc reaches this pixel (1 pixel soft edge)
      sum += texture2D(tScene, p).rgb * w; wsum += w;
      if (cs < 0.0 && zs < zc - 0.02 * zc) fg += w;                // an out-of-focus foreground spreading over this pixel
      n += 1.0;
    }
    float a = max(smoothstep(0.5, 2.0, rc / pxY), clamp(fg / n * 3.0, 0.0, 1.0));
    gl_FragColor = vec4(sum / wsum, a);
  }`;
// contact shadows (ambient occlusion) from the depth alone, half resolution: how much of the space round each point is
// Light beams from the sun: from each pixel towards it, how much open sky there is on the way (whatever stands in front cuts them). Quarter resolution.
const RAYS = `
  uniform sampler2D tDepth; uniform vec2 sun; uniform float aspect, len, spread, streaks, time; varying vec2 vUv;
  void main() {
    vec2 d = (sun - vUv) * len; vec2 px = floor(gl_FragCoord.xy); float j = mod(px.x * 3.0 + px.y * 5.0, 9.0) / 9.0, s = 0.0, w = 1.0, tot = 0.0;
    for (int i = 0; i < 20; i++) {
      vec2 p = vUv + d * (float(i) + j) / 20.0; vec2 o = (p - sun) * vec2(aspect, 1.0);
      if (p.x > 0.0 && p.x < 1.0 && p.y > 0.0 && p.y < 1.0) s += w * step(0.99999, texture2D(tDepth, p).x) * exp(-dot(o, o) / (spread * spread));
      tot += w; w *= 0.965;
    }
    vec2 a = (vUv - sun) * vec2(aspect, 1.0); float an = atan(a.y, a.x), r = length(a);
    float b = 0.5 + 0.21 * sin(an * 3.0 + 0.6 + time * 0.09) + 0.15 * sin(an * 7.0 + 1.3 - time * 0.07 + 1.2 * sin(an * 2.0)) + 0.09 * sin(an * 17.0 + 4.1 + time * 0.11 + 1.7 * sin(an * 5.0)) + 0.05 * sin(an * 41.0 + 2.2 - time * 0.16);   // beams (whole turns, so they close round the sun), drifting slowly
    float k = s / tot * mix(1.0, smoothstep(0.1, 0.95, b) * 1.6, streaks * smoothstep(0.03, 0.35, r)) * exp(-r * 1.3);
    gl_FragColor = vec4(vec3(k), 1.0);
  }`;

// taken up by something nearer. r = how much light is left (1 = open).
const AO = /* glsl */`uniform sampler2D tDepth; uniform mat4 projInv; uniform float radius, scale, aspect; uniform vec2 px; varying vec2 vUv;
  vec3 at(vec2 p) { vec4 v = projInv * vec4(p * 2.0 - 1.0, texture2D(tDepth, p).x * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
  void main() {
    vec3 P = at(vUv); float z = -P.z;
    vec3 ax = at(vUv + vec2(px.x, 0.0)) - P, bx = P - at(vUv - vec2(px.x, 0.0)), ay = at(vUv + vec2(0.0, px.y)) - P, by = P - at(vUv - vec2(0.0, px.y));
    vec3 N = normalize(cross(abs(ax.z) < abs(bx.z) ? ax : bx, abs(ay.z) < abs(by.z) ? ay : by)); if (dot(N, P) > 0.0) N = -N;   // the flatter side: no dashes along edges
    float r = min(radius * scale / max(z, 0.05), 0.14), sum = 0.0;
    float rot = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))) * 6.2832;
    for (int i = 0; i < 12; i++) {
      float a = float(i) * 2.39996 + rot, k = sqrt((float(i) + 0.5) / 12.0);
      vec3 v = at(clamp(vUv + vec2(cos(a) / aspect, sin(a)) * k * r, 0.0, 1.0)) - P;
      float d = dot(v, v), w = max(1.0 - d / (radius * radius), 0.0);
      sum += w * max(dot(v, N) - 0.004 * z - 0.06 * radius, 0.0) / (sqrt(d) + 1e-3);   // small steps (trims, seams) leave no shadow
    }
    float ao = clamp(1.0 - sum / 12.0 * 2.6, 0.0, 1.0);
    gl_FragColor = vec4(vec3(mix(ao, 1.0, smoothstep(60.0, 140.0, z))), 1.0);
  }`;
const COMPOSITE = /* glsl */`uniform sampler2D tAO; uniform float occlusion; uniform vec3 occlusionColor; uniform sampler2D tScene, tBloom, tPrev, tDepth, tBlur; uniform float bloom, aberration, saturation, contrast, useBloom;
  uniform float trType, trK, trZoom, prevGraded; uniform vec2 trDir; uniform vec3 trEdge; uniform vec4 trRect;
  uniform vec3 inkDark, inkLight; uniform vec2 inkAt;
  uniform float ink, fisheye, mirror, flow, time, useDepth, aperture, focusDist, mblur, grain, vignette, halation, weave, gate, leak, dblK, dblMode, outline, outlineDepth, outlineTint, outlineAlpha, voidK, voidDepth, solar, negative, wash, edgeK, edgeAt, letterbox, bars, grainSize, grainColor, diffusion, softEdges, sunHaze, sunHazeDepth, sunHazeSpread, sunHazeHeight, rays, raysDepth; uniform sampler2D tRays; uniform vec3 raysColor; uniform vec3 outlineColor, sunHazeColor, sunHazeDir, voidColor, edgeColor; uniform vec2 edgeDir; uniform sampler2D tDouble; uniform vec2 texel;
  uniform mat4 projInv, viewInv, prevVP;
  uniform float flash, carried; uniform mat4 prevNear; uniform vec2 flashAt; uniform vec3 flashColor;
  uniform vec3 shadows, highlights, lift, washColor; uniform float gamma, temperature; varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
  // grade: saturation · contrast · shadow / highlight tints · white balance (temperature: − cool, + warm) · gamma (mid-tones) · lift (the black level and its hue: milky, tinted blacks)
  vec3 grade(vec3 c) { float l = lum(c); c = mix(vec3(l), c, saturation); c = (c - 0.5) * contrast + 0.5; c *= mix(shadows, highlights, smoothstep(0.0, 1.0, l));
    c *= vec3(1.0 + 0.14 * temperature, 1.0 + 0.02 * temperature, 1.0 - 0.14 * temperature);
    c = pow(max(c, 0.0), vec3(1.0 / gamma)); return lift + c * (1.0 - lift); }
  vec3 old(vec2 p) { vec3 o = texture2D(tPrev, clamp(p, 0.0, 1.0)).rgb; return prevGraded > 0.5 ? o : grade(o); }
  vec3 addBloom(vec3 c, vec2 p) { return useBloom > 0.5 ? 1.0 - (1.0 - c) * (1.0 - min(texture2D(tBloom, p).rgb * bloom, 1.0)) : c; }
  vec3 smear(sampler2D t, vec2 uv, vec2 d) { vec3 s = vec3(0.0); for (int i = 0; i < 8; i++) s += texture2D(t, clamp(uv + d * (float(i) / 7.0 - 0.5), 0.0, 1.0)).rgb; return s / 8.0; }
  vec3 viewAt(vec2 p) { vec4 v = projInv * vec4(p * 2.0 - 1.0, texture2D(tDepth, p).x * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
  void main() {
    vec2 uv = mirror > 0.5 ? vec2(1.0 - vUv.x, vUv.y) : vUv;   // frame.mirror: left and right swapped
    if (weave > 0.0) uv += (vec2(noise(vec2(time * 3.1, 0.5)), noise(vec2(1.5, time * 2.7))) - 0.5) * weave * vec2(0.003, 0.005);   // gate weave: the film frame drifts in the projector
    if (fisheye > 0.0) {   // frame.fisheye: barrel lens; the centre swells, the edges bend (pair it with frame.zoom > 1 for a wider view)
      float asp = texel.y / texel.x; vec2 d = (vUv - 0.5) * vec2(asp, 1.0); float r = length(d), rmax = length(vec2(0.5 * asp, 0.5));
      float k = min(fisheye, 1.0) * 1.45, rs = tan(r / rmax * k) / tan(k) * rmax;
      uv = clamp(0.5 + d / max(r, 1e-5) * rs / vec2(asp, 1.0), 0.0, 1.0);
    }
    if (flow > 0.0) {   // frame.warp: the picture flows like liquid (a slow drifting field, stronger towards the edges)
      vec2 q = vUv * vec2(2.2, 1.6) + vec2(time * 0.21, -time * 0.17);
      vec2 w = vec2(noise(q), noise(q + vec2(4.3, 1.7))) - 0.5;
      w += (vec2(noise(q * 2.7 + 8.0), noise(q * 2.7 + 2.0)) - 0.5) * 0.5;
      uv = clamp(uv + w * flow * (0.05 + 0.07 * length(vUv - 0.5)), 0.0, 1.0);
    }
    vec2 wq = vec2(0.0);
    if (trType > 6.5) {   // window: the frame grows (evenly, as when approaching) until it fills the picture; the old image grows with it, the new one fits its width
      vec2 S = pow(trRect.zw, vec2(1.0 - trK)), C = mix(trRect.xy, vec2(0.5), clamp((S.x - trRect.z) / max(1.0 - trRect.z, 1e-3), 0.0, 1.0));
      wq = (uv - C) / S; uv = clamp(0.5 + (uv - C) / S.x, 0.0, 1.0);
    }
    // the picture's own frame (inside the letterbox bars): gate, vignette and the lens edges fit it
    float asp = texel.y / texel.x, bar = (letterbox > asp ? 0.5 * (1.0 - asp / letterbox) : 0.0) * bars;   // bars: how far they are closed (0 = open)
    vec2 pUv = vec2(vUv.x, (vUv.y - bar) / (1.0 - 2.0 * bar)); vec2 pd = (pUv - 0.5) * vec2(1.0, 1.0 / max(asp / (1.0 - 2.0 * bar), 0.01));
    float edge2 = dot(pd, pd) * 3.5;   // 0 at the centre, ~1 in the corners
    vec3 c = texture2D(tScene, uv).rgb;
    if (diffusion > 0.0 || softEdges > 0.0) {   // mist filter + soft lens edges: one wide spiral gather of the frame
      float rad = 0.006 + 0.01 * diffusion + 0.012 * softEdges * edge2; vec3 sb = vec3(0.0), sh = vec3(0.0);
      for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 12.0);
        vec3 s = texture2D(tScene, clamp(uv + vec2(cos(a), sin(a)) * r * rad * vec2(1.0, asp), 0.0, 1.0)).rgb; sb += s; sh += s * s; }
      sb /= 12.0; sh /= 12.0;
      c = mix(c, sb, clamp(softEdges * edge2 * 1.3, 0.0, 0.85));
      c = 1.0 - (1.0 - c) * (1.0 - sh * diffusion * 0.9);
    }
    float ab = aberration + flow * 1.5;
    if (ab > 0.0) { vec2 d = (uv - 0.5) * ab * 0.012; c.r = texture2D(tScene, uv - d).r; c.b = texture2D(tScene, uv + d).b; }
    if (useDepth > 0.5 && (mblur > 0.0 || aperture > 0.0)) {
      vec3 vp = viewAt(uv);
      if (mblur > 0.0) {   // camera motion blur: where this pixel was on screen last frame, smeared along the way
        vec4 pc = (-vp.z < carried ? prevNear : prevVP) * (viewInv * vec4(vp, 1.0));   // what travels with the camera's target stays sharp
        vec2 vel = uv - (pc.xy / pc.w * 0.5 + 0.5);
        vel *= mblur; float L = length(vel); if (L > 0.05) vel *= 0.05 / L;
        if (L > 0.0015) { vec3 s = c; float j = hash(uv * 913.0 + time) - 0.5;
          for (int i = 1; i < 9; i++) s += texture2D(tScene, clamp(uv - vel * ((float(i) + j) / 8.0 - 0.5), 0.0, 1.0)).rgb;
          c = s / 9.0; }
      }
      if (aperture > 0.0) { vec4 df = texture2D(tBlur, uv); c = mix(c, df.rgb, df.a); }   // depth of field (DOF pass)
    }
    if (occlusion > 0.0 && useDepth > 0.5) {   // contact shadows (AO pass), smoothed over its own dither
      vec2 o = texel * 2.0; float ao = 0.0;
      for (int i = 0; i < 9; i++) ao += texture2D(tAO, uv + vec2(float(i % 3) - 1.0, float(i / 3) - 1.0) * o).r;
      c *= mix(vec3(1.0), occlusionColor, clamp((1.0 - ao / 9.0) * occlusion, 0.0, 1.0));
    }
    if (sunHaze > 0.0 && useDepth > 0.5) {   // haze lit by the sun: the further away and the closer to the sun's direction, the more the air glows
      vec3 vp = viewAt(uv); float dist = length(vp); vec3 rd = normalize((viewInv * vec4(vp / max(dist, 1e-4), 0.0)).xyz);
      float k = (1.0 - exp(-dist / max(sunHazeDepth, 1.0))) * pow(max(dot(rd, sunHazeDir), 0.0), sunHazeSpread) * exp(-max(rd.y, 0.0) * sunHazeHeight);   // it hugs the horizon
      c = mix(c, sunHazeColor, clamp(sunHaze * k, 0.0, 1.0));
    }
    if (rays > 0.0 && useDepth > 0.5) {   // light beams (RAYS pass), smoothed over its own dither
      vec2 o = texel * 4.0; float r = 0.0; for (int i = 0; i < 9; i++) r += texture2D(tRays, uv + vec2(float(i % 3) - 1.0, float(i / 3) - 1.0) * o).r;
      r *= 1.0 - exp(-length(viewAt(uv)) / max(raysDepth, 0.01));   // little lit air in front of what is near: it stays a silhouette
      c = 1.0 - (1.0 - c) * (1.0 - min(raysColor * (r / 9.0) * rays, 1.0)); }
    if (halation > 0.0 && useBloom > 0.5) {   // film halation: light bleeding red-orange around the bright parts
      vec3 hb = min(vec3(lum(texture2D(tBloom, uv).rgb * bloom)) * vec3(1.0, 0.32, 0.1) * halation * 1.6, 1.0); c = 1.0 - (1.0 - c) * (1.0 - hb); }
    c = grade(addBloom(c, uv));
    if (outline > 0.0 && useDepth > 0.5) {   // ink: where the depth jumps (silhouettes, one thing in front of another)
      float zc = -viewAt(uv).z, e = 0.0;
      for (int i = 0; i < 4; i++) {
        vec2 o = (i == 0 ? vec2(1, 0) : i == 1 ? vec2(-1, 0) : i == 2 ? vec2(0, 1) : vec2(0, -1)) * texel * outline;
        float zn = -viewAt(clamp(uv + o, 0.0, 1.0)).z;
        e = max(e, (zn - zc) / max(min(zn, zc), 0.05));
      }
      vec3 lineC = mix(outlineColor, c * c * 0.55, outlineTint);   // ink, or a deeper shade of the colour under it
      c = mix(c, lineC, outlineAlpha * smoothstep(outlineDepth, outlineDepth * 2.0, e));
    }
    if (voidK > 0.0 && useDepth > 0.5) c = mix(c, voidColor, voidK * smoothstep(voidDepth, voidDepth * 1.35, -viewAt(uv).z));   // look.void: a flat background
    if (edgeK > 0.0 && useDepth > 0.5) {   // look.edge: a coloured back light along one side of what stands in front
      float zc = -viewAt(uv).z;
      if (zc < edgeAt) {
        float s = 0.0;
        for (int i = 1; i <= 12; i++) { float g = float(i) / 12.0; if (-viewAt(clamp(uv + edgeDir * g, 0.0, 1.0)).z > edgeAt) { s = 1.0 - g + 0.08; break; } }
        s = smoothstep(0.0, 0.75, s * (0.75 + 0.5 * lum(c))); c = 1.0 - (1.0 - c) * (1.0 - min(edgeColor * s * edgeK, 1.0)); c = mix(c, vec3(1.0), 0.55 * edgeK * smoothstep(0.8, 1.0, s));
      }
    }
    if (dblK > 0.0) {   // double exposure: another shot filmed at the same time, laid over this one (already graded)
      vec3 d = texture2D(tDouble, uv).rgb;
      if (dblMode < 0.5) c = 1.0 - (1.0 - c) * (1.0 - d * dblK);
      else if (dblMode < 1.5) c = mix(c, d, dblK * smoothstep(0.25, 0.85, 1.0 - lum(c)));
      else c = mix(c, d, dblK);
    }
    if (trType > 0.5) {
      float k = trK;
      if (trType < 1.5) c = mix(old(uv), c, k);
      else if (trType < 2.5) c = mix(old(0.5 + (uv - 0.5) / (1.0 + (trZoom - 1.0) * k)), c, k);
      else if (trType < 3.5) { float th = 1.0 - k * 1.35; c = mix(old(uv), c, smoothstep(th, th + 0.18, lum(c))); }
      else if (trType < 4.5) {
        float blur = sin(k * 3.14159) * 0.22;   // the smear peaks mid-whip
        vec3 a = smear(tPrev, uv - trDir * k * 0.6, trDir * blur), b = grade(addBloom(smear(tScene, uv + trDir * (1.0 - k) * 0.6, trDir * blur), uv));
        if (prevGraded < 0.5) a = grade(a);
        c = mix(a, b, smoothstep(0.35, 0.65, k));
      } else if (trType > 6.5) {
        vec2 e = abs(wq) * 2.0; float r = pow(pow(e.x, 12.0) + pow(e.y, 12.0), 1.0 / 12.0);   // window: outside the frame (rounded corners), the old image
        c = mix(c, old(trRect.xy + wq * trRect.zw), k > 0.985 ? 0.0 : smoothstep(0.97, 1.0, r));
      } else if (trType > 5.5) {
        // warp: both frames flow through one smooth displacement field (strongest mid-way) and the new one
        // takes over in soft patches, so shapes bend into each other instead of crossfading
        float a = sin(k * 3.14159) * trZoom;
        vec2 q = uv * vec2(2.6, 1.9);
        vec2 w = vec2(noise(q + vec2(k * 1.3, 0.0)), noise(q + vec2(5.2, -k * 1.1))) - 0.5;
        w += (vec2(noise(q * 2.9 + 9.1), noise(q * 2.9 + 3.7)) - 0.5) * 0.45;
        vec2 d = w * 0.11 * a;
        vec3 o = old(uv + d * (0.5 + k));
        vec2 un = clamp(uv - d * (1.5 - k), 0.0, 1.0);
        vec3 nw = grade(addBloom(texture2D(tScene, un).rgb, un));
        float m = clamp(k * 1.7 - 0.35 + (noise(uv * vec2(4.0, 3.0) + 2.0) - 0.5) * 0.8, 0.0, 1.0);
        c = mix(o, nw, smoothstep(0.0, 1.0, m));
      } else {
        float n = noise(uv * vec2(7.0, 4.5)) * 0.7 + noise(uv * vec2(23.0, 15.0)) * 0.3, th = k * 1.25 - 0.12;
        float m = smoothstep(th - 0.02, th + 0.02, n);   // 1 = still the old frame
        float edge = 1.0 - smoothstep(0.0, 0.07, abs(n - th));
        c = mix(c, old(uv), m) + trEdge * edge * (1.0 - k * 0.5) * 1.6;
      }
    }
    if (solar > 0.0) { vec3 h = clamp(c, 0.0, 1.0), s = min(h / 0.7, (1.0 - h) / 0.3); float l = min(lum(h) / 0.7, (1.0 - lum(h)) / 0.3); s = mix(l * vec3(0.66, 0.62, 0.98), s, 0.22) * 0.8; c = mix(c, s, solar); }   // look.solar: a print lit half-way through its bath: the lights turn dark again, only the middle tones glow
    if (negative > 0.0) c = mix(c, 1.0 - c, negative);
    if (ink > 0.0) {   // frame.ink: an impact frame: two flat inks, torn by strokes that burst out of one point (2: the inks swapped)
      vec2 q = (vUv - inkAt) * vec2(texel.y / texel.x, 1.0); float r = length(q), a = atan(q.y, q.x), n = noise(vec2(a * 9.0 + 40.0, floor(ink) * 7.0)) * 0.6 + noise(vec2(a * 31.0 + 90.0, floor(ink) * 3.0)) * 0.4;
      float m = smoothstep(-0.02, 0.02, lum(clamp(c, 0.0, 1.0)) - 0.4 - (n - 0.5) * 1.5 * smoothstep(0.12, 0.75, r)); c = mix(inkDark, inkLight, ink > 1.5 ? 1.0 - m : m); }
    if (wash > 0.0) c = mix(c, washColor * (0.62 + 0.55 * lum(c)), wash);   // look.wash: the whole picture in one colour
    if (flash > 0.0) {   // look.flash: a shot lights the picture from one point
      vec2 q = (vUv - flashAt) * vec2(texel.y / texel.x, 1.0); float r = length(q), far = flash * exp(-r * 0.75), core = flash * exp(-r * r * 7.0 / max(flash, 0.3));
      c = 1.0 - (1.0 - clamp(c, 0.0, 1.0)) * (1.0 - clamp(flashColor * far * 0.85, 0.0, 1.0)); c = mix(c, vec3(1.0, 0.93, 0.89), clamp(lum(c) * far * 0.75 + core, 0.0, 1.0)); }
    if (leak > 0.0) {   // light leak: a warm glow drifting in from an edge (screen blend)
      vec2 lp = vec2(1.05 + 0.15 * sin(time * 0.31), 0.35 + 0.35 * sin(time * 0.23)); float lm = 1.0 - smoothstep(0.0, 0.95, length((vUv - lp) * vec2(1.0, 1.5)));
      lm += 0.5 * (1.0 - smoothstep(0.0, 0.7, length((vUv - vec2(-0.1, 0.9 - 0.3 * sin(time * 0.17))) * vec2(1.2, 1.6))));
      c = 1.0 - (1.0 - c) * (1.0 - clamp(vec3(1.0, 0.42, 0.16) * lm * leak, 0.0, 1.0)); }
    if (gate > 0.0) {   // film gate: the frame's rounded, slightly burnt edges, as on a projected print
      vec2 q = abs(pUv - 0.5) * 2.0; float e = pow(pow(q.x, 10.0) + pow(q.y, 10.0), 0.1);
      c = mix(c, c * vec3(1.0, 0.75, 0.55), gate * smoothstep(0.8, 0.97, e)); c *= 1.0 - gate * smoothstep(0.95, 1.0, e); }
    if (vignette > 0.0) c *= 1.0 - vignette * smoothstep(0.25, 0.95, dot(pd, pd) * 2.2);
    if (grain > 0.0) {   // film grain: per pixel, or clumps grainSize px wide with each colour layer its own (grainColor)
      vec3 g;
      if (grainSize <= 1.0 && grainColor <= 0.0) g = vec3(hash(vUv * vec2(1931.0, 1777.0) + fract(time * 7.13)) - 0.5);
      else { vec2 gp = vUv / texel / max(grainSize, 1.0) + floor(fract(time * 7.13) * 97.0) * vec2(13.7, 7.1);
        g = vec3(noise(gp) - 0.5); g = mix(g, vec3(noise(gp + 37.1), noise(gp + 71.7), noise(gp + 13.3)) - 0.5, grainColor) * 1.8; }
      c += g * grain * 0.09 * (1.0 - lum(c) * 0.6); }
    if (bar > 0.0) c *= smoothstep(-0.0015, 0.0015, min(vUv.y - bar, 1.0 - bar - vUv.y));   // letterbox bars
    gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
  }`;

// The composite holds every effect; most shots use a few. Each combination gets its own trimmed copy, where the switches that
// are at 0 are constants and the compiler drops their code. Until a copy is ready (it compiles in the background) the full one draws.
// (not frame.ink: it lasts two frames, a copy of the pass for it would come too late)
const SWITCHES = ['aberration', 'useBloom', 'trType', 'fisheye', 'mirror', 'flow', 'useDepth', 'aperture', 'mblur', 'grain', 'vignette', 'halation', 'weave', 'gate', 'leak', 'dblK', 'outline', 'voidK', 'edgeK', 'solar', 'negative', 'wash', 'flash', 'letterbox', 'grainColor', 'diffusion', 'softEdges', 'sunHaze', 'occlusion', 'rays'];
const trimmed = (off) => COMPOSITE.replace(/uniform float ([^;]+);/g, (_, list) => { const names = list.split(',').map((n) => n.trim()), on = names.filter((n) => !off.has(n));
  return (on.length ? `uniform float ${on.join(', ')};` : '') + names.filter((n) => off.has(n)).map((n) => ` const float ${n} = 0.0;`).join(''); });

export const TRANSITION_TYPES = { dissolve: 1, zoom: 2, luma: 3, whip: 4, burn: 5, warp: 6, window: 7 };
const WHIP_DIRS = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] };

export class PostFX {
  constructor(renderer, { bloom = true } = {}) {
    this.r = renderer; this.gl = renderer.getContext(); this.allowBloom = bloom;
    renderer.info.autoReset = false;   // several passes a frame: the perf meter counts them all (reset in render())
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.qScene = new THREE.Scene(); this.qScene.add(this.quad);
    this.qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // toneMapped false and no colour-space chunk: these passes read and write display values as they are
    const mat = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
    this.mPre = mat(PREFILTER, { tSrc: { value: null }, texel: { value: new THREE.Vector2() }, threshold: { value: 1 }, knee: { value: 0.5 } });
    this.mDown = mat(DOWN, { tSrc: { value: null }, texel: { value: new THREE.Vector2() } });
    this.mUp = mat(UP, { tSrc: { value: null }, tFine: { value: null }, texel: { value: new THREE.Vector2() }, radius: { value: 1 } });
    this.u = {
      tScene: { value: null }, tBloom: { value: null }, bloom: { value: 0 }, useBloom: { value: 0 }, aberration: { value: 0 }, fisheye: { value: 0 }, mirror: { value: 0 }, ink: { value: 0 }, inkAt: { value: new THREE.Vector2(0.5, 0.5) }, inkDark: { value: new THREE.Color() }, inkLight: { value: new THREE.Color() }, flow: { value: 0 }, time: { value: 0 },
      tDepth: { value: null }, tBlur: { value: null }, useDepth: { value: 0 }, aperture: { value: 0 }, focusDist: { value: 10 }, mblur: { value: 0 }, carried: { value: 0 }, prevNear: { value: new THREE.Matrix4() },
      grain: { value: 0 }, vignette: { value: 0 }, halation: { value: 0 }, weave: { value: 0 }, gate: { value: 0 }, leak: { value: 0 }, outline: { value: 0 }, bars: { value: 1 }, outlineDepth: { value: 0.06 }, outlineTint: { value: 0 }, outlineAlpha: { value: 1 }, outlineColor: { value: new THREE.Color() }, edgeK: { value: 0 }, edgeAt: { value: 3 }, edgeDir: { value: new THREE.Vector2() }, edgeColor: { value: new THREE.Color() }, voidK: { value: 0 }, voidDepth: { value: 3 }, letterbox: { value: 0 }, sunHaze: { value: 0 }, sunHazeDepth: { value: 300 }, sunHazeSpread: { value: 6 }, sunHazeHeight: { value: 0 }, sunHazeColor: { value: new THREE.Color() }, sunHazeDir: { value: new THREE.Vector3(0, 0, -1) }, grainSize: { value: 1 }, grainColor: { value: 0 }, diffusion: { value: 0 }, softEdges: { value: 0 }, voidColor: { value: new THREE.Color(1, 1, 1) }, dblK: { value: 0 }, dblMode: { value: 0 }, tDouble: { value: null }, texel: { value: new THREE.Vector2() }, prevGraded: { value: 0 },
      projInv: { value: new THREE.Matrix4() }, viewInv: { value: new THREE.Matrix4() }, prevVP: { value: new THREE.Matrix4() },
      tPrev: { value: null }, trType: { value: 0 }, trK: { value: 0 }, trZoom: { value: 3 }, trDir: { value: new THREE.Vector2(1, 0) }, trEdge: { value: new THREE.Color() }, trRect: { value: new THREE.Vector4(0.5, 0.5, 0.3, 0.1) },
      solar: { value: 0 }, negative: { value: 0 }, wash: { value: 0 }, washColor: { value: new THREE.Color(1, 0.7, 0.2) }, flash: { value: 0 }, flashAt: { value: new THREE.Vector2(0.5, 0.5) }, flashColor: { value: new THREE.Color(1, 0.23, 0.17) },
      saturation: { value: 1 }, contrast: { value: 1 }, shadows: { value: new THREE.Color(1, 1, 1) }, highlights: { value: new THREE.Color(1, 1, 1) }, lift: { value: new THREE.Color(0, 0, 0) }, gamma: { value: 1 }, temperature: { value: 0 },
    };
    Object.assign(this.u, { tAO: { value: null }, occlusion: { value: 0 }, occlusionColor: { value: new THREE.Color(0, 0, 0) } });
    Object.assign(this.u, { tRays: { value: null }, rays: { value: 0 }, raysDepth: { value: 8 }, raysColor: { value: new THREE.Color(1, 1, 1) } });
    this.mRays = mat(RAYS, { tDepth: { value: null }, sun: { value: new THREE.Vector2() }, aspect: { value: 1 }, len: { value: 0.7 }, spread: { value: 0.5 }, streaks: { value: 0.5 }, time: { value: 0 } });
    this.mAo = mat(AO, { tDepth: { value: null }, projInv: { value: new THREE.Matrix4() }, radius: { value: 0.6 }, scale: { value: 1 }, aspect: { value: 1 }, px: { value: new THREE.Vector2() } });
    this.mComp = mat(COMPOSITE, this.u); this.trims = new Map(); this.mat = mat; this.asked = []; this.known = new Set(); this.dry = false;   // asked: passes compiled ahead (see expect) · dry: a rehearsal, nothing is drawn
    this.mDof = mat(DOF, { tScene: { value: null }, tDepth: { value: null }, projInv: { value: new THREE.Matrix4() }, aperture: { value: 0 }, focusDist: { value: 10 }, aspect: { value: 1 }, pxY: { value: 0.001 } });
    this.samples = 4;   // edge smoothing (the perf meter lowers it first)
    this.size = new THREE.Vector2(); this.target = null; this.low = null; this.prev = null; this.mips = []; this.ups = []; this.blurs = [];
    this.mirror = 0;   // frame.mirror
    this.ink = null;   // frame.ink: { k, x, y, dark, light }
    this.fisheye = 0;   // frame.fisheye (player sets it each frame)
    this.flow = 0; this.time = 0;   // frame.warp amount and the song time it drifts with (player sets them each frame)
    this.lens = { aperture: 0, focus: 10 };   // the shot's depth of field (player sets it each frame)
    this.fx = 2;   // effects level from the perf meter (2 = all, 1 = no motion blur / depth of field)
    this.dt = 1 / 60; this.prevVP = new THREE.Matrix4(); this.prevCam = null; this.prevGraded = false;
    this.trans = null;   // { type, k (0..1), zoom, dir, edge }: the shot transition in progress (player sets it each frame)
    this.neutral = { p: { bloomStrength: 0, bloomThreshold: 1, bloomRadius: 0, saturation: 1, contrast: 1, shadows: '#ffffff', highlights: '#ffffff' }, props: {} };
  }

  /** What a scene is drawn into: smooth edges (samples), and its depth for the lens effects. */
  _sceneTarget(w, h) {
    const t = new THREE.WebGLRenderTarget(w, h, { samples: this.samples, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    t.isXRRenderTarget = true; t.texture.colorSpace = THREE.SRGBColorSpace; t.texture.internalFormat = 'RGBA8';
    t.depthTexture = new THREE.DepthTexture(w, h); t.depthTexture.type = THREE.UnsignedIntType;   // depth of field + motion blur read it
    return t;
  }

  _ensure(w, h) {
    if (this.target && this.target.samples !== this.samples) for (const t of [this.target, this.low]) if (t) { t.dispose(); t.samples = this.samples; }
    if (this.target && this.target.width === w && this.target.height === h) return;
    [this.target, this.prev, ...this.mips, ...this.ups, ...(this.blurs || []), this.ao, this.beams].forEach((m) => { m?.depthTexture?.dispose(); m?.dispose(); });
    const o = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.target = this._sceneTarget(w, h);
    this.low?.depthTexture?.dispose(); this.low?.dispose(); this.low = null;
    this.prev = new THREE.WebGLRenderTarget(w, h, o); this.prev.texture.internalFormat = 'RGBA8'; this.r.initRenderTarget(this.prev);   // the outgoing shot's last frame
    this.ao = this.beams = null;
    this.mips = []; let mw = w >> 1, mh = h >> 1;
    for (let i = 0; i < 4; i++) { mw = Math.max(1, mw >> 1); mh = Math.max(1, mh >> 1); this.mips.push(new THREE.WebGLRenderTarget(mw, mh, o)); }
    this.ups = this.mips.slice(0, -1).map((m) => new THREE.WebGLRenderTarget(m.width, m.height, o));
    this.blurs = [new THREE.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), o)];   // depth of field: the blurred frame + how much of it to use (alpha)   // up chain: ups[i] = mips[i] + blur(ups[i+1])
  }

  /** The composite with only the effects this frame uses (the full one while that copy compiles). */
  _trim(out, keep = []) {   // keep: effects this look has, even if they do nothing this very frame (motion blur on a cut): no other copy for one frame
    const off = SWITCHES.filter((k) => !(this.u[k].value > 0) && !keep.includes(k)), key = (out ? 'o,' : '') + off.join();
    let e = this.trims.get(key);
    if (!e) {
      this.trims.set(key, e = this._ask(this.mat(trimmed(new Set(off)), this.u), out));
    }
    if (this.dry) return null;
    if (e.ready) { e.drawn = true; return e.m; }
    return this.mComp;
  }

  /** Start compiling a pass (in the background). */
  _ask(m, out) {
    const e = { m, out: !!out, ready: false, drawn: false }; this.asked.push(e); this.quad.material = m; this.r.setRenderTarget(out);
    this.r.compileAsync(this.qScene, this.qCam).then(() => { e.ready = true; }, () => { e.drawn = true; }); this.r.setRenderTarget(null); return e;
  }

  /** Loading: compile the passes a look will need. how: { aperture, trans, live } (a lens blur · in a transition · as the outgoing shot of a live one). */
  expect(camera, look, { aperture = 0, trans = null, live = false } = {}) {
    const r = this.r, bars = this.barK, dbl = this.double; r.getDrawingBufferSize(this.size); this._ensure(this.size.x, this.size.y);
    this.dry = true; this.double = null;
    try { this._compose(camera, look, live ? null : trans, live ? this.prev : null, { lens: { aperture, focus: 10 }, motion: !live }); } finally { this.dry = false; this.barK = bars; this.double = dbl; }
  }

  /** Draw one compiled pass that has not been drawn yet, out of sight (the driver finishes its work on the first draw). False when there is none ready. */
  warmPass() {
    const e = this.asked.find((x) => x.ready && !x.drawn); if (!e || !this.tiny || this.trans) return false;
    const was = this.u.tPrev.value; if (this.blurs[0]) this.u.tPrev.value = this.blurs[0].texture;
    e.drawn = true; this._pass(e.m, e.out ? this.prev : this.tiny); this.r.setRenderTarget(null); this.u.tPrev.value = was; return true;
  }
  /** Passes still to be compiled or drawn once. */
  get waiting() { return this.asked.some((x) => !x.drawn); }

  /** Draw a scene a few pixels wide, so the driver has everything it needs before it is seen (loading). */
  warm(scene, camera) {
    const r = this.r; if (this.tiny && this.tiny.samples !== this.samples) { this.tiny.depthTexture.dispose(); this.tiny.dispose(); this.tiny = null; }
    this.tiny ||= this._sceneTarget(8, 8); r.setRenderTarget(this.tiny); r.render(scene, camera); r.setRenderTarget(null);
  }

  /** Keep the frame just drawn as the outgoing shot of a transition (call right after render()). */
  grab() {
    if (!this.target) return; const gl = this.gl, r = this.r, w = this.target.width, h = this.target.height;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, r.properties.get(this.target).__webglFramebuffer);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, r.properties.get(this.prev).__webglFramebuffer);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    r.resetState(); this.prevGraded = false;
  }

  /** Draw the outgoing shot, finished with its own look (bloom, grade, lens), into the transition's old frame (a "live" transition keeps it moving). */
  renderPrev(scene, camera, look, lens) {
    const r = this.r; r.getDrawingBufferSize(this.size); this._ensure(this.size.x, this.size.y);
    // two shots at once would cost two frames: the one that is melting away is filmed at a lower resolution
    this.low ||= this._sceneTarget(Math.max(1, Math.round(this.size.x * 0.6)), Math.max(1, Math.round(this.size.y * 0.6)));
    const full = this.target; this.target = this.low;
    r.setRenderTarget(this.target); r.render(scene, camera);
    this._compose(camera, look, null, this.prev, { lens: lens || { aperture: 0 }, motion: false });
    this.target = full; this.prevGraded = true;
  }

  /** Double exposure: film another shot (its camera) into its own frame, finished with the look; render() lays it over (dbl = { k, mode }). */
  renderDouble(scene, camera, look) {
    const r = this.r; r.getDrawingBufferSize(this.size); this._ensure(this.size.x, this.size.y);
    if (!this.dbl || this.dbl.width !== this.size.x || this.dbl.height !== this.size.y) {
      this.dbl?.dispose(); this.dbl = new THREE.WebGLRenderTarget(this.size.x, this.size.y, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
      this.dbl.texture.internalFormat = 'RGBA8'; r.initRenderTarget(this.dbl);
    }
    r.setRenderTarget(this.target); r.render(scene, camera);
    this._compose(camera, look, null, this.dbl, { lens: { aperture: 0 }, motion: false });
  }

  _pass(material, target) {
    if (this.dry) { if (material && !this.known.has(material)) { this.known.add(material); this._ask(material, target); } return; }
    this.quad.material = material; this.r.setRenderTarget(target); this.r.render(this.qScene, this.qCam);
  }

  /** True when a look changes nothing (then the frame is left as drawn). */
  static idle(p, props) {
    return !(p.bloomStrength * (props.bloom ?? 1) > 0.001) && !(props.aberration > 0) && !(props.solar > 0) && !(props.negative > 0) && !(props.wash > 0) && !(props.flash > 0) && p.saturation * (props.chroma ?? 1) === 1 && p.contrast === 1
      && /^#?f{6}$/i.test(p.shadows) && /^#?f{6}$/i.test(p.highlights);
  }

  /**
   * Draw the scene, then the look over it (none: just the scene).
   * @param {{p: object, props: object}|null} look  the visible look entity's params and live props
   */
  render(scene, camera, look) {
    const r = this.r, gl = this.gl; r.info.reset();
    r.getDrawingBufferSize(this.size); this._ensure(this.size.x, this.size.y);
    r.setRenderTarget(this.target); r.render(scene, camera);   // three resolves the MSAA into target.texture here
    const tr = this.trans && this.trans.k < 1 ? this.trans : null;
    const fx = look && (look.p.occlusion > 0 || look.p.outline > 0 || look.p.grain > 0 || look.p.vignette > 0 || look.p.motionBlur > 0 || look.p.weave > 0 || look.p.gate > 0 || look.p.letterbox > 0 || look.p.sunHaze > 0 || look.p.rays > 0 || look.p.diffusion > 0 || look.p.softEdges > 0 || look.props.leak > 0);
    if (!tr && !(this.double?.k > 0) && !(this.flow > 0) && !(this.fisheye > 0) && !(this.mirror > 0.5) && !(this.ink?.k > 0) && !(this.lens.aperture > 0) && !fx && (!look || PostFX.idle(look.p, look.props))) {   // as drawn: copy it to the canvas
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, r.properties.get(this.target).__webglFramebuffer);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      gl.blitFramebuffer(0, 0, this.size.x, this.size.y, 0, 0, this.size.x, this.size.y, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      r.resetState(); r.setRenderTarget(null); this._keepCam(camera); return;
    }
    this._compose(camera, look, tr, null, { lens: this.lens, motion: true });
    this._keepCam(camera);
  }

  /** Remember this frame's camera (motion blur compares the next frame with it). */
  /** Textures the post targets hold (the perf meter leaves them out of the content budget). */
  get textureCount() { return this.target ? 2 + 1 + this.mips.length + this.ups.length + this.blurs.length + (this.ao ? 1 : 0) + (this.beams ? 1 : 0) : 0; }

  _keepCam(camera) {
    // motionFrame: an object the camera rides inside (a car's cabin). The blur then follows the camera's movement in its frame, not
    // the world's: what rides along stays sharp (the road through the windows smears less too)
    const f = this.motionFrame; this.prevFrame = f || null;
    if (f) { f.updateWorldMatrix(true, false); this.prevLocal = (this.prevLocal || new THREE.Matrix4()).copy(f.matrixWorld).invert().multiply(camera.matrixWorld); }
    // carrier: { object, near }: a camera beside something that moves (a shot's `carried`): whatever is nearer than `near` moves with it
    const g = this.carrier?.object; this.prevCarrier = g || null;
    if (g) { g.updateWorldMatrix(true, false); this.prevBeside = (this.prevBeside || new THREE.Matrix4()).copy(g.matrixWorld).invert().multiply(camera.matrixWorld); }
    this.prevVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.prevCam = { pos: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov, proj: camera.projectionMatrix.clone() };
  }

  _compose(camera, look, tr, out, { lens, motion }) {
    const { p, props } = look || this.neutral;
    const strength = p.bloomStrength * (props.bloom ?? 1);
    const doBloom = this.allowBloom && strength > 0.001;
    if (doBloom) {
      this.mPre.uniforms.tSrc.value = this.target.texture; this.mPre.uniforms.texel.value.set(1 / this.target.width, 1 / this.target.height);
      this.mPre.uniforms.threshold.value = p.bloomThreshold; this.mPre.uniforms.knee.value = Math.max(0.01, p.bloomThreshold * 0.5);
      this._pass(this.mPre, this.mips[0]);
      for (let i = 1; i < this.mips.length; i++) {
        const src = this.mips[i - 1]; this.mDown.uniforms.tSrc.value = src.texture; this.mDown.uniforms.texel.value.set(1 / src.width, 1 / src.height);
        this._pass(this.mDown, this.mips[i]);
      }
      // up: each level = its own down level + the blurrier level below (radius: how much of the wide glow)
      this.mUp.uniforms.radius.value = p.bloomRadius;
      for (let i = this.ups.length - 1; i >= 0; i--) {
        const src = i === this.ups.length - 1 ? this.mips[i + 1] : this.ups[i + 1];
        this.mUp.uniforms.tSrc.value = src.texture; this.mUp.uniforms.tFine.value = this.mips[i].texture; this.mUp.uniforms.texel.value.set(0.5 / src.width, 0.5 / src.height);
        this._pass(this.mUp, this.ups[i]);
      }
    }
    const u = this.u, depth = !!this.target.depthTexture;
    const full = !(this.fx < 2);   // the perf meter drops these first on a slow device
    const aperture = depth && full ? Math.max(0, lens?.aperture || 0) : 0;
    if (aperture > 0) {   // the lens blur, at half resolution
      const du = this.mDof.uniforms, b = this.blurs[0];
      du.tScene.value = this.target.texture; du.tDepth.value = this.target.depthTexture; du.projInv.value.copy(camera.projectionMatrixInverse);
      du.aperture.value = aperture; du.focusDist.value = Math.max(0.001, lens?.focus || 10); du.aspect.value = this.target.width / this.target.height; du.pxY.value = 1 / b.height;
      this._pass(this.mDof, b);
    }
    const occ = depth && full ? Math.max(0, p.occlusion || 0) * Math.max(0, props.occlusion ?? 1) : 0;
    if (occ > 0) {
      this.ao ||= new THREE.WebGLRenderTarget(Math.max(1, this.size.x >> 1), Math.max(1, this.size.y >> 1), { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
      const a = this.mAo.uniforms; a.tDepth.value = this.target.depthTexture; a.projInv.value.copy(camera.projectionMatrixInverse); a.radius.value = p.occlusionSize || 0.6;
      a.scale.value = camera.projectionMatrix.elements[5] * 0.5; a.aspect.value = this.target.width / this.target.height; a.px.value.set(1 / this.ao.width, 1 / this.ao.height); this._pass(this.mAo, this.ao);
      u.tAO.value = this.ao.texture; u.occlusionColor.value.set(p.occlusionColor || '#0a1012').convertLinearToSRGB();
    }
    u.occlusion.value = occ;
    let ray = depth && full ? Math.max(0, p.rays || 0) * Math.max(0, props.rays ?? 1) : 0;
    const keep = []; if (ray > 0) keep.push('rays', 'useDepth'); if (motion && depth && full && p.motionBlur > 0) keep.push('mblur', 'useDepth');
    if (ray > 0) {
      const s = (this._sun ||= new THREE.Vector4()).set(...(look?.sun ? [look.sun.x, look.sun.y, look.sun.z] : p.raysDir || [0, 0, -1]), 0).applyMatrix4(camera.matrixWorldInverse), f = -s.z / Math.max(1e-6, Math.hypot(s.x, s.y, s.z)), P = camera.projectionMatrix.elements;
      const x = f > 0.05 ? 0.5 + 0.5 * (P[0] * s.x / -s.z - P[8]) : 9, y = f > 0.05 ? 0.5 + 0.5 * (P[5] * s.y / -s.z - P[9]) : 9, out = Math.max(Math.abs(x - 0.5), Math.abs(y - 0.5)) - 0.5;
      ray *= Math.max(0, 1 - Math.max(0, out) / 0.45);   // they fade as the sun leaves the picture
      if (ray > 0 || this.dry) {
        this.beams ||= new THREE.WebGLRenderTarget(Math.max(1, this.size.x >> 2), Math.max(1, this.size.y >> 2), { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
        const b = this.mRays.uniforms; b.tDepth.value = this.target.depthTexture; b.sun.value.set(x, y); b.aspect.value = this.target.width / this.target.height; b.len.value = p.raysLength ?? 0.7; b.spread.value = p.raysSpread || 0.5; b.streaks.value = p.raysStreaks ?? 0.5; b.time.value = this.time || 0;
        this._pass(this.mRays, this.beams); u.tRays.value = this.beams.texture; u.raysDepth.value = p.raysDepth || 8; u.raysColor.value.set(p.raysColor || '#ffd9a0').convertLinearToSRGB();
      }
    }
    u.rays.value = ray;
    // motion blur: only for the camera's own movement within a shot (a cut or a jump does not smear)
    let mb = 0;
    if (motion && depth && full && p.motionBlur > 0 && this.prevCam) {
      const jump = this.prevCam.pos.distanceTo(camera.position) > 6 || this.prevCam.q.angleTo(camera.quaternion) > 0.6 || Math.abs(this.prevCam.fov - camera.fov) > 8;
      if (!jump) mb = p.motionBlur * Math.min(2, Math.max(0.25, (1 / 60) / Math.max(1e-3, this.dt)));
      if (mb > 0 && this.motionFrame && this.prevFrame === this.motionFrame) {   // last frame's camera, put back where its frame is now
        const w = this._mfW || (this._mfW = new THREE.Matrix4()); w.copy(this.motionFrame.matrixWorld).multiply(this.prevLocal).invert();
        this.prevVP.multiplyMatrices(this.prevCam.proj || camera.projectionMatrix, w);
      }
    }
    u.carried.value = 0;
    if (mb > 0 && this.carrier && this.prevCarrier === this.carrier.object) {
      const w = this._mfW || (this._mfW = new THREE.Matrix4()); w.copy(this.carrier.object.matrixWorld).multiply(this.prevBeside).invert();
      u.prevNear.value.multiplyMatrices(this.prevCam.proj || camera.projectionMatrix, w); u.carried.value = this.carrier.near;
    }
    u.tScene.value = this.target.texture; u.tBloom.value = this.ups[0].texture;
    u.tDepth.value = depth ? this.target.depthTexture : null; const ol = depth ? Math.max(0, p.outline || 0) : 0; u.outline.value = ol; u.outlineDepth.value = p.outlineDepth || 0.06; u.outlineTint.value = p.outlineTint || 0; u.outlineAlpha.value = (p.outlineAlpha ?? 1) * (props.lines ?? 1); u.outlineColor.value.set(p.outlineColor || '#16121a');
    const vk = depth ? Math.max(0, props.void || 0) : 0; u.voidK.value = vk; u.voidDepth.value = props.voidAt > 0 ? props.voidAt : (p.voidDepth || 3); u.voidColor.value.set(p.voidColor || '#ffffff').convertLinearToSRGB();
    u.solar.value = Math.max(0, props.solar || 0); u.negative.value = Math.max(0, props.negative || 0); u.wash.value = Math.max(0, props.wash || 0); u.washColor.value.set(p.washColor || '#ffb428').convertLinearToSRGB();
    u.flash.value = Math.max(0, props.flash || 0); u.flashAt.value.set(props.flashX ?? 0.5, props.flashY ?? 0.5); u.flashColor.value.set(p.flashColor || '#ff3b2c').convertLinearToSRGB();
    const ek = depth ? Math.max(0, props.edge || 0) : 0; u.edgeK.value = ek;
    if (ek > 0) { const w = (p.edgeWidth || 26) / 720, l = Math.hypot(props.edgeX, props.edgeY) || 1; u.edgeAt.value = props.edgeAt > 0 ? props.edgeAt : u.voidDepth.value; u.edgeDir.value.set(props.edgeX / l * w * this.target.height / this.target.width, props.edgeY / l * w); u.edgeColor.value.setHSL(((props.edgeHue % 1) + 1) % 1, 0.9, 0.66, THREE.LinearSRGBColorSpace); }
    const sh = depth ? Math.max(0, (p.sunHaze || 0) * (props.sunHaze ?? 1)) : 0; u.sunHaze.value = sh; u.sunHazeDepth.value = p.sunHazeDepth || 300; u.sunHazeSpread.value = p.sunHazeSpread || 6; u.sunHazeHeight.value = p.sunHazeHeight || 0;
    u.sunHazeColor.value.set(p.sunHazeColor || '#ffe2b0').convertLinearToSRGB(); u.sunHazeDir.value.set(...(p.sunHazeDir || [0, 0, -1])).normalize();
    u.useDepth.value = depth && (aperture > 0 || mb > 0 || ol > 0 || vk > 0 || ek > 0 || sh > 0 || occ > 0 || ray > 0) ? 1 : 0;
    u.tBlur.value = this.blurs[0]?.texture || null; u.aperture.value = aperture; u.focusDist.value = Math.max(0.001, lens?.focus || 10);
    u.mblur.value = mb; u.projInv.value.copy(camera.projectionMatrixInverse); u.viewInv.value.copy(camera.matrixWorld); u.prevVP.value.copy(this.prevVP);
    u.grain.value = p.grain || 0; u.vignette.value = p.vignette || 0; u.halation.value = p.halation || 0; u.weave.value = p.weave || 0; u.gate.value = p.gate || 0; u.leak.value = props.leak || 0; u.letterbox.value = p.letterbox || 0; { const want = this.interactive ? Math.max(0, Math.min(1, p.playBars ?? 1)) : 1, d = this.dt || 1 / 60;   // the bars open while the player has control
      this.barK = this.barK == null || d > 0.25 ? want : this.barK + (want - this.barK) * Math.min(1, d * 3); u.bars.value = this.barK; } u.grainSize.value = p.grainSize || 1; u.grainColor.value = p.grainColor || 0; u.diffusion.value = full ? p.diffusion || 0 : 0; u.softEdges.value = full ? p.softEdges || 0 : 0; u.texel.value.set(1 / this.target.width, 1 / this.target.height);
    u.bloom.value = strength; u.useBloom.value = doBloom ? 1 : 0; u.aberration.value = props.aberration ?? 0;
    u.flow.value = out ? 0 : Math.max(0, this.flow || 0); u.fisheye.value = out ? 0 : Math.max(0, this.fisheye || 0); u.mirror.value = !out && this.mirror > 0.5 ? 1 : 0;
    { const i = this.ink, on = !out && i?.k > 0; u.ink.value = on ? i.k : 0; if (on) { u.inkAt.value.set(i.x, i.y); u.inkDark.value.set(i.dark).convertLinearToSRGB(); u.inkLight.value.set(i.light).convertLinearToSRGB(); } } u.time.value = this.time || 0;
    const dk = !out && this.double?.k > 0 && this.dbl ? this.double.k : 0;
    u.dblK.value = dk; u.dblMode.value = { screen: 0, inside: 1, mix: 2 }[this.double?.mode] ?? 0; u.tDouble.value = dk > 0 ? this.dbl.texture : null;
    u.trType.value = tr ? TRANSITION_TYPES[tr.type] || 1 : 0;
    u.tPrev.value = out === this.prev ? this.blurs[0].texture : this.prev.texture;   // never read the target being drawn (a feedback loop draws nothing)
    if (tr) {
      u.tPrev.value = this.prev.texture; u.prevGraded.value = this.prevGraded ? 1 : 0; u.trK.value = tr.k; u.trZoom.value = tr.type === 'warp' ? (tr.amount ?? 1) : (tr.zoom ?? 3);
      const d = WHIP_DIRS[tr.dir] || WHIP_DIRS.left; u.trDir.value.set(d[0], d[1]); u.trEdge.value.set(tr.edge || '#ff7a20').convertLinearToSRGB(); u.trRect.value.set(...(tr.at || [0.5, 0.5]), ...(tr.size || [0.3, 0.2]));
    }
    u.saturation.value = p.saturation * Math.max(0, props.chroma ?? 1); u.contrast.value = p.contrast;
    // the picked colours as they look (display values; three would otherwise turn them linear)
    u.shadows.value.set(p.shadows).convertLinearToSRGB(); u.highlights.value.set(p.highlights).convertLinearToSRGB();
    u.lift.value.set(p.lift || '#000000').convertLinearToSRGB(); u.gamma.value = p.gamma || 1; u.temperature.value = p.temperature || 0;
    if (out) u.vignette.value = 0, u.grain.value = 0, u.gate.value = 0, u.leak.value = 0, u.weave.value = 0;   // the old frame of a transition: the new frame adds them once
    this._pass(this._trim(out, keep), out);
  }
}
