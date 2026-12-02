// Password-protected experiences on a static host.
//
// tools/protect.html packs a folder into experiences/<slug>/bundle.enc:
//   "BAV1" | salt (16) | iv (12) | AES-256-GCM( u32le jsonLen | json index | file bytes… )
// The key is PBKDF2-SHA256(password, salt, 250k iterations). Without the password the
// bundle is opaque — the plain source never lives in the (public) repo or on the server.
//
// On unlock, the page decrypts in memory and stores the files in Cache Storage under
// /vault/<slug>/…; /sw.js serves them so the experience runs with normal relative URLs.

const MAGIC = [0x42, 0x41, 0x56, 0x31]; // "BAV1"
const ITERATIONS = 250_000;
const CACHE = 'ba-vault';
const enc = new TextEncoder();

export const MIME = {
  html: 'text/html; charset=utf-8', htm: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css',
  json: 'application/json', txt: 'text/plain; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav',
  m4a: 'audio/mp4', mp4: 'video/mp4', webm: 'video/webm', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf',
  glb: 'model/gltf-binary', gltf: 'model/gltf+json', bin: 'application/octet-stream', wasm: 'application/wasm', ktx2: 'image/ktx2',
};
export const mimeFor = (path) => MIME[path.split('.').pop().toLowerCase()] || 'application/octet-stream';

async function deriveKey(password, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' }, base,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

/** files: [{ path, type?, bytes: Uint8Array }] -> Uint8Array (bundle.enc) */
export async function pack(files, password) {
  const index = files.map((f) => ({ path: f.path, type: f.type || mimeFor(f.path), size: f.bytes.length }));
  const json = enc.encode(JSON.stringify({ v: 1, files: index }));
  const total = 4 + json.length + index.reduce((n, f) => n + f.size, 0);
  const plain = new Uint8Array(total);
  new DataView(plain.buffer).setUint32(0, json.length, true);
  plain.set(json, 4);
  let o = 4 + json.length;
  for (const f of files) { plain.set(f.bytes, o); o += f.bytes.length; }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await deriveKey(password, salt), plain));
  const out = new Uint8Array(4 + 16 + 12 + ct.length);
  out.set(MAGIC, 0); out.set(salt, 4); out.set(iv, 20); out.set(ct, 32);
  return out;
}

/** Uint8Array (bundle.enc) -> [{ path, type, bytes }]. Throws Error('WRONG_PASSWORD' | 'BAD_FORMAT'). */
export async function unpack(buf, password) {
  if (buf.length < 48 || MAGIC.some((b, i) => buf[i] !== b)) throw new Error('BAD_FORMAT');
  let plain;
  try {
    plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(20, 32) },
      await deriveKey(password, buf.slice(4, 20)), buf.slice(32)));
  } catch (e) { throw new Error('WRONG_PASSWORD'); }
  const jsonLen = new DataView(plain.buffer).getUint32(0, true);
  const { files } = JSON.parse(new TextDecoder().decode(plain.subarray(4, 4 + jsonLen)));
  let o = 4 + jsonLen;
  return files.map((f) => { const bytes = plain.subarray(o, o + f.size); o += f.size; return { ...f, bytes }; });
}

export async function ensureServiceWorker() {
  if (!('serviceWorker' in navigator)) throw new Error('NO_SW');
  await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  await navigator.serviceWorker.ready;
}

export async function install(slug, files, version) {
  const cache = await caches.open(CACHE);
  await forget(slug);
  await Promise.all(files.map((f) => cache.put(`/vault/${slug}/${f.path}`,
    new Response(new Blob([f.bytes], { type: f.type }), { headers: { 'Content-Type': f.type } }))));
  await cache.put(`/vault/${slug}/__version`, new Response(version || ''));
}

export async function installedVersion(slug) {
  if (!('caches' in window)) return null;
  const r = await (await caches.open(CACHE)).match(`/vault/${slug}/__version`);
  return r ? r.text() : null;
}

export async function forget(slug) {
  const cache = await caches.open(CACHE);
  const keys = await cache.keys();
  await Promise.all(keys.filter((k) => new URL(k.url).pathname.startsWith(`/vault/${slug}/`)).map((k) => cache.delete(k)));
}
