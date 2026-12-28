// Ludo — "headModel": a modelled head worn by an avatar in place of its own (creatures, masks, cartoon faces).
// The .glb's meshes: `skin` takes the finish below (its vertex colours only shade it), `eye` turns with lookX / lookY,
// anything else keeps its own vertex colours. Its blend shapes are driven by the props of the same name.

import * as THREE from 'three';

export function headModelPrefab(P, { glassMaterial } = {}) {
  return {
    label: 'Modelled head (replaces an avatar’s)', category: 'Characters',
    params: { on: P.entity('', 'avatar'), model: P.model(''), position: P.vec3([0, 0.095, 0]), turn: P.num(0, -360, 360, 1), size: P.num(0.105, 0.01, 5, 0.001),
      finish: P.select('glass', ['glass', 'chrome', 'matte']), color: P.color('#7fc4c9'), spiritColor: P.color('#3f9cff'), gloss: P.num(0.84, 0, 1, 0.01) },
    // on: the avatar that wears it (it follows its head bone; hide the avatar's own with its look: "Face=hide, Eye=hide, HairBack=hide")
    // position: the skull's middle from that bone (m; +z = towards the face) · turn: degrees, if the model looks the other way · size: metres per unit of the model
    // finish / color: the skin (glass: the same gel as the avatar's finish, and it lights up with the avatar's spirit) · gloss: how shiny the eye, the teeth and the tongue are
    props: { lookX: 0, lookY: 0, open: 0, smile: 0, tongue: 0, wag: 0 },   // lookX/Y: where the eye looks (turns) · the rest: blend shapes (0 = as modelled; may be negative)
    create({ scene, entities, model, id }, p) {
      const root = new THREE.Group(), face = new THREE.Group(); root.name = id; root.add(face); scene.add(root);
      const src = p.model && model?.(p.model)?.scene, parts = [], R = Math.PI / 180; let eye = null, spirit = null, body = null;
      if (src) {
        face.add(src);
        const skin = p.finish === 'glass' && glassMaterial ? glassMaterial(p.color, p.spiritColor, 2.6 * p.size) : new THREE.MeshStandardMaterial({ color: p.color, metalness: p.finish === 'chrome' ? 1 : 0, roughness: p.finish === 'chrome' ? 0.12 : 0.8 });
        const paint = new THREE.MeshStandardMaterial({ roughness: 1 - p.gloss }); paint.userData.noToon = true; skin.vertexColors = paint.vertexColors = true; spirit = skin.userData.spirit;
        src.traverse((o) => { if (!o.isMesh) return; o.material = o.name === 'skin' ? skin : paint; o.castShadow = o.name === 'skin'; o.frustumCulled = false; if (o.name === 'eye') eye = o; if (o.morphTargetDictionary) parts.push(o); });
      }
      face.rotation.y = p.turn * R; face.scale.setScalar(p.size); face.position.set(...p.position).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.turn * R);
      const q = new THREE.Quaternion(), s = new THREE.Vector3(), T = Math.PI * 2;
      return { object: root, update(props) {
        const bone = entities.get(p.on)?.inst?.part?.('head'); root.visible = !!bone && !!src && (props.visible ?? 1) > 0.5; if (!root.visible) return;
        for (let o = bone; o && !body; o = o.parent) if (o.userData.spirit) body = o.userData.spirit;
        for (let o = bone; o; o = o.parent) if (!o.visible) { root.visible = false; return; }   // the avatar is away: so is its head
        bone.updateWorldMatrix(true, false); bone.matrixWorld.decompose(root.position, q, s); root.quaternion.copy(q); root.scale.copy(s);
        eye?.rotation.set(-props.lookY * T, props.lookX * T, 0);
        for (const o of parts) for (const [k, i] of Object.entries(o.morphTargetDictionary)) o.morphTargetInfluences[i] = props[k] || 0;
        if (spirit && body) { spirit.uSpirit.value = body.uSpirit.value; spirit.uSpiritT.value = body.uSpiritT.value; }
      } };
    },
  };
}
