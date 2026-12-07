// Experience page: player (hosted / protected / video / external), share, embed, fullscreen.
import { esc, asset, ICONS, toast, copy, wireCardPreviews, inputLabel } from '/assets/site.js';
import * as vault from '/assets/vault.js';

const x = JSON.parse(document.getElementById('exp').textContent);
const params = new URLSearchParams(location.search);
const EMBED = params.has('embed');
const player = document.getElementById('player');
const actions = document.getElementById('actions');
const shareUrl = x.url;

if (EMBED) {
  document.body.classList.add('embed');
  player.insertAdjacentHTML('beforeend', `<a class="brand" href="${esc(shareUrl)}" target="_blank" rel="noopener">BEAST ARTS ↗</a>`);
}
const [aw, ah] = String(x.aspect || '16/9').split('/').map(Number);
if (ah > aw) player.classList.add('portrait');

const DEFAULT_ALLOW = ['autoplay', 'fullscreen', 'gamepad', 'accelerometer', 'gyroscope', 'clipboard-write'];
let liveSrc = null; // URL of the running experience (for "open in new tab")

function overlay(html) {
  player.querySelector('.overlay')?.remove();
  player.insertAdjacentHTML('beforeend', `<div class="overlay">${html}</div>`);
  return player.querySelector('.overlay');
}

function mount(el) {
  player.querySelectorAll('iframe, video, .overlay').forEach((n) => n.remove());
  player.append(el);
}

function loadFrame(src) {
  const f = document.createElement('iframe');
  f.src = src;
  f.title = x.title;
  f.allow = [...new Set([...DEFAULT_ALLOW, ...(x.allow || [])])].join('; ');
  f.setAttribute('allowfullscreen', '');
  mount(f);
  f.addEventListener('load', () => f.focus());
  liveSrc = src;
  wireKeys(f);
  updateActions();
}

