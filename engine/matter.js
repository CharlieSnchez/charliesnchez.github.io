// Ludo — what hard things are made of: worn stone and concrete, wet floors, and metal that mirrors its place.
import * as THREE from 'three';

/**
 * Adds to a MeshStandardMaterial, without textures (it keeps whatever the material already did):
 *   wear 0..1   stains, rain streaks down its sides, pores and a slight unevenness in the light
 *   wet 0..1    puddles on what faces up: darker, and mirroring the place at low angles
 *   shine 0..2  it mirrors the place: the scene's own fog (the horizon) and ambient light (sky / ground), so it always matches
 *   grain       size of the stains (m; default 1)
 */
export function matter(mat, { wear = 0, wet = 0, shine = 0, grain = 1 } = {}) {
  if (!(wear > 0 || wet > 0 || shine > 0)) return mat;
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat), u = { mtK: { value: new THREE.Vector4(wear, wet, shine, 1 / Math.max(0.01, grain)) } };
  mat.userData.matter = u.mtK;   // live: x wear · y wet · z shine
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r); Object.assign(sh.uniforms, u);
    if (wear > 0 || wet > 0) sh.vertexShader = 'varying vec3 vMt, vMtN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
{ mat4 mt = modelMatrix; vec3 at = vec3(0.);
#ifdef USE_INSTANCING
  mt = modelMatrix * instanceMatrix; at = instanceMatrix[3].xyz;
#endif
  vMt = position * vec3(length(mt[0].xyz), length(mt[1].xyz), length(mt[2].xyz)) + at; vMtN = normal; }`);
    let f = `uniform vec4 mtK;
float mtH(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float mtN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(mtH(i), mtH(i + vec3(1,0,0)), f.x), mix(mtH(i + vec3(0,1,0)), mtH(i + vec3(1,1,0)), f.x), f.y), mix(mix(mtH(i + vec3(0,0,1)), mtH(i + vec3(1,0,1)), f.x), mix(mtH(i + vec3(0,1,1)), mtH(i + vec3(1,1,1)), f.x), f.y), f.z); }
` + sh.fragmentShader;
    if (wear > 0 || wet > 0) f = 'varying vec3 vMt, vMtN;\n' + f;
    if (wear > 0) f = f.replace('#include <color_fragment>', `#include <color_fragment>
      float mtHgt = 0., mtA = .5; { vec3 q = vMt * mtK.w; float px = max(max(fwidth(q.x), fwidth(q.y)), fwidth(q.z)), near = 1. - smoothstep(.03, .14, px), side = 1. - smoothstep(.5, .9, abs(normalize(vMtN).y));
        mtA = mtN(q * .8) * .5 + mtN(mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6) * q * 2.3 + 9.) * .32 + mtN(mat3(.6, 0., .8, .48, .8, -.36, -.64, .6, .48) * q * 5.7) * .18; float st = mtN(vec3((q.x + q.z) * 3.4, q.y * .22, 3.)) * mtN(vec3((q.x - q.z) * 1.1 + 40., q.y * .5, 7.)), po = near > 0. ? mtN(mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6) * q * 15. + 3.) : .5;
        float d = .5 * smoothstep(.42, .72, mtA) + .5 * smoothstep(.22, .6, st) * side + .35 * near * smoothstep(.58, .78, po) - .16 * smoothstep(.55, .3, mtA);
        diffuseColor.rgb *= clamp(1. - mtK.x * d, .12, 1.25); mtHgt = ((mtA - .5) * .05 + near * (po - .5) * .008) / mtK.w; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + mtK.x * (mtA - .5) * .5, .05, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), r1 = cross(b, normal), r2 = cross(normal, a); float det = dot(a, r1); normal = normalize(abs(det) * normal - sign(det) * mtK.x * (dFdx(mtHgt) * r1 + dFdy(mtHgt) * r2)); }`);
    if (wet > 0 || shine > 0) f = f.replace('#include <opaque_fragment>', `
      { vec3 hz = vec3(.08);
#ifdef USE_FOG
        hz = fogColor;
#endif
        vec3 up = hz * .5, dn = hz * .2;
#if NUM_HEMI_LIGHTS > 0
        up = hemisphereLights[0].skyColor * .3; dn = hemisphereLights[0].groundColor * .12;
#endif
        vec3 V = normalize(vViewPosition), wN = inverseTransformDirection(normal, viewMatrix); float nv = max(dot(normal, V), 0.);
        ${wet > 0 ? `float flat1 = smoothstep(.7, .97, wN.y), pd = flat1 * smoothstep(.44, .7, mtN(vMt * vec3(.7, .7, .16)) * .62 + mtN(vMt * vec3(2.6, 2.6, .6) + 5.) * .38) * mtK.y; wN = normalize(mix(wN, vec3(0., 1., 0.), pd * .8)); outgoingLight *= 1. - .55 * pd;` : 'float pd = 0.;'}
        vec3 R = reflect(-inverseTransformDirection(V, viewMatrix), wN), pl = R.y > 0. ? mix(hz * 1.2, up, smoothstep(0., .8, R.y)) : mix(hz * .5, dn, pow(-R.y, .35));
        float fr = pow(1. - nv, 4.), k = mtK.z * mix(.06 + .94 * fr, 1., metalnessFactor * .6) * (1. - .75 * roughnessFactor) * (1. - pd) + pd * (.04 + .75 * pow(1. - nv, 4.));
        outgoingLight += pl * mix(vec3(1.), diffuseColor.rgb * 1.6, metalnessFactor * (1. - pd)) * k; }
#include <opaque_fragment>`);
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => (key ? key() : '') + `|matter${+(wear > 0)}${+(wet > 0)}${+(shine > 0)}`;
  return mat;
}
