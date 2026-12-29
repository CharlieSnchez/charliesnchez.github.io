// Ludo — Piece UI (configured from piece.json → "ui"; no code per piece)
//
//   ui.start   { kicker, title, subtitle, hint, button }
//   ui.phaseIcon   "diamond" | "heart" | "none"  — or ui.phaseIconSvg: "<svg …>" (paste your own)
//   ui.end     { kicker, sheet: "escape", outcomes: { escaped: { title, text }, … }, replay, replayFrom: { label, t },
//                report: [{ sheet, marks (formula, 0..3), text: { <outcome>: "… {formula} …" } }] }  a row per scene: icon (the secret, lit if found), title, what happened, its marks; click = replay from there
//                reveal: seconds the end screen takes to unfold, line by line (0 = at once) · confirm: true asks before replaying a scene
//   ui.secrets [ { id, name, icon } ]   ui.font, ui.accent, ui.titleFont, ui.fontsUrl (a stylesheet URL, e.g. Google Fonts)
//   ui.cue, ui.cueHi: colour of the input cues (HUD icon, side buttons, prompt rings, press glow, bars, gauge); default accent / accentHi.
//     Pick one that reads against the piece's dominant colour (e.g. cyan on a red sky) and keep accent for titles and branding
//   ui.cueInk: the HUD icon's own colour (default: the cue, paler) · ui.cueShade 0..1: a soft dark patch behind the HUD's icons, so cues read over their own hue (red on a red sky)
//   ui.cueIcons true: the trio HUD's picture icons (ui.icons) are drawn as silhouettes in the cue colour, so red art reads on a red sky
//   ui.hud "classic" (side chevrons) | "trio" (top-centre ◇ icon ◇; the icon is the current chapter's "icon")
//   ui.choiceStyle "boxes" | "chat" (message bubbles with ✓✓) · ui.choices { left, right, leftImage, rightImage } (pictures instead of text)
//   ui.barStyle "center" | "life" (ui.bar as a thin life line at the top left, with a diamond)
//   ui.barArt { icon, color }: pictures tiled in the black aspect bars, shown by the ui.barArt binding (0..1)
//   ui.captionStyle "subtitle" | "credit" (big bold uppercase names, as a video's opening credits; \n breaks lines), placed by the ui.captionAt binding
//   ui.cards [ { title, outline, lines: ["…"], dark } ]: full-screen title / credit cards shown by the ui.card binding (index, −1 = none):
//     title = big text in the title font and accent colour, outline = huge outlined letters under it, lines = small centred credits, dark = on black;
//     titleSize / outlineSize (× their size) gap (between both) and y (+ down; % of the screen's height) fit them round what the picture shows; shadow = colour of a hard offset shadow under the title
//     brush: the title painted by a dry brush instead of a font (strokes as text, see engine/brush.js; title stays as its spoken name), brushDry / brushRough 0..1;
//     color / outlineColor: the title's and the outline's own colours (default ui.accentHi), outlineWidth: × its line
//   chapters[].word (song time): the chapter's title, huge across the picture, landing on the first kick (else beat) after that time and
//     gone ui.wordHold seconds later (default 0.8) · chapters[].call: the word's own text, e.g. what to do (default: the title); long ones break in lines · chapters[].wordColor, ui.wordColor: its colour (default ui.accentHi)
//   ui.start.layout "card" | "poster" (full-screen title, brand on top, collectibles + volume buttons, credit at the bottom; click anywhere to play)
//   ui.icons { <name>: { full: "img", empty: "img" } | "img" }: pictures instead of the outline icons (HUD, chapters, secrets, bar art);
//     "full" when lit/found, "empty" otherwise · ui.start.titleImage / brandImage: pictures instead of the title / brand text
//   ui.start.backdrop { t, blend, sway, shot }: the title screen sits over the piece itself, held at song time t (default: where play
//     starts) with the world's own clock running (fire, motes, dancers…). sway { x, y, z (m), yaw, pitch, roll (°), period (s) }:
//     the camera floats on a closed path, a seamless loop. Play dissolves the title away over blend s (default 1.4) while the
//     camera eases back onto the shot, and the piece carries on from t. Bindings read fromTitle (1 for a run that began on it) to skip a fade-in.
//     shot: a static shot for the title's own camera; it moves onto the piece's while the title dissolves. Works with both layouts.
//   ui.start.backdrop.drive { speed, from, length, ease, boost, axis }: the title travels. The camera moves along axis (default +z) at speed m/s from
//     `from` metres (default 0; negative = it reaches the shot's own place later), slowing down for good near `length` (default 600), so it never jumps back.
//     Play speeds it up to the opening shot's own pace (+ boost m/s) in ease s (default 2). What travels along adds titleRun (metres) to its place in a
//     formula; titleSpeed (m/s) and titleTime (s) are there too. All are 0 once the opening shot ends
//   ui.start.press "button" (default) | "both": card layout without a button: the two sides pressed at once start (keys, two fingers, a pad; with a mouse, one
//     side right after the other). The lower texts (pressText, hint, credit) are small and sit inside the lower black band
//     (paths relative to the piece, like the song)
//   ui.iconX / ui.iconY bindings (0..1 across the picture; −1 = in its place on the HUD): tear the phase icon off the HUD and move it
//     over the picture as a game piece (ui.iconRot degrees, ui.iconScale) — e.g. a chisel sliding along the side of a sculpture
//   ui.prompt binding: a ring closes on a side's chevron to cue a press (-1 none · 0 left · 1 right · 2 both), ui.promptK 0..1 how far it has
//     closed (1 = press now: it lands on the chevron) · ui.balance binding: a needle on a gauge (-1..1; below -2 = hidden), e.g. a grind's balance
// Big keys at the sides (ui.keys { on, seconds }): at the start of each input sheet, the key of each side (A / D, the pad's button, or the half of
//   the screen on a touch screen) pressed the way sheet.teach says; sheet.keys [left, right] = what each does, written under it.
//   While the sheet plays itself (assist) they show its real presses. ui.keyCue binding: call for a key at any time (-1 none · 0 left · 1 right · 2 both)
// Every text can be a plain string or { es: "…", en: "…" } — the visitor's browser language picks (fallback: en).
// Side indicators teach HOW to press when an input sheet starts (sheet.teach):
//   alternate · single · together · hold · holdTap · breathe

import { parseStrokes, drawBrush } from './brush.js';

export const LANG = ((typeof navigator !== 'undefined' && navigator.language) || 'en').slice(0, 2).toLowerCase();
/** Localised text: "text" or { es, en, … } → string in the visitor's language. */
export const tr = (v) => (v == null ? '' : typeof v === 'object' && !Array.isArray(v) ? (v[LANG] ?? v.en ?? Object.values(v)[0] ?? '') : String(v));

// Outline icons (44×44, stroke = currentColor) for phases and collectibles.
export const WORD_OUT = 0.35;   // seconds a chapter word takes to leave
export const ICON_LIBRARY = {
  wine: '<path d="M14 7 H30 C30 17 27 22 22 22 C17 22 14 17 14 7 Z M22 22 V35 M15 37 H29"/>',
  shuriken: '<path d="M22 4 L25 17 L38 14 L28 23 L35 36 L22 29 L9 36 L16 23 L6 14 L19 17 Z"/><circle cx="22" cy="21" r="3"/>',
  ashtray: '<path d="M6 25 H38 L35 33 H9 Z M10 25 C12 19 32 19 34 25 M26 22 L37 13"/><path d="M37 13 L39 11" stroke-dasharray="1 2"/>',
  mortar: '<path d="M9 22 H35 C35 30 30 35 22 35 C14 35 9 30 9 22 Z M16 35 L14 39 H30 L28 35 M25 21 L34 7 L37 9 L28 22"/>',
  clock: '<circle cx="22" cy="23" r="14"/><path d="M22 14 V23 L28 27 M18 6 H26 M22 6 V9"/>',
  burger: '<path d="M9 19 C9 10 35 10 35 19 Z M8 23 H36 M9 27 C14 25 18 29 22 27 C26 25 30 29 35 27 M9 31 H35 C35 35 33 36 30 36 H14 C11 36 9 35 9 31 Z"/>',
  skull: '<path d="M22 6 C13 6 8 12 8 20 C8 25 11 28 14 29 V35 H30 V29 C33 28 36 25 36 20 C36 12 31 6 22 6 Z M18 35 V31 M22 35 V31 M26 35 V31"/><circle cx="16.5" cy="20" r="3.4"/><circle cx="27.5" cy="20" r="3.4"/>',
  king: '<rect x="9" y="5" width="26" height="34" rx="2"/><path d="M14 18 L16 11 L19 15 L22 10 L25 15 L28 11 L30 18 Z M22 23 L26 28 L22 33 L18 28 Z"/>',
  figure: '<rect x="5" y="5" width="34" height="34"/><circle cx="20" cy="12" r="3"/><path d="M20 15 V27 L16 37 M20 27 L25 37 M20 18 L12 24 M20 18 L28 16 L36 20"/>',
  heart: '<path d="M22 36 C10 27 6 20 9 14 C12 8 19 9 22 15 C25 9 32 8 35 14 C38 20 34 27 22 36 Z"/>',
  snake: '<path d="M8 38 H27 C34 38 34 29 27 29 H16 C9 29 9 20 16 20 H26 C31 20 33 16 31 12 C29 8 23 8 22 12"/><path d="M33 13 L37 11 M33 13 L37 15" /><circle cx="29.5" cy="11.5" r="0.8"/>',
};
let IMG = {};   // ui.icons, resolved to URLs (set by configure)
const iconImg = (name, state = 'full') => { const v = IMG[name]; return !v ? '' : typeof v === 'string' ? v : v[state] || v.full || v.empty || ''; };
const icon44 = (name, state = 'full') => (iconImg(name, state) ? `<img class="ic img" src="${esc(iconImg(name, state))}" alt="" draggable="false">` : ICON_LIBRARY[name] ? `<svg viewBox="0 0 44 44" aria-hidden="true" class="ic"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${ICON_LIBRARY[name]}</g></svg>` : '');
const DIAMOND = '<svg viewBox="0 0 46 46" aria-hidden="true"><path class="dm" d="M23 5 L41 23 L23 41 L5 23 Z"/><path class="tk" d="M5 23 H31 M25 17 L31 23 L25 29"/></svg>';
const FINGER = '<svg viewBox="0 0 44 44" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 39 C14 34 10 30 9 27 C9 24 13 24 15 27 L17 29 V15 C17 11 23 11 23 15 V24 L31 26 C34 27 35 29 34 32 L32 39"/><path d="M12 15 C12 2 28 2 28 15"/></g></svg>';
const SPEAKER = '<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M9 17 H16 L25 9 V35 L16 27 H9 Z" fill="currentColor"/><path d="M30 16 C33 19 33 25 30 28 M33 12 C38 17 38 27 33 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const CUBE = '<svg viewBox="0 0 44 44" aria-hidden="true" class="cube"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M22 4 L38 13 V31 L22 40 L6 31 V13 Z M22 22 L6 13 M22 22 V40 M22 22 L33 16"/></g></svg>';