// Keyboard always reaches the experience: if focus is on this page (after clicking Fullscreen,
// Share…), keys are handed to the iframe (same origin) and focus goes back to it.
let keyFrame = null;
function wireKeys(f) {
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

const inputsHint =(x.input || []).map(inputLabel).join(' · ');

/* ---------- Player per kind ---------- */
function setupHosted() {
  const o = overlay(`<button class="big-play" aria-label="Play ${esc(x.title)}">${ICONS.play}</button>
    <span class="hint">${esc(inputsHint)}</span>`);
  o.querySelector('button').onclick = () => loadFrame(asset(x.entry));
  if (params.has('autoplay')) loadFrame(asset(x.entry));
}

async function setupProtected() {
  let installed = null;
  try { installed = await vault.installedVersion(x.slug); } catch (e) { /* storage blocked */ }
  if (installed && installed === x.version) {
    const o = overlay(`<button class="big-play" aria-label="Play ${esc(x.title)}">${ICONS.play}</button>
      <span class="hint">Unlocked on this device · <a href="#" id="relock" style="text-decoration:underline">lock again</a></span>`);
    o.querySelector('button').onclick = async () => { await vault.ensureServiceWorker(); loadFrame(`/vault/${x.slug}/index.html`); };
    o.querySelector('#relock').onclick = async (e) => { e.preventDefault(); await vault.forget(x.slug); setupProtected(); };
    return;
  }
  const o = overlay(`<form class="gate" autocomplete="off">
      <span class="lock-icon">${ICONS.lock}</span>
      <h2>Private preview</h2>
      <p>This experience is password protected. Enter the password you were given.</p>
      <div class="field">
        <label class="sr-only" for="pw">Password</label>
        <input id="pw" type="password" required autocomplete="current-password" />
        <button class="btn primary" type="submit">Unlock</button>
      </div>
      <div class="err" role="alert"></div>
    </form>`);
  const form = o.querySelector('form'), err = o.querySelector('.err'), btn = form.querySelector('button');
  form.onsubmit = async (e) => {
    e.preventDefault();
    err.textContent = ''; btn.disabled = true; btn.textContent = '…';
    try {
      const res = await fetch(asset(x.entry), { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const files = await vault.unpack(new Uint8Array(await res.arrayBuffer()), form.pw.value);
      await vault.ensureServiceWorker();
      await vault.install(x.slug, files, x.version);
      loadFrame(`/vault/${x.slug}/index.html`);
    } catch (ex) {
      err.textContent = ex.message === 'WRONG_PASSWORD' ? 'Wrong password. Try again.'
        : ex.message === 'NO_SW' ? 'This browser can’t open private previews (private mode?). Try another browser.'
        : `Couldn’t open the preview (${ex.message}).`;
      form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
      btn.disabled = false; btn.textContent = 'Unlock'; form.pw.select();
    }
  };
  if (!EMBED) form.pw.focus({ preventScroll: true });
}

function setupVideo() {
  const o = overlay(`<button class="big-play" aria-label="Watch ${esc(x.title)}">${ICONS.play}</button><span class="hint">Watch</span>`);
  o.querySelector('button').onclick = () => loadFrame(`https://www.youtube-nocookie.com/embed/${encodeURIComponent(x.youtube)}?autoplay=1&rel=0&modestbranding=1`);
}

function setupExternal() {
  if (x.cover?.video) {
    const v = document.createElement('video');
    Object.assign(v, { src: asset(x.cover.video), muted: true, loop: true, playsInline: true, autoplay: true, poster: asset(x.cover.image) });
    v.setAttribute('aria-hidden', 'true');
    player.append(v);
  }
  const p = x.primary || x.links?.[0];
  if (p) overlay(`<a class="btn primary" href="${esc(p.url)}" target="_blank" rel="noopener">${ICONS.external} ${esc(p.label)}</a>
    <span class="hint">${esc(inputsHint)}</span>`);
}

({ hosted: x.protected ? setupProtected : setupHosted, video: setupVideo, external: setupExternal }[x.kind] || setupHosted)();

/* ---------- Actions ---------- */
function updateActions() {
  const canFs = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  actions.innerHTML = `
    <button class="btn" id="aShare">${ICONS.share} Share</button>
    <button class="btn" id="aCopy">${ICONS.link} Copy link</button>
    ${x.kind !== 'external' && !x.protected ? `<button class="btn" id="aEmbed">${ICONS.code} Embed</button>` : ''}
    ${liveSrc && canFs ? `<button class="btn" id="aFs">${ICONS.expand} Fullscreen</button>` : ''}
    ${liveSrc && !canFs && x.kind === 'hosted' ? `<a class="btn" href="${esc(liveSrc)}">${ICONS.expand} Full page</a>` : ''}`;
  actions.querySelector('#aShare').onclick = openShare;
  actions.querySelector('#aCopy').onclick = () => copy(shareUrl, 'Link copied');
  actions.querySelector('#aEmbed')?.addEventListener('click', () => openShare(true));
  actions.querySelector('#aFs')?.addEventListener('click', () => {
    const req = player.requestFullscreen || player.webkitRequestFullscreen;
    req.call(player).catch?.(() => {});
  });
}
document.addEventListener('fullscreenchange', () => player.classList.toggle('is-fullscreen', document.fullscreenElement === player));
if (!EMBED) updateActions();

/* ---------- Share dialog ---------- */
let dlg;
function openShare(focusEmbed = false) {
  const text = `${x.title} — ${x.summary}`;
  const u = encodeURIComponent(shareUrl), t = encodeURIComponent(text);
  const embedCode = `<iframe src="${shareUrl}?embed" width="960" height="540" style="border:0;max-width:100%;aspect-ratio:${x.aspect || '16/9'};height:auto" allow="${DEFAULT_ALLOW.join('; ')}" allowfullscreen title="${esc(x.title)} — BEAST ARTS"></iframe>`;
  if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'share'; document.body.append(dlg); }
  dlg.innerHTML = `<button class="close" aria-label="Close">×</button>
    <h2>Share</h2>
    <div class="targets">
      ${navigator.share ? `<button id="sNative">${ICONS.share}More</button>` : ''}
      <a href="https://wa.me/?text=${t}%20${u}" target="_blank" rel="noopener">WhatsApp</a>
      <a href="https://twitter.com/intent/tweet?text=${t}&url=${u}" target="_blank" rel="noopener">X</a>
      <a href="https://t.me/share/url?url=${u}&text=${t}" target="_blank" rel="noopener">Telegram</a>
      <a href="mailto:?subject=${encodeURIComponent(x.title)}&body=${t}%0A${u}">Email</a>
    </div>
    <label for="sLink">Link</label>
    <div class="copyrow"><input id="sLink" readonly value="${esc(shareUrl)}"><button class="btn" id="sCopy">Copy</button></div>
    ${x.kind !== 'external' && !x.protected ? `<label for="sEmbed">Embed on your site</label>
    <div class="copyrow"><textarea id="sEmbed" rows="4" readonly>${esc(embedCode)}</textarea><button class="btn" id="sCopyEmbed">Copy</button></div>` : ''}
    ${x.protected ? '<p class="opts">Private preview: share the password separately (never in the same message).</p>' : ''}`;
  dlg.querySelector('.close').onclick = () => dlg.close();
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.querySelector('#sNative')?.addEventListener('click', () => navigator.share({ title: x.title, text, url: shareUrl }).catch(() => {}));
  dlg.querySelector('#sCopy').onclick = () => copy(shareUrl, 'Link copied');
  dlg.querySelector('#sCopyEmbed')?.addEventListener('click', () => copy(embedCode, 'Embed code copied'));
  dlg.showModal();
  if (focusEmbed === true) dlg.querySelector('#sEmbed')?.select();
}

wireCardPreviews(document.getElementById('related'));
