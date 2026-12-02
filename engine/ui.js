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
`;

export class PieceUI {
  constructor(root) {
    if (!document.getElementById('bxCss')) { const s = document.createElement('style'); s.id = 'bxCss'; s.textContent = CSS; document.head.append(s); }
    this.root = document.createElement('div'); this.root.className = 'bx-ui';
    this.root.innerHTML = `<div class="bx-grain"></div><div class="bx-vignette"></div>
      <div class="bx-bar" data-b="l" style="left:0;top:0;bottom:0"></div><div class="bx-bar" data-b="r" style="right:0;top:0;bottom:0"></div>
      <div class="bx-bar" data-b="t" style="left:0;right:0;top:0"></div><div class="bx-bar" data-b="b" style="left:0;right:0;bottom:0"></div>
      <div class="bx-fade"></div><div class="bx-toast"></div>
      <div class="bx-hud"><div class="bx-icon"></div><div class="bx-side l">${CHEVRON}</div><div class="bx-side r">${CHEVRON}</div></div>
      <section class="bx-screen" data-s="start"></section><section class="bx-screen bx-hidden" data-s="end"></section>`;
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
    this.q('.bx-icon').innerHTML = iconSvg ? `<svg viewBox="0 0 44 44" aria-hidden="true"><circle class="ring" cx="22" cy="22" r="20"/>${iconSvg}</svg>` : '';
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
  hideEnd() { this.q('[data-s=end]').classList.add('bx-hidden'); }

  teach(pattern) {
    const sides = [this.q('.bx-side.l'), this.q('.bx-side.r')];
    sides.forEach((s) => s.className = s.className.replace(/\bt-\w+/g, '').trim());
    if (!pattern) return;
    sides.forEach((s) => s.classList.add('t-' + pattern));
    clearTimeout(this._teach); this._teach = setTimeout(() => sides.forEach((s) => s.classList.remove('t-' + pattern)), 2600);
  }
  indicators(on) { this.q('.bx-side.l').classList.toggle('on', on); this.q('.bx-side.r').classList.toggle('on', on); }
  flash(lane) { const el = this.q(lane ? '.bx-side.r' : '.bx-side.l'); el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 90); }
  toast(text) { const t = this.q('.bx-toast'); t.textContent = text; t.classList.add('show'); clearTimeout(this._toast); this._toast = setTimeout(() => t.classList.remove('show'), 2600); }

  /** Frame-level presentation: aspect bars, fade, grain. */
  frame({ aspect = 0, fade = 0 }) {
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
