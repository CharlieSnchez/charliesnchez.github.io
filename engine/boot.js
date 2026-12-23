// Ludo — boot loader
// A plain (non-module) script every piece page loads first, so something is on screen from the first byte while the
// engine downloads three.js, the models and the song, decodes the audio and compiles the shaders (several seconds on
// a heavy piece: before, all of that was a black screen). The engine reports progress (window.__ludoBoot.progress)
// and removes it on the first rendered frame (done). Inside the site's theatre the parent page hears the same steps
// ({bx:'piece', ev:'loading' | 'progress' | 'shown' | 'error'}) and keeps the cover up until the piece is drawn.
(() => {
  const q = new URLSearchParams(location.search);
  const silent = q.has('visualizer') || q.has('studio');   // previews / recorder: the page around them handles waiting
  const es = /^es\b/i.test(navigator.language || '');
  const T = es ? { load: 'Cargando', slow: 'Sigue cargando: esta pieza pesa bastante…', err: 'No se ha podido cargar. Recarga la página.' }
    : { load: 'Loading', slow: 'Still loading: this one is a big piece…', err: 'It could not load. Please reload the page.' };
  const tell = (ev, extra) => { try { if (parent !== window) parent.postMessage({ bx: 'piece', ev, ...extra }, '*'); } catch (e) { /* cross-origin parent */ } };
  let el = null, bar = null, msg = null, k = 0, finished = false;
  if (!silent) {
    const css = document.createElement('style');
    css.textContent = `#ludo-boot{position:fixed;inset:0;z-index:2147483000;display:grid;place-content:center;justify-items:center;gap:18px;background:#000;color:#fff;font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;transition:opacity .5s ease}
#ludo-boot.out{opacity:0;pointer-events:none}
#ludo-boot .r{width:46px;height:46px;box-sizing:border-box;border:2px solid rgba(255,255,255,.25);border-top-color:#fff;border-radius:50%;animation:ludoSpin .9s linear infinite}
#ludo-boot .b{width:140px;height:2px;background:rgba(255,255,255,.15);overflow:hidden}
#ludo-boot .b i{display:block;height:100%;width:100%;background:#fff;transform-origin:0 50%;transform:scaleX(0);transition:transform .3s ease}
#ludo-boot .m{font:20px/1 teko,"Arial Narrow",sans-serif;letter-spacing:.12em;text-transform:uppercase;opacity:.75;text-align:center;max-width:80vw}
#ludo-boot.err .r,#ludo-boot.err .b{display:none}
@keyframes ludoSpin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){#ludo-boot .r{animation-duration:2.4s}}`;
    document.head.append(css);
    el = document.createElement('div'); el.id = 'ludo-boot'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.innerHTML = `<div class="r"></div><div class="b"><i></i></div><div class="m">${T.load}</div>`;
    bar = el.querySelector('.b i'); msg = el.querySelector('.m');
    (document.body || document.documentElement).append(el);
    setTimeout(() => { if (!finished && msg && !el.classList.contains('err')) msg.textContent = T.slow; }, 9000);
  }
  tell('loading');
  // the engine's files import each other: ask for them all at once instead of finding them one after another
  const three = (() => { try { return JSON.parse(document.querySelector('script[type=importmap]').textContent).imports.three; } catch (e) { return null; } })();
  for (const f of [three, ...['player', 'prefabs', 'post', 'assets', 'sheets', 'expr', 'perf'].map((n) => `/engine/${n}.js`)]) {
    if (!f) continue; const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = f; if (/^https/.test(f)) l.crossOrigin = 'anonymous'; document.head.append(l);
  }
  const fail = () => {
    if (finished) return; finished = true; tell('error');
    if (el) { el.classList.add('err'); msg.textContent = T.err; }
  };
  window.__ludoBoot = {
    /** k: 0..1 (never goes back); label replaces the text (optional) */
    progress(v, label) {
      if (finished) return; k = Math.max(k, Math.min(1, v)); tell('progress', { k });
      if (bar) bar.style.transform = `scaleX(${k})`;
      if (label && msg) msg.textContent = label;
    },
    /** The first frame is on screen: fade the loader out (at once in previews). */
    done() {
      if (finished) return; finished = true; tell('shown');
      if (!el) return; bar.style.transform = 'scaleX(1)'; el.classList.add('out'); setTimeout(() => el.remove(), 600);
    },
    fail,
  };
})();
