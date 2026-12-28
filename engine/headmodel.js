// Ludo — "headModel": a modelled head worn by an avatar in place of its own (creatures, masks, sculpted faces), or standing on its own.
// The .glb's meshes: `skin` takes the finish below (its vertex colours shade it, or paint it with a white colour), `knit` is wool
// (hats), `matte` is dull (brows, hair, a beard), `eye` / `eyeL` / `eyeR` turn with lookX / lookY, anything else keeps its own vertex colours (teeth, brows, tongue).
// Its blend shapes are driven by the props of the same name; with `mimic`, by the avatar's own expressions too.

import * as THREE from 'three';
import { knitted } from './grab.js';
import { muscles, mimic } from './muscles.js';

const SHAPES = ['open', 'smile', 'grit', 'angry', 'brows', 'wide', 'blink', 'pop', 'tongue', 'wag'];

// living skin: light seeps past the edge of the shadow and comes out red, and the skin's down catches the light at grazing angles
function skinMaterial(color, soft, fill) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.52 }); m.userData.noToon = true;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSkin = { value: soft }; sh.uniforms.uFill = fill;
    sh.fragmentShader = 'uniform float uSkin, uFill;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `{
      vec3 al = max(diffuseColor.rgb, vec3(.02)), lc = max(outgoingLight, vec3(0.)) / al; float k = dot(lc, vec3(.3, .59, .11)), e = k / (k + .35);
      float seep = smoothstep(.12, .42, e) * (1. - smoothstep(.42, .78, e)), fr = pow(clamp(1. - abs(dot(normal, normalize(vViewPosition))), .0001, 1.), 3.);
      outgoingLight *= mix(vec3(1.), vec3(1.16, .93, .86), seep * uSkin); outgoingLight += al * vec3(1., .82, .74) * k * fr * .35 * uSkin;
      outgoingLight += al * vec3(1., .9, .8) * uFill * (.35 + .65 * max(dot(normal, normalize(vec3(-.35, .5, .8))), 0.)); }
      #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'skin'; return m;
}
// wool: the stitches run round the head and up to the crown
function yarn(geo) {
  if (geo.attributes.yarn) return; const a = geo.attributes.position, y = new Float32Array(a.count * 2), k = a.normalized ? 2.6 : 1;
  for (let i = 0; i < a.count; i++) { const X = a.getX(i) * k, Y = a.getY(i) * k, Z = a.getZ(i) * k; y[i * 2] = Math.atan2(X, Z); y[i * 2 + 1] = Math.atan2(Y - 0.2, Math.hypot(X, Z)) * (Y > 0.2 ? 1 : 0) + (Y > 0.2 ? 0 : Y - 0.2); }
  geo.setAttribute('yarn', new THREE.BufferAttribute(y, 2));
}