const ICONS = {
  diamond: '<path d="M22 6 L36 22 L22 38 L8 22 Z" fill="none" stroke="var(--cue)" stroke-width="2.4"/><path d="M22 14 C26 18 26 22 22 30 C18 22 18 18 22 14 Z" fill="var(--cue)"/>',
  heart: '<path d="M22 36 C10 27 6 20 9 14 C12 8 19 9 22 15 C25 9 32 8 35 14 C38 20 34 27 22 36 Z" fill="none" stroke="var(--cue)" stroke-width="2.4"/>',
  none: '',
};
const CHEVRON = '<svg viewBox="0 0 46 46" aria-hidden="true"><path d="M30 6 L12 23 L30 40 L30 30 L22 23 L30 16 Z" fill="var(--cue)"/></svg>';
const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const CSS = `
.bx-ui { --accent: #c8102e; --accent-hi: #ff3048; --fg: #f2ece6; --muted: rgba(242,236,230,.6); font-family: var(--bx-font, "teko", sans-serif); color: var(--fg); }
.bx-hud, .bx-edge, .bx-bar-ui { --cue: var(--bx-cue, var(--accent)); --cue-hi: var(--bx-cue-hi, var(--bx-cue, var(--accent-hi)));  }   /* input cues (ui.cue / ui.cueHi), accent by default */
.bx-bar { position: fixed; background: #000; z-index: 5; pointer-events: none; overflow: hidden; }
.bx-art { position: absolute; inset: 0; opacity: 0; background-repeat: repeat; background-position: center; background-size: 96px 96px; }
.bar-life .bx-bar-ui { left: max(22px, env(safe-area-inset-left)); top: max(20px, env(safe-area-inset-top)); transform: none; width: min(30vw, 300px); height: 2px; background: color-mix(in srgb, var(--cue) 22%, transparent); }
.bar-life .bx-bar-ui::before { content: ''; position: absolute; left: -14px; top: -5px; width: 8px; height: 8px; border: 1.6px solid var(--cue-hi); transform: rotate(45deg); }
.bx-fade { position: fixed; inset: 0; z-index: 8; background: #000; pointer-events: none; }
.bx-grain { position: fixed; inset: 0; z-index: 4; pointer-events: none; mix-blend-mode: overlay; background-size: 128px 128px; }
.bx-vignette { position: fixed; inset: 0; z-index: 4; pointer-events: none; background: radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.65) 100%); }
.bx-hud { position: fixed; inset: 0; z-index: 9; pointer-events: none; }
.bx-icon { position: absolute; top: max(16px, env(safe-area-inset-top)); left: 50%; transform: translateX(-50%); width: 44px; height: 44px; pointer-events: auto; cursor: pointer; }
.bx-icon svg { width: 100%; height: 100%; overflow: visible; }
.bx-icon .ring { fill: none; stroke: var(--cue-hi); stroke-width: 3; stroke-dasharray: 126; stroke-dashoffset: 126; transform: rotate(-90deg); transform-origin: 22px 22px; }
.bx-side { position: absolute; top: 50%; width: 46px; height: 46px; margin-top: -23px; opacity: 0; transition: opacity .4s; }
.bx-side svg { width: 100%; height: 100%; }
.bx-side.l { left: max(18px, env(safe-area-inset-left)); } .bx-side.r { right: max(18px, env(safe-area-inset-right)); transform: scaleX(-1); }
.bx-side.on { opacity: .85; } .bx-side.hit svg path { fill: var(--cue-hi); }
.bx-side.t-alternate { animation: bxPulse .5s infinite; } .bx-side.r.t-alternate { animation-delay: .25s; }
.bx-side.t-together, .bx-side.t-breathe { animation: bxPulse 1.2s infinite; }
.bx-side.t-single.l { animation: bxPulse .6s infinite; }
.bx-side.t-hold { animation: none; opacity: 1; } .bx-side.r.t-holdTap { animation: bxPulse .4s infinite; } .bx-side.l.t-holdTap { opacity: 1; }
@keyframes bxPulse { 0%, 100% { opacity: .25; } 50% { opacity: 1; } }
.bx-side:not(.on) { animation: none !important; }
.bx-screen { position: fixed; inset: 0; z-index: 20; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 24px; gap: 14px; background: rgba(0,0,0,.82); }
.bx-hidden { display: none !important; }
/* title screen over the live piece (ui.start.backdrop) */
.bx-screen.backdrop { background: linear-gradient(to top, rgba(0,0,0,.72), rgba(0,0,0,.18) 46%, rgba(0,0,0,0) 70%), radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(0,0,0,.35) 100%); justify-content: flex-end; padding-bottom: max(9vh, env(safe-area-inset-bottom)); transition: opacity var(--bx-blend, 1.4s) ease-in-out; }
.bx-screen.backdrop .bx-title { text-shadow: 0 4px 40px rgba(0,0,0,.35); }
.bx-screen.backdrop .bx-kicker, .bx-screen.backdrop .bx-hint { color: var(--fg); text-shadow: 0 1px 3px rgba(0,0,0,.7), 0 1px 16px rgba(0,0,0,.7); }
.bx-screen.both { pointer-events: none; padding-bottom: calc(max(var(--bx-bar, 0px), 58px) + 3vh); gap: 10px; }
.bx-screen.both .bx-kicker { font-size: clamp(9px, 1.05vw, 14px); }
.bx-foot { position: absolute; left: 0; right: 0; bottom: 0; height: max(var(--bx-bar, 0px), 58px); display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 5px; padding: 0 16px max(9px, env(safe-area-inset-bottom)); color: var(--fg); }
.bx-foot p { margin: 0; }
:has(> .bx-screen.both:not(.bx-hidden):not(.leaving)) :is(.bx-chapters, .bx-icon) { opacity: 0 !important; pointer-events: none; }
.bx-go { display: flex; align-items: center; gap: 12px; font-size: 11px; line-height: 1; letter-spacing: .2em; text-transform: uppercase; }
.bx-go span { animation: bxGo 2.4s ease-in-out infinite; } @keyframes bxGo { 0%, 100% { opacity: .5; } 50% { opacity: 1; } }
.bx-go i { font-style: normal; letter-spacing: 0; width: 20px; height: 20px; display: grid; place-items: center; border: 1px solid rgba(242,236,230,.5); border-radius: 4px; transition: background .12s, color .12s, transform .12s; }
.bx-go i.on { background: var(--fg); color: #000; transform: scale(1.12); }
.bx-foot .bx-fine { font-size: 9px; line-height: 1.35; letter-spacing: .04em; opacity: .55; max-width: 96vw; }
.bx-screen.wait .bx-go { opacity: .25; }
.bx-glow { position: absolute; top: 0; bottom: 0; width: 34vw; opacity: 0; transition: opacity .18s; } .bx-glow.on { opacity: 1; }
.bx-glow.l { left: 0; background: linear-gradient(to right, rgba(255,240,225,.26), transparent); } .bx-glow.r { right: 0; background: linear-gradient(to left, rgba(255,240,225,.26), transparent); }
@media (max-height: 420px) { .bx-foot { gap: 1px; padding-bottom: 2px; } .bx-go i { width: 13px; height: 13px; border-radius: 3px; } .bx-go { font-size: 9px; } .bx-foot .bx-fine { font-size: 7px; line-height: 1.2; } .bx-foot .bx-fine:not([data-a]) { display: none; } }
.bx-screen.leaving { opacity: 0; pointer-events: none; }
.bx-screen.leaving .bx-title { transform: translateY(-2vh) scale(1.04); filter: blur(6px); transition: transform var(--bx-blend, 1.4s) ease-in, filter var(--bx-blend, 1.4s) ease-in; }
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
.bx-report { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 14px; width: min(920px, 92vw); margin: 4px 0 8px; }
.bx-report button { all: unset; box-sizing: border-box; display: grid; grid-template-columns: 34px 1fr auto; align-items: center; gap: 12px; padding: 7px 12px; text-align: left; cursor: pointer; border: 1px solid rgba(242,236,230,.14); background: rgba(0,0,0,.35); }
.bx-report button:hover, .bx-report button:focus-visible { border-color: var(--accent-hi); background: rgba(242,236,230,.07); }
.bx-report .ic { width: 32px; height: 32px; display: block; object-fit: contain; } .bx-report .med { opacity: .9; filter: grayscale(1) brightness(2.6); } .bx-report .med.got { opacity: 1; filter: none; }
.bx-report b { display: block; font-weight: inherit; font-size: 21px; letter-spacing: .06em; line-height: 1.1; color: var(--fg); } .bx-report small { display: block; font-size: 16px; line-height: 1.2; letter-spacing: .03em; color: #b9b3ad; }
.bx-report .mk { display: flex; gap: 9px; padding: 0 4px; } .bx-report .mk i { width: 9px; height: 9px; transform: rotate(45deg); border: 1px solid rgba(242,236,230,.45); } .bx-report .mk i.on { background: var(--accent-hi); border-color: var(--accent-hi); }
.bx-total { font-size: 20px; letter-spacing: .12em; color: var(--fg); }
@media (max-width: 640px) { .bx-report { grid-template-columns: 1fr; gap: 4px; } .bx-report button { padding: 5px 10px; } .bx-report b { font-size: 18px; } .bx-report small { font-size: 14px; } .bx-screen.report { justify-content: safe center; overflow-y: auto; gap: 8px; padding: 14px 12px; } }
@media (max-height: 520px) { .bx-screen.report { justify-content: safe center; overflow-y: auto; gap: 4px; padding: 6px 10px 22px; } .bx-screen.report .bx-kicker { display: none; } .bx-screen.report .bx-outcome { font-size: 30px; } .bx-screen.report .bx-hint, .bx-total { font-size: 15px; } .bx-report { grid-template-columns: 1fr 1fr; gap: 4px 8px; margin: 2px 0 4px; } .bx-report button { padding: 2px 10px; } .bx-report .ic { width: 24px; height: 24px; } .bx-report b { font-size: 17px; } .bx-report small { font-size: 13px; } .bx-screen.report .bx-btn { font-size: 18px; padding: 7px 24px 4px; } }
.bx-screen.report .bx-hint { margin: 0; }
.bx-screen.report { overflow-x: hidden !important; }
/* the end screen unfolds: --rv = seconds in all, --i = 0..1 its place in line */
@keyframes bxRise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes bxTitle { from { opacity: 0; letter-spacing: .22em; filter: blur(10px); } to { opacity: 1; letter-spacing: normal; filter: none; } }
@keyframes bxMark { from { opacity: 0; transform: rotate(45deg) scale(0); } 60% { opacity: 1; transform: rotate(45deg) scale(1.35); } to { opacity: 1; transform: rotate(45deg) scale(1); } }
@keyframes bxIn { from { opacity: 0; } to { opacity: 1; } }
.bx-screen.reveal { animation: bxIn calc(var(--rv) * .3) ease-out both; }
.bx-screen.reveal [data-i] { animation: bxRise calc(var(--rv) * .28) cubic-bezier(.2,.7,.2,1) calc(var(--rv) * .72 * var(--i)) both; }
.bx-screen.reveal .bx-outcome[data-i] { animation-name: bxTitle; animation-duration: calc(var(--rv) * .42); }
.bx-screen.reveal .mk i.on { animation: bxMark .45s ease-out calc(var(--rv) * (.72 * var(--i) + .16) + var(--k) * .09s) both; }
.bx-ask { position: fixed; inset: 0; z-index: 2; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(0,0,0,.72); animation: bxIn .22s ease-out both; }
.bx-ask > div { width: min(420px, 100%); box-sizing: border-box; padding: 26px 24px 22px; display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; background: #0b090a; border: 1px solid rgba(242,236,230,.22); animation: bxRise .32s cubic-bezier(.2,.7,.2,1) both; }
.bx-ask h2 { margin: 0; font: inherit; font-size: 32px; line-height: 1.1; color: var(--fg); } .bx-ask p { margin: 0 0 6px; font-size: 18px; line-height: 1.35; letter-spacing: .03em; color: #b9b3ad; }
.bx-ask .bx-btn { font-size: 20px; padding: 9px 22px 6px; border: 1px solid transparent; } .bx-ask .bx-btn.ghost { border-color: rgba(242,236,230,.35); } .bx-ask .bx-btn:focus-visible { outline: 2px solid var(--accent-hi); outline-offset: 3px; }
@media (prefers-reduced-motion: reduce) { .bx-screen.reveal, .bx-screen.reveal [data-i], .bx-screen.reveal .mk i.on, .bx-ask, .bx-ask > div { animation: none; } }
.bx-row { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
.bx-card { position: fixed; inset: 0; z-index: 6; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; pointer-events: none; opacity: 0; transition: opacity .6s; padding: 4vh 4vw; }
.bx-card.dark { background: #000; }
.bx-card .ct { font-family: var(--bx-title-font, Georgia, serif); font-weight: 900; font-size: calc(clamp(80px, 19vw, 300px) * var(--card-ts, 1)); line-height: .9; color: var(--accent-hi); text-shadow: .035em .035em 0 var(--card-shadow, transparent), 0 0 30px color-mix(in srgb, var(--accent) 50%, transparent); transform: skewX(-8deg); }
.bx-card .ct.brush { font-size: 0; transform: none; width: calc(var(--card-u) * 92 * var(--card-ts, 1)); } .bx-card .ct.brush canvas { display: block; width: 100%; }
.bx-card .co { font-family: "Helvetica Neue", Arial, sans-serif; font-weight: 800; font-size: calc(clamp(70px, 18vw, 280px) * var(--card-os, 1)); line-height: .82; letter-spacing: .04em; color: transparent; -webkit-text-stroke: calc(clamp(1px, .25vw, 3px) * var(--card-ow, 1)) var(--card-oc, var(--accent-hi)); margin-top: calc(var(--card-gap, 0vh) - .12em); }
/* painted cards keep their layout at any size: everything measured on the largest 16:9 frame that fits (--card-u = 1% of its width) */
.bx-card.brushed { --card-u: min(1vw, 1.778vh); } .bx-card.brushed .co { font-size: calc(var(--card-u) * 17.5 * var(--card-os, 1)); }
.bx-card .cl { margin-top: 2.2vh; font-size: clamp(11px, 1.35vw, 16px); line-height: 2; letter-spacing: .16em; text-transform: uppercase; color: #f2ece6; text-shadow: 0 1px 10px #000; }
.bx-card .cl b { color: var(--accent-hi); font-weight: normal; }
.bx-word { position: fixed; z-index: 4; pointer-events: none; display: none; white-space: pre; text-align: center; line-height: 1; font-family: var(--bx-title-font, Georgia, serif); font-size: 100px; text-transform: uppercase; color: var(--accent-hi); will-change: transform, opacity; }
.bx-toast { position: fixed; left: 50%; top: var(--bx-toast-top, 18%); text-shadow: 0 0 14px rgba(0,0,0,.75), 0 1px 3px rgba(0,0,0,.6); transform: translateX(-50%); z-index: 15; font-size: 30px; letter-spacing: .14em; color: var(--accent-hi); opacity: 0; transition: opacity .5s; pointer-events: none; text-transform: uppercase; }
.bx-toast.show { opacity: 1; }
.bx-side svg path { transition: fill .12s; } .bx-side.bad svg path { fill: #6d6a6a; }
.bx-edge { position: fixed; top: 0; bottom: 0; width: 38vw; z-index: 6; pointer-events: none; opacity: 0; }
.bx-edge.l { left: 0; background: radial-gradient(ellipse at left center, color-mix(in srgb, var(--cue-hi) 55%, transparent), transparent 65%); }
.bx-edge.r { right: 0; background: radial-gradient(ellipse at right center, color-mix(in srgb, var(--cue-hi) 55%, transparent), transparent 65%); }
.bx-flash { position: fixed; inset: 0; z-index: 7; background: #fff; opacity: 0; pointer-events: none; mix-blend-mode: screen; }
.bx-icon .meter { fill: none; stroke: var(--cue); stroke-width: 2; stroke-dasharray: 144.5; stroke-dashoffset: 144.5; transform: rotate(-90deg); transform-origin: 22px 22px; opacity: .8; }
.bx-bar-ui { position: absolute; top: calc(max(16px, env(safe-area-inset-top)) + 54px); left: 50%; width: min(46vw, 420px); height: 4px; transform: translateX(-50%); background: rgba(255,255,255,.14); opacity: 0; transition: opacity .4s; }
.bx-bar-ui i { position: absolute; inset: 0; right: auto; width: 0; background: var(--cue-hi); box-shadow: 0 0 10px var(--cue-hi); }
.bx-choices { position: absolute; left: 0; right: 0; bottom: 18%; display: flex; justify-content: space-between; padding: 0 8vw; gap: 4vw; opacity: 0; transition: opacity .3s; }
.bx-choices div { max-width: 34vw; font-size: clamp(18px, 2.4vw, 30px); letter-spacing: .04em; padding: 10px 16px 6px; border: 1px solid rgba(242,236,230,.35); background: rgba(0,0,0,.45); transition: transform .15s, background .15s, color .15s, opacity .3s; }
.bx-choices div.sel { background: var(--cue-hi); color: #fff; transform: scale(1.08); border-color: var(--cue-hi); }
.bx-choices.decided div:not(.sel) { opacity: .15; }
.bx-ring { position: absolute; top: 50%; width: 46px; height: 46px; margin-top: -23px; border-radius: 50%; border: 3px solid var(--cue-hi); opacity: 0; pointer-events: none; box-shadow: 0 0 18px var(--cue-hi); }
.bx-ring.l { left: max(18px, env(safe-area-inset-left)); } .bx-ring.r { right: max(18px, env(safe-area-inset-right)); }
.bx-ring.now { background: color-mix(in srgb, var(--cue-hi) 35%, transparent); }
.bx-bal { position: absolute; left: 50%; bottom: 15%; width: min(42vw, 360px); height: 10px; margin-left: min(-21vw, -180px); border-radius: 6px; opacity: 0; transition: opacity .25s;
  background: linear-gradient(90deg, var(--cue) 0 12%, rgba(255,255,255,.18) 12% 88%, var(--cue) 88%); box-shadow: 0 0 12px #0008; }
.bx-bal::after { content: ''; position: absolute; left: 50%; top: -5px; width: 2px; height: 20px; background: rgba(255,255,255,.5); }
.bx-bal i { position: absolute; top: -9px; width: 14px; height: 28px; margin-left: -7px; border-radius: 4px; background: #fff; box-shadow: 0 0 14px var(--cue-hi); }
.bx-bal.warn i { background: var(--cue-hi); }
.bx-caption { position: absolute; left: 0; right: 0; bottom: 9%; text-align: center; font-size: clamp(18px, 2.2vw, 28px); letter-spacing: .06em; text-shadow: 0 1px 12px #000; opacity: 0; transition: opacity .3s; padding: 0 16px; }
.bx-caption.credit { font-weight: 900; font-size: clamp(26px, 4.6vw, 72px); letter-spacing: -.01em; line-height: .9; text-transform: uppercase; text-shadow: 0 2px 18px #0009; white-space: pre-line; transition: opacity .12s; }
.bx-caption.credit[data-at="1"] { left: auto; right: 7%; bottom: 14%; text-align: right; }
.bx-caption.credit[data-at="2"] { right: auto; left: 7%; top: 14%; bottom: auto; text-align: left; }
.bx-caption.credit[data-at="3"] { top: 50%; bottom: auto; transform: translateY(-50%); }
.bx-pause { position: fixed; top: max(14px, env(safe-area-inset-top)); right: max(14px, env(safe-area-inset-right)); z-index: 21; width: 40px; height: 40px; padding: 9px; border: 1.6px solid color-mix(in srgb, var(--accent) 70%, transparent);
  background: rgba(0,0,0,.25); color: var(--accent-hi); cursor: pointer; opacity: .55; transition: opacity .2s; }
.bx-pause:hover { opacity: 1; } .bx-pause svg { width: 100%; height: 100%; display: block; }
.bx-count { position: fixed; inset: 0; z-index: 22; display: grid; place-items: center; pointer-events: none; background: radial-gradient(circle, rgba(0,0,0,.35), rgba(0,0,0,.05) 60%); }
.bx-count b { font-family: var(--bx-title-font, Georgia, serif); font-weight: normal; font-size: clamp(90px, 22vw, 240px); line-height: 1; color: var(--accent-hi); text-shadow: 0 0 40px color-mix(in srgb, var(--accent) 60%, transparent); }
.bx-count b.pop { animation: bxCount var(--beat, .6s) ease-out both; }
@keyframes bxCount { 0% { transform: scale(1.5); opacity: 0; } 18% { transform: scale(1); opacity: 1; } 100% { transform: scale(.85); opacity: .15; } }
.bx-chapters { position: fixed; left: 3vw; right: 3vw; bottom: 14px; z-index: 25; display: flex; gap: 3px; height: 18px; align-items: flex-end; opacity: 0; transition: opacity .35s; cursor: pointer; }
.bx-chapters.on { opacity: 1; }
.bx-chapters .seg { position: relative; flex: 1 1 0; height: 4px; background: rgba(242,236,230,.25); transition: height .12s; }
.bx-chapters .seg:hover { height: 9px; }
.bx-chapters .seg i { position: absolute; inset: 0; right: auto; width: 0; background: var(--accent-hi); }
.bx-chapters .seg.cur { background: rgba(242,236,230,.4); }
.bx-chapters .tip { position: absolute; bottom: 22px; transform: translateX(-50%); white-space: nowrap; font-size: 13px; letter-spacing: .12em; text-transform: uppercase; background: rgba(0,0,0,.8); padding: 6px 10px 4px; pointer-events: none; opacity: 0; transition: opacity .15s; }
.bx-chapters:hover .tip { opacity: 1; }
/* trio HUD: ◇ icon ◇ at the top centre */
.hud-trio .bx-icon { width: 34px; height: 34px; color: var(--bx-cue-ink, color-mix(in srgb, var(--cue) 70%, #fff 30%)); opacity: 0; transition: opacity .4s; }
.hud-trio .bx-icon::before { content: ''; position: absolute; left: 50%; top: 50%; width: 240px; height: 96px; transform: translate(-50%, -50%); z-index: -1; pointer-events: none; background: radial-gradient(ellipse closest-side, rgba(0,0,0,var(--bx-cue-shade, 0)), rgba(0,0,0,calc(var(--bx-cue-shade, 0) * .55)) 50%, transparent); }
.hud-trio .bx-icon.on { opacity: .9; }
.hud-trio .bx-icon .ic { position: absolute; inset: 0; }
.bx-icon .ic.tint { display: block; background: currentColor; -webkit-mask: var(--ic) center / contain no-repeat; mask: var(--ic) center / contain no-repeat; }
.hud-trio .bx-side { top: max(16px, env(safe-area-inset-top)); margin-top: 6px; width: 22px; height: 22px; }
.hud-trio .bx-side.l { left: calc(50% - 50px); } .hud-trio .bx-side.r { right: calc(50% - 50px); }
.hud-trio .bx-side .dm { fill: none; stroke: var(--cue); stroke-width: 4; transition: fill .08s; }
.hud-trio .bx-side .tk { fill: none; stroke: var(--cue); stroke-width: 3.4; }
.hud-trio .bx-side.down .dm, .hud-trio .bx-side.hit .dm { fill: var(--cue); }
.hud-trio .bx-side.bad .dm { stroke: #6d6a6a; fill: none; }
.hud-trio .bx-bar-ui { top: calc(max(16px, env(safe-area-inset-top)) + 46px); width: min(24vw, 220px); height: 3px; }
/* big keys at the sides: which key, and how to press it (ui.keys, ui.keyCue) */
.bx-key { position: absolute; top: 54%; width: clamp(54px, 5.4vw, 92px); opacity: 0; transition: opacity .35s; text-align: center; pointer-events: none; }
.bx-key.l { left: max(6.25vw, 58px, calc(env(safe-area-inset-left) + 40px)); transform: translate(-50%, -50%); } .bx-key.r { right: max(6.25vw, 58px, calc(env(safe-area-inset-right) + 40px)); transform: translate(50%, -50%); }
.bx-key.show, .bx-key.cue { opacity: 1; }
.bx-key .cap { position: relative; display: flex; align-items: center; justify-content: center; aspect-ratio: 1; box-sizing: border-box; border: 2px solid var(--cue-hi); border-radius: 14%; background: rgba(10,5,6,.72); box-shadow: 0 6px 0 -1px color-mix(in srgb, var(--cue) 55%, #000); color: #fff; font-size: clamp(30px, 3.3vw, 56px); font-weight: 600; line-height: 1; }
.bx-key .cap b { font-weight: inherit; transform: translateY(.06em); } .bx-key .cap small { position: absolute; right: 9%; bottom: 6%; font-size: .38em; opacity: .75; } .bx-key .cap svg { width: 62%; height: 62%; }
.bx-key.touch .cap { border-radius: 50%; }
.bx-key .bar { height: 4px; margin: 13px 0 0; background: rgba(10,5,6,.72); visibility: hidden; } .bx-key .bar i { display: block; width: 0; height: 100%; background: var(--cue-hi); }
.bx-key .lb { position: absolute; top: calc(100% + 7px); left: 50%; transform: translateX(-50%); padding: .3em .6em .15em; background: rgba(10,5,6,.72); color: #fff; font-size: clamp(16px, 1.6vw, 26px); line-height: 1; letter-spacing: .08em; text-transform: uppercase; white-space: nowrap; } .bx-key .lb:empty { display: none; }
.bx-key.p-hold .bar { visibility: visible; }
.bx-key.show.p-tap .cap { animation: bxKeyTap var(--kd) var(--kw, 0s) infinite; } .bx-key.show.p-hold .cap { animation: bxKeyHold var(--kd) var(--kw, 0s) infinite; } .bx-key.show.p-hold .bar i { animation: bxKeyBar var(--kd) var(--kw, 0s) linear infinite; }
.bx-key.cue .cap { animation: bxKeyCue .5s infinite !important; }
.bx-keys-own .bx-key .cap, .bx-keys-own .bx-key .bar i { animation: none !important; }
.bx-key.down .cap { animation: none !important; background: var(--cue); transform: translateY(5px); box-shadow: 0 1px 0 -1px color-mix(in srgb, var(--cue) 55%, #000); }
@keyframes bxKeyTap { 0%, 36%, 100% { transform: none; background: rgba(10,5,6,.72); } 8%, 26% { transform: translateY(5px); background: var(--cue); } }
@keyframes bxKeyHold { 0%, 6%, 78%, 100% { transform: none; background: rgba(10,5,6,.72); } 12%, 70% { transform: translateY(5px); background: var(--cue); } }
@keyframes bxKeyBar { 0%, 10% { width: 0; } 70%, 78% { width: 100%; } 80%, 100% { width: 0; } }
@keyframes bxKeyCue { 0%, 100% { background: rgba(10,5,6,.72); transform: scale(1); } 50% { background: var(--cue); transform: scale(1.12); } }
.bx-half { position: absolute; top: 0; bottom: 0; width: 50%; opacity: 0; transition: opacity .35s; } .bx-half.l { left: 0; background: linear-gradient(to right, color-mix(in srgb, var(--cue) 30%, transparent), transparent 70%); } .bx-half.r { right: 0; background: linear-gradient(to left, color-mix(in srgb, var(--cue) 30%, transparent), transparent 70%); }
.bx-half.show { opacity: 1; }
/* chat bubbles */
.choice-chat .bx-choices { top: 38%; bottom: auto; padding: 0 13vw; align-items: center; }
.choice-chat .bx-choices div { position: relative; min-width: 14vw; text-align: center; font-family: system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif; font-size: clamp(22px, 3.6vw, 48px);
  letter-spacing: 0; padding: .35em .8em .55em; border: 0; border-radius: 6px; background: rgba(150,232,196,.86); color: #10352b; box-shadow: 0 4px 24px rgba(0,0,0,.25); }
.choice-chat .bx-choices div::after { content: "✓✓"; position: absolute; right: .55em; bottom: .2em; font-size: 11px; letter-spacing: -2px; color: #3a7f6c; }
.choice-chat .bx-choices div[data-c="0"]::before, .choice-chat .bx-choices div[data-c="1"]::before { content: ""; position: absolute; bottom: 8px; border: 7px solid transparent; }
.choice-chat .bx-choices div[data-c="0"]::before { right: -12px; border-left-color: rgba(150,232,196,.86); }
.choice-chat .bx-choices div[data-c="1"]::before { left: -12px; border-right-color: rgba(150,232,196,.86); }
.bx-choices div.img { background: none !important; border: 0; padding: 0; min-width: 0; width: clamp(130px, 24vw, 340px); max-width: 40vw; }
.bx-choices div.img::before, .bx-choices div.img::after { display: none; }
.bx-choices div.img img { display: block; width: 100%; height: auto; pointer-events: none; filter: drop-shadow(0 6px 18px rgba(0,0,0,.45)); }
.bx-choices div.img.sel { filter: brightness(1.12); }
.choice-chat .bx-choices div.sel { background: rgba(190,255,222,.98); color: #10352b; transform: scale(1.12); }
/* poster start screen */
.bx-screen.poster { background: transparent; padding: 0; gap: 0; }
.bx-screen.poster::before { content: ""; position: absolute; inset: 0; z-index: -1; background:
  radial-gradient(ellipse 34% 9% at 50% 90%, rgba(200,16,46,.45), transparent 70%), radial-gradient(circle at 50% 46%, rgba(120,8,20,.35), transparent 24%), #000; }
.bx-screen.poster.backdrop { justify-content: center; padding: 0; background: linear-gradient(to top, rgba(0,0,0,.6), rgba(0,0,0,0) 26%); } .bx-screen.poster.backdrop::before { display: none; } .bx-screen.poster.backdrop :is(.p-hint, .p-credit) { color: var(--fg); text-shadow: 0 0 10px #000, 0 1px 3px #000; }
.poster .p-top { position: absolute; top: max(14px, env(safe-area-inset-top)); left: 3.5vw; right: 3.5vw; display: flex; align-items: flex-start; justify-content: space-between; color: var(--accent); }
.poster .p-btn { width: clamp(28px, 4.4vw, 46px); height: clamp(28px, 4.4vw, 46px); padding: 0; border: 2px solid var(--accent); background: transparent; color: var(--accent); cursor: pointer; display: grid; place-items: center; }
.poster .p-btn svg { width: 82%; height: 82%; } .poster .p-btn:hover { color: var(--accent-hi); border-color: var(--accent-hi); }
.poster .p-brand { display: flex; align-items: center; gap: .6em; font-family: system-ui, sans-serif; font-weight: 800; font-style: italic; font-size: clamp(14px, 2.2vw, 24px); letter-spacing: -.02em; color: var(--accent); }
.bx-title-img { display: block; width: min(86vw, 1080px); max-height: 30vh; object-fit: contain; margin: 0 auto; }
.poster .p-brand-img { height: clamp(20px, 3.4vw, 40px); width: auto; display: block; }
img.ic.img { width: 100%; height: 100%; object-fit: contain; display: block; pointer-events: none; }
.poster .p-panel .grid img.ic { width: 52px; height: 52px; opacity: .4; } .poster .p-panel .grid div.got img.ic { opacity: 1; }
.bx-secrets i.img { transform: none; border: 0; width: 34px; height: 34px; background: none; opacity: .4; } .bx-secrets i.img.got { opacity: 1; background: none; }
.p-btn img.ic { width: 100%; height: 100%; }
.poster .p-brand .x { font-weight: 300; font-style: normal; opacity: .45; } .poster .p-brand svg { width: 1.6em; height: 1.6em; }
.poster .p-vol { display: flex; flex-direction: column; align-items: center; gap: 10px; }
.poster .p-vol input { writing-mode: vertical-lr; direction: rtl; width: 16px; height: clamp(80px, 26vh, 200px); accent-color: var(--accent); background: transparent; cursor: pointer; }
.poster .bx-title { font-size: clamp(44px, 8.6vw, 112px); letter-spacing: .02em; text-transform: uppercase; }
.poster .p-hint { margin-top: 2.2em; font-size: 15px; letter-spacing: .3em; text-transform: uppercase; color: var(--accent); animation: bxPulse 2.4s infinite; }
.poster .p-credit { position: absolute; bottom: max(14px, env(safe-area-inset-bottom)); left: 6vw; right: 6vw; font-size: clamp(10px, 1.25vw, 14px); line-height: 1.45; letter-spacing: .05em; text-transform: uppercase; color: var(--accent); white-space: pre-line; }
.poster .bx-small { display: none; }
.poster .p-panel { position: absolute; inset: 0; background: rgba(0,0,0,.9); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px; }
.poster .p-panel .grid { display: grid; grid-template-columns: repeat(4, 64px); gap: 18px; color: rgba(242,236,230,.25); }
.poster .p-panel .grid div { display: grid; justify-items: center; gap: 4px; font-size: 11px; letter-spacing: .08em; text-transform: uppercase; }
.poster .p-panel .grid div.got { color: var(--accent-hi); } .poster .p-panel svg { width: 44px; height: 44px; }
/* preview (visualizer: Archive cards, home banner): only the picture, no game interface */
.bx-ui.preview :is(.bx-word, .bx-grain, .bx-hud, .bx-chapters, .bx-screen, .bx-count, .bx-pause, .bx-toast, .bx-bar, .bx-edge) { display: none !important; }
`;

