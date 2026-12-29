import * as THREE from 'three';

/**
 * Clothes for an avatar: a skinned .glb modelled over its body at rest, whose joints carry the same names as the avatar's
 * bones (what Blender exports when the garment is bound to the same skeleton). It moves with whatever the avatar does.
 * The vertex colour's alpha says how loosely each part hangs: that much of it flaps when `flutter` is up.
 * A morph target called `still` is how it hangs without wind: the garment itself is modelled blown open, and flutter 0..1 goes
 * from one to the other.
 * hides: material names of the avatar's own parts that are away while it is worn ("Tops, Accessory").
 */
export function wearOutfit(vrm, gltf, { hides = '', castShadow = true } = {}) {
  const old = []; vrm.scene.traverse((o) => { if (o.userData.outfit) old.push(o); }); for (const o of old) { o.parent?.remove(o); o.material.dispose(); }   // rebuilt in the Studio
  let body = null; vrm.scene.traverse((o) => { if (o.isSkinnedMesh && !body && /Body/.test([].concat(o.material)[0].name || '')) body = o; });
  if (!body || !gltf?.scene) return null;
  const wind = { uFlap: { value: new THREE.Vector2() } }, meshes = [], names = hides.split(',').map((x) => x.trim()).filter(Boolean);
  const hidden = []; vrm.scene.traverse((o) => { if (o.isMesh && !o.userData.wear && names.some((n) => ([].concat(o.material)[0].name || '').includes(n))) hidden.push(o); });
  gltf.scene.traverse((src) => {
    if (!src.isSkinnedMesh) return;
    const lost = [], bones = src.skeleton.bones.map((b) => { const o = vrm.scene.getObjectByName(b.name); if (!o) lost.push(b.name); return o || body.skeleton.bones[0]; });
    if (lost.length) console.warn(`outfit: the avatar has no bone ${lost.join(', ')}`);
    const from = src.material, m = new THREE.MeshStandardMaterial({ map: from.map, vertexColors: !!src.geometry.attributes.color, roughness: from.roughness, metalness: from.metalness, side: from.side });
    m.userData.noToon = true;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, wind);
      sh.vertexShader = 'uniform vec2 uFlap;\n' + sh.vertexShader.replace('#include <skinning_vertex>', `#if defined( USE_COLOR_ALPHA )
        { float a = uFlap.y * 9. + position.y * 16. + position.x * 7.; transformed += color.a * uFlap.x * vec3(.012 * sin(a * .8 + 1.), .006 * sin(a * 1.3), .020 * sin(a) + .008 * sin(a * 2.3)); }
        #endif
        #include <skinning_vertex>`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a = opacity; if (!gl_FrontFacing) diffuseColor.rgb *= .45;');   // the lining lies in the garment's own shadow
    };
    m.customProgramCacheKey = () => 'outfit';
    const o = new THREE.SkinnedMesh(src.geometry, m); o.name = src.name; o.position.copy(body.position); o.quaternion.copy(body.quaternion); o.scale.copy(body.scale);
    o.userData.wear = o.userData.outfit = true; o.frustumCulled = false; o.castShadow = castShadow; body.parent.add(o); o.updateMatrixWorld(true);
    o.bind(new THREE.Skeleton(bones, src.skeleton.boneInverses), body.bindMatrix); o.morphTargetDictionary = src.morphTargetDictionary; o.morphTargetInfluences = src.morphTargetInfluences?.slice(); meshes.push(o);
  });
  return {
    set(on, flutter, clock) { for (const o of meshes) o.visible = on; for (const o of hidden) o.visible = !on;
      for (const o of meshes) { const k = o.morphTargetDictionary?.still; if (k != null) o.morphTargetInfluences[k] = 1 - Math.min(1, Math.max(0, flutter)); }
      wind.uFlap.value.set(flutter, clock); },
  };
}
