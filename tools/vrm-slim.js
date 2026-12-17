// Beast Arts — make a .vrm / .glb lighter for the web: its textures are scaled down (to `max` px) and re-encoded
// (JPEG when the image has no transparency, PNG when it has), everything else (meshes, skeleton, expressions,
// spring bones, MToon materials…) is kept byte for byte.
//
// Runs in a browser page of the dev server (Studio console):
//   const { slimGLB } = await import('/tools/vrm-slim.js');
//   const out = await slimGLB(await (await fetch(url)).arrayBuffer(), { max: 1024 });
//   await fetch('/__dev/write?path=experiences/<piece>/assets/models/x.vrm', { method: 'PUT', body: out });

/**
 * Blend shapes (VRM 0.x): keep only those the expressions use, drop their normals (a toon-shaded face doesn't need
 * them), and store each as a sparse accessor (only the vertices it moves). A VRoid face goes from ~2.7 MB to ~0.2 MB.
 */
function slimMorphs(J, views, log) {
  const groups = J.extensions?.VRM?.blendShapeMaster?.blendShapeGroups; if (!groups) return;
  const used = new Map();   // mesh → sorted kept target indices
  for (const g of groups) for (const b of g.binds || []) { if (!used.has(b.mesh)) used.set(b.mesh, new Set()); used.get(b.mesh).add(b.index); }
  const read = (a) => { const A = J.accessors[a], v = views[A.bufferView], bv = J.bufferViews[A.bufferView];
    const o = A.byteOffset || 0, n = A.count * 3, stride = bv.byteStride || 12, out = new Float32Array(n), d = new DataView(v.buffer, v.byteOffset);
    for (let i = 0; i < A.count; i++) for (let k = 0; k < 3; k++) out[i * 3 + k] = d.getFloat32(o + i * stride + k * 4, true); return out; };
  const view = (bytes) => { views.push(bytes); J.bufferViews.push({ buffer: 0, byteOffset: 0, byteLength: bytes.byteLength }); return J.bufferViews.length - 1; };
  const sparse = new Map();
  let before = 0, after = 0;
  J.meshes.forEach((m, mi) => {
    const t0 = m.primitives[0]?.targets; if (!t0?.length) return;
    const keep = [...(used.get(mi) || [])].sort((a, b) => a - b), remap = new Map(keep.map((k, i) => [k, i]));
    for (const p of m.primitives) {
      p.targets = keep.map((k) => {
        const a = p.targets[k].POSITION; if (a == null) return {};
        if (sparse.has(a)) return { POSITION: sparse.get(a) };
        const A = J.accessors[a], vals = read(a), idx = [];
        before += A.count * 24;
        for (let i = 0; i < A.count; i++) if (Math.abs(vals[i * 3]) + Math.abs(vals[i * 3 + 1]) + Math.abs(vals[i * 3 + 2]) > 1e-6) idx.push(i);
        const iv = new Uint32Array(idx), vv = new Float32Array(idx.length * 3);
        idx.forEach((i, j) => { vv[j * 3] = vals[i * 3]; vv[j * 3 + 1] = vals[i * 3 + 1]; vv[j * 3 + 2] = vals[i * 3 + 2]; });
        after += iv.byteLength + vv.byteLength;
        J.accessors.push({ componentType: 5126, count: A.count, type: 'VEC3', min: A.min, max: A.max,
          ...(idx.length ? { sparse: { count: idx.length, indices: { bufferView: view(new Uint8Array(iv.buffer)), componentType: 5125 }, values: { bufferView: view(new Uint8Array(vv.buffer)) } } } : {}) });
        sparse.set(a, J.accessors.length - 1); return { POSITION: J.accessors.length - 1 };
      });
      if (!p.targets.length) delete p.targets;
    }
    if (m.weights) m.weights = keep.map((k) => m.weights[k] ?? 0);
    if (m.extras?.targetNames) m.extras.targetNames = keep.map((k) => m.extras.targetNames[k]);
    for (const g of groups) for (const b of g.binds || []) if (b.mesh === mi) b.index = remap.get(b.index);
  });
  // empty the views nothing points at any more (the dense targets): accessors still used keep theirs
  const accUsed = new Set(), mark = (a) => a != null && accUsed.add(a);
  for (const m of J.meshes) for (const p of m.primitives) { Object.values(p.attributes).forEach(mark); mark(p.indices); (p.targets || []).forEach((t) => Object.values(t).forEach(mark)); }
  for (const s of J.skins || []) mark(s.inverseBindMatrices);
  for (const an of J.animations || []) for (const s of an.samplers) { mark(s.input); mark(s.output); }
  const live = new Set();
  J.accessors.forEach((A, i) => { if (!accUsed.has(i)) return; if (A.bufferView != null) live.add(A.bufferView); if (A.sparse) { live.add(A.sparse.indices.bufferView); live.add(A.sparse.values.bufferView); } });
  for (const im of J.images || []) if (im.bufferView != null) live.add(im.bufferView);
  views.forEach((v, i) => { if (!live.has(i)) views[i] = new Uint8Array(0); });
  log(`blend shapes: ${(before / 1e6).toFixed(2)} → ${(after / 1e6).toFixed(2)} MB`);
}

