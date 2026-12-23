// Ludo — a polished, wet floor: the scene is drawn once more from under it, and the floor shows that picture.
import * as THREE from 'three';

/** `mirrorFloor`: a dark flat floor that reflects everything above it. */
export function mirrorFloorPrefab(P) {
  return {
    label: 'Mirror floor (wet, polished: reflects the scene)', category: 'Environment',
    params: { position: P.vec3([0, 0, 0]), size: P.num(600, 1, 4000, 1), color: P.color('#020304'), resolution: P.num(0.5, 0.1, 1, 0.05), blur: P.num(0.35, 0, 3, 0.05), ripple: P.num(0.25, 0, 3, 0.05), rippleSize: P.num(1.6, 0.05, 50, 0.05), grazing: P.num(0.35, 0, 1, 0.01) },
    // color: the floor itself, where nothing is reflected · resolution: of the reflection, against the screen's (half on touch screens) · blur: how much it smears downwards, more the further from what it mirrors
    // ripple / rippleSize: how much the wet floor bends it, and how big its bumps are (m) · grazing: how much is left when looking straight down (1 = the same from everywhere)
    // It costs a second drawing of what is in sight: one at a time, and only where it is worth it. x/y/z: offset · strength: brightness of the reflection (0 = off, and free)
    props: { x: 0, y: 0, z: 0, strength: 0.8 },
    create({ scene }, p) {
      const touch = !!globalThis.matchMedia?.('(pointer: coarse)').matches, k = p.resolution * (touch ? 0.5 : 1);
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), u = { map: { value: rt.texture }, tm: { value: new THREE.Matrix4() }, col: { value: new THREE.Color(p.color) }, s: { value: 0.8 }, v: { value: new THREE.Vector4(p.blur, p.ripple, 1 / p.rippleSize, p.grazing) } };
      const mat = new THREE.ShaderMaterial({ uniforms: u, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
        vertexShader: 'uniform mat4 tm; varying vec4 vR; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vR = tm * w; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform sampler2D map; uniform vec3 col; uniform float s; uniform vec4 v; varying vec4 vR; varying vec3 vW;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main(){ vec3 d = cameraPosition - vW; float dist = length(d), up = d.y / dist, near = 1. / (1. + .04 * dist);
  vec2 q = vR.xy / vR.w, w = vec2(n2(vW.xz * v.z) - .5, n2(vW.xz * v.z + 31.) - .5) * v.y * .06 * near; q += w * vec2(.5, 1.);
  float b = v.x * .02 * (.4 + near); vec3 c = vec3(0.); float a = 0.;
  for (int i = -3; i <= 3; i++) { float f = float(i) / 3., g = exp(-2. * f * f); c += g * min(texture2D(map, q + vec2(0., f * b)).rgb, vec3(4.)); a += g; }
  float look = mix(v.w, 1., pow(1. - clamp(up, 0., 1.), 2.)); gl_FragColor = vec4(col + c / a * s * look, 1.); }` });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(p.size, p.size).rotateX(-Math.PI / 2), mat), base = new THREE.Vector3(...p.position), cam = new THREE.PerspectiveCamera(), size = new THREE.Vector2(), to = new THREE.Vector3(), M = new THREE.Matrix4();
      mesh.frustumCulled = false; mesh.userData.mirror = true; scene.add(mesh); let busy = false;
      mesh.onBeforeRender = (r, sc, c) => {
        const h = mesh.position.y; if (busy || !(u.s.value > 0) || !c.isPerspectiveCamera || c.matrixWorld.elements[13] <= h) return;
        busy = true; const was = r.getRenderTarget(), face = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel(), auto = r.shadowMap.autoUpdate, wAuto = sc.matrixWorldAutoUpdate;
        r.getDrawingBufferSize(size); const W = Math.max(4, Math.round(size.x * k)), H = Math.max(4, Math.round(size.y * k)); if (rt.width !== W || rt.height !== H) rt.setSize(W, H);
        // the camera under the floor: same place, same way, upside down
        cam.position.setFromMatrixPosition(c.matrixWorld); c.getWorldDirection(to); cam.up.set(0, 1, 0).transformDirection(c.matrixWorld); cam.up.y *= -1;
        to.add(cam.position); cam.position.y = 2 * h - cam.position.y; to.y = 2 * h - to.y; cam.lookAt(to); cam.near = c.near; cam.far = c.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(c.projectionMatrix); cam.projectionMatrixInverse.copy(c.projectionMatrixInverse);
        u.tm.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
        mesh.visible = false; r.shadowMap.autoUpdate = false; sc.matrixWorldAutoUpdate = false;
        try { r.setRenderTarget(rt); r.state.buffers.depth.setMask(true); r.clear(); r.render(sc, cam); } finally { r.setRenderTarget(was, face, mip); r.shadowMap.autoUpdate = auto; sc.matrixWorldAutoUpdate = wAuto; mesh.visible = true; busy = false; }
      };
      return { object: mesh, dispose() { rt.dispose(); mat.dispose(); mesh.geometry.dispose(); },
        update(props) { mesh.position.set(base.x + props.x, base.y + props.y, base.z + props.z); mesh.updateMatrixWorld(); u.s.value = Math.max(0, props.strength); } };
    },
  };
}
