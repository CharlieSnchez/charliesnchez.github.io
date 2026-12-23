// BEAST ARTS — Theatre player: plays an experience right where you are (the home slider's Play),
// without leaving the page. It grows out of the slide and opens the piece on its own menu,
// goes fullscreen on phones and fills most of the screen on desktop (theatre mode).
// The address bar shows /x/<slug>/ while it is open (shareable, reload = the experience page);
// Back, Esc or × close it and the page is exactly as it was.
import { esc, asset, pageUrl, ICONS, keysTo } from '/assets/site.js';

const CSS = `
.theatre { position: fixed; inset: 0; z-index: 300; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px;
  background: rgba(3,3,3,0); transition: background .45s ease; padding: 0 2vw; }
.theatre.open { background: rgba(3,3,3,.96); }
.th-stage { position: relative; width: min(96vw, calc((100svh - 96px) * var(--arn))); aspect-ratio: var(--ar); background: #000; border-radius: var(--radius, 6px); overflow: hidden;
  transform-origin: 50% 50%; transition: transform .6s cubic-bezier(.2,.8,.2,1), border-radius .6s; box-shadow: 0 30px 120px rgba(0,0,0,.7); }
.th-stage > img, .th-stage > iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; object-fit: cover; }
.th-stage > img { filter: brightness(.7); }
.th-stage > iframe { opacity: 0; transition: opacity .6s ease; background: #000; }
.th-stage.ready > iframe { opacity: 1; }
.th-stage .th-load { position: absolute; left: 50%; top: 50%; width: 46px; height: 46px; margin: -23px; border: 2px solid rgba(255,255,255,.25); border-top-color: #fff; border-radius: 50%; animation: thSpin .9s linear infinite; }
.th-stage.ready .th-load, .th-stage.ready .th-prog { display: none; }
/* a Ludo piece reports its loading (engine/boot.js): a thin bar under the spinner */
.th-stage .th-prog { position: absolute; left: 50%; top: calc(50% + 42px); width: 140px; height: 2px; margin-left: -70px; background: rgba(255,255,255,.15); overflow: hidden; opacity: 0; transition: opacity .3s; }
.th-stage .th-prog.on { opacity: 1; }
.th-stage .th-prog i { display: block; height: 100%; background: #fff; transform-origin: 0 50%; transform: scaleX(0); transition: transform .3s ease; }
@keyframes thSpin { to { transform: rotate(360deg); } }
/* the bar sits above the piece (order -1: it comes first in the column), sliding down into place */
.th-bar { order: -1; width: min(96vw, calc((100svh - 96px) * var(--arn))); display: flex; align-items: center; gap: 10px; opacity: 0; transform: translateY(-8px); transition: opacity .4s .25s, transform .4s .25s; }
.theatre.open .th-bar { opacity: 1; transform: none; }
.th-bar .th-title { font-family: var(--display); font-size: 28px; line-height: 1; margin-right: auto; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.th-bar .btn svg { width: 16px; height: 16px; }
.th-close { width: 40px; height: 40px; border-radius: 50%; border: 1px solid rgba(255,255,255,.3); color: #fff; font-size: 24px; line-height: 1; display: grid; place-items: center; background: rgba(0,0,0,.4); }
.th-close:hover { border-color: #fff; }
/* phones: the piece takes the whole screen (real fullscreen when the browser allows it) */
.theatre.phone { padding: 0; gap: 0; }
.theatre.phone .th-stage { width: 100vw; height: 100svh; height: 100dvh; aspect-ratio: auto; border-radius: 0; box-shadow: none; }
.theatre.phone .th-bar { position: absolute; top: max(8px, env(safe-area-inset-top)); left: max(8px, env(safe-area-inset-left)); width: auto; z-index: 2; }
.theatre.phone .th-bar > :not(.th-close) { display: none; }
.theatre.phone .th-close { width: 34px; height: 34px; font-size: 20px; opacity: .55; }
.theatre:fullscreen .th-stage, .theatre:-webkit-full-screen .th-stage { width: 100vw; height: 100vh; aspect-ratio: auto; border-radius: 0; }
.theatre:fullscreen .th-bar { display: none; }
.theatre:-webkit-full-screen .th-bar { display: none; }
body.theatre-on { overflow: hidden; }
/* the site's ring cursor can't follow the mouse into the piece (an iframe): while the theatre is open it goes away
   and the normal pointer is back everywhere */
body.theatre-on .cursor, body.theatre-on .cursor-dot { display: none !important; }
body.theatre-on.ring-cursor .theatre, body.theatre-on.ring-cursor .theatre * { cursor: auto !important; }
body.theatre-on.ring-cursor .theatre :is(a, button) { cursor: pointer !important; }
`;

const isPhone = () => matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 820;

