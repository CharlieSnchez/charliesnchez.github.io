// Beast Runtime — Piece UI (configured from piece.json → "ui"; no code per piece)
//
//   ui.start   { kicker, title, subtitle, hint, button }
//   ui.phaseIcon   "diamond" | "heart" | "none"  — or ui.phaseIconSvg: "<svg …>" (paste your own)
//   ui.end     { kicker, sheet: "escape", outcomes: { escaped: { title, text }, … }, replay, replayFrom: { label, t } }
//   ui.secrets [ { id, name } ]   ui.font, ui.accent, ui.titleFont
// Side indicators teach HOW to press when an input sheet starts (sheet.teach):
//   alternate · single · together · hold · holdTap · breathe

const ICONS = {
  diamond: '<path d="M22 6 L36 22 L22 38 L8 22 Z" fill="none" stroke="var(--accent)" stroke-width="2.4"/><path d="M22 14 C26 18 26 22 22 30 C18 22 18 18 22 14 Z" fill="var(--accent)"/>',
  heart: '<path d="M22 36 C10 27 6 20 9 14 C12 8 19 9 22 15 C25 9 32 8 35 14 C38 20 34 27 22 36 Z" fill="none" stroke="var(--accent)" stroke-width="2.4"/>',
  none: '',
};
const CHEVRON = '<svg viewBox="0 0 46 46" aria-hidden="true"><path d="M30 6 L12 23 L30 40 L30 30 L22 23 L30 16 Z" fill="var(--accent)"/></svg>';
const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const CSS = `
.bx-ui { --accent: #c8102e; --accent-hi: #ff3048; --fg: #f2ece6; --muted: rgba(242,236,230,.6); font-family: var(--bx-font, "teko", sans-serif); color: var(--fg); }
.bx-bar { position: fixed; background: #000; z-index: 5; pointer-events: none; }
.bx-fade { position: fixed; inset: 0; z-index: 8; background: #000; pointer-events: none; }
.bx-grain { position: fixed; inset: 0; z-index: 4; pointer-events: none; mix-blend-mode: overlay; background-size: 128px 128px; }
.bx-vignette { position: fixed; inset: 0; z-index: 4; pointer-events: none; background: radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.65) 100%); }
.bx-hud { position: fixed; inset: 0; z-index: 9; pointer-events: none; }
.bx-icon { position: absolute; top: max(16px, env(safe-area-inset-top)); left: 50%; transform: translateX(-50%); width: 44px; height: 44px; pointer-events: auto; cursor: pointer; }
.bx-icon svg { width: 100%; height: 100%; overflow: visible; }
.bx-icon .ring { fill: none; stroke: var(--accent-hi); stroke-width: 3; stroke-dasharray: 126; stroke-dashoffset: 126; transform: rotate(-90deg); transform-origin: 22px 22px; }
.bx-side { position: absolute; top: 50%; width: 46px; height: 46px; margin-top: -23px; opacity: 0; transition: opacity .4s; }
.bx-side svg { width: 100%; height: 100%; }
.bx-side.l { left: max(18px, env(safe-area-inset-left)); } .bx-side.r { right: max(18px, env(safe-area-inset-right)); transform: scaleX(-1); }
.bx-side.on { opacity: .85; } .bx-side.hit svg path { fill: var(--accent-hi); }
.bx-side.t-alternate { animation: bxPulse .5s infinite; } .bx-side.r.t-alternate { animation-delay: .25s; }
.bx-side.t-together, .bx-side.t-breathe { animation: bxPulse 1.2s infinite; }
.bx-side.t-single.l { animation: bxPulse .6s infinite; }
.bx-side.t-hold { animation: none; opacity: 1; } .bx-side.r.t-holdTap { animation: bxPulse .4s infinite; } .bx-side.l.t-holdTap { opacity: 1; }
@keyframes bxPulse { 0%, 100% { opacity: .25; } 50% { opacity: 1; } }
.bx-screen { position: fixed; inset: 0; z-index: 20; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 24px; gap: 14px; background: rgba(0,0,0,.82); }
.bx-hidden { display: none !important; }
.bx-title { font-family: var(--bx-title-font, Georgia, "Times New Roman", serif); font-size: clamp(54px, 11vw, 120px); color: var(--accent); line-height: 1; }
.bx-kicker { font-size: 20px; letter-spacing: .25em; text-transform: uppercase; color: var(--muted); }
.bx-btn { font: inherit; font-size: 26px; letter-spacing: .12em; text-transform: uppercase; color: #000; background: var(--fg); border: 0; padding: 12px 34px 8px; cursor: pointer; }
.bx-btn:hover { background: var(--accent-hi); color: #fff; } .bx-btn:disabled { opacity: .4; }
.bx-btn.ghost { background: transparent; color: var(--fg); border: 1px solid rgba(242,236,230,.35); font-size: 20px; padding: 8px 18px 5px; }
.bx-hint { font-size: 20px; color: var(--muted); letter-spacing: .06em; max-width: 40em; }
.bx-small { font-family: system-ui, sans-serif; font-size: 12px; color: rgba(242,236,230,.45); max-width: 34em; line-height: 1.5; }
.bx-outcome { font-size: clamp(40px, 7vw, 72px); color: var(--accent-hi); line-height: 1; }
.bx-secrets { display: flex; gap: 10px; justify-content: center; margin: 6px 0; }
.bx-secrets i { width: 26px; height: 26px; border: 1px solid rgba(242,236,230,.3); transform: rotate(45deg); display: block; }
.bx-secrets i.got { background: var(--accent-hi); border-color: var(--accent-hi); }
.bx-row { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
.bx-toast { position: fixed; left: 50%; top: 18%; transform: translateX(-50%); z-index: 15; font-size: 30px; letter-spacing: .14em; color: var(--accent-hi); opacity: 0; transition: opacity .5s; pointer-events: none; text-transform: uppercase; }
.bx-toast.show { opacity: 1; }
.bx-side svg path { transition: fill .12s; } .bx-side.bad svg path { fill: #6d6a6a; }
.bx-edge { position: fixed; top: 0; bottom: 0; width: 38vw; z-index: 6; pointer-events: none; opacity: 0; }
.bx-edge.l { left: 0; background: radial-gradient(ellipse at left center, color-mix(in srgb, var(--accent-hi) 55%, transparent), transparent 65%); }
.bx-edge.r { right: 0; background: radial-gradient(ellipse at right center, color-mix(in srgb, var(--accent-hi) 55%, transparent), transparent 65%); }
.bx-flash { position: fixed; inset: 0; z-index: 7; background: #fff; opacity: 0; pointer-events: none; mix-blend-mode: screen; }
.bx-icon .meter { fill: none; stroke: var(--accent); stroke-width: 2; stroke-dasharray: 144.5; stroke-dashoffset: 144.5; transform: rotate(-90deg); transform-origin: 22px 22px; opacity: .8; }
.bx-bar-ui { position: absolute; top: calc(max(16px, env(safe-area-inset-top)) + 54px); left: 50%; width: min(46vw, 420px); height: 4px; transform: translateX(-50%); background: rgba(255,255,255,.14); opacity: 0; transition: opacity .4s; }
.bx-bar-ui i { position: absolute; inset: 0; right: auto; width: 0; background: var(--accent-hi); box-shadow: 0 0 10px var(--accent-hi); }
.bx-choices { position: absolute; left: 0; right: 0; bottom: 18%; display: flex; justify-content: space-between; padding: 0 8vw; gap: 4vw; opacity: 0; transition: opacity .3s; }
.bx-choices div { max-width: 34vw; font-size: clamp(18px, 2.4vw, 30px); letter-spacing: .04em; padding: 10px 16px 6px; border: 1px solid rgba(242,236,230,.35); background: rgba(0,0,0,.45); transition: transform .15s, background .15s, color .15s, opacity .3s; }
.bx-choices div.sel { background: var(--accent-hi); color: #fff; transform: scale(1.08); border-color: var(--accent-hi); }
.bx-choices.decided div:not(.sel) { opacity: .15; }
.bx-caption { position: absolute; left: 0; right: 0; bottom: 9%; text-align: center; font-size: clamp(18px, 2.2vw, 28px); letter-spacing: .06em; text-shadow: 0 1px 12px #000; opacity: 0; transition: opacity .3s; padding: 0 16px; }
.bx-chapters { position: fixed; left: 3vw; right: 3vw; bottom: 14px; z-index: 25; display: flex; gap: 3px; height: 18px; align-items: flex-end; opacity: 0; transition: opacity .35s; cursor: pointer; }
.bx-chapters.on { opacity: 1; }
.bx-chapters .seg { position: relative; flex: 1 1 0; height: 4px; background: rgba(242,236,230,.25); transition: height .12s; }
.bx-chapters .seg:hover { height: 9px; }
.bx-chapters .seg i { position: absolute; inset: 0; right: auto; width: 0; background: var(--accent-hi); }
.bx-chapters .seg.cur { background: rgba(242,236,230,.4); }
.bx-chapters .tip { position: absolute; bottom: 22px; transform: translateX(-50%); white-space: nowrap; font-size: 13px; letter-spacing: .12em; text-transform: uppercase; background: rgba(0,0,0,.8); padding: 6px 10px 4px; pointer-events: none; opacity: 0; transition: opacity .15s; }
.bx-chapters:hover .tip { opacity: 1; }
`;

