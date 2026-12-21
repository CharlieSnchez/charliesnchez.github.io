// BEAST ARTS — shared helpers for the landing and the experience pages.

/** The catalog, newest first. Entries with "hidden": true stay off the site (their /x/ page still works by direct link). */
export async function loadCatalog({ hidden = false } = {}) {
  const res = await fetch('/experiences/catalog.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(`catalog.json: HTTP ${res.status}`);
  const data = await res.json();
  if (!hidden) data.experiences = data.experiences.filter((x) => !x.hidden);
  data.experiences.sort((a, b) => b.date.localeCompare(a.date));
  return data;
}

export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pageUrl = (x) => `/x/${x.slug}/`;
export const asset = (p) => (!p ? '' : /^(https?:)?\//.test(p) ? p : `/${p}`);

export function formatDate(iso) {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

const INPUT_LABELS = {
  touch: 'Touch', keyboard: 'Keyboard', mouse: 'Mouse', gamepad: 'Gamepad', tilt: 'Tilt', camera: 'Camera',
  microphone: 'Microphone', headphones: 'Headphones', 'head tracking': 'Head tracking', vr: 'VR',
};
export const inputLabel = (k) => INPUT_LABELS[k] || k;

export const ICONS = {
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>',
  code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/></svg>',
  expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>',
  external: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 3h7v7M10 14 21 3M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/></svg>',
};

export function cardHTML(x) {
  const img = x.cover?.image ? `<img src="${esc(asset(x.cover.image))}" alt="" loading="lazy" onerror="this.remove()">` : '';
  // Live preview: an engine piece in visualizer mode (plays itself, muted) instead of a video.
  // A recorded loop (cover.loop, a few MB) wins over both: the live piece weighs tens of MB and runs on the page's own thread.
  const clip = x.cover?.loop || x.cover?.video;
  const vis = !x.cover?.loop && x.preview === 'visualizer' && x.kind === 'hosted' && !x.protected && x.entry
    ? ` data-vis="${esc(visualizerSrc(x))}"` : '';
  const vid = !vis && clip ? `<video muted loop playsinline preload="none" data-src="${esc(asset(clip))}"></video>` : '';
  return `<a class="card" href="${pageUrl(x)}" style="--accent:${esc(x.accent || '#ff2a2a')}" data-cursor="Play">
    <div class="thumb"${vis}>
      <div class="poster-fallback" aria-hidden="true">${esc(x.title.slice(0, 1))}</div>
      ${img}${vid}
      <div class="badges"><span class="badge">${esc(x.type)}</span></div>
      ${x.protected ? `<span class="badge lock" title="Password protected">${ICONS.lock.replace('<svg', '<svg width="14" height="14"')}</span>` : ''}
    </div>
    <div class="meta">
      <h3>${esc(x.title)}</h3>
      <p>${esc(x.summary)}</p>
      <div class="date">${formatDate(x.date)}${x.duration ? ` · ${esc(x.duration)}` : ''}</div>
    </div>
  </a>`;
}

/** Silent self-playing preview of an engine piece, held on its first frame until shown (see livePreview). */
export const visualizerSrc = (x) => `${asset(x.entry.replace(/index\.html$/, ''))}?visualizer&muted&hold`;

/**
 * Seamless live preview: the poster (the piece's cover = its visualizer's first frame) turns into the
 * running piece without a jump. The iframe loads hidden, holds that first frame, says "ready"; only then
 * is it shown (instantly: it looks exactly like the poster) and told to "play". stop() fades back to the poster.
 * @param {Element} host  where the iframe goes (over the poster)
 * @param {string} src    visualizerSrc(x)
 * @param {{ onShow?: () => void }} [o]
 */
export function livePreview(host, src, { onShow } = {}) {
  const f = document.createElement('iframe');
  f.className = 'vis'; f.src = src; f.tabIndex = -1; f.title = ''; f.setAttribute('aria-hidden', 'true');
  const onMsg = (e) => {
    if (e.source !== f.contentWindow || e.data?.bx !== 'preview' || e.data.ev !== 'ready') return;
    removeEventListener('message', onMsg);
    f.classList.add('on'); onShow?.();
    requestAnimationFrame(() => requestAnimationFrame(() => f.contentWindow?.postMessage({ bx: 'preview', cmd: 'play' }, '*')));   // after it is on screen
  };
  addEventListener('message', onMsg);
  host.append(f);
  return {
    el: f,
    stop() { removeEventListener('message', onMsg); f.classList.remove('on'); setTimeout(() => f.remove(), 450); },
  };
}

// Hover-to-preview for cards (desktop only; loads lazily): engine pieces play live from their poster frame; videos from the start.
export function wireCardPreviews(root = document) {
  if (!matchMedia('(hover: hover)').matches) return;
  root.querySelectorAll('.card').forEach((card) => {
    const thumb = card.querySelector('.thumb[data-vis]');
    if (thumb) {   // one live WebGL preview at a time, created on hover and destroyed on leave
      let timer = 0, live = null;
      card.addEventListener('mouseenter', () => {
        timer = setTimeout(() => { live = livePreview(thumb, thumb.dataset.vis, { onShow: () => card.classList.add('playing') }); }, 150);
      });
      card.addEventListener('mouseleave', () => { clearTimeout(timer); card.classList.remove('playing'); live?.stop(); live = null; });
      return;
    }
    const v = card.querySelector('video[data-src]');
    if (!v) return;
    card.addEventListener('mouseenter', () => {
      if (!v.src) v.src = v.dataset.src;
      v.play().then(() => card.classList.add('playing')).catch(() => {});
    });
    card.addEventListener('mouseleave', () => { v.pause(); card.classList.remove('playing'); setTimeout(() => { if (!card.matches(':hover')) v.currentTime = 0; }, 400); });
  });
}

export function ringCursor() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const ring = document.createElement('div'); ring.className = 'cursor';
  const dot = document.createElement('div'); dot.className = 'cursor-dot';
  document.body.append(ring, dot); document.body.classList.add('ring-cursor');
  let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
  // held: the ring contracts while the button is down · over [data-cursor-drag] it shows ‹ › and,
  // while dragging, stretches along the movement (squash & stretch from the ring's own lag)
  let held = false, k = 1, sx = 1, sy = 1;
  addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; dot.style.transform = `translate(${x}px,${y}px)`; });
  let x0 = 0, label = null;
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) { held = true; x0 = e.clientX; ring.classList.add('held'); } });
  addEventListener('pointermove', () => {   // a real drag (not a click on "Play") drops the label: just the ring and its arrows
    if (held && label === null && ring.classList.contains('drag') && Math.abs(x - x0) > 6) {
      label = ring.textContent; ring.textContent = ''; ring.classList.remove('big');
    }
  });
  const up = () => {
    held = false; ring.classList.remove('held');
    if (label !== null) { label = null; const t = document.elementFromPoint(x, y)?.closest('[data-cursor]'); ring.classList.toggle('big', !!t); ring.textContent = t ? t.dataset.cursor : ''; }
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up);
  (function loop() {
    rx += (x - rx) * .18; ry += (y - ry) * .18;
    const drag = held && ring.classList.contains('drag');
    k += ((held ? (drag ? 0.62 : 0.72) : 1) - k) * 0.25;
    const lag = drag ? Math.min(0.6, Math.abs(x - rx) / 120) : 0;
    sx += (1 + lag - sx) * 0.3; sy += (1 - lag * 0.45 - sy) * 0.3;
    ring.style.transform = `translate(${rx}px,${ry}px) scale(${k * sx},${k * sy})`;
    requestAnimationFrame(loop);
  })();
  document.addEventListener('pointerover', (e) => {
    if (held) return;   // keep the look you pressed with until release
    const t = e.target.closest('[data-cursor]');
    ring.classList.toggle('big', !!t); ring.textContent = t ? t.dataset.cursor : '';
    ring.classList.toggle('drag', !!e.target.closest('[data-cursor-drag]'));
  });
}

let toastTimer;
export function toast(msg) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

export async function copy(text, okMsg = 'Copied') {
  try { await navigator.clipboard.writeText(text); toast(okMsg); }
  catch (e) { prompt('Copy this:', text); }
}

// Keyboard always reaches the playing experience: if focus is on the host page (after clicking
// Fullscreen, Share…), keys are handed to the iframe (same origin) and focus goes back to it.
let keyFrame = null;
export function keysTo(f) {
  if (!keyFrame) ['keydown', 'keyup'].forEach((type) => addEventListener(type, (e) => {
    const fr = keyFrame; if (!fr?.isConnected || document.activeElement === fr) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable], dialog') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (['Tab', 'Escape'].includes(e.code)) return;
    let w; try { w = fr.contentWindow; w.document; } catch (err) { return; }   // cross-origin: can't forward
    e.preventDefault();
    w.dispatchEvent(new w.KeyboardEvent(type, { code: e.code, key: e.key, repeat: e.repeat, bubbles: true, cancelable: true }));
    if (type === 'keydown') fr.focus();
  }));
  keyFrame = f;
}