export async function slimGLB(buf, { max = 1024, quality = 0.86, morphs = true, log = () => {} } = {}) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('not a GLB');
  const jsonLen = dv.getUint32(12, true);
  const J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
  const binStart = 20 + jsonLen + 8, binLen = dv.getUint32(20 + jsonLen, true);
  const bin = new Uint8Array(buf, binStart, binLen);
  const views = J.bufferViews.map((v) => bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength));
  if (morphs) slimMorphs(J, views, log);
  for (const img of J.images || []) {
    if (img.bufferView == null) continue;
    const src = views[img.bufferView];
    const bmp = await createImageBitmap(new Blob([src], { type: img.mimeType }));
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
    const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.drawImage(bmp, 0, 0, w, h);
    const px = x.getImageData(0, 0, w, h).data; let alpha = false;
    for (let i = 3; i < px.length; i += 4) if (px[i] < 250) { alpha = true; break; }
    const type = alpha ? 'image/png' : 'image/jpeg';
    const out = new Uint8Array(await (await c.convertToBlob({ type, quality })).arrayBuffer());
    if (out.byteLength < src.byteLength) { views[img.bufferView] = out; img.mimeType = type; }
    log(`${img.name || img.bufferView}: ${bmp.width}→${w} ${Math.round(src.byteLength / 1024)}→${Math.round(views[img.bufferView].byteLength / 1024)} KB`);
  }
  // rebuild the binary chunk, every view 4-byte aligned
  let off = 0; const offs = views.map((v) => { const o = off; off += Math.ceil(v.byteLength / 4) * 4; return o; });
  const nb = new Uint8Array(off); views.forEach((v, i) => { nb.set(v, offs[i]); J.bufferViews[i].byteOffset = offs[i]; J.bufferViews[i].byteLength = v.byteLength; });
  J.buffers[0].byteLength = off;
  let js = new TextEncoder().encode(JSON.stringify(J)); const pad = (4 - (js.byteLength % 4)) % 4;
  if (pad) { const t = new Uint8Array(js.byteLength + pad).fill(0x20); t.set(js); js = t; }
  const total = 12 + 8 + js.byteLength + 8 + nb.byteLength, o = new ArrayBuffer(total), od = new DataView(o), ou = new Uint8Array(o);
  od.setUint32(0, 0x46546c67, true); od.setUint32(4, 2, true); od.setUint32(8, total, true);
  od.setUint32(12, js.byteLength, true); od.setUint32(16, 0x4e4f534a, true); ou.set(js, 20);
  od.setUint32(20 + js.byteLength, nb.byteLength, true); od.setUint32(24 + js.byteLength, 0x004e4942, true); ou.set(nb, 28 + js.byteLength);
  return o;
}