export class PieceUI {
  constructor(root) {
    if (!document.getElementById('bxCss')) { const s = document.createElement('style'); s.id = 'bxCss'; s.textContent = CSS; document.head.append(s); }
    this.root = document.createElement('div'); this.root.className = 'bx-ui';
    this.root.innerHTML = `<div class="bx-grain"></div><div class="bx-vignette"></div>
      <div class="bx-bar" data-b="l" style="left:0;top:0;bottom:0"><i class="bx-art"></i></div><div class="bx-bar" data-b="r" style="right:0;top:0;bottom:0"><i class="bx-art"></i></div>
      <div class="bx-bar" data-b="t" style="left:0;right:0;top:0"><i class="bx-art"></i></div><div class="bx-bar" data-b="b" style="left:0;right:0;bottom:0"><i class="bx-art"></i></div>
      <div class="bx-edge l"></div><div class="bx-edge r"></div><div class="bx-word" aria-hidden="true"></div><div class="bx-card"></div><div class="bx-flash"></div>
      <div class="bx-fade"></div><div class="bx-toast"></div>
      <div class="bx-hud"><div class="bx-icon"></div><div class="bx-side l">${CHEVRON}</div><div class="bx-side r">${CHEVRON}</div>
        ${['l', 'r'].map((k) => `<div class="bx-half ${k}"></div><div class="bx-key ${k}" aria-hidden="true"><div class="cap"></div><div class="bar"><i></i></div><div class="lb"></div></div>`).join('')}
        <div class="bx-bar-ui"><i></i></div><div class="bx-choices"><div data-c="0"></div><div data-c="1"></div></div><div class="bx-caption"></div><div class="bx-ring l"></div><div class="bx-ring r"></div><div class="bx-bal"><i></i></div></div>
      <div class="bx-chapters"></div><section class="bx-screen" data-s="start"></section><section class="bx-screen bx-hidden" data-s="end"></section>
      <section class="bx-screen bx-hidden" data-s="pause"></section><div class="bx-count bx-hidden"><b></b></div>
      <button class="bx-pause bx-hidden" aria-label="Pause"><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="3" width="4" height="14" fill="currentColor"/><rect x="12" y="3" width="4" height="14" fill="currentColor"/></svg></button>`;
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
    this.keyEls = [this.q('.bx-key.l'), this.q('.bx-key.r')]; this.halfEls = [this.q('.bx-half.l'), this.q('.bx-half.r')];
    this.device(typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches ? 'touch' : 'keyboard');
    const icon = this.q('.bx-icon');
    icon.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.holdStart = performance.now(); });
    addEventListener('pointerup', () => { this.holdStart = null; });
    this.q('.bx-pause').addEventListener('pointerdown', (e) => e.stopPropagation());
    this.q('.bx-pause').addEventListener('click', (e) => { e.stopPropagation(); this.onPause?.(); });
  }

  configure(ui = {}, { secretsHave = () => false, url = (f) => f } = {}) {
    this.cfg = ui; this.secretsHave = secretsHave;
    IMG = Object.fromEntries(Object.entries(ui.icons || {}).map(([k, v]) => [k, typeof v === 'string' ? url(v) : Object.fromEntries(Object.entries(v || {}).map(([s2, f]) => [s2, f ? url(f) : f]))]));
    const imgUrl = (f) => (f ? url(f) : '');
    if (ui.accent) this.root.style.setProperty('--accent', ui.accent);
    if (ui.accentHi) this.root.style.setProperty('--accent-hi', ui.accentHi);
    for (const [k, v] of [['--bx-cue', ui.cue], ['--bx-cue-hi', ui.cueHi], ['--bx-cue-ink', ui.cueInk], ['--bx-cue-shade', ui.cueShade ? String(+ui.cueShade) : '']]) { if (v) this.root.style.setProperty(k, v); else this.root.style.removeProperty(k); }
    if (+ui.toastTop > 0) this.root.style.setProperty('--bx-toast-top', `${+ui.toastTop}%`); else this.root.style.removeProperty('--bx-toast-top');
    if (ui.font) this.root.style.setProperty('--bx-font', ui.font);
    if (ui.titleFont) this.root.style.setProperty('--bx-title-font', ui.titleFont);
    if (ui.fontsUrl && !document.querySelector(`link[data-bx-font="${ui.fontsUrl}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ui.fontsUrl; l.dataset.bxFont = ui.fontsUrl; document.head.append(l); }
    this.trio = ui.hud === 'trio';
    this.root.classList.toggle('bar-life', ui.barStyle === 'life');
    const art = ui.barArt?.icon && iconImg(ui.barArt.icon, 'empty') ? `url("${iconImg(ui.barArt.icon, 'empty')}")`
      : ui.barArt?.icon && ICON_LIBRARY[ui.barArt.icon]
      ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='-8 -8 60 60'><g fill='none' stroke='${ui.barArt.color || '#c0101c'}' stroke-width='2' stroke-linejoin='round' stroke-linecap='round'>${ICON_LIBRARY[ui.barArt.icon]}</g></svg>`)}")` : '';
    this.root.querySelectorAll('.bx-art').forEach((a) => { a.style.backgroundImage = art; });
    this.root.classList.toggle('hud-trio', this.trio); this.root.classList.toggle('choice-chat', ui.choiceStyle === 'chat');
    this.q('.bx-side.l').innerHTML = this.q('.bx-side.r').innerHTML = this.trio ? DIAMOND : CHEVRON;
    this.curIcon = null; this.setIcon(null);
    const ch = ui.choices || {};
    for (const [i, side] of [[0, 'left'], [1, 'right']]) {   // a picture (ch.leftImage / rightImage) replaces the text bubble
      const el = this.q(`[data-c="${i}"]`), img = ch[side + 'Image'];
      el.classList.toggle('img', !!img);
      if (img) el.innerHTML = `<img src="${esc(imgUrl(img))}" alt="${esc(tr(ch[side]) || '')}" draggable="false">`; else el.textContent = tr(ch[side]);
    }
    this.q('.bx-icon').title = tr({ en: 'Hold 3 s to go back to the menu', es: 'Mantén 3 s para volver al menú' });
    this.q('.bx-pause').title = tr({ en: 'Pause (Esc)', es: 'Pausa (Esc)' });
    const s = ui.start || {}, scr = this.q('[data-s=start]');
    scr.classList.toggle('poster', s.layout === 'poster');
    scr.classList.toggle('backdrop', !!s.backdrop);
    this.pressBoth = s.press === 'both' && s.layout !== 'poster'; scr.classList.toggle('both', this.pressBoth); this.sides = [0, 0];
    if (s.backdrop) scr.style.setProperty('--bx-blend', `${s.backdrop.blend ?? 1.4}s`);
    if (s.layout === 'poster') {
      scr.innerHTML = `<div class="p-top"><button class="p-btn" data-a="secrets" title="${esc(tr({ en: 'Collectibles', es: 'Coleccionables' }))}">${icon44('figure').replace('class="ic"', '')}</button>
        <div class="p-brand">${s.brandImage ? `<img class="p-brand-img" src="${esc(imgUrl(s.brandImage))}" alt="${esc(tr(s.brand) || '')}">` : s.brand ? `<span>${esc(tr(s.brand))}</span>` : ''}${s.brandImage ? '' : `${s.brand && s.beastMark !== false ? '<span class="x">×</span>' : ''}${s.beastMark !== false ? CUBE : ''}`}</div>
        <div class="p-vol"><button class="p-btn" data-a="mute" title="${esc(tr({ en: 'Volume', es: 'Volumen' }))}">${iconImg('sound') ? icon44('sound', this.volume > 0 ? 'full' : 'empty') : SPEAKER}</button><input type="range" min="0" max="1" step="0.01" data-a="vol" aria-label="volume"></div></div>
        <div class="bx-title">${s.titleImage ? `<img class="bx-title-img" src="${esc(imgUrl(s.titleImage))}" alt="${esc(tr(s.title) || '')}">` : esc(tr(s.title) || 'Untitled')}</div>${s.hint ? `<p class="p-hint">${esc(tr(s.hint))}</p>` : ''}
        <p class="bx-small" data-a="note"></p>${s.credit ? `<div class="p-credit">${esc(tr(s.credit))}</div>` : ''}<button class="bx-hidden" data-a="play" disabled></button>`;
      const vol = scr.querySelector('[data-a=vol]'); vol.value = this.volume;
      const setV = (v) => { this.volume = v; vol.value = v; try { localStorage.setItem('ba.volume', String(v)); } catch (e) { /* n/a */ } this.onVolume?.(v); const im = scr.querySelector('[data-a=mute] img'); if (im) im.src = iconImg('sound', v > 0 ? 'full' : 'empty'); };
      vol.oninput = (e) => setV(+e.target.value);
      scr.querySelector('[data-a=mute]').onclick = (e) => { e.stopPropagation(); setV(this.volume > 0 ? 0 : 1); };
      scr.querySelector('[data-a=secrets]').onclick = (e) => { e.stopPropagation(); this.secretsPanel(); };
      scr.querySelector('.p-top').onpointerdown = (e) => e.stopPropagation();
      scr.onclick = (e) => { if (e.target.closest('.p-top, .p-panel')) return; this.onPlay?.(); };
    } else if (this.pressBoth) {
      scr.onclick = null; const touch = matchMedia('(pointer: coarse)').matches, [l, r] = touch ? ['‹', '›'] : ['A', 'D'];
      scr.innerHTML = `<div class="bx-glow l"></div><div class="bx-glow r"></div>${s.kicker ? `<div class="bx-kicker">${esc(tr(s.kicker))}</div>` : ''}
      <div class="bx-title">${s.titleImage ? `<img class="bx-title-img" src="${esc(imgUrl(s.titleImage))}" alt="${esc(tr(s.title) || '')}">` : esc(tr(s.title) || 'Untitled')}</div>${s.subtitle ? `<div class="bx-kicker">${esc(tr(s.subtitle))}</div>` : ''}
      <div class="bx-foot"><p class="bx-go"><i>${l}</i><span>${esc(tr(s.pressText || (touch ? { en: 'Touch both sides at once', es: 'Toca los dos lados a la vez' } : { en: 'Press both at once', es: 'Pulsa las dos a la vez' })))}</span><i>${r}</i></p>
      ${s.hint ? `<p class="bx-fine">${esc(tr(s.hint))}</p>` : ''}<p class="bx-fine" data-a="note"></p></div><button class="bx-hidden" data-a="play" disabled></button>`;
      scr.classList.toggle('wait', !this.onPlay);
    } else {
      scr.onclick = null;
      scr.innerHTML = `${s.kicker ? `<div class="bx-kicker">${esc(tr(s.kicker))}</div>` : ''}
      <div class="bx-title">${esc(tr(s.title) || 'Untitled')}</div>${s.subtitle ? `<div class="bx-kicker">${esc(tr(s.subtitle))}</div>` : ''}
      <button class="bx-btn" data-a="play" disabled>…</button>${s.hint ? `<p class="bx-hint">${esc(tr(s.hint))}</p>` : ''}<p class="bx-small" data-a="note"></p>`;
    }
    this.q('.bx-grain').style.opacity = ui.grain ?? 0.1; this._gr = null;
    this.q('.bx-vignette').style.display = ui.vignette === false ? 'none' : '';
  }

  ready(label = 'Play', onPlay) { const b = this.q('[data-a=play]'); b.disabled = false; b.textContent = tr(this.cfg.start?.button) || label; b.onclick = onPlay; this.onPlay = onPlay; this.q('[data-s=start]').classList.remove('wait'); }
  /** ui.start.press "both": a side goes down or up on the title screen. True when both are down. A mouse has one button to press with: its side stays lit for a second. */
  pressSide(lane, on, src) {
    if (!this.pressBoth || lane > 1) return false;
    const now = performance.now(), show = () => { const s = this.q('[data-s=start]'), t = performance.now(); [0, 1].forEach((i) => { const lit = this.sides[i] > t; s.querySelectorAll('.bx-go i')[i]?.classList.toggle('on', lit); s.querySelectorAll('.bx-glow')[i]?.classList.toggle('on', lit); }); };
    this.sides[lane] = on ? Infinity : src === 'mouse' ? now + 1000 : 0; show();
    if (!on && src === 'mouse') setTimeout(show, 1020);
    return on && this.sides[0] > now && this.sides[1] > now;
  }
  note(text) { const n = this.q('[data-a=note]'); if (n) n.textContent = tr(text); }
  get volume() { if (this._vol == null) { const v = parseFloat(localStorage.getItem('ba.volume')); this._vol = Number.isFinite(v) ? v : 1; } return this._vol; }
  set volume(v) { this._vol = v; }
  /** Collectibles screen (poster layout): every secret's icon, lit if found on this device. */
  secretsPanel() {
    const scr = this.q('[data-s=start]'), list = this.cfg.secrets || [];
    const el = document.createElement('div'); el.className = 'p-panel';
    el.innerHTML = `<div class="bx-kicker">${esc(tr({ en: 'Secrets', es: 'Secretos' }))} · ${list.filter((x) => this.secretsHave(x.id)).length}/${list.length}</div>
      <div class="grid">${list.map((x) => `<div class="${this.secretsHave(x.id) ? 'got' : ''}">${icon44(x.icon || 'heart', this.secretsHave(x.id) ? 'full' : 'empty')}<span>${esc(this.secretsHave(x.id) ? tr(x.name) : '?')}</span></div>`).join('')}</div>
      <button class="bx-btn ghost">${esc(tr({ en: 'Back', es: 'Volver' }))}</button>`;
    el.onclick = (e) => { e.stopPropagation(); el.remove(); };
    scr.append(el);
  }
  /** Centre icon of the trio HUD (a name from ICON_LIBRARY; null = the piece's default). */
  setIcon(name) {
    if (name === this.curIcon && this.q('.bx-icon').innerHTML) return; this.curIcon = name;
    const ui = this.cfg || {};
    const pic = this.trio && ui.cueIcons && iconImg(name || ui.phaseIcon);   // ui.cueIcons: the picture's silhouette, painted in the cue colour
    const inner = pic ? `<span class="ic tint" style="--ic:url('${esc(pic)}')"></span>` : this.trio ? (icon44(name || ui.phaseIcon) || '') : (ui.phaseIconSvg || ICONS[ui.phaseIcon || 'diamond'] || '');
    const rings = '<svg viewBox="0 0 44 44" aria-hidden="true" style="position:absolute;inset:0"><circle class="meter" cx="22" cy="22" r="23"/><circle class="ring" cx="22" cy="22" r="20"/></svg>';
    this.q('.bx-icon').innerHTML = this.trio ? rings + inner : inner ? `<svg viewBox="0 0 44 44" aria-hidden="true"><circle class="meter" cx="22" cy="22" r="23"/><circle class="ring" cx="22" cy="22" r="20"/>${inner}</svg>` : '';
  }
  showStart(on) { const s = this.q('[data-s=start]'); if (this.pressBoth) { this.pressSide(0, false); this.pressSide(1, false); } clearTimeout(this.leaveT); s.classList.remove('leaving'); s.classList.toggle('bx-hidden', !on); }
  /** Dissolve the title screen away (ui.start.backdrop) instead of hiding it at once. */
  leaveStart(sec) {
    const s = this.q('[data-s=start]'); if (s.classList.contains('bx-hidden')) return;
    s.classList.add('leaving'); clearTimeout(this.leaveT);
    this.leaveT = setTimeout(() => { s.classList.add('bx-hidden'); s.classList.remove('leaving'); }, sec * 1000 + 50);
  }
  get startShown() { const s = this.q('[data-s=start]'); return !s.classList.contains('bx-hidden') && !s.classList.contains('leaving') && !s.querySelector('.p-panel'); }

  /** report: [{ title, icon, text, marks 0..3, t }] (the player fills it from ui.end.report) */
  showEnd(outcome, { onReplay, onReplayFrom, report = [] }) {
    const e = this.cfg.end || {}, o = (e.outcomes || {})[outcome] || { title: outcome || '—', text: '' };
    const secrets = (this.cfg.secrets || []).map((s) => `<i class="${this.secretsHave(s.id) ? 'got' : ''}${iconImg(s.icon) ? ' img' : ''}" title="${esc(this.secretsHave(s.id) ? tr(s.name) : '?')}">${iconImg(s.icon) ? icon44(s.icon, this.secretsHave(s.id) ? 'full' : 'empty') : ''}</i>`).join('');
    const el = this.q('[data-s=end]'), rv = Math.max(0, +e.reveal || 0); el.classList.toggle('report', !!report.length);
    let line = 0; const lines = 4 + report.length, at = () => `data-i style="--i:${(line++ / lines).toFixed(3)}"`;   // each line's place in the reveal
    const head = [at(), at(), at(), at()];
    const rows = report.map((r, i) => { const got = r.icon && this.secretsHave(r.icon);
      return `<button data-r="${i}" ${at()} aria-label="${esc(tr(r.title))}: ${r.marks}/3. ${esc(tr({ en: 'Replay from here', es: 'Repetir desde aquí' }))}"><span class="med${got ? ' got' : ''}">${r.icon ? icon44(r.icon, got ? 'full' : 'empty') : ''}</span><span><b>${esc(tr(r.title))}</b><small>${esc(r.text)}</small></span><span class="mk">${[1, 2, 3].map((k) => `<i class="${r.marks >= k ? 'on' : ''}" style="--k:${k}"></i>`).join('')}</span></button>`; }).join('');
    el.innerHTML = `${e.kicker ? `<div class="bx-kicker" ${head[0]}>${esc(tr(e.kicker))}</div>` : ''}<div class="bx-outcome" ${head[1]}>${esc(tr(o.title))}</div>
      <p class="bx-hint" ${head[2]}>${esc(tr(o.text))}</p>${rows ? `<div class="bx-total" ${head[3]}>${report.reduce((a, r) => a + r.marks, 0)} / ${report.length * 3}</div><div class="bx-report">${rows}</div>` : secrets ? `<div class="bx-secrets" ${head[3]}>${secrets}</div>` : ''}
      <div class="bx-row" ${at()}><button class="bx-btn" data-a="again">${esc(tr(e.replay) || 'Again')}</button>
      ${e.replayFrom ? `<button class="bx-btn ghost" data-a="from">${esc(tr(e.replayFrom.label))}</button>` : ''}</div>`;
    el.querySelector('[data-a=again]').onclick = onReplay;
    el.querySelectorAll('[data-r]').forEach((b) => { b.onclick = () => { const r = report[+b.dataset.r], go = () => onReplayFrom(r.t); if (e.confirm) this.ask(el, b, r.title, go); else go(); }; });
    el.querySelector('[data-a=from]')?.addEventListener('click', () => onReplayFrom(e.replayFrom.t));
    el.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') ev.stopPropagation(); };   // the buttons keep their own keys
    el.style.setProperty('--rv', `${rv}s`); el.classList.toggle('reveal', rv > 0);
    el.classList.remove('bx-hidden');
  }
  /** "Replay this scene?" over the end screen. Esc, Cancel or a click outside closes it. */
  ask(el, from, title, onYes) {
    const box = document.createElement('div'); box.className = 'bx-ask';
    box.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="bx-ask-t" aria-describedby="bx-ask-d"><h2 id="bx-ask-t">${esc(tr({ en: 'Replay', es: '¿Repetir' }))} ${esc(tr(title))}?</h2>
      <p id="bx-ask-d">${esc(tr({ en: 'You will play from this scene to the end. The scenes before it stay as they are.', es: 'Jugarás desde esta escena hasta el final. Las anteriores se quedan como están.' }))}</p>
      <div class="bx-row"><button class="bx-btn" data-a="yes">${esc(tr({ en: 'Replay', es: 'Repetir' }))}</button><button class="bx-btn ghost" data-a="no">${esc(tr({ en: 'Cancel', es: 'Cancelar' }))}</button></div></div>`;
    const yes = box.querySelector('[data-a=yes]'), no = box.querySelector('[data-a=no]'), close = () => { box.remove(); from.focus({ preventScroll: true }); };
    yes.onclick = () => { box.remove(); onYes(); }; no.onclick = close; box.onclick = (ev) => { if (ev.target === box) close(); };
    box.onkeydown = (ev) => { ev.stopPropagation(); if (ev.key === 'Escape') close(); else if (ev.key === 'Tab') { ev.preventDefault(); (document.activeElement === yes ? no : yes).focus(); } };
    el.append(box); yes.focus({ preventScroll: true });
  }
  /**
   * Chapter timeline (YouTube-like, split in parts): click a part to jump there.
   * @param list [{t, title}] sorted · from/to: piece range · onSeek(t)
   */
  chapters(list = [], from = 0, to = 1, onSeek = null) {
    const el = this.q('.bx-chapters'); el.innerHTML = '';
    this.chap = null; if (!list.length) return;
    const parts = list.map((c, i) => ({ ...c, end: list[i + 1]?.t ?? to })).filter((c) => c.end > c.t);
    const tip = document.createElement('div'); tip.className = 'tip';
    parts.forEach((c) => {
      const seg = document.createElement('div'); seg.className = 'seg'; seg.style.flexGrow = String(c.end - c.t);
      c.title = tr(c.title); seg.innerHTML = '<i></i>'; seg.title = c.title;
      seg.onpointerdown = (e) => { e.stopPropagation(); e.preventDefault(); onSeek(c.t); };
      seg.onpointerenter = () => { tip.textContent = c.title; const r = seg.getBoundingClientRect(), R = el.getBoundingClientRect(); tip.style.left = `${r.left - R.left + r.width / 2}px`; };
      el.append(seg); c.el = seg; c.fill = seg.firstChild;
    });
    el.append(tip);
    this.chap = { el, parts, idleAt: 0 };
    if (!onSeek) { el.style.display = 'none'; return; }   // icons only (visualizer)
    el.style.display = '';
    const wake = (e) => { if (!e || e.clientY > innerHeight * 0.8) this.chap.idleAt = performance.now(); };
    addEventListener('pointermove', wake); wake();
  }
  /** Update the chapter timeline: t = piece time · always = keep visible (menus). */
  progress(t, always = false) {
    const c = this.chap; if (!c) return;
    for (const p of c.parts) { const k = Math.max(0, Math.min(1, (t - p.t) / (p.end - p.t))); p.fill.style.width = `${(k * 100).toFixed(2)}%`; p.el.classList.toggle('cur', t >= p.t && t < p.end); }
    if (this.trio) this.setIcon(c.parts.find((p) => t >= p.t && t < p.end)?.icon || null);
    c.el.classList.toggle('on', always || performance.now() - c.idleAt < 2500);
  }

  /** A chapter word: w = { text, color, age: seconds since it landed, hold } (null = none). A pure function of age, so seeking is safe. */
  word(w) {
    const el = this.q('.bx-word');
    if (!w) { if (this._word) { el.style.display = 'none'; this._word = ''; } return; }
    const text = tr(w.text), a = this.aspect || 0, W = innerWidth, H = innerHeight, pw = a > 0 ? Math.min(W, H * a) : W, ph = a > 0 ? Math.min(H, W / a) : H;
    const key = [text, w.color, pw, ph, document.fonts?.status].join('|');
    if (key !== this._word) {   // as wide as the picture allows, whatever the word's length
      this._word = key; el.style.display = 'block'; el.style.color = w.color || this.cfg?.wordColor || '';
      el.style.fontSize = '100px'; el.style.transform = 'none'; el.style.left = el.style.top = '50%';
      const parts = String(text).split(/\s+/), split = (n) => {   // the words in n lines, as even as they go
        const len = text.length / n, out = ['']; for (const p of parts) { const l = out[out.length - 1]; if (l && out.length < n && l.length + p.length / 2 > len) out.push(p); else out[out.length - 1] = l ? `${l} ${p}` : p; } return out.join('\n'); };
      let best = 0, lines = text;
      for (let n = 1; n <= Math.min(3, parts.length); n++) { el.textContent = split(n); const s = Math.min(100 * pw * 0.88 / Math.max(1, el.offsetWidth), 100 * ph * (n > 1 ? 0.6 : 0.5) / Math.max(1, el.offsetHeight)); if (s > best * 1.15) { best = s; lines = el.textContent; } }
      el.textContent = lines; el.style.fontSize = `${best.toFixed(1)}px`;
    }
    const hit = Math.min(1, w.age / 0.1), out = Math.max(0, Math.min(1, (w.age - w.hold) / WORD_OUT));
    const s = 1 + 0.16 * (1 - hit) ** 2 + 0.02 * w.age;
    el.style.opacity = (Math.min(1, 0.35 + 0.65 * hit) * (1 - out) ** 2).toFixed(3);
    el.style.transform = `translate(-50%, -50%) scale(${s.toFixed(4)})`;
  }

  hideEnd() { this.q('[data-s=end]').classList.add('bx-hidden'); }

  /** The pause button is shown while the piece plays. */
  setPlaying(on) { this.q('.bx-pause').classList.toggle('bx-hidden', !on); }
  /** Pause screen (null = hide). Sections stay on the chapter bar to jump anywhere. */
  showPause(h) {
    const el = this.q('[data-s=pause]');
    if (!h) { el.classList.add('bx-hidden'); return; }
    el.innerHTML = `<div class="bx-kicker">${esc(tr({ en: 'Paused', es: 'Pausa' }))}</div>
      <button class="bx-btn" data-a="resume">${esc(tr({ en: 'Resume', es: 'Continuar' }))}</button>
      <div class="bx-row"><button class="bx-btn ghost" data-a="restart">${esc(tr({ en: 'Restart', es: 'Reiniciar' }))}</button>
      <button class="bx-btn ghost" data-a="menu">${esc(tr({ en: 'Menu', es: 'Menú' }))}</button></div>
      <p class="bx-small">${esc(tr({ en: 'Or pick a section below', es: 'O elige una sección abajo' }))}</p>`;
    el.querySelector('[data-a=resume]').onclick = h.onResume; el.querySelector('[data-a=restart]').onclick = h.onRestart; el.querySelector('[data-a=menu]').onclick = h.onMenu;
    el.onpointerdown = (e) => e.stopPropagation();
    el.classList.remove('bx-hidden');
  }
  /** Countdown before control comes back (n = 3, 2, 1… ; null = hide). beat = seconds per number. */
  countdown(n, beat = 0.6) {
    const el = this.q('.bx-count'), b = el.firstChild;
    if (n == null) { el.classList.add('bx-hidden'); this._cd = null; return; }
    el.classList.remove('bx-hidden');
    if (this._cd === n) return; this._cd = n;
    b.textContent = n; el.style.setProperty('--beat', beat + 's');
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  }

  /** What the player presses with (an input source): the big keys show that key, pad button or fingertip. names: [[key, other], [key, other]]. */
  device(src, names = this.keyNames) {
    const d = src === 'gamepad' || src === 'touch' ? src : 'keyboard'; if (d === this.dev && names === this.keyNames) return;
    this.dev = d; this.keyNames = names;
    this.keyEls.forEach((el, i) => {
      const n = names?.[i] || [i ? 'D' : 'A', i ? '→' : '←']; el.classList.toggle('touch', d === 'touch');
      el.firstElementChild.innerHTML = d === 'touch' ? FINGER : d === 'gamepad' ? `<b>${i ? 'R' : 'L'}</b>` : `<b>${esc(n[0])}</b>${n[1] ? `<small>${esc(n[1])}</small>` : ''}`;
    });
  }
  /** The big keys: pattern as in sheet.teach, labels [left, right]; null puts them away. */
  keys(pattern, labels) {
    clearTimeout(this._keys); this.keyed = !!pattern;
    if (pattern) {
      const hold = /^(hold|holdTap|together|breathe)$/.test(pattern), turns = /^(alternate|single|hold)$/.test(pattern);
      const kd = pattern === 'alternate' ? 0.5 : pattern === 'single' ? 1.2 : pattern === 'hold' ? 2 : 1.3;
      this.keyEls.forEach((el, i) => {
        const tap = !hold || (pattern === 'holdTap' && i);
        el.classList.toggle('p-tap', !!tap); el.classList.toggle('p-hold', !tap);
        el.style.setProperty('--kd', (pattern === 'holdTap' && i ? 0.45 : kd) + 's'); el.style.setProperty('--kw', (turns && i ? kd / 2 : 0) + 's');
      });
      this._keys = setTimeout(() => this.keys(null), 1000 * (+this.cfg?.keys?.seconds || 3));
    }
    if (labels || pattern) this.keyEls.forEach((el, i) => { el.lastElementChild.textContent = tr(labels?.[i]); });
    this.keyEls.forEach((el) => el.classList.toggle('show', this.keyed)); this.halfEls.forEach((el) => el.classList.toggle('show', this.keyed && this.dev === 'touch'));
  }
  teach(pattern, labels) {
    if (this.cfg?.keys?.on) this.keys(pattern, labels);
    const sides = [this.q('.bx-side.l'), this.q('.bx-side.r')];
    sides.forEach((s) => s.className = s.className.replace(/\bt-\w+/g, '').trim());
    if (!pattern) return;
    sides.forEach((s) => s.classList.add('t-' + pattern));
    clearTimeout(this._teach); this._teach = setTimeout(() => sides.forEach((s) => s.classList.remove('t-' + pattern)), 2600);
  }
  indicators(on) { this.q('.bx-side.l').classList.toggle('on', on); this.q('.bx-side.r').classList.toggle('on', on); this.q('.bx-icon').classList.toggle('on', on); if (!on && this.keyed) this.keys(null); this.indOn = on; }
  /** A lane is held / released (the trio diamonds stay filled while held). */
  hold(lane, on) { this.q(lane ? '.bx-side.r' : '.bx-side.l').classList.toggle('down', on); this.keyEls[lane]?.classList.toggle('down', on); }

  /** A press happened (called immediately from the input event — zero added latency). */
  flash(lane, haptic = true) {
    this.fx ||= { punch: [0, 0], shake: [0, 0], edge: [0, 0], pending: [false, false], bad: [false, false] };
    this.fx.punch[lane] = 1; this.fx.pending[lane] = true; this.fx.edge[lane] = 1;
    const el = this.q(lane ? '.bx-side.r' : '.bx-side.l'); el.classList.add('hit'); clearTimeout(this['_h' + lane]); this['_h' + lane] = setTimeout(() => el.classList.remove('hit'), 110);
    if (haptic && this.cfg?.haptics !== false && navigator.vibrate) try { navigator.vibrate(8); } catch (e) { /* not allowed */ }
  }
  toast(text) { const t = this.q('.bx-toast'); t.textContent = tr(text); t.classList.add('show'); clearTimeout(this._toast); this._toast = setTimeout(() => t.classList.remove('show'), 2600); }

  /**
   * Frame-level presentation: aspect bars, fade, flash, plus the reactive HUD driven by ui.* bindings:
   *   ui.intensity 0..1  how hard the player is pushing → indicators grow/glow, meter ring around the phase icon
   *   ui.quality  -1..1  was the last press right? (>0 bright accent, <0 grey + shake)
   *   ui.pulse     0..1  beat pulse on the phase icon      ui.bar 0..1 (−1 hidden)   ui.choice −2 hidden / −1 open / 0 / 1
   *   ui.caption   text  (empty = hidden)   ui.card  index into ui.cards (−1 = none)
   */
  frame({ aspect = 0, fade = 0, flash = 0, open = 0, grain = 1 }, u = {}, dt = 0.016) {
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
      sides[i].style.filter = `drop-shadow(0 0 ${glow.toFixed(0)}px var(--cue-hi))`;
      sides[i].classList.toggle('bad', fx.bad[i] && p > 0.05);
      if (this.indOn) sides[i].style.opacity = (0.45 + 0.4 * inten + 0.5 * p).toFixed(2); else sides[i].style.opacity = '';
      edges[i].style.opacity = (fx.bad[i] ? 0.15 : 0.55) * fx.edge[i] * (this.indOn ? 1 : 0);
    }
    const icon = this.q('.bx-icon');
    const meter = this.q('.bx-icon .meter'); if (meter) meter.style.strokeDashoffset = (144.5 * (1 - inten)).toFixed(1);
    const loose = (u.iconX ?? -1) >= 0 && (u.iconY ?? -1) >= 0;   // the phase icon torn off the HUD and moved around the picture
    if (this.trio) icon.style.opacity = loose ? '1' : this.indOn ? '' : '0';
    this.q('.bx-flash').style.opacity = Math.max(0, Math.min(1, flash)).toFixed(3);
    const bar = this.q('.bx-bar-ui'); bar.style.opacity = u.bar >= 0 ? 1 : 0; bar.firstElementChild.style.width = `${Math.max(0, Math.min(1, u.bar || 0)) * 100}%`;
    const ch = this.q('.bx-choices'); ch.style.opacity = u.choice > -2 ? 1 : 0; ch.classList.toggle('decided', u.choice >= 0);
    ch.children[0].classList.toggle('sel', u.choice === 0); ch.children[1].classList.toggle('sel', u.choice === 1);
    const ci = Math.round(u.card ?? -1), card = this.cfg?.cards?.[ci];
    if (ci !== this._card) {
      this._card = ci; const el = this.q('.bx-card');
      if (card) {
        const esc = (v) => tr(v).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
        el.className = 'bx-card' + (card.dark ? ' dark' : '') + (card.brush ? ' brushed' : '');
        el.style.setProperty('--card-ts', card.titleSize ?? 1); el.style.setProperty('--card-os', card.outlineSize ?? 1); el.style.setProperty('--card-shadow', card.shadow || 'transparent'); el.style.setProperty('--card-gap', card.brush ? `calc(var(--card-u) * ${(card.gap || 0) * 0.5625})` : `${card.gap || 0}vh`); el.style.setProperty('--card-oc', card.outlineColor || 'var(--accent-hi)'); el.style.setProperty('--card-ow', card.outlineWidth ?? 1); el.style.translate = card.y ? `0 ${card.y}vh` : '';
        const strokes = card.brush ? parseStrokes(card.brush) : [];
        el.innerHTML = (strokes.length ? `<div class="ct brush" role="img" aria-label="${esc(card.title || '').replace(/"/g, '&quot;')}"><canvas></canvas></div>` : card.title ? `<div class="ct"${card.color ? ` style="color:${esc(card.color)}"` : ''}>${esc(card.title)}</div>` : '') + (card.outline ? `<div class="co">${esc(card.outline)}</div>` : '')
          + (card.lines?.length ? `<div class="cl">${card.lines.map((l) => esc(l).replace(/^(.*?) — /, '<b>$1</b> — ')).join('<br>')}</div>` : '');
        if (strokes.length) { const cv = el.querySelector('canvas'); drawBrush(cv, strokes, Math.min(2400, Math.max(600, cv.clientWidth * Math.min(2, devicePixelRatio || 1))), { color: card.color || getComputedStyle(el).getPropertyValue('--accent-hi').trim() || '#c8102e', shadow: card.shadow || '', dry: card.brushDry ?? 0.35, rough: card.brushRough ?? 0.5 }); }
      }
      el.style.opacity = card ? 1 : 0;
    }
    const kc = Math.round(u.keyCue ?? -1); if (kc !== this._kc) { this._kc = kc; this.keyEls.forEach((el, i) => el.classList.toggle('cue', kc === i || kc === 2)); }
    const pr = Math.round(u.prompt ?? -1), pk = Math.max(0, Math.min(1, u.promptK || 0));
    [this.q('.bx-ring.l'), this.q('.bx-ring.r')].forEach((el, i) => {
      const on = pr === i || pr === 2;
      el.style.opacity = on ? Math.min(1, pk * 2.5).toFixed(2) : 0;
      el.style.transform = `scale(${(on ? 3.2 - 2.2 * pk : 1).toFixed(3)})`; el.classList.toggle('now', on && pk >= 0.98);
    });
    const bal = this.q('.bx-bal'), bv = u.balance ?? -9; bal.style.opacity = bv >= -2 ? 1 : 0;
    if (bv >= -2) { const c = Math.max(-1, Math.min(1, bv)); bal.firstElementChild.style.left = `${(50 + 50 * c).toFixed(1)}%`; bal.classList.toggle('warn', Math.abs(c) > 0.76); }
    const cap = this.q('.bx-caption'); if (cap.textContent !== (u.caption || '')) cap.textContent = u.caption || ''; cap.style.opacity = u.caption ? 1 : 0;
    cap.classList.toggle('credit', this.cfg?.captionStyle === 'credit'); cap.dataset.at = String(Math.round(u.captionAt ?? 0));   // ui.captionAt: 0 bottom centre · 1 bottom right · 2 top left · 3 centre
    const W = innerWidth, H = innerHeight, shut = 1 - Math.max(0, Math.min(1, open)); this.aspect = shut > 0 ? aspect : 0;
    const side = aspect > 0 && W / H > aspect ? shut * (W - H * aspect) / 2 : 0, top = aspect > 0 && W / H < aspect ? shut * (H - W / aspect) / 2 : 0;
    const gr = (this.cfg?.grain ?? 0.1) * grain; if (this._gr !== gr) { this._gr = gr; this.q('.bx-grain').style.opacity = gr; }
    this.bars.l.style.width = this.bars.r.style.width = side.toFixed(1) + 'px';
    this.bars.t.style.height = this.bars.b.style.height = top.toFixed(1) + 'px'; if (this._bar !== top) { this._bar = top; this.root.style.setProperty('--bx-bar', top.toFixed(1) + 'px'); }
    const isc = (u.iconScale ?? 1) * (1 + 0.14 * (u.pulse || 0));
    if (loose) {   // ui.iconX / iconY: 0..1 across the picture (inside the aspect bars), the icon's centre · ui.iconRot degrees · ui.iconScale
      icon.style.left = `${(side + u.iconX * (W - 2 * side)).toFixed(1)}px`; icon.style.top = `${(top + u.iconY * (H - 2 * top)).toFixed(1)}px`;
      icon.style.transform = `translate(-50%, -50%) rotate(${(u.iconRot || 0).toFixed(1)}deg) scale(${isc.toFixed(3)})`;
    } else {
      if (icon.style.left) { icon.style.left = ''; icon.style.top = ''; }
      icon.style.transform = `translateX(-50%) scale(${isc.toFixed(3)})`;
    }
    const artK = Math.max(0, Math.min(1, u.barArt || 0)).toFixed(2); if (this._artK !== artK) { this._artK = artK; this.root.querySelectorAll('.bx-art').forEach((a) => { a.style.opacity = artK; }); }
    this.q('.bx-fade').style.opacity = Math.max(0, Math.min(1, fade)).toFixed(3);
    // hold-to-exit ring
    const k = this.holdStart ? Math.min(1, (performance.now() - this.holdStart) / 3000) : 0;
    const ring = this.q('.bx-icon .ring'); if (ring) ring.style.strokeDashoffset = (126 * (1 - k)).toFixed(1);
    if (k >= 1) { this.holdStart = null; this.onExit?.(); }
  }
}