export class PieceUI {
  constructor(root) {
    if (!document.getElementById('bxCss')) { const s = document.createElement('style'); s.id = 'bxCss'; s.textContent = CSS; document.head.append(s); }
    this.root = document.createElement('div'); this.root.className = 'bx-ui';
    this.root.innerHTML = `<div class="bx-grain"></div><div class="bx-vignette"></div>
      <div class="bx-bar" data-b="l" style="left:0;top:0;bottom:0"></div><div class="bx-bar" data-b="r" style="right:0;top:0;bottom:0"></div>
      <div class="bx-bar" data-b="t" style="left:0;right:0;top:0"></div><div class="bx-bar" data-b="b" style="left:0;right:0;bottom:0"></div>
      <div class="bx-edge l"></div><div class="bx-edge r"></div><div class="bx-flash"></div>
      <div class="bx-fade"></div><div class="bx-toast"></div>
      <div class="bx-hud"><div class="bx-icon"></div><div class="bx-side l">${CHEVRON}</div><div class="bx-side r">${CHEVRON}</div>
        <div class="bx-bar-ui"><i></i></div><div class="bx-choices"><div data-c="0"></div><div data-c="1"></div></div><div class="bx-caption"></div></div>
      <div class="bx-chapters"></div><section class="bx-screen" data-s="start"></section><section class="bx-screen bx-hidden" data-s="end"></section>`;
    root.append(this.root);
    this.q = (s) => this.root.querySelector(s);
    this.bars = { l: this.q('[data-b=l]'), r: this.q('[data-b=r]'), t: this.q('[data-b=t]'), b: this.q('[data-b=b]') };
    // Film grain: 4 pre-rendered tiles cycled at 24 fps.
    this.grainTiles = Array.from({ length: 4 }, () => {
      const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), img = g.createImageData(128, 128);
      for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
      g.putImageData(img, 0, 0); return `url(${c.toDataURL()})`;
    });
    let gi = 0; setInterval(() => { this.q('.bx-grain').style.backgroundImage = this.grainTiles[gi = (gi + 1) % 4]; }, 1000 / 24);
    this.holdStart = null; this.onExit = null;
    const icon = this.q('.bx-icon');
    icon.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.holdStart = performance.now(); });
    addEventListener('pointerup', () => { this.holdStart = null; });
  }

  configure(ui = {}, { secretsHave = () => false } = {}) {
    this.cfg = ui; this.secretsHave = secretsHave;
    if (ui.accent) this.root.style.setProperty('--accent', ui.accent);
    if (ui.accentHi) this.root.style.setProperty('--accent-hi', ui.accentHi);
    if (ui.font) this.root.style.setProperty('--bx-font', ui.font);
    if (ui.titleFont) this.root.style.setProperty('--bx-title-font', ui.titleFont);
    const iconSvg = ui.phaseIconSvg || ICONS[ui.phaseIcon || 'diamond'] || '';
    this.q('.bx-icon').innerHTML = iconSvg ? `<svg viewBox="0 0 44 44" aria-hidden="true"><circle class="meter" cx="22" cy="22" r="23"/><circle class="ring" cx="22" cy="22" r="20"/>${iconSvg}</svg>` : '';
    const ch = ui.choices || {};
    this.q('[data-c="0"]').textContent = ch.left || ''; this.q('[data-c="1"]').textContent = ch.right || '';
    this.q('.bx-icon').title = 'Hold 3 s to go back to the menu';
    const s = ui.start || {};
    this.q('[data-s=start]').innerHTML = `${s.kicker ? `<div class="bx-kicker">${esc(s.kicker)}</div>` : ''}
      <div class="bx-title">${esc(s.title || 'Untitled')}</div>${s.subtitle ? `<div class="bx-kicker">${esc(s.subtitle)}</div>` : ''}
      <button class="bx-btn" data-a="play" disabled>…</button>${s.hint ? `<p class="bx-hint">${esc(s.hint)}</p>` : ''}<p class="bx-small" data-a="note"></p>`;
    this.q('.bx-grain').style.opacity = ui.grain ?? 0.1;
    this.q('.bx-vignette').style.display = ui.vignette === false ? 'none' : '';
  }

  ready(label = 'Play', onPlay) { const b = this.q('[data-a=play]'); b.disabled = false; b.textContent = (this.cfg.start?.button) || label; b.onclick = onPlay; }
  note(text) { const n = this.q('[data-a=note]'); if (n) n.textContent = text || ''; }
  showStart(on) { this.q('[data-s=start]').classList.toggle('bx-hidden', !on); }

  showEnd(outcome, { onReplay, onReplayFrom }) {
    const e = this.cfg.end || {}, o = (e.outcomes || {})[outcome] || { title: outcome || '—', text: '' };
    const secrets = (this.cfg.secrets || []).map((s) => `<i class="${this.secretsHave(s.id) ? 'got' : ''}" title="${esc(this.secretsHave(s.id) ? s.name : '?')}"></i>`).join('');
    const el = this.q('[data-s=end]');
    el.innerHTML = `${e.kicker ? `<div class="bx-kicker">${esc(e.kicker)}</div>` : ''}<div class="bx-outcome">${esc(o.title)}</div>
      <p class="bx-hint">${esc(o.text || '')}</p>${secrets ? `<div class="bx-secrets">${secrets}</div>` : ''}
      <div class="bx-row"><button class="bx-btn" data-a="again">${esc(e.replay || 'Again')}</button>
      ${e.replayFrom ? `<button class="bx-btn ghost" data-a="from">${esc(e.replayFrom.label)}</button>` : ''}</div>`;
    el.querySelector('[data-a=again]').onclick = onReplay;
    el.querySelector('[data-a=from]')?.addEventListener('click', () => onReplayFrom(e.replayFrom.t));
    el.classList.remove('bx-hidden');
  }
  /**
   * Chapter timeline (YouTube-like, split in parts): click a part to jump there.
   * @param list [{t, title}] sorted · from/to: piece range · onSeek(t)
   */
  chapters(list = [], from = 0, to = 1, onSeek = null) {
    const el = this.q('.bx-chapters'); el.innerHTML = '';
    this.chap = null; if (!list.length || !onSeek) return;
    const parts = list.map((c, i) => ({ ...c, end: list[i + 1]?.t ?? to })).filter((c) => c.end > c.t);
    const tip = document.createElement('div'); tip.className = 'tip';
    parts.forEach((c) => {
      const seg = document.createElement('div'); seg.className = 'seg'; seg.style.flexGrow = String(c.end - c.t);
      seg.innerHTML = '<i></i>'; seg.title = c.title;
      seg.onpointerdown = (e) => { e.stopPropagation(); e.preventDefault(); onSeek(c.t); };
      seg.onpointerenter = () => { tip.textContent = c.title; const r = seg.getBoundingClientRect(), R = el.getBoundingClientRect(); tip.style.left = `${r.left - R.left + r.width / 2}px`; };
      el.append(seg); c.el = seg; c.fill = seg.firstChild;
    });
    el.append(tip);
    this.chap = { el, parts, idleAt: 0 };
    const wake = (e) => { if (!e || e.clientY > innerHeight * 0.8) this.chap.idleAt = performance.now(); };
    addEventListener('pointermove', wake); wake();
  }
  /** Update the chapter timeline: t = piece time · always = keep visible (menus). */
  progress(t, always = false) {
    const c = this.chap; if (!c) return;
    for (const p of c.parts) { const k = Math.max(0, Math.min(1, (t - p.t) / (p.end - p.t))); p.fill.style.width = `${(k * 100).toFixed(2)}%`; p.el.classList.toggle('cur', t >= p.t && t < p.end); }
    c.el.classList.toggle('on', always || performance.now() - c.idleAt < 2500);
  }

  hideEnd() { this.q('[data-s=end]').classList.add('bx-hidden'); }

  teach(pattern) {
    const sides = [this.q('.bx-side.l'), this.q('.bx-side.r')];
    sides.forEach((s) => s.className = s.className.replace(/\bt-\w+/g, '').trim());
    if (!pattern) return;
    sides.forEach((s) => s.classList.add('t-' + pattern));
    clearTimeout(this._teach); this._teach = setTimeout(() => sides.forEach((s) => s.classList.remove('t-' + pattern)), 2600);
  }
  indicators(on) { this.q('.bx-side.l').classList.toggle('on', on); this.q('.bx-side.r').classList.toggle('on', on); this.indOn = on; }

  /** A press happened (called immediately from the input event — zero added latency). */
  flash(lane, haptic = true) {
    this.fx ||= { punch: [0, 0], shake: [0, 0], edge: [0, 0], pending: [false, false], bad: [false, false] };
    this.fx.punch[lane] = 1; this.fx.pending[lane] = true; this.fx.edge[lane] = 1;
    const el = this.q(lane ? '.bx-side.r' : '.bx-side.l'); el.classList.add('hit'); clearTimeout(this['_h' + lane]); this['_h' + lane] = setTimeout(() => el.classList.remove('hit'), 110);
    if (haptic && this.cfg?.haptics !== false && navigator.vibrate) try { navigator.vibrate(8); } catch (e) { /* not allowed */ }
  }
  toast(text) { const t = this.q('.bx-toast'); t.textContent = text; t.classList.add('show'); clearTimeout(this._toast); this._toast = setTimeout(() => t.classList.remove('show'), 2600); }

  /**
   * Frame-level presentation: aspect bars, fade, flash, plus the reactive HUD driven by ui.* bindings:
   *   ui.intensity 0..1  how hard the player is pushing → indicators grow/glow, meter ring around the phase icon
   *   ui.quality  -1..1  was the last press right? (>0 bright accent, <0 grey + shake)
   *   ui.pulse     0..1  beat pulse on the phase icon      ui.bar 0..1 (−1 hidden)   ui.choice −2 hidden / −1 open / 0 / 1
   *   ui.caption   text  (empty = hidden)
   */
  frame({ aspect = 0, fade = 0, flash = 0 }, u = {}, dt = 0.016) {
    const fx = this.fx ||= { punch: [0, 0], shake: [0, 0], edge: [0, 0], pending: [false, false], bad: [false, false] };
    const sides = [this.q('.bx-side.l'), this.q('.bx-side.r')], edges = [this.q('.bx-edge.l'), this.q('.bx-edge.r')];
    const inten = Math.max(0, Math.min(1, u.intensity || 0));
    for (let i = 0; i < 2; i++) {
      if (fx.pending[i]) { fx.bad[i] = (u.quality ?? 1) < 0; if (fx.bad[i]) fx.shake[i] = 1; fx.pending[i] = false; }
      const k = 1 - Math.exp(-dt * 9);
      fx.punch[i] -= fx.punch[i] * k; fx.shake[i] -= fx.shake[i] * (1 - Math.exp(-dt * 7)); fx.edge[i] -= fx.edge[i] * (1 - Math.exp(-dt * 6));
      const p = fx.punch[i], s = 1 + 0.38 * p + 0.16 * inten, rot = (i ? 1 : -1) * 10 * p * (fx.bad[i] ? 0 : 1);
      const jx = fx.shake[i] * Math.sin(performance.now() / 18) * 7;
      sides[i].style.transform = `translateX(${jx.toFixed(1)}px) ${i ? 'scaleX(-1) ' : ''}scale(${s.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
      const glow = fx.bad[i] && p > 0.05 ? 0 : 4 + 18 * inten + 26 * p;
      sides[i].style.filter = `drop-shadow(0 0 ${glow.toFixed(0)}px var(--accent-hi))`;
      sides[i].classList.toggle('bad', fx.bad[i] && p > 0.05);
      if (this.indOn) sides[i].style.opacity = (0.45 + 0.4 * inten + 0.5 * p).toFixed(2); else sides[i].style.opacity = '';
      edges[i].style.opacity = (fx.bad[i] ? 0.15 : 0.55) * fx.edge[i] * (this.indOn ? 1 : 0);
    }
    const icon = this.q('.bx-icon'); icon.style.transform = `translateX(-50%) scale(${(1 + 0.14 * (u.pulse || 0)).toFixed(3)})`;
    const meter = this.q('.bx-icon .meter'); if (meter) meter.style.strokeDashoffset = (144.5 * (1 - inten)).toFixed(1);
    this.q('.bx-flash').style.opacity = Math.max(0, Math.min(1, flash)).toFixed(3);
    const bar = this.q('.bx-bar-ui'); bar.style.opacity = u.bar >= 0 ? 1 : 0; bar.firstElementChild.style.width = `${Math.max(0, Math.min(1, u.bar || 0)) * 100}%`;
    const ch = this.q('.bx-choices'); ch.style.opacity = u.choice > -2 ? 1 : 0; ch.classList.toggle('decided', u.choice >= 0);
    ch.children[0].classList.toggle('sel', u.choice === 0); ch.children[1].classList.toggle('sel', u.choice === 1);
    const cap = this.q('.bx-caption'); if (cap.textContent !== (u.caption || '')) cap.textContent = u.caption || ''; cap.style.opacity = u.caption ? 1 : 0;
    const W = innerWidth, H = innerHeight;
    const side = aspect > 0 && W / H > aspect ? (W - H * aspect) / 2 : 0, top = aspect > 0 && W / H < aspect ? (H - W / aspect) / 2 : 0;
    this.bars.l.style.width = this.bars.r.style.width = side.toFixed(1) + 'px';
    this.bars.t.style.height = this.bars.b.style.height = top.toFixed(1) + 'px';
    this.q('.bx-fade').style.opacity = Math.max(0, Math.min(1, fade)).toFixed(3);
    // hold-to-exit ring
    const k = this.holdStart ? Math.min(1, (performance.now() - this.holdStart) / 3000) : 0;
    const ring = this.q('.bx-icon .ring'); if (ring) ring.style.strokeDashoffset = (126 * (1 - k)).toFixed(1);
    if (k >= 1) { this.holdStart = null; this.onExit?.(); }
  }
}
