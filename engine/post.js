// Beast Runtime — Post-processing ("look"): bloom, colour grade, chromatic aberration.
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
const COMPOSITE = /* glsl */`uniform sampler2D tScene, tBloom, tPrev; uniform float bloom, aberration, saturation, contrast, useBloom;
  uniform float trType, trK, trZoom; uniform vec2 trDir; uniform vec3 trEdge;
  uniform float flow, time;
  uniform vec3 shadows, highlights; varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
  vec3 smear(sampler2D t, vec2 uv, vec2 d) { vec3 s = vec3(0.0); for (int i = 0; i < 8; i++) s += texture2D(t, clamp(uv + d * (float(i) / 7.0 - 0.5), 0.0, 1.0)).rgb; return s / 8.0; }
  void main() {
    vec2 uv = vUv;
    if (flow > 0.0) {   // frame.warp: the picture flows like liquid (a slow drifting field, stronger towards the edges)
      vec2 q = vUv * vec2(2.2, 1.6) + vec2(time * 0.21, -time * 0.17);
      vec2 w = vec2(noise(q), noise(q + vec2(4.3, 1.7))) - 0.5;
      w += (vec2(noise(q * 2.7 + 8.0), noise(q * 2.7 + 2.0)) - 0.5) * 0.5;
      uv = clamp(vUv + w * flow * (0.05 + 0.07 * length(vUv - 0.5)), 0.0, 1.0);
    }
    vec3 c = texture2D(tScene, uv).rgb;
    float ab = aberration + flow * 1.5;
    if (ab > 0.0) { vec2 d = (uv - 0.5) * ab * 0.012; c.r = texture2D(tScene, uv - d).r; c.b = texture2D(tScene, uv + d).b; }
    if (useBloom > 0.5) c = 1.0 - (1.0 - c) * (1.0 - min(texture2D(tBloom, uv).rgb * bloom, 1.0));
    if (trType > 0.5) {
      float k = trK;
      if (trType < 1.5) c = mix(texture2D(tPrev, vUv).rgb, c, k);
      else if (trType < 2.5) c = mix(texture2D(tPrev, 0.5 + (vUv - 0.5) / (1.0 + (trZoom - 1.0) * k)).rgb, c, k);
      else if (trType < 3.5) { float th = 1.0 - k * 1.35; c = mix(texture2D(tPrev, vUv).rgb, c, smoothstep(th, th + 0.18, lum(c))); }
      else if (trType < 4.5) {
        float blur = sin(k * 3.14159) * 0.22;   // the smear peaks mid-whip
        vec3 a = smear(tPrev, vUv - trDir * k * 0.6, trDir * blur), b = smear(tScene, vUv + trDir * (1.0 - k) * 0.6, trDir * blur);
        c = mix(a, b, smoothstep(0.35, 0.65, k));
      } else if (trType > 5.5) {
        // warp: both frames flow through one smooth displacement field (strongest mid-way) and the new one
        // takes over in soft patches, so shapes bend into each other instead of crossfading
        float a = sin(k * 3.14159) * trZoom;
        vec2 q = vUv * vec2(2.6, 1.9);
        vec2 w = vec2(noise(q + vec2(k * 1.3, 0.0)), noise(q + vec2(5.2, -k * 1.1))) - 0.5;
        w += (vec2(noise(q * 2.9 + 9.1), noise(q * 2.9 + 3.7)) - 0.5) * 0.45;
        vec2 d = w * 0.11 * a;
        vec3 o = texture2D(tPrev, clamp(uv + d * (0.5 + k), 0.0, 1.0)).rgb;
        vec2 un = clamp(uv - d * (1.5 - k), 0.0, 1.0);
        vec3 nw = texture2D(tScene, un).rgb;
        if (useBloom > 0.5) nw = 1.0 - (1.0 - nw) * (1.0 - min(texture2D(tBloom, un).rgb * bloom, 1.0));
        float m = clamp(k * 1.7 - 0.35 + (noise(vUv * vec2(4.0, 3.0) + 2.0) - 0.5) * 0.8, 0.0, 1.0);
        c = mix(o, nw, smoothstep(0.0, 1.0, m));
      } else {
        float n = noise(vUv * vec2(7.0, 4.5)) * 0.7 + noise(vUv * vec2(23.0, 15.0)) * 0.3, th = k * 1.25 - 0.12;
        float m = smoothstep(th - 0.02, th + 0.02, n);   // 1 = still the old frame
        float edge = 1.0 - smoothstep(0.0, 0.07, abs(n - th));
        c = mix(c, texture2D(tPrev, vUv).rgb, m) + trEdge * edge * (1.0 - k * 0.5) * 1.6;
      }
    }
    float l = lum(c);
    c = mix(vec3(l), c, saturation);
    c = (c - 0.5) * contrast + 0.5;
    c *= mix(shadows, highlights, smoothstep(0.0, 1.0, l));
    gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
  }`;