export function headModelPrefab(P, { glassMaterial } = {}) {
  return {
    label: 'Modelled head (replaces an avatar’s)', category: 'Characters',
    params: { on: P.entity('', 'avatar'), model: P.model(''), position: P.vec3([0, 0.095, 0]), turn: P.num(0, -360, 360, 1), size: P.num(0.105, 0.01, 5, 0.001),
      finish: P.select('glass', ['glass', 'chrome', 'matte', 'skin']), color: P.color('#7fc4c9'), spiritColor: P.color('#3f9cff'), gloss: P.num(0.84, 0, 1, 0.01),
      soft: P.num(1, 0, 2, 0.05), knit: P.num(1, 0, 2, 0.05), knitColor: P.color('#e2b423'), stitches: P.num(11, 2, 40, 1), mimic: P.bool(false), jaw: P.num(1, 0, 1.5, 0.05) },
    // on: the avatar that wears it (it follows its head bone; hide the avatar's own with its look: "Face=hide, Eye=hide, HairBack=hide") · empty: it stands at position (m, in the scene)
    // position: the skull's middle from that bone (m; +z = towards the face) · turn: degrees, if the model looks the other way · size: metres per unit of the model
    // finish / color: the skin (glass: the same gel as the avatar's finish, and it lights up with the avatar's spirit · skin: living skin, soft = how much light seeps through it) · gloss: how shiny the eye, the teeth and the tongue are
    // fill (prop): a soft light only this face gets, from the front (skin finish; 0 = none): a dark cabin's close-up, without another lamp in the scene
    // knit, knitColor, stitches: the wool of a `knit` mesh (relief, colour, rows per skull radius) · mimic: the avatar's expressions (aa, shout, angry, blink …) move this face · jaw: how far mimic opens the mouth
    props: { lookX: 0, lookY: 0, open: 0, smile: 0, tongue: 0, wag: 0, grit: 0, angry: 0, brows: 0, wide: 0, blink: 0, pop: 0, fill: 0, nod: 0, yaw: 0, tilt: 0 },
    // lookX/Y: where the eyes look (turns) · grit: bared teeth · brows: raised · wide: eyes wide open · pop: the eyes bulge out of their sockets (a cartoon scream) · nod / yaw / tilt: turn the head (turns) · the rest: blend shapes (0 = as modelled; may be negative)
    create({ scene, entities, model, id }, p) {
      const root = new THREE.Group(), face = new THREE.Group(); root.name = id; root.add(face); scene.add(root);
      const src = p.model && model?.(p.model)?.scene, parts = [], eyes = [], R = Math.PI / 180, muscle = muscles(), fill = { value: 0 }; let spirit = null, body = null, glow = null;
      if (src) {
        face.add(src);
        const skin = p.finish === 'glass' && glassMaterial ? glassMaterial(p.color, p.spiritColor, 2.6 * p.size) : p.finish === 'skin' ? skinMaterial(p.color, p.soft, fill) : new THREE.MeshStandardMaterial({ color: p.color, metalness: p.finish === 'chrome' ? 1 : 0, roughness: p.finish === 'chrome' ? 0.12 : 0.8 });
        const paint = new THREE.MeshStandardMaterial({ roughness: 1 - p.gloss }); paint.userData.noToon = true; skin.vertexColors = paint.vertexColors = true; spirit = skin.userData.spirit;
        const ball = paint.clone(); ball.userData = { noToon: true }; glow = ball;
        let flat = null; const matte = () => { if (!flat) { flat = paint.clone(); flat.roughness = 0.85; flat.userData.noToon = true; } return flat; };
        let wool = null; const knit = (o) => { if (!wool) { wool = new THREE.MeshStandardMaterial({ color: p.knitColor, roughness: 1, vertexColors: true }); wool.userData.noToon = true; if (p.knit > 0) knitted(wool, p.knit, p.stitches); } yarn(o.geometry); return wool; };
        src.traverse((o) => { if (!o.isMesh) return; o.material = o.name === 'skin' ? skin : o.name === 'knit' ? knit(o) : o.name === 'matte' ? matte() : /^eye/.test(o.name) ? ball : paint; o.castShadow = o.name === 'skin' || o.name === 'knit'; o.receiveShadow = o.name === 'skin' && p.finish === 'skin'; o.frustumCulled = false; if (/^eye/.test(o.name)) eyes.push(o); if (o.morphTargetDictionary) parts.push(o); });
      }
      face.rotation.order = 'YXZ'; face.rotation.y = p.turn * R; face.scale.setScalar(p.size); if (p.on) face.position.set(...p.position).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.turn * R); else root.position.set(...p.position);
      const q = new THREE.Quaternion(), s = new THREE.Vector3(), T = Math.PI * 2;
      return { object: root, reset() { muscle.reset(); }, update(props, dt) {
        const who = p.on ? entities.get(p.on) : null, bone = who?.inst?.part?.('head'); root.visible = (!!bone || !p.on) && !!src && (props.visible ?? 1) > 0.5; if (!root.visible) { muscle.reset(); return; }
        if (bone) {
          for (let o = bone; o && !body; o = o.parent) if (o.userData.spirit) body = o.userData.spirit;
          for (let o = bone; o; o = o.parent) if (!o.visible) { root.visible = false; muscle.reset(); return; }   // the avatar is away: so is its head
          bone.updateWorldMatrix(true, false); bone.matrixWorld.decompose(root.position, q, s); root.quaternion.copy(q); root.scale.copy(s);
        }
        if (who && bone) who.inst.faceless = true;
        if (glow) { const k = Math.max(0, who?.props.eyeGlow || 0); glow.emissive.set(who?.params?.eyeGlowColor || '#ffffff').multiplyScalar(k); }
        face.rotation.set(-(props.nod || 0) * T, p.turn * R + (props.yaw || 0) * T, (props.tilt || 0) * T);
        for (const e of eyes) { e.rotation.set(-props.lookY * T, props.lookX * T, 0); if (e.userData.r0 === undefined) e.userData.r0 = e.scale.x; e.scale.setScalar(e.userData.r0 * (1 + 0.5 * (muscle.last('pop') || 0))); }
        fill.value = Math.max(0, props.fill || 0);
        const own = p.mimic && who ? mimic({ ...who.props, blink: Math.max(who.props.blink || 0, who.inst.lids || 0) }, p.jaw) : null, at = {};
        for (const k of SHAPES) at[k] = p.mimic ? muscle.ease(k, (props[k] || 0) + (own?.[k] || 0), dt) : props[k] || 0;
        for (const o of parts) for (const [k, i] of Object.entries(o.morphTargetDictionary)) o.morphTargetInfluences[i] = at[k] || 0;
        if (spirit && body) { spirit.uSpirit.value = body.uSpirit.value; spirit.uSpiritT.value = body.uSpiritT.value; }
      } };
    },
  };
}