/** Can this experience play in the theatre? (hosted & not password-protected, or a video) */
export const theatreSrc = (x) => (x.kind === 'hosted' && !x.protected && x.entry && !/\.enc$/.test(x.entry)
  ? asset(x.entry)   // the piece's own title / menu, as on its page (no ?autoplay)
  : x.kind === 'video' && x.youtube ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(x.youtube)}?autoplay=1&rel=0&modestbranding=1&playsinline=1` : null);

let current = null;

/**
 * Open experience `x` in the theatre. Call it straight from the click (fullscreen needs the gesture).
 * @param {object} x  catalog entry
 * @param {{ from?: Element, onClose?: () => void }} [o]  from: element it grows out of (the slide)
 */
export function openTheatre(x, { from, onClose } = {}) {
  const src = theatreSrc(x); if (!src) { location.href = pageUrl(x); return; }
  if (current) current.close(true);
  if (!document.getElementById('theatreCss')) { const s = document.createElement('style'); s.id = 'theatreCss'; s.textContent = CSS; document.head.append(s); }
  const [aw, ah] = String(x.aspect || '16/9').split('/').map(Number);
  const phone = isPhone();
  const el = document.createElement('div');
  el.className = 'theatre' + (phone ? ' phone' : '');
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', x.title);
  el.style.setProperty('--ar', `${aw}/${ah}`); el.style.setProperty('--arn', String(aw / ah)); el.style.setProperty('--accent', x.accent || '#ff2a2a');
  const canFs = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  el.innerHTML = `<div class="th-stage">${x.cover?.image ? `<img src="${esc(asset(x.cover.image))}" alt="">` : ''}<div class="th-load" aria-hidden="true"></div><div class="th-prog" aria-hidden="true"><i></i></div></div>
    <div class="th-bar"><span class="th-title">${esc(x.title)}</span>
      ${canFs ? `<button class="btn" data-a="fs">${ICONS.expand} Fullscreen</button>` : ''}
      <a class="btn" href="${pageUrl(x)}" data-a="page">Details</a>
      <button class="th-close" data-a="close" aria-label="Close">×</button></div>`;
  const stage = el.querySelector('.th-stage');
  // the stage first covers what it grows out of (the full-screen slide), then settles
  if (!phone && from) {
    const r = from.getBoundingClientRect();
    document.body.append(el);
    const s = stage.getBoundingClientRect(), k = Math.max(r.width / s.width, r.height / s.height);
    stage.style.transition = 'none'; stage.style.borderRadius = '0';
    stage.style.transform = `translate(${r.left + r.width / 2 - (s.left + s.width / 2)}px, ${r.top + r.height / 2 - (s.top + s.height / 2)}px) scale(${k})`;
    void stage.offsetWidth; stage.style.transition = ''; stage.style.transform = ''; stage.style.borderRadius = '';
  } else document.body.append(el);
  void el.offsetWidth; el.classList.add('open');
  document.body.classList.add('theatre-on');

  // phones: real fullscreen + landscape for wide pieces (needs this very click)
  if (phone && canFs) {
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    Promise.resolve(req?.call(el, { navigationUI: 'hide' })).then(() => { if (aw > ah) screen.orientation?.lock?.('landscape').catch(() => {}); }).catch(() => {});
  }

  const f = document.createElement('iframe');
  f.title = x.title; f.allow = ['autoplay', 'fullscreen', 'gamepad', 'accelerometer', 'gyroscope', 'clipboard-write', ...(x.allow || [])].join('; ');
  f.setAttribute('allowfullscreen', '');
  // a Ludo piece says it is loading (engine/boot.js): the cover and spinner stay until its first frame is drawn
  // (its HTML loads long before the models, the song and the shaders); any other page shows on load
  let ludo = false;
  const prog = stage.querySelector('.th-prog'), progBar = prog.firstElementChild;
  const onPiece = (e) => {
    if (e.source !== f.contentWindow || e.data?.bx !== 'piece') return;
    const ev = e.data.ev;
    if (ev === 'loading') ludo = true;
    else if (ev === 'progress') { prog.classList.add('on'); progBar.style.transform = `scaleX(${+e.data.k || 0})`; }
    else if (ev === 'shown' || ev === 'error') { stage.classList.add('ready'); f.focus(); }
  };
  addEventListener('message', onPiece);
  f.addEventListener('load', () => { if (!ludo) setTimeout(() => stage.classList.add('ready'), 350); f.focus(); });
  f.src = src;
  stage.append(f);
  keysTo(f);

  const prevTitle = document.title, prevUrl = location.href;
  history.pushState({ theatre: x.slug }, '', pageUrl(x));
  document.title = `${x.title} — BEAST ARTS`;

  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const onPop = () => close(true);
  const onKey = (e) => { if (e.key === 'Escape' && !fsEl()) close(); };
  const onFs = () => { if (phone && !fsEl() && current === api) close(); };   // leaving fullscreen on a phone = done
  addEventListener('popstate', onPop); addEventListener('keydown', onKey);
  document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs);
  el.querySelector('[data-a=close]').onclick = () => close();
  el.querySelector('[data-a=fs]')?.addEventListener('click', () => { const r = el.requestFullscreen || el.webkitRequestFullscreen; r?.call(el)?.catch?.(() => {}); });

  function close(fromHistory = false) {
    if (current !== api) return; current = null;
    removeEventListener('popstate', onPop); removeEventListener('keydown', onKey); removeEventListener('message', onPiece);
    document.removeEventListener('fullscreenchange', onFs); document.removeEventListener('webkitfullscreenchange', onFs);
    if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
    if (!fromHistory) { if (history.state?.theatre === x.slug) history.back(); else history.replaceState(null, '', prevUrl); }
    document.title = prevTitle;
    f.src = 'about:blank';   // stops sound at once
    el.classList.remove('open'); el.style.pointerEvents = 'none'; stage.style.opacity = '0'; stage.style.transition = 'opacity .35s';
    setTimeout(() => el.remove(), 450);
    document.body.classList.remove('theatre-on');
    onClose?.();
  }
  const api = { close, el };
  current = api;
  return api;
}

export const theatreOpen = () => !!current;