export const TRANSITION_TYPES = { dissolve: 1, zoom: 2, luma: 3, whip: 4, burn: 5, warp: 6 };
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
      tScene: { value: null }, tBloom: { value: null }, bloom: { value: 0 }, useBloom: { value: 0 }, aberration: { value: 0 }, flow: { value: 0 }, time: { value: 0 },
      tPrev: { value: null }, trType: { value: 0 }, trK: { value: 0 }, trZoom: { value: 3 }, trDir: { value: new THREE.Vector2(1, 0) }, trEdge: { value: new THREE.Color() },
      saturation: { value: 1 }, contrast: { value: 1 }, shadows: { value: new THREE.Color(1, 1, 1) }, highlights: { value: new THREE.Color(1, 1, 1) },
    };
    this.mComp = mat(COMPOSITE, this.u);
    this.size = new THREE.Vector2(); this.target = null; this.prev = null; this.mips = []; this.ups = [];
    this.flow = 0; this.time = 0;   // frame.warp amount and the song time it drifts with (player sets them each frame)
    this.trans = null;   // { type, k (0..1), zoom, dir, edge }: the shot transition in progress (player sets it each frame)
    this.neutral = { p: { bloomStrength: 0, bloomThreshold: 1, bloomRadius: 0, saturation: 1, contrast: 1, shadows: '#ffffff', highlights: '#ffffff' }, props: {} };
  }

  _ensure(w, h) {
    if (this.target && this.target.width === w && this.target.height === h) return;
    [this.target, this.prev, ...this.mips, ...this.ups].forEach((m) => m?.dispose());
    const o = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.target = new THREE.WebGLRenderTarget(w, h, { samples: 4, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.target.isXRRenderTarget = true; this.target.texture.colorSpace = THREE.SRGBColorSpace; this.target.texture.internalFormat = 'RGBA8';
    this.prev = new THREE.WebGLRenderTarget(w, h, o); this.prev.texture.internalFormat = 'RGBA8'; this.r.initRenderTarget(this.prev);   // the outgoing shot's last frame
    this.mips = []; let mw = w >> 1, mh = h >> 1;
    for (let i = 0; i < 4; i++) { mw = Math.max(1, mw >> 1); mh = Math.max(1, mh >> 1); this.mips.push(new THREE.WebGLRenderTarget(mw, mh, o)); }
    this.ups = this.mips.slice(0, -1).map((m) => new THREE.WebGLRenderTarget(m.width, m.height, o));   // up chain: ups[i] = mips[i] + blur(ups[i+1])
  }

  /** Keep the frame just drawn as the outgoing shot of a transition (call right after render()). */
  grab() {
    if (!this.target) return; const gl = this.gl, r = this.r, w = this.target.width, h = this.target.height;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, r.properties.get(this.target).__webglFramebuffer);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, r.properties.get(this.prev).__webglFramebuffer);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    r.resetState();
  }

  /** Draw the outgoing shot straight into the transition's old frame (a "live" transition keeps it moving). */
  renderPrev(scene, camera) {
    const r = this.r; r.getDrawingBufferSize(this.size); this._ensure(this.size.x, this.size.y);
    r.setRenderTarget(this.target); r.render(scene, camera); this.grab();
  }

  _pass(material, target) { this.quad.material = material; this.r.setRenderTarget(target); this.r.render(this.qScene, this.qCam); }

  /** True when a look changes nothing (then the frame is left as drawn). */
  static idle(p, props) {
    return !(p.bloomStrength * (props.bloom ?? 1) > 0.001) && !(props.aberration > 0) && p.saturation === 1 && p.contrast === 1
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
    if (!tr && !(this.flow > 0) && (!look || PostFX.idle(look.p, look.props))) {   // as drawn: copy it to the canvas
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, r.properties.get(this.target).__webglFramebuffer);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      gl.blitFramebuffer(0, 0, this.size.x, this.size.y, 0, 0, this.size.x, this.size.y, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      r.resetState(); r.setRenderTarget(null); return;
    }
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
    const u = this.u;
    u.tScene.value = this.target.texture; u.tBloom.value = this.ups[0].texture;
    u.bloom.value = strength; u.useBloom.value = doBloom ? 1 : 0; u.aberration.value = props.aberration ?? 0;
    u.flow.value = Math.max(0, this.flow || 0); u.time.value = this.time || 0;
    u.trType.value = tr ? TRANSITION_TYPES[tr.type] || 1 : 0;
    if (tr) {
      u.tPrev.value = this.prev.texture; u.trK.value = tr.k; u.trZoom.value = tr.type === 'warp' ? (tr.amount ?? 1) : (tr.zoom ?? 3);
      const d = WHIP_DIRS[tr.dir] || WHIP_DIRS.left; u.trDir.value.set(d[0], d[1]); u.trEdge.value.set(tr.edge || '#ff7a20').convertLinearToSRGB();
    }
    u.saturation.value = p.saturation; u.contrast.value = p.contrast;
    // the picked colours as they look (display values; three would otherwise turn them linear)
    u.shadows.value.set(p.shadows).convertLinearToSRGB(); u.highlights.value.set(p.highlights).convertLinearToSRGB();
    this._pass(this.mComp, null);
  }
}
