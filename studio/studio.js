// Ludo Studio — build ludoclips without code.
// Everything here edits piece.json / cues.json / timeline.json through one command API (`api`):
// the UI buttons call it, and so can anyone scripting or teaching the tool.

import { createPlayer } from '/engine/player.js';
import { createCueEditor } from '/engine/cue-editor.js';
import { saveToRepo } from '/engine/director.js';
import { PREFABS, defaultsOf } from '/engine/prefabs.js';
import { ICON_LIBRARY } from '/engine/ui.js';
import { SHOT_TYPES, shotDefaults } from '/engine/shots.js';
import { tryCompile, FUNCTION_NAMES } from '/engine/expr.js';
import { analyzeSong, AUDIO_FUNCTION_NAMES } from '/engine/analysis.js';
import { retimePiece, cutsToBeats } from '/engine/retime.js';
import { SCALES, VOICES, SNAPS, SOUND_DEFAULTS } from '/engine/sounds.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const slug = params.get('piece');

/* ---------- tiny DOM helpers ---------- */
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v; else if (k === 'style') el.style.cssText = v;
    else if (v !== undefined && v !== null && v !== false) el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(c));
  return el;
}
const row = (label, ...input) => h('div', { class: 'row' }, h('label', { title: label }, label), ...input);
// Click track: a metronome on the analysed beats while playing (accent on the bar's first beat).
const clickTrack = { on: false };
const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

/* ---------- picker (no ?piece=) ---------- */
if (!slug) picker(); else boot(slug).catch((e) => { $('status').textContent = '✗ ' + e.message; console.error(e); });

async function picker() {
  $('dock').style.display = 'none'; ['playBtn', 'kfBtn', 'saveBtn', 'openBtn'].forEach((i) => $(i).style.display = 'none'); $('simSel').parentElement.style.display = 'none';
  $('status').textContent = '';
  let pieces = [];
  try { const r = await fetch('/__dev/list?dir=experiences'); pieces = (await r.json()).files.filter((f) => f.endsWith('/piece.json')).map((f) => f.split('/')[0]); }
  catch (e) { /* not on the dev server */ }
  const box = h('div', { class: 'box' }, h('h2', {}, 'Open a piece'),
    pieces.length ? h('div', { class: 'list' }, pieces.map((p) => h('a', { class: 'item', href: `?piece=${p}` }, p))) : h('p', { class: 'hint' }, 'No pieces found. Run python tools/serve.py and create one.'),
    h('h3', {}, 'New piece'),
    h('div', { class: 'add' }, h('input', { id: 'newSlug', placeholder: 'slug (e.g. my-ludoclip)' }), h('input', { id: 'newTitle', placeholder: 'Title' }),
      h('select', { id: 'newBase', title: 'Start from a copy of another piece (scene, logic, cues, song, analysis)' }, h('option', { value: '' }, 'Empty'), pieces.map((p) => h('option', { value: p }, 'Copy of ' + p))),
      h('button', { class: 'primary', onclick: createPiece }, 'Create')));
  document.body.append(h('div', { id: 'picker' }, box));
}

/** Render the visualizer's first frame (as the site previews show it) and save it as experiences/<slug>/cover.jpg. */
async function captureCover(slug, btn) {
  const label = btn.textContent; btn.disabled = true; btn.textContent = 'Capturing…';
  const f = h('iframe', { src: `/experiences/${slug}/?visualizer&muted&hold`, style: 'position:fixed;left:0;top:0;width:1600px;height:900px;border:0;opacity:0;pointer-events:none;z-index:-1' });
  document.body.append(f);
  try {
    const url = await new Promise((ok, fail) => {
      const t = setTimeout(() => fail(new Error('the visualizer did not answer')), 30000);
      addEventListener('message', function on(e) {
        if (e.source !== f.contentWindow || e.data?.bx !== 'preview') return;
        if (e.data.ev === 'ready') f.contentWindow.postMessage({ bx: 'preview', cmd: 'poster' }, '*');
        if (e.data.ev === 'poster') { clearTimeout(t); removeEventListener('message', on); ok(e.data.url); }
      });
    });
    const r = await fetch(`/__dev/write?path=experiences/${slug}/cover.jpg`, { method: 'PUT', body: await (await fetch(url)).blob() });
    if (!r.ok) throw new Error('could not write cover.jpg');
    btn.textContent = 'Saved cover.jpg ✓';
  } catch (err) { alert('Capture cover: ' + err.message); btn.textContent = label; }
  finally { f.remove(); btn.disabled = false; setTimeout(() => { btn.textContent = label; }, 2500); }
}

async function createPiece() {
  const s = $('newSlug').value.trim(), title = $('newTitle').value.trim() || s;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) return alert('Slug: lowercase letters, numbers and dashes.');
  const base = $('newBase')?.value;
  if (base) {   // Duplicate: every file of the base piece, with the new slug/title.
    const files = (await fetch(`/__dev/list?dir=experiences/${base}`).then((r) => r.json())).files.filter((f) => !f.includes('/'));
    for (const f of files) {
      let body = await fetch(`/experiences/${base}/${f}`).then((r) => r.arrayBuffer());
      if (f === 'piece.json') { const d = JSON.parse(new TextDecoder().decode(body)); d.slug = s; d.title = title; body = JSON.stringify(d, null, 2); }
      if (f === 'index.html') body = PLAYER_PAGE(title);
      const r = await fetch(`/__dev/write?path=experiences/${s}/${f}`, { method: 'PUT', body });
      if (!r.ok) return alert('Could not write ' + f);
    }
    location.href = `?piece=${s}`; return;
  }
  const doc = {
    version: 1, slug: s, title, song: { file: '', from: 0, to: 30, credit: '' }, input: { scheme: 'AD' }, budget: { tier: 'mid' },
    camera: { anchor: '' }, frame: { exposure: 1.05 },
    scene: { entities: [{ id: 'sky', type: 'sky' }, { id: 'sea', type: 'sea' }, { id: 'fog', type: 'fog' }, { id: 'ambient', type: 'hemiLight' }] },
    shots: { wide: { ...shotDefaults('static'), pos: [0, 6, 30], look: [0, 2, 0] } },
    sheets: [], bindings: [], rules: [], simulate: [{ id: 'none', label: 'no input', pattern: 'none', rate: 0 }],
    ui: { start: { kicker: '', title, subtitle: '', hint: '' }, phaseIcon: 'diamond', end: { kicker: title, sheet: '', outcomes: {}, replay: 'Again' }, secrets: [] },
  };
  // Existing work in the folder is kept: cues and audio are reused, never overwritten.
  const existing = await fetch(`/__dev/list?dir=experiences/${s}`).then((r) => (r.ok ? r.json() : { files: [] })).catch(() => ({ files: [] }));
  const audio = existing.files.find((f) => /^song\.(mp3|m4a|ogg|wav)$/i.test(f));
  if (audio) doc.song.file = audio;
  await saveToRepo(`experiences/${s}/piece.json`, JSON.stringify(doc, null, 2));
  if (!existing.files.includes('cues.json')) await saveToRepo(`experiences/${s}/cues.json`, JSON.stringify([{ t: 0, type: 'shot', shot: 'wide' }, { t: 30, type: 'end' }], null, 2));
  await saveToRepo(`experiences/${s}/index.html`, PLAYER_PAGE(title));
  location.search = `?piece=${s}`;
}

/** Every piece's page is the same generic player — no per-piece code. */
const PLAYER_PAGE = (title) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${title.replace(/</g, '&lt;')} — BEAST ARTS</title><meta name="theme-color" content="#000000" /><link rel="icon" type="image/png" href="/images/favicon.png" />
<style>@font-face{font-family:"teko";src:url("/css/fonts/teko.woff") format("woff")}html,body{margin:0;height:100%;background:#000;overflow:hidden}</style>
<script type="importmap">{ "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js" } }<\/script></head>
<body><script src="/engine/boot.js"><\/script><script type="module">import('/engine/player.js').then((m) => m.createPlayer()).catch((e) => { console.error(e); window.__ludoBoot?.fail(); });<\/script></body></html>
`;

/* ======================================================================= */
async function boot(slug) {
  const base = new URL(`/experiences/${slug}/`, location.origin).href;
  const player = await createPlayer({ base, mode: 'studio' });
  { let lastI = null, lastT = null;
    const tick = () => {
      const t = player.live.t, f = player.audio.fns(), i = f.beatIndex();
      const playing = lastT !== null && t > lastT && t - lastT < 0.25;
      if (clickTrack.on && playing && player.audio.data && i !== lastI) {
        const ctx = player.actx, o = ctx.createOscillator(), g = ctx.createGain(), bar = ((i % 4) + 4) % 4 === 0;
        o.frequency.value = bar ? 1760 : 1100; g.gain.setValueAtTime(bar ? 0.35 : 0.2, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
        o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.06);
      }
      lastI = i; lastT = t; requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick); }
  const doc = player.doc;
  doc.scene ||= { entities: [] }; doc.shots ||= {}; doc.sheets ||= []; doc.bindings ||= []; doc.rules ||= []; doc.simulate ||= []; doc.ui ||= {};
  $('pieceName').textContent = `${doc.title || slug}  ·  experiences/${slug}/`;
  $('openBtn').href = `/experiences/${slug}/?debug`;

  /* ---------- dirty tracking & saving ---------- */
  const dirty = new Set();
  const markDirty = (what) => { dirty.add(what); $('saveBtn').classList.add('dirty'); };
  // Unsaved = piece/cues edits, or Theatre keyframes that differ from the last save.
  let kfSaved = null;
  const kfNow = () => { try { return JSON.stringify(player.director?.save()); } catch (e) { return null; } };
  addEventListener('beforeunload', (e) => { if (dirty.size || (kfSaved !== null && kfNow() !== kfSaved)) { e.preventDefault(); e.returnValue = ''; } });
  const status = (s) => { $('status').textContent = s; };

  /* ---------- command API (the UI and scripts both use this) ---------- */
  const applyLater = debounce((part) => player.apply(part));
  const touch = (part, rerender = false, now = false) => { markDirty('piece'); now ? player.apply(part) : applyLater(part); if (rerender) render(); };
  const ent = (id) => doc.scene.entities.find((e) => e.id === id);
  const sheet = (id) => doc.sheets.find((s) => s.id === id);
  const sounds = () => { doc.sounds ||= { root: 'A3', scale: 'major pentatonic', list: [] }; doc.sounds.list ||= []; return doc.sounds; };
  const setPath = (obj, path, v) => { const ks = path.split('.'); let o = obj; ks.slice(0, -1).forEach((k) => { o[k] ??= {}; o = o[k]; }); o[ks.at(-1)] = v; };

  const api = window.studio = {
    doc, player,
    // project
    setProject(path, v) { setPath(doc, path, v); touch(path.startsWith('scene') ? 'scene' : 'ui'); },
    // scene
    addEntity(type, id, params = {}) { if (ent(id)) throw new Error(`"${id}" already exists`); doc.scene.entities.push({ id, type, params: { ...defaultsOf(type).params, ...params } }); touch('entity:' + id, true, true); state.entity = id; },
    setParam(id, key, v) { const e = ent(id); e.params ||= {}; e.params[key] = v; touch('entity:' + id); },
    /** Resting value of a bindable property (used when no binding drives it). v = null clears it. */
    setRest(id, key, v) { const e = ent(id); e.props ||= {}; if (v === null || v === '') delete e.props[key]; else e.props[key] = +v; if (!Object.keys(e.props).length) delete e.props; touch('entity:' + id); },
    removeEntity(id) { doc.scene.entities = doc.scene.entities.filter((e) => e.id !== id); touch('entity:' + id, true, true); },
    moveEntity(id, dir) { const L = doc.scene.entities, i = L.findIndex((e) => e.id === id), j = i + dir; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; touch('scene', true, true); },
    // shots
    addShot(name, type, fields = {}) { doc.shots[name] = { ...shotDefaults(type), ...fields }; touch('shots', true); state.shot = name; },
    setShot(name, key, v) { doc.shots[name][key] = v; touch('shots'); },
    removeShot(name) { delete doc.shots[name]; touch('shots', true); },
    // sheets
    addSheet(id, patch = {}) { doc.sheets.push({ id, label: id, input: false, teach: '', color: '#3ddc84', params: {}, vars: {}, onPress: [], onRelease: [], update: [], outcomes: [], default: '', ...patch }); touch('sheets', true, true); state.sheet = id; },
    setSheet(id, key, v) { sheet(id)[key] = v; touch('sheets'); },
    removeSheet(id) { doc.sheets = doc.sheets.filter((s) => s.id !== id); touch('sheets', true, true); },
    setSheetParam(id, name, v) { sheet(id).params[name] = v; touch('sheets'); },
    removeSheetParam(id, name) { delete sheet(id).params[name]; touch('sheets', true); },
    setSheetVar(id, name, init) { sheet(id).vars[name] = init; touch('sheets'); },
    removeSheetVar(id, name) { delete sheet(id).vars[name]; touch('sheets', true); },
    addFormula(id, section, set, expr) { sheet(id)[section].push({ set, expr }); touch('sheets', true, true); },
    setFormula(id, section, i, patch) { Object.assign(sheet(id)[section][i], patch); touch('sheets'); },
    removeFormula(id, section, i) { sheet(id)[section].splice(i, 1); touch('sheets', true, true); },
    moveFormula(id, section, i, dir) { const L = sheet(id)[section], j = i + dir; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; touch('sheets', true, true); },
    addOutcome(id, oid, when) { sheet(id).outcomes.push({ id: oid, when }); touch('sheets', true, true); },
    setOutcome(id, i, patch) { Object.assign(sheet(id).outcomes[i], patch); touch('sheets'); },
    removeOutcome(id, i) { sheet(id).outcomes.splice(i, 1); touch('sheets', true, true); },
    // bindings & rules
    addBinding(target, expr, smooth) { doc.bindings.push({ target, expr, ...(smooth ? { smooth } : {}) }); touch('bindings', true, true); },
    setBinding(i, patch) { Object.assign(doc.bindings[i], patch); if (patch.smooth === 0 || patch.smooth === '') delete doc.bindings[i].smooth; touch('bindings'); },
    removeBinding(i) { doc.bindings.splice(i, 1); touch('bindings', true, true); },
    addRule(rule) { doc.rules.push(rule); touch('rules', true, true); },
    setRule(i, patch) { Object.assign(doc.rules[i], patch); touch('rules'); },
    removeRule(i) { doc.rules.splice(i, 1); touch('rules', true, true); },
    // sounds the player makes (see engine/sounds.js)
    /** The scale every sound is tuned to: root "A3", scale (a name in SCALES). */
    setSoundKey(patch) { Object.assign(sounds(), patch); touch('sounds'); },
    addSound(sound = {}) { sounds().list.push({ ...SOUND_DEFAULTS, ...sound }); touch('sounds', true, true); },
    setSound(i, patch) { Object.assign(sounds().list[i], patch); touch('sounds'); },
    removeSound(i) { sounds().list.splice(i, 1); touch('sounds', true, true); },
    /** Hear a sound now, at a step of the scale. */
    async trySound(i, step = 0) { await player.actx.resume(); player.sounds.setDefs(doc.sounds); const d = { ...SOUND_DEFAULTS, ...sounds().list[i], i }, S = player.sounds; if (d.loop) { S._loop({ ...d, noteFn: () => (d.voice === 'swell' ? -3 : 0.5), gainFn: () => 0.3, panFn: () => 0, toneFn: () => (Number.isFinite(+d.tone) ? +d.tone : 0.7) }, true, null); setTimeout(() => S._endLoop(i), 1800); return; } player.sounds.strike({ ...d, tone: Number.isFinite(+d.tone) ? +d.tone : 0.8, steps: String(d.chord || '').split(/[\s,]+/).filter(Boolean).map(Number).filter(Number.isFinite) }, step, 0.35, player.actx.currentTime); },
    // simulation presets
    addSim(p) { doc.simulate.push(p); touch('ui', true); fillSim(); },
    setSim(i, patch) { Object.assign(doc.simulate[i], patch); touch('ui'); fillSim(); },
    removeSim(i) { doc.simulate.splice(i, 1); touch('ui', true); fillSim(); },
    // ui
    setUI(path, v) { setPath(doc.ui, path, v); touch('ui'); },
    /** End screen, a row per scene. row: { sheet, marks (formula 0..3), text: { <outcome>: text or { es, en }, with {formulas} } } */
    addReport(row) { doc.ui.end ||= {}; (doc.ui.end.report ||= []).push({ marks: '0', text: {}, ...row }); touch('ui', true); },
    setReport(i, patch) { Object.assign(doc.ui.end.report[i], patch); touch('ui'); },
    removeReport(i) { doc.ui.end.report.splice(i, 1); if (!doc.ui.end.report.length) delete doc.ui.end.report; touch('ui', true); },
    addSecret(id, name, icon) { (doc.ui.secrets ||= []).push({ id, name, ...(icon ? { icon } : {}) }); touch('ui', true); },
    // title / credit cards (shown by the ui.card binding)
    addCard(c) { (doc.ui.cards ||= []).push(c || { title: 'TITLE' }); touch('ui', true); },
    setCard(i, patch) { const c = doc.ui.cards[i]; for (const [k, v] of Object.entries(patch)) if (v === undefined || v === '') delete c[k]; else c[k] = v; player.ui._card = undefined; touch('ui'); },
    removeCard(i) { doc.ui.cards.splice(i, 1); player.ui._card = undefined; touch('ui', true); },
    // chapters (player timeline split in parts)
    /** list: [{ t, title (text or { es, en }), icon? (ICON_LIBRARY name, shown by the trio HUD) }] */
    setChapters(list) { doc.chapters = list.map((c) => ({ t: +c.t, title: typeof c.title === 'object' && c.title ? { ...c.title } : String(c.title || ''), ...(c.call && (typeof c.call !== 'object' || Object.values(c.call).some(Boolean)) ? { call: c.call } : {}), ...(c.icon ? { icon: c.icon } : {}), ...(c.word >= 0 && c.word !== '' && c.word != null ? { word: +c.word, ...(c.wordColor ? { wordColor: c.wordColor } : {}) } : {}) })).sort((a, b) => a.t - b.t); touch('project', true); },
    addChapter(t, title) { api.setChapters([...(doc.chapters || []), { t, title }]); },
    removeSecret(i) { doc.ui.secrets.splice(i, 1); touch('ui', true); },
    // cues
    setCues(list, fromPanel = false) { player.setCues(list); if (!fromPanel) api.cueEditor?.setCues(list); markDirty('cues'); },
    /** Move moments of the song, and every cue, formula, sound, chapter and shot length that depends on them.
     *  pairs: [[old time, new time], …]. Returns { formulas, cues, left } (left = formulas to check by eye). */
    retime(pairs) {
      const list = player.cues.cues.map((c) => ({ ...c })), r = retimePiece(doc, list, pairs);
      api.setCues(list); for (const w of ['sheets', 'bindings', 'rules', 'shots', 'sounds', 'ui']) touch(w);
      return r;
    },
    /** Pairs for retime() that put every hard cut on its nearest beat (needs the rhythm analysis). */
    cutsToBeats(opts) { return cutsToBeats(player.cues.cues, (t) => player.audio.beatNear(t), opts); },
    // rhythm analysis (saved immediately: it is derived data, not an edit)
    async analyze() {
      if (!player.song?.buffer) throw new Error('No song loaded');
      const a = analyzeSong(player.song.buffer);
      await saveToRepo(`experiences/${slug}/analysis.json`, JSON.stringify(a));
      player.setAnalysis(a);
      return `${a.bpm} BPM, first beat ${a.offset}s, ${a.onsets.length} kicks — saved analysis.json`;
    },
    async setRhythm(patch) {
      const a = { ...player.audio.data, ...patch };
      player.setAnalysis(a);
      await saveToRepo(`experiences/${slug}/analysis.json`, JSON.stringify(a));
    },
    // song upload
    async uploadSong(file) {
      const ext = file.name.split('.').pop().toLowerCase(), name = `song.${ext}`;
      const r = await fetch(`/__dev/write?path=experiences/${slug}/${name}`, { method: 'PUT', body: await file.arrayBuffer() });
      if (!r.ok) throw new Error('Upload needs the local dev server (python tools/serve.py)');
      doc.song.file = name; markDirty('piece'); await player.prepareAudio(); await attachAudio(true); render();
      return name;
    },
    async save() {
      const msgs = [];
      msgs.push(await saveToRepo(`experiences/${slug}/piece.json`, JSON.stringify(doc, null, 2) + '\n'));
      msgs.push(await saveToRepo(`experiences/${slug}/cues.json`, JSON.stringify(player.cues.cues, null, 2) + '\n'));
      const d = player.director; if (d?.studio) { msgs.push(await saveToRepo(`experiences/${slug}/timeline.json`, JSON.stringify(d.save(), null, 2))); kfSaved = kfNow(); }
      dirty.clear(); $('saveBtn').classList.remove('dirty'); status(msgs[0].startsWith('Saved') ? '✓ Saved piece, cues and keyframes' : msgs.join(' · '));
    },
  };

  /* ---------- top bar ---------- */
  function fillSim() {
    $('simSel').innerHTML = '';
    doc.simulate.forEach((p) => $('simSel').append(h('option', { value: p.id }, p.label || p.id)));
    $('simSel').append(h('option', { value: 'auto' }, 'autoplay (visualizer)'));
    $('simSel').value = player.simPreset || '';
  }
  fillSim();
  $('simSel').onchange = (e) => { player.simPreset = e.target.value; };
  $('saveBtn').onclick = () => api.save().catch((e) => status('✗ ' + e.message));
  addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') { e.preventDefault(); $('saveBtn').click(); } });

  /* ---------- Theatre: audio + keyframes + cue panel ---------- */
  const d = await player.directorReady;
  let audioAttached = false;
  async function attachAudio(force) {
    if (!d || (audioAttached && !force)) return;
    if (player.actx.state !== 'running') { status('Click anywhere to enable audio'); await new Promise((r) => addEventListener('pointerdown', () => player.actx.resume().then(r), { once: true, capture: true })); }
    await d.attachAudio(player.song.buffer, player.actx); audioAttached = true; status('Ready');
  }
  if (d) {
    d.studio?.ui.hide();
    let kf = false; $('kfBtn').onclick = () => { kf = !kf; kf ? d.studio.ui.restore() : d.studio.ui.hide(); $('kfBtn').classList.toggle('primary', kf); };
    $('playBtn').onclick = async () => { await attachAudio(); d.playing ? d.pause() : d.play().catch(() => {}); };
    setInterval(() => { $('playBtn').textContent = d.playing ? '❚❚ Pause' : '▶ Play'; }, 200);
    d.seek(doc.song?.from ?? 0);
    kfSaved = kfNow();
    attachAudio();
    const colors = Object.fromEntries(doc.sheets.map((s) => [s.id, s.color || '#3ddc84']));
    const cueEd = createCueEditor({
      director: d, cues: player.cues.cues, from: doc.song?.from ?? 0, to: doc.song?.to ?? 60, colors,
      onChange: (list) => api.setCues(list, true),
      onSave: async (json) => { const m = await saveToRepo(`experiences/${slug}/cues.json`, json); dirty.delete('cues'); return m; },
    });
    api.cueEditor = cueEd;
  } else status('Theatre.js could not load (offline?) — editing still works');

  /* ======================= panels ======================= */
  const state = { lang: 'en', tab: 'scene', entity: doc.scene.entities[0]?.id, shot: Object.keys(doc.shots)[0], sheet: doc.sheets[0]?.id };
  const TABS = { project: 'Project', scene: 'Scene', shots: 'Shots', sheets: 'Sheets', bindings: 'Bindings', sounds: 'Sounds', rules: 'Rules', ui: 'UI' };
  function renderTabs() {
    $('tabs').innerHTML = '';
    for (const [k, label] of Object.entries(TABS)) $('tabs').append(h('button', { class: state.tab === k ? 'on' : '', onclick: () => { state.tab = k; render(); } }, label));
    $('tabs').append(h('button', { id: 'dockToggle', style: 'margin-left:auto', title: 'Collapse', onclick: () => $('dock').classList.toggle('collapsed') }, '⇔'));
  }
  const watchers = [];
  function render() {
    renderTabs(); watchers.length = 0;
    const body = $('body'); body.innerHTML = '';
    ({ project: renderProject, scene: renderScene, shots: renderShots, sheets: renderSheets, bindings: renderBindings, sounds: renderSounds, rules: renderRules, ui: renderUI })[state.tab](body);
  }
  setInterval(() => watchers.forEach((w) => w()), 200);
  const watch = (fn) => { const el = h('span', { class: 'watch' }); watchers.push(() => { const v = fn(); el.textContent = v === undefined ? '' : fmt(v); }); return el; };
  const fmt = (v) => (typeof v === 'number' ? (Math.abs(v) < 1e4 ? +v.toFixed(3) : v.toExponential(2)) : JSON.stringify(v));

  /* ---------- generic inputs from schemas ---------- */
  function input(schema, value, onChange) {
    const v = value ?? schema.default;
    switch (schema.type) {
      case 'number': {
        const n = h('input', { type: 'number', step: schema.step ?? 0.1, value: v ?? '' });
        const parse = () => (n.value === '' ? null : +n.value);
        if (schema.min != null && schema.max != null) {
          const r = h('input', { type: 'range', min: schema.min, max: schema.max, step: schema.step ?? 0.01, value: v ?? schema.min });
          r.oninput = () => { n.value = r.value; onChange(+r.value); };
          n.oninput = () => { r.value = n.value; onChange(parse()); };
          return h('div', { class: 'num' }, r, n);
        }
        n.oninput = () => onChange(parse()); return n;
      }
      case 'color': { const c = h('input', { type: 'color', value: v }); c.oninput = () => onChange(c.value); return c; }
      case 'bool': { const c = h('input', { type: 'checkbox' }); c.checked = !!v; c.onchange = () => onChange(c.checked); return c; }
      case 'select': { const s = h('select', {}, schema.options.map((o) => h('option', { value: o }, o))); s.value = v; s.onchange = () => onChange(s.value); return s; }
      case 'entity': {
        const opts = [''].concat(doc.scene.entities.filter((e) => !schema.of || [].concat(schema.of).includes(e.type)).map((e) => e.id));
        const s = h('select', {}, opts.map((o) => h('option', { value: o }, o || '—'))); s.value = v || ''; s.onchange = () => onChange(s.value); return s;
      }
      case 'image':
      case 'model': {   // .glb files in the piece's folder (drop them in assets/models/)
        const s = h('select', {}, h('option', { value: '' }, '— none —'), v ? h('option', { value: v }, v) : null); s.value = v || '';
        fetch(`/__dev/list?dir=experiences/${slug}`).then((r) => r.json()).then(({ files }) => {
          const re = schema.type === 'image' ? /\.(png|webp|jpe?g)$/i : /\.(glb|gltf|vrm)$/i;
          for (const f of files.filter((x) => re.test(x) && x !== v && !x.startsWith('_'))) s.append(h('option', { value: f }, f));
        }).catch(() => {});
        s.onchange = () => onChange(s.value); return s;
      }
      case 'vec3': {
        const on = v != null; const arr = on ? [...v] : [0, 0, 0];
        const ins = arr.map((x, i) => { const n = h('input', { type: 'number', step: 0.1, value: on ? x : '' }); n.oninput = () => { arr[i] = +n.value; onChange([...arr]); }; return n; });
        return h('div', { class: 'vec' }, ins);
      }
      case 'keys': {   // camera waypoints of a long take: one row each (time · camera offset · look offset · fov · roll)
        const L = (v || []).map((k) => ({ ...k, offset: [...k.offset], look: [...k.look] }));
        const emit = () => onChange(L.map((k) => ({ ...k, offset: [...k.offset], look: [...k.look] })));
        const num = (val, set, step = 0.1) => { const n = h('input', { type: 'number', step, value: val, style: 'width:4.2em' }); n.oninput = () => { set(+n.value); emit(); }; return n; };
        const box = h('div', { class: 'keys' });
        const draw = () => {
          box.innerHTML = '';
          box.append(h('div', { class: 'hint' }, 't (s) · camera x y z · looks at x y z · fov · roll'));
          L.forEach((k, i) => box.append(h('div', { class: 'vec' },
            num(k.t, (x) => { k.t = x; }), ...[0, 1, 2].map((j) => num(k.offset[j], (x) => { k.offset[j] = x; })), h('span', {}, '→'),
            ...[0, 1, 2].map((j) => num(k.look[j], (x) => { k.look[j] = x; })), num(k.fov ?? 50, (x) => { k.fov = x; }, 1), num(k.roll || 0, (x) => { k.roll = x; }, 0.01),
            h('button', { class: 'small', onclick: () => { L.splice(i, 1); emit(); draw(); } }, '×'))));
          box.append(h('button', { class: 'small', onclick: () => { const p = L[L.length - 1] || { t: -1, offset: [0, 3, -7], look: [0, 1, 8], fov: 50, roll: 0 }; L.push({ ...p, t: p.t + 1, offset: [...p.offset], look: [...p.look] }); emit(); draw(); } }, '+ waypoint'));
        };
        draw(); return box;
      }
      case 'acts': {   // an avatar's performance: one row per clip it starts (time · clip · speed · from · fade · layer · length · loop)
        const L = (v || []).map((k) => ({ ...k }));
        const emit = () => onChange(L.map((k) => ({ ...k })));
        const num = (val, set, step = 0.1, w = '4em') => { const n = h('input', { type: 'number', step, value: val ?? 0, style: `width:${w}` }); n.oninput = () => { set(+n.value); emit(); }; return n; };
        const box = h('div', { class: 'keys' });
        const draw = () => {
          box.innerHTML = '';
          box.append(h('div', { class: 'hint' }, 't (s) · clip · speed · from (s) · fade (s) · layer · length (s, upper) · loop'));
          L.forEach((k, i) => {
            const c = h('input', { value: k.clip || '', style: 'width:6em' }); c.oninput = () => { k.clip = c.value; emit(); };
            const ly = h('select', {}, h('option', { value: 'full' }, 'full'), h('option', { value: 'upper' }, 'upper')); ly.value = k.layer || 'full'; ly.onchange = () => { k.layer = ly.value; emit(); };
            const lp = h('input', { type: 'checkbox' }); lp.checked = !!k.loop; lp.onchange = () => { k.loop = lp.checked; emit(); };
            box.append(h('div', { class: 'vec' }, num(k.t, (x) => { k.t = x; }, 0.01, '4.6em'), c, num(k.speed ?? 1, (x) => { k.speed = x; }), num(k.from || 0, (x) => { k.from = x; }), num(k.fade ?? 0.3, (x) => { k.fade = x; }, 0.05),
              ly, num(k.dur || 0, (x) => { k.dur = x; }), lp, h('button', { class: 'small', onclick: () => { L.splice(i, 1); emit(); draw(); } }, '×')));
          });
          box.append(h('button', { class: 'small', onclick: () => { const p = L[L.length - 1] || { t: 0, clip: '', speed: 1, from: 0, fade: 0.3, layer: 'full', dur: 0, loop: false }; L.push({ ...p, t: +(p.t + 1).toFixed(2) }); emit(); draw(); } }, '+ act'));
        };
        draw(); return box;
      }
      default: { const t = h('input', { value: v ?? '' }); t.oninput = () => onChange(t.value); return t; }
    }
  }
  function exprInput(value, onChange, { placeholder = 'formula', width } = {}) {
    const i = h('input', { class: 'expr mono', value: value ?? '', placeholder, list: 'fnList', style: width ? `width:${width}` : '' });
    const err = h('div', { class: 'err' });
    const check = () => { const r = tryCompile(i.value); err.textContent = i.value && !r.ok ? r.error : ''; };
    i.oninput = () => { check(); onChange(i.value); }; check();
    return [i, err];
  }
  if (!$('fnList')) document.body.append(h('datalist', { id: 'fnList' }, FUNCTION_NAMES.concat(['altRate(', 'rate(', 'alternation(', 'held(', 'heldFor(', 'chord()', 'idle()', 'holdAndTap(', 'ground('], AUDIO_FUNCTION_NAMES).map((f) => h('option', { value: f }))));

  /* ---------- Project ---------- */
  function renderProject(b) {
    b.append(h('h3', {}, 'Piece'),
      row('Title', input({ type: 'text' }, doc.title, (v) => { doc.title = v; markDirty('piece'); })),
      row('Slug', h('span', { class: 'mono' }, slug)),
      h('h3', {}, 'Song'),
      row('File', (() => {
        const sel = h('select', {}, h('option', { value: '' }, '— none —'));
        fetch(`/__dev/list?dir=experiences/${slug}`).then((r) => r.json()).then(({ files }) => {
          files.filter((f) => /\.(mp3|m4a|ogg|wav)$/i.test(f)).forEach((f) => sel.append(h('option', { value: f }, f)));
          sel.value = doc.song?.file || '';
        }).catch(() => {});
        sel.onchange = async () => { doc.song.file = sel.value; markDirty('piece'); await player.prepareAudio(); await attachAudio(true); };
        return sel;
      })()),
      row('Upload', h('input', { type: 'file', accept: 'audio/*', onchange: async (e) => { try { status('Uploading…'); status('✓ Song: ' + await api.uploadSong(e.target.files[0])); } catch (err) { status('✗ ' + err.message); } } })),
      h('p', { class: 'hint' }, 'The song stays out of git (licensed). Publish it only inside a password-protected bundle.'),
      row('Credit', input({ type: 'text' }, doc.song?.credit, (v) => api.setProject('song.credit', v))),
      row('From (s)', input({ type: 'number', step: 0.1 }, doc.song?.from, (v) => api.setProject('song.from', v))),
      row('To (s)', input({ type: 'number', step: 0.1 }, doc.song?.to, (v) => api.setProject('song.to', v))),
      h('p', { class: 'hint' }, 'From/To = the part of the song this piece covers (reload after changing).'),
      h('h3', {}, 'Rhythm (synaesthesia)'),
      h('p', { class: 'hint' }, 'Analyze the song once: beats (they follow tempo changes), kicks and bass/mid/treble energy. Then use beat() kick() low() mid() high() downbeat() in any formula. Turn on the click and play to check the beats by ear.'),
      row('Analysis', h('span', {}, player.audio.data ? `${player.audio.data.beats ? player.audio.data.beats.length + ' beats · ~' : ''}${player.audio.data.bpm} BPM · ${player.audio.data.onsets.length} kicks` : '— not analysed —')),
      row('', h('button', { onclick: async (e) => { e.target.disabled = true; status('Analysing…'); try { status('✓ ' + await api.analyze()); } catch (err) { status('✗ ' + err.message); } render(); } }, 'Analyze song')),
      player.audio.data ? row('Beats from', input({ type: 'select', options: ['tracked', 'grid'] }, player.audio.data.grid || 'grid', (v) => { api.setRhythm({ grid: v }); render(); })) : '',
      player.audio.data?.grid === 'grid' ? row('BPM', input({ type: 'number', step: 0.01 }, player.audio.data.bpm, (v) => api.setRhythm({ bpm: v }))) : '',
      player.audio.data?.grid === 'grid' ? row('First beat (s)', input({ type: 'number', step: 0.005 }, player.audio.data.offset, (v) => api.setRhythm({ offset: v }))) : '',
      player.audio.data ? row('Nudge (ms)', input({ type: 'number', step: 5 }, Math.round((player.audio.data.nudge || 0) * 1000), (v) => api.setRhythm({ nudge: v / 1000 }))) : '',
      player.audio.data ? row('Bar starts on beat', input({ type: 'number', step: 1, min: 0, max: 7 }, player.audio.data.downbeat || 0, (v) => api.setRhythm({ downbeat: v }))) : '',
      player.audio.data ? row('Beats per bar', input({ type: 'number', step: 1 }, player.audio.data.beatsPerBar, (v) => api.setRhythm({ beatsPerBar: v }))) : '',
      player.audio.data ? row('Click on beats', input({ type: 'bool' }, clickTrack.on, (v) => { clickTrack.on = v; })) : '',
      player.audio.data ? row('Live', h('span', {}, 'beat ', watch(() => +player.audio.fns().beat().toFixed(2)), '  bar ', watch(() => ((player.audio.fns().beatIndex() % 4) + 4) % 4 + 1), '  kick ', watch(() => +player.audio.fns().kick().toFixed(2)), '  low ', watch(() => +player.audio.fns().low().toFixed(2)))) : '',
      h('h3', {}, 'Move moments'),
      h('p', { class: 'hint' }, 'One "old time > new time" per line, in song seconds. Cuts, sheets, formulas, sounds, chapters and shot lengths move along; what lies between two lines moves in proportion.'),
      ...(() => {
        const box = h('textarea', { rows: 6, spellcheck: 'false', style: 'width:100%;font:12px monospace', placeholder: '58 > 57.74' });
        const run = () => { try { const pairs = box.value.split('\n').filter((l) => l.trim()).map((l) => l.split('>').map(Number)); if (!pairs.length) return; const r = api.retime(pairs); render(); status(`✓ Moved ${r.cues} cues and ${r.formulas} formulas` + (r.left.length ? ` · check ${r.left.length} (console)` : '')); if (r.left.length) console.info('Formulas to check:\n' + r.left.join('\n')); } catch (err) { status('✗ ' + err.message); } };
        return [box, row('', player.audio.data ? h('button', { onclick: () => { box.value = api.cutsToBeats().map((p) => p.join(' > ')).join('\n'); } }, 'Fill: hard cuts to the beat') : '', h('button', { onclick: run }, 'Move'))];
      })(),
      h('h3', {}, 'Input & device'),
      row('Two buttons', input({ type: 'select', options: ['AD', 'FJ'] }, doc.input?.scheme, (v) => api.setProject('input.scheme', v))),
      row('Device tier', input({ type: 'select', options: ['low', 'mid', 'high'] }, doc.budget?.tier, (v) => api.setProject('budget.tier', v))),
      h('h3', {}, 'Camera'),
      row('Keyframe anchor', input({ type: 'entity' }, doc.camera?.anchor, (v) => api.setProject('camera.anchor', v))),
      h('p', { class: 'hint' }, 'Theatre "Camera" keyframes are relative to this entity. "Keys" k1…k6 are free values usable in formulas as keys.k1.'),
      h('h3', {}, 'Simulate presets', h('span', { class: 'grow' })),
      h('p', { class: 'hint' }, 'Simulated players to preview every branch while scrubbing (top bar → Simulate).'),
      h('table', {}, doc.simulate.map((p, i) => h('tr', {},
        h('td', {}, input({ type: 'text' }, p.id, (v) => api.setSim(i, { id: v }))), h('td', {}, input({ type: 'text' }, p.label, (v) => api.setSim(i, { label: v }))),
        h('td', {}, input({ type: 'select', options: ['alternate', 'single', 'together', 'none'] }, p.pattern, (v) => api.setSim(i, { pattern: v }))),
        h('td', { style: 'width:64px' }, input({ type: 'number', step: 0.5 }, p.rate, (v) => api.setSim(i, { rate: v }))),
        h('td', {}, h('button', { class: 'small danger', onclick: () => api.removeSim(i) }, '×'))))),
      h('div', { class: 'add' }, h('button', { onclick: () => api.addSim({ id: 'preset' + (doc.simulate.length + 1), label: 'new preset', pattern: 'alternate', rate: 5 }) }, '+ preset')));
  }

  /* ---------- Scene ---------- */
  function renderScene(b) {
    b.append(h('h3', {}, 'Entities'));
    const list = h('div', { class: 'list' });
    doc.scene.entities.forEach((e) => list.append(h('div', { class: 'item' + (state.entity === e.id ? ' on' : ''), onclick: () => { state.entity = e.id; render(); } },
      h('b', {}, e.id), h('span', { class: 'type' }, PREFABS[e.type]?.label || e.type))));
    b.append(list);
    const types = Object.entries(PREFABS).map(([k, p]) => h('option', { value: k }, `${p.category} · ${p.label}`));
    const tSel = h('select', {}, types), idIn = h('input', { placeholder: 'id (e.g. martyr)' });
    b.append(h('div', { class: 'add' }, tSel, idIn, h('button', { onclick: () => { try { api.addEntity(tSel.value, idIn.value.trim() || tSel.value); } catch (err) { status('✗ ' + err.message); } } }, '+ Add')));
    const e = ent(state.entity); if (!e) return;
    const proto = PREFABS[e.type];
    b.append(h('h3', {}, `${e.id}`, h('span', { class: 'grow' }),
      h('button', { class: 'small', onclick: () => api.moveEntity(e.id, -1) }, '↑'), h('button', { class: 'small', onclick: () => api.moveEntity(e.id, 1) }, '↓'),
      h('button', { class: 'small danger', onclick: () => { if (confirm(`Delete ${e.id}?`)) api.removeEntity(e.id); } }, 'Delete')),
      h('p', { class: 'hint' }, proto.label));
    for (const [k, schema] of Object.entries(proto.params)) b.append(row(k, input(schema, e.params?.[k], (v) => api.setParam(e.id, k, v))));
    if (Object.keys(proto.props).length) {
      b.append(h('h3', {}, 'Bindable properties'), h('p', { class: 'hint' }, 'Resting value (left, used when no binding drives it; empty = default) · live value (right). Drive them over time from the Bindings tab.'));
      for (const k of ['visible', ...Object.keys(proto.props)]) {
        const rest = h('input', { type: 'number', step: 'any', class: 'rest', placeholder: String(k === 'visible' ? 1 : proto.props[k]), value: e.props?.[k] ?? '', onchange: (ev) => api.setRest(e.id, k, ev.target.value) });
        b.append(row(`${e.id}.${k}`, rest, watch(() => player.kit.entities.get(e.id)?.props[k])));
      }
      if (e.type === 'character') b.append(row(`${e.id}.distance`, watch(() => player.kit.entities.get(e.id)?.inst?.dist)));
    }
  }

  /* ---------- Shots ---------- */
  function renderShots(b) {
    b.append(h('h3', {}, 'Shots'), h('p', { class: 'hint' }, 'Cues choose which shot is active (bottom panel). Pick a shot to tune it; "Go to" jumps to where it is used.'));
    const list = h('div', { class: 'list' });
    for (const [name, s] of Object.entries(doc.shots)) list.append(h('div', { class: 'item' + (state.shot === name ? ' on' : ''), onclick: () => { state.shot = name; render(); } }, h('b', {}, name), h('span', { class: 'type' }, s.type)));
    b.append(list);
    const tSel = h('select', {}, Object.entries(SHOT_TYPES).map(([k, t]) => h('option', { value: k }, t.label))), nIn = h('input', { placeholder: 'name' });
    b.append(h('div', { class: 'add' }, tSel, nIn, h('button', { onclick: () => { const n = nIn.value.trim(); if (n) api.addShot(n, tSel.value); } }, '+ Add')));
    const s = doc.shots[state.shot]; if (!s) return;
    const used = player.cues.cues.find((c) => c.type === 'shot' && c.shot === state.shot);
    b.append(h('h3', {}, state.shot, h('span', { class: 'grow' }),
      used ? h('button', { class: 'small', onclick: () => player.director?.seek(used.t + 0.5) }, `Go to ${used.t}s`) : h('span', { class: 'hint' }, 'not used by any cue'),
      h('button', { class: 'small danger', onclick: () => api.removeShot(state.shot) }, 'Delete')),
      h('p', { class: 'hint' }, SHOT_TYPES[s.type].label));
    for (const [k, schema] of Object.entries(SHOT_TYPES[s.type].fields)) {
      const optional = schema.default === null;
      b.append(row(k + (optional ? ' (opt.)' : ''), input(schema, s[k], (v) => api.setShot(state.shot, k, v)),
        optional && s[k] != null ? h('button', { class: 'small', onclick: () => { api.setShot(state.shot, k, null); render(); } }, 'clear') : null));
    }
  }

  /* ---------- Sheets (mechanics as formulas) ---------- */
  function renderSheets(b) {
    b.append(h('h3', {}, 'Logic sheets'), h('p', { class: 'hint' }, 'Mechanics and behaviours. Cues "mechanic.start" / "mechanic.end" (or sheet.start/end) turn them on and off.'));
    const list = h('div', { class: 'list' });
    doc.sheets.forEach((s) => list.append(h('div', { class: 'item' + (state.sheet === s.id ? ' on' : ''), onclick: () => { state.sheet = s.id; render(); } },
      h('span', { style: `width:10px;height:10px;border-radius:2px;background:${s.color}` }), h('b', {}, s.label || s.id), h('span', { class: 'type' }, s.input ? 'input' : 'behaviour'),
      watch(() => (player.sheets.isActive(s.id) ? '● active' : player.sheets.outcomes[s.id] ? '→ ' + player.sheets.outcomes[s.id] : '')))));
    b.append(list);
    const idIn = h('input', { placeholder: 'id (e.g. escape)' });
    b.append(h('div', { class: 'add' }, idIn, h('button', { onclick: () => { const v = idIn.value.trim(); if (v) api.addSheet(v); } }, '+ Sheet')));
    const s = sheet(state.sheet); if (!s) return;
    const errs = () => [...player.sheets.errors.entries()].filter(([k]) => k.startsWith(s.id + ':'));
    b.append(h('h3', {}, s.id, h('span', { class: 'grow' }), h('button', { class: 'small danger', onclick: () => { if (confirm(`Delete sheet ${s.id}?`)) api.removeSheet(s.id); } }, 'Delete')),
      row('Label', input({ type: 'text' }, s.label, (v) => api.setSheet(s.id, 'label', v))),
      row('Uses input', input({ type: 'bool' }, s.input, (v) => api.setSheet(s.id, 'input', v))),
      row('Teach pattern', input({ type: 'select', options: ['', 'alternate', 'single', 'together', 'hold', 'holdTap', 'breathe'] }, s.teach, (v) => api.setSheet(s.id, 'teach', v))),
      ...(s.input ? [0, 1].map((i) => row(i ? 'Right key does' : 'Left key does', lt(s.keys?.[i], (v) => { const L = [s.keys?.[0] || '', s.keys?.[1] || '']; L[i] = v || ''; api.setSheet(s.id, 'keys', L.some(Boolean) ? L : undefined); }))) : []),
      ...(s.input ? [h('h3', {}, 'Autoplay (visualizer)'), h('p', { class: 'hint' }, 'When the ghost player holds each button. True = held. E.g. alternate: floor(since * 14) % 2 == 0 · tap on the beat: beatPhase() < 0.08'),
        row('Hold left when', exprInput(s.auto?.left || '', (x) => api.setSheet(s.id, 'auto', { ...(s.auto || {}), left: x }))[0]),
        row('Hold right when', exprInput(s.auto?.right || '', (x) => api.setSheet(s.id, 'auto', { ...(s.auto || {}), right: x }))[0])] : []),
      ...(s.input ? [row('Only watched during (s)', (() => { const e = input({ type: 'text' }, s.watch || '', (v) => api.setSheet(s.id, 'watch', v || undefined)); e.placeholder = '69.8-71.5, 72.5-74.6'; return e; })()), h('p', { class: 'hint' }, 'Assisted start: it plays itself while this is true (e.g. since < 1.5), showing the buttons; the player\'s first press takes over. Empty buttons = the autoplay ones. "assist" in the formulas tells when.'),
        row('Plays itself while', exprInput(s.assist?.while || '', (x) => api.setSheet(s.id, 'assist', { ...(s.assist || {}), while: x }))[0]),
        row('… holding left when', exprInput(s.assist?.left || '', (x) => api.setSheet(s.id, 'assist', { ...(s.assist || {}), left: x }))[0]),
        row('… holding right when', exprInput(s.assist?.right || '', (x) => api.setSheet(s.id, 'assist', { ...(s.assist || {}), right: x }))[0])] : []),
      row('Colour', input({ type: 'color' }, s.color, (v) => api.setSheet(s.id, 'color', v))));

    // params
    b.append(h('h3', {}, 'Params (tunable constants)'));
    for (const [k, v] of Object.entries(s.params)) b.append(h('div', { class: 'formula' }, h('span', { class: 'mono' }, k), input({ type: 'number', step: 0.05 }, v, (x) => api.setSheetParam(s.id, k, x)), h('button', { class: 'small danger', onclick: () => api.removeSheetParam(s.id, k) }, '×')));
    const pk = h('input', { placeholder: 'name' }), pv = h('input', { type: 'number', step: 0.1, placeholder: 'value' });
    b.append(h('div', { class: 'add' }, pk, pv, h('button', { onclick: () => { if (pk.value.trim()) { api.setSheetParam(s.id, pk.value.trim(), +pv.value || 0); render(); } } }, '+')));

    // vars
    b.append(h('h3', {}, 'Variables (initial value or formula)'));
    for (const [k, v] of Object.entries(s.vars)) {
      const [ex, er] = exprInput(String(v), (x) => api.setSheetVar(s.id, k, isFinite(+x) && x.trim() !== '' ? +x : x));
      b.append(h('div', { class: 'formula' }, h('span', { class: 'mono' }, k, ' ', watch(() => player.sheets.value(s.id, k))), ex, h('button', { class: 'small danger', onclick: () => api.removeSheetVar(s.id, k) }, '×'), er));
    }
    const vk = h('input', { placeholder: 'name' }), vv = h('input', { placeholder: 'initial (0, true, startGap…)', class: 'mono' });
    b.append(h('div', { class: 'add' }, vk, vv, h('button', { onclick: () => { const k = vk.value.trim(); if (k) { const x = vv.value.trim() || '0'; api.setSheetVar(s.id, k, isFinite(+x) ? +x : x); render(); } } }, '+')));

    // formula sections
    const names = () => Object.keys(s.vars);
    for (const [sec, title, hint] of [['onPress', 'On press', 'Runs on every press; `lane` is 0 (left) or 1 (right).'], ['onRelease', 'On release', ''], ['update', 'Every frame', 'Top to bottom, each frame while active. dt = frame time, since = seconds since start.']]) {
      b.append(h('h3', {}, title), hint ? h('p', { class: 'hint' }, hint) : '');
      s[sec].forEach((f, i) => {
        const setSel = h('select', {}, names().map((n) => h('option', { value: n }, n))); setSel.value = f.set; setSel.onchange = () => api.setFormula(s.id, sec, i, { set: setSel.value });
        const [ex, er] = exprInput(f.expr, (x) => api.setFormula(s.id, sec, i, { expr: x }));
        b.append(h('div', { class: 'formula' }, setSel, ex, h('span', {}, h('button', { class: 'small', onclick: () => api.moveFormula(s.id, sec, i, -1) }, '↑'), h('button', { class: 'small danger', onclick: () => api.removeFormula(s.id, sec, i) }, '×')), er));
      });
      b.append(h('div', { class: 'add' }, h('button', { onclick: () => api.addFormula(s.id, sec, names()[0] || '', '0') }, `+ formula`)));
    }

    // outcomes
    b.append(h('h3', {}, 'Outcomes (first true wins when the sheet ends)'));
    s.outcomes.forEach((o, i) => {
      const [ex, er] = exprInput(o.when, (x) => api.setOutcome(s.id, i, { when: x }));
      b.append(h('div', { class: 'formula' }, input({ type: 'text' }, o.id, (x) => api.setOutcome(s.id, i, { id: x })), ex, h('button', { class: 'small danger', onclick: () => api.removeOutcome(s.id, i) }, '×'), er));
    });
    b.append(h('div', { class: 'add' }, h('button', { onclick: () => api.addOutcome(s.id, 'outcome', 'false') }, '+ outcome')),
      row('Otherwise', input({ type: 'text' }, s.default, (v) => api.setSheet(s.id, 'default', v))));
    const e = errs(); if (e.length) b.append(h('div', { class: 'err' }, e.map(([k, m]) => `${k}: ${m}`).join('\n')));
  }

  /* ---------- Bindings ---------- */
  function renderBindings(b) {
    b.append(h('h3', {}, 'Bindings'), h('p', { class: 'hint' }, 'target ← formula, every frame. Targets: entity props (sky.dawn, martyr.speed…), frame.aspect / fade / exposure / shake, world.*. Smooth = follow speed (1/s).'));
    const targets = player.kit.targets().concat(['frame.aspect', 'frame.open', 'frame.staged', 'frame.grain', 'frame.fade', 'frame.exposure', 'frame.shake', 'frame.zoom', 'frame.flash', 'frame.roll', 'frame.fisheye', 'frame.warp', 'frame.bend', 'frame.twist', 'frame.coil', 'frame.coilUp', 'frame.coilLen', 'frame.bendStart', 'frame.double', 'frame.timeScale',
      'ui.intensity', 'ui.quality', 'ui.pulse', 'ui.bar', 'ui.choice', 'ui.caption', 'ui.card', 'ui.prompt', 'ui.promptK', 'ui.keyCue', 'ui.balance']);
    if (!$('tgtList')) document.body.append(h('datalist', { id: 'tgtList' }));
    $('tgtList').innerHTML = ''; targets.forEach((t) => $('tgtList').append(h('option', { value: t })));
    doc.bindings.forEach((bd, i) => {
      const tg = h('input', { class: 'mono', value: bd.target, list: 'tgtList' }); tg.oninput = () => api.setBinding(i, { target: tg.value });
      const [ex, er] = exprInput(bd.expr, (x) => api.setBinding(i, { expr: x }));
      const sm = h('input', { type: 'number', step: 0.1, value: bd.smooth ?? '', placeholder: 'smooth', style: 'width:64px' }); sm.oninput = () => api.setBinding(i, { smooth: sm.value === '' ? 0 : +sm.value });
      b.append(h('div', { style: 'border-top:1px solid var(--line);padding:6px 0' },
        h('div', { class: 'formula' }, tg, sm, h('button', { class: 'small danger', onclick: () => api.removeBinding(i) }, '×')),
        h('div', {}, ex), er, h('div', {}, '= ', watch(() => player.bindings.value(i)))));
    });
    const tg = h('input', { class: 'mono', placeholder: 'target', list: 'tgtList' });
    b.append(h('div', { class: 'add' }, tg, h('button', { onclick: () => { if (tg.value.trim()) api.addBinding(tg.value.trim(), '0'); } }, '+ Binding')));
    const errs = [...player.bindings.errors.entries()]; if (errs.length) b.append(h('div', { class: 'err' }, errs.map(([k, m]) => `#${k}: ${m}`).join('\n')));
  }

  /* ---------- Sounds ---------- */
  function renderSounds(b) {
    const S = doc.sounds || { root: 'A3', scale: 'major pentatonic', list: [] };
    b.append(h('h3', {}, 'Sounds'), h('p', { class: 'hint' }, 'What the player does can sound, in tune and in time with the song. A sound plays each time its "When" goes up (false → true, or a counter such as longing.lit). Note = step of the scale (0 = the root). Snap waits for the next beat, half or quarter.'),
      ...(player.sounds.takes.length ? [row('Version in use', input({ type: 'select', options: ['', ...player.sounds.takes] }, S.take || '', (v) => api.setSoundKey({ take: v || undefined })))] : []),
      row('Root', input({ type: 'text' }, S.root || 'A3', (v) => api.setSoundKey({ root: v }))), row('Scale', input({ type: 'select', options: Object.keys(SCALES) }, S.scale || 'major pentatonic', (v) => api.setSoundKey({ scale: v }))), row('Song dips', input({ type: 'number', min: 0, max: 1, step: 0.05 }, S.duck ?? 0.2, (v) => api.setSoundKey({ duck: v }))));
    (S.list || []).forEach((raw, i) => {
      const d = { ...SOUND_DEFAULTS, ...raw };
      const [we, wr] = exprInput(String(d.when), (x) => api.setSound(i, { when: x })), [ne, nr] = exprInput(String(d.note), (x) => api.setSound(i, { note: x })), [ge, gr] = exprInput(String(d.gain), (x) => api.setSound(i, { gain: x }));
      b.append(h('div', { style: 'border-top:1px solid var(--line);padding:6px 0' }, row('When', we), wr, row('Note', ne), nr, row('Gain', ge), gr,
        row('Voice', input({ type: 'select', options: VOICES }, d.voice, (v) => api.setSound(i, { voice: v }))), row('Snap', input({ type: 'select', options: Object.keys(SNAPS) }, d.snap, (v) => api.setSound(i, { snap: v }))),
        row('Version (empty = always)', input({ type: 'text' }, d.take || '', (v) => api.setSound(i, { take: v || undefined }))), row('Lasts while true', input({ type: 'bool' }, !!d.loop, (v) => api.setSound(i, { loop: v }))), row('On the title screen too', input({ type: 'bool' }, !!d.title, (v) => api.setSound(i, { title: v || undefined }))), row('Pan', exprInput(String(d.pan), (x) => api.setSound(i, { pan: x }))[0]), row('Tone (0–1)', exprInput(String(d.tone), (x) => api.setSound(i, { tone: x }))[0]),
        row('Chord (steps on top)', input({ type: 'text' }, d.chord || '', (v) => api.setSound(i, { chord: v || undefined }))), row('Strum (s)', input({ type: 'number', step: 0.01 }, d.strum, (v) => api.setSound(i, { strum: v }))),
        row('Length', input({ type: 'number', step: 0.1 }, d.length, (v) => api.setSound(i, { length: v }))), row('Space', input({ type: 'number', step: 0.05 }, d.space, (v) => api.setSound(i, { space: v }))), row('Song dips (0–1)', input({ type: 'number', step: 0.05 }, d.duck ?? doc.sounds.duck ?? 0.2, (v) => api.setSound(i, { duck: v }))),
        h('button', { class: 'small', onclick: () => api.trySound(i) }, '▶ Listen'), h('button', { class: 'small danger', onclick: () => api.removeSound(i) }, 'Delete sound')));
    });
    b.append(h('div', { class: 'add' }, h('button', { onclick: () => api.addSound() }, '+ Sound')));
    const errs = [...player.sounds.errors.entries()]; if (errs.length) b.append(h('div', { class: 'err' }, errs.map(([k, m]) => `#${k}: ${m}`).join('\n')));
  }

  /* ---------- Rules ---------- */
  function renderRules(b) {
    b.append(h('h3', {}, 'Rules'), h('p', { class: 'hint' }, 'When the condition becomes true (once per run): unlock a secret and/or show a message. Not fired while scrubbing in the Studio.'));
    doc.rules.forEach((r, i) => {
      const [ex, er] = exprInput(r.when, (x) => api.setRule(i, { when: x }));
      b.append(h('div', { style: 'border-top:1px solid var(--line);padding:6px 0' }, row('When', ex), er,
        row('Unlock secret', input({ type: 'select', options: [''].concat((doc.ui.secrets || []).map((s) => s.id)) }, r.unlock || '', (v) => api.setRule(i, { unlock: v || undefined }))),
        row(`Toast (${state.lang})`, lt(r.toast, (v) => api.setRule(i, { toast: v }))),
        h('button', { class: 'small danger', onclick: () => api.removeRule(i) }, 'Delete rule')));
    });
    b.append(h('div', { class: 'add' }, h('button', { onclick: () => api.addRule({ when: 'false', toast: '' }) }, '+ Rule')));
  }

  // Texts are written per language: { es, en }. The visitor's browser language picks one (fallback en). The UI tab chooses which language is being edited.
  function lt(cur, set) {
    const val = cur && typeof cur === 'object' ? cur[state.lang] ?? '' : state.lang === 'en' ? cur ?? '' : '';
    return input({ type: 'text' }, val, (v) => { const o = cur && typeof cur === 'object' ? { ...cur } : cur ? { en: cur } : {}; o[state.lang] = v; set(o); });
  }

  /* ---------- UI ---------- */
  function renderUI(b) {
    const u = doc.ui; u.start ||= {}; u.end ||= {}; u.end.outcomes ||= {};
    const lang = h('select', { onchange: (e) => { state.lang = e.target.value; render(); } }, ['en', 'es'].map((l) => h('option', { value: l, selected: state.lang === l }, l === 'en' ? 'English' : 'Español')));
    const icons = [''].concat(Object.keys(ICON_LIBRARY));
    b.append(row('Editing texts in', lang), h('h3', {}, 'Start screen'),
      row('Layout', input({ type: 'select', options: ['card', 'poster'] }, u.start.layout || 'card', (v) => { api.setUI('start.layout', v); render(); })),
      ...(u.start.layout === 'poster' ? ['title', 'brand', 'hint', 'credit'] : ['kicker', 'title', 'subtitle', 'hint', u.start.press === 'both' ? 'pressText' : 'button']).map((k) => row(k, lt(u.start[k], (v) => api.setUI(`start.${k}`, v)))),
      ...(u.start.layout === 'poster' ? [] : [row('Starts with', input({ type: 'select', options: ['button', 'both'] }, u.start.press || 'button', (v) => { api.setUI('start.press', v === 'both' ? v : undefined); render(); }))]),
      ...(u.start.backdrop ? [['speed', 'Title travels at (m/s, 0 = still)', 8], ['from', 'Travel starts at (m)', 0], ['length', 'Road ahead (m)', 600], ['ease', 'Speeds up in (s)', 2], ['boost', 'Extra speed (m/s)', 0]].map(([k, label, def]) => row(label, input({ type: 'number', step: 0.5 }, u.start.backdrop.drive ? u.start.backdrop.drive[k] ?? def : k === 'speed' ? 0 : def, (v) => { const d = { ...u.start.backdrop.drive, [k]: v }; api.setUI('start.backdrop.drive', d.speed > 0 ? d : undefined); }))) : []),
      ...(u.start.layout === 'poster' ? [row('Beast logo', input({ type: 'bool' }, u.start.beastMark !== false, (v) => api.setUI('start.beastMark', v)))] : []),
      row('Title image', input({ type: 'text' }, u.start.titleImage || '', (v) => api.setUI('start.titleImage', v || undefined))),
      ...(u.start.layout === 'poster' ? [row('Brand image', input({ type: 'text' }, u.start.brandImage || '', (v) => api.setUI('start.brandImage', v || undefined)))] : []),
      h('h3', {}, 'Look'),
      row('HUD', input({ type: 'select', options: ['classic', 'trio'] }, u.hud || 'classic', (v) => api.setUI('hud', v))),
      row('Choice style', input({ type: 'select', options: ['boxes', 'chat'] }, u.choiceStyle || 'boxes', (v) => api.setUI('choiceStyle', v))),
      row('Progress bar', input({ type: 'select', options: ['center', 'life'] }, u.barStyle || 'center', (v) => api.setUI('barStyle', v))),
      row('Letterbox art', input({ type: 'select', options: icons }, u.barArt?.icon || '', (v) => api.setUI('barArt.icon', v))),
      row('Letterbox art colour', input({ type: 'color' }, u.barArt?.color || '#c0101c', (v) => api.setUI('barArt.color', v))),
      row('Phase icon', input({ type: 'select', options: [...new Set(['diamond', 'heart', 'none', ...Object.keys(ICON_LIBRARY)])] }, u.phaseIcon, (v) => api.setUI('phaseIcon', v))),
      row('Notices: height (% from the top)', input({ type: 'number', min: 2, max: 95, step: 1 }, u.toastTop || 18, (v) => api.setUI('toastTop', +v))),
      row('Title font', input({ type: 'text' }, u.titleFont || '', (v) => api.setUI('titleFont', v))),
      row('Fonts stylesheet URL', input({ type: 'text' }, u.fontsUrl || '', (v) => api.setUI('fontsUrl', v))),
      row('Custom icon SVG', (() => { const t = h('textarea', { rows: 2, class: 'mono', placeholder: '<path …/> (44×44 viewBox)' }, u.phaseIconSvg || ''); t.oninput = () => api.setUI('phaseIconSvg', t.value); return t; })()),
      row('Accent', input({ type: 'color' }, u.accent || '#c8102e', (v) => api.setUI('accent', v))),
      row('Accent (bright)', input({ type: 'color' }, u.accentHi || '#ff3048', (v) => api.setUI('accentHi', v))),
      row('Cue colour (press cues; empty = accent)', input({ type: 'color' }, u.cue || u.accent || '#c8102e', (v) => api.setUI('cue', v))),
      row('Cue colour (bright)', input({ type: 'color' }, u.cueHi || u.cue || u.accentHi || '#ff3048', (v) => api.setUI('cueHi', v))),
      row('Paint HUD pictures in the cue colour', input({ type: 'bool' }, !!u.cueIcons, (v) => api.setUI('cueIcons', v || undefined))),
      row('HUD icon colour (empty = the cue, paler)', input({ type: 'color' }, u.cueInk || u.cue || u.accent || '#c8102e', (v) => api.setUI('cueInk', v))),
      row('Dark patch behind the HUD icons', input({ type: 'number', min: 0, max: 1, step: 0.05 }, u.cueShade ?? 0, (v) => api.setUI('cueShade', +v || undefined))),
      row('Big keys at the start of each section', input({ type: 'bool' }, !!u.keys?.on, (v) => api.setUI('keys.on', v || undefined))),
      row('Big keys: seconds on screen', input({ type: 'number', min: 1, max: 10, step: 0.1 }, u.keys?.seconds ?? 3, (v) => api.setUI('keys.seconds', +v))),
      row('Chapter word: seconds on screen', input({ type: 'number', min: 0.2, max: 4, step: 0.05 }, u.wordHold ?? 0.8, (v) => api.setUI('wordHold', v))),
      row('Chapter word: colour', input({ type: 'color' }, u.wordColor || u.accentHi || '#ff3048', (v) => api.setUI('wordColor', v))),
      row('Grain', input({ type: 'number', min: 0, max: 0.5, step: 0.01 }, u.grain ?? 0.1, (v) => api.setUI('grain', v))),
      row('Vibrate on press', input({ type: 'bool' }, u.haptics !== false, (v) => api.setUI('haptics', v))),
      h('h3', {}, 'Icon images (instead of the outline icons; paths relative to the piece)'),
      ...Object.keys(ICON_LIBRARY).flatMap((k) => ['full', 'empty'].map((st) => row(`${k} · ${st}`, input({ type: 'text' }, (typeof u.icons?.[k] === 'string' ? u.icons[k] : u.icons?.[k]?.[st]) || '', (v) => { u.icons ||= {}; if (typeof u.icons[k] !== 'object' || !u.icons[k]) u.icons[k] = {}; api.setUI(`icons.${k}.${st}`, v || undefined); })))),
      h('h3', {}, 'Visualizer (plays itself)'),
      h('p', { class: 'hint' }, 'Open the player with ?visualizer (add &muted for silent previews, as in the Archive). It loops this range; the Autoplay formulas of each sheet play.'),
      row('Start at (s)', input({ type: 'number', step: 0.1 }, u.visualizer?.from ?? doc.song?.from ?? 0, (v) => api.setUI('visualizer.from', v))),
      row('Loop at (s, empty = end)', input({ type: 'number', step: 0.1 }, u.visualizer?.to ?? '', (v) => api.setUI('visualizer.to', v === '' || v == null || Number.isNaN(v) ? null : v))),
      row('', h('a', { href: `/experiences/${slug}/?visualizer`, target: '_blank' }, h('button', {}, 'Open visualizer ↗')),
        h('button', { title: 'Saves the visualizer’s first frame as cover.jpg: the Archive / home poster, which then turns into the live preview without a jump. Save the piece first.', onclick: (e) => captureCover(slug, e.currentTarget) }, 'Capture cover (first frame)')),
      h('p', { class: 'hint' }, 'Previews start from the cover: capture it again after changing the start time or the opening scene. In catalog.json, point the piece’s cover.image to experiences/' + slug + '/cover.jpg.'),
      h('h3', {}, 'Chapters (timeline)', h('span', { class: 'grow' }), h('button', { onclick: () => { api.addChapter(Math.round(player.t * 10) / 10, 'New part'); render(); } }, '+ At playhead')),
      h('p', { class: 'hint' }, 'The player shows a timeline split in these parts; clicking one jumps there. The icon is shown by the trio HUD during that part. Word at (s): the title fills the picture on the first kick, or beat, after that time (empty = no word), in the colour beside it.'),
      h('table', {}, (doc.chapters || []).map((c, i) => h('tr', {},
        h('td', {}, input({ type: 'number', step: 0.1 }, c.t, (v) => { const L = doc.chapters.slice(); L[i] = { ...c, t: v }; api.setChapters(L); })),
        h('td', {}, lt(c.title, (v) => { const L = doc.chapters.slice(); L[i] = { ...c, title: v }; api.setChapters(L); })),
        h('td', { title: 'Word: what to do (empty = the title)' }, lt(c.call, (v) => { const L = doc.chapters.slice(); L[i] = { ...c, call: v || undefined }; api.setChapters(L); })),
        h('td', {}, input({ type: 'select', options: icons }, c.icon || '', (v) => { const L = doc.chapters.slice(); L[i] = { ...c, icon: v }; api.setChapters(L); })),
        h('td', {}, input({ type: 'number', step: 0.1, title: 'Word at (s)' }, c.word ?? '', (v) => { const L = doc.chapters.slice(); L[i] = { ...c, word: v === '' || Number.isNaN(v) ? null : v }; api.setChapters(L); })),
        h('td', {}, input({ type: 'color' }, c.wordColor || u.wordColor || u.accentHi || '#ff3048', (v) => { const L = doc.chapters.slice(); L[i] = { ...c, wordColor: v }; api.setChapters(L); })),
        h('td', {}, h('button', { onclick: () => { api.setChapters(doc.chapters.filter((_, j) => j !== i)); render(); } }, '×'))))),
      h('h3', {}, 'Title and credit cards', h('span', { class: 'grow' }), h('button', { onclick: () => { api.addCard(); render(); } }, '+ Card')),
      h('p', { class: 'hint' }, 'The ui.card binding shows one of them by its number (−1 = none). Brush strokes paint the title instead of a font: one stroke per line, points "x,y,width" (x 0..100 across the lettering), and "dry 0.8" at the end for a drier one.'),
      ...(u.cards || []).map((c, i) => {
        const num = (label, k, def, min, max, step) => row(label, input({ type: 'number', min, max, step }, c[k] ?? def, (v) => api.setCard(i, { [k]: v === def || Number.isNaN(v) ? undefined : v })));
        const colour = (label, k) => row(label, h('span', {}, input({ type: 'color' }, c[k] || u.accentHi || '#ff3048', (v) => api.setCard(i, { [k]: v })), h('button', { class: 'small', title: 'Back to the default', onclick: () => { api.setCard(i, { [k]: undefined }); render(); } }, '×')));
        const brush = h('textarea', { rows: 5, class: 'mono', placeholder: '18,4,1 24,8,7 38,26,8' }, c.brush || ''); brush.onchange = () => { api.setCard(i, { brush: brush.value.trim() || undefined }); render(); };
        return h('details', { open: state.openCard === i, ontoggle: (e) => { if (e.target.open) state.openCard = i; else if (state.openCard === i) state.openCard = null; } }, h('summary', {}, `${i} · ${[c.title, c.outline, c.lines?.[0]].map((v) => (v && typeof v === 'object' ? v[state.lang] ?? v.en : v)).filter(Boolean).join(' / ').slice(0, 48) || 'card'}`),
          row('Title', lt(c.title, (v) => api.setCard(i, { title: v }))), row('Brush strokes', brush),
          ...(c.brush ? [num('Brush: dryness', 'brushDry', 0.35, 0, 1, 0.05), num('Brush: ragged ends', 'brushRough', 0.5, 0, 1, 0.05)] : []),
          colour('Title colour', 'color'), row('Title shadow (colour, empty = none)', input({ type: 'text' }, c.shadow || '', (v) => api.setCard(i, { shadow: v }))), num('Title size', 'titleSize', 1, 0.1, 3, 0.02),
          row('Outlined letters', lt(c.outline, (v) => api.setCard(i, { outline: v }))), colour('Outline colour', 'outlineColor'), num('Outline size', 'outlineSize', 1, 0.1, 3, 0.02), num('Outline line', 'outlineWidth', 1, 0.2, 6, 0.1),
          num('Gap between both (% of the height)', 'gap', 0, -50, 80, 0.5), num('Lower the card (% of the height)', 'y', 0, -50, 50, 0.5), row('On black', input({ type: 'bool' }, !!c.dark, (v) => api.setCard(i, { dark: v || undefined }))),
          ...(c.lines || []).map((l, j) => row(`Line ${j + 1}`, lt(l, (v) => { const L = c.lines.slice(); L[j] = v; api.setCard(i, { lines: L }); }))),
          row('', h('span', {}, h('button', { class: 'small', onclick: () => { api.setCard(i, { lines: [...(c.lines || []), ''] }); render(); } }, '+ Line'), c.lines?.length ? h('button', { class: 'small', onclick: () => { const L = c.lines.slice(0, -1); api.setCard(i, { lines: L.length ? L : undefined }); render(); } }, '− Line') : '',
            h('button', { class: 'small danger', onclick: () => { api.removeCard(i); render(); } }, 'Remove card'))));
      }),
      h('h3', {}, 'Message choice (ui.choice)'),
      row('Left message', lt(u.choices?.left, (v) => api.setUI('choices.left', v))),
      row('Right message', lt(u.choices?.right, (v) => api.setUI('choices.right', v))),
      row('Left message picture', input({ type: 'image' }, u.choices?.leftImage || '', (v) => api.setUI('choices.leftImage', v || undefined))),
      row('Right message picture', input({ type: 'image' }, u.choices?.rightImage || '', (v) => api.setUI('choices.rightImage', v || undefined))),
      row('Ends on title screen', input({ type: 'bool' }, !!u.end.returnToMenu, (v) => { api.setUI('end.returnToMenu', v); render(); })),
      h('h3', {}, 'End card'),
      row('Kicker', lt(u.end.kicker, (v) => api.setUI('end.kicker', v))),
      row('Outcome of', input({ type: 'select', options: [''].concat(doc.sheets.map((s) => s.id)) }, u.end.sheet, (v) => { api.setUI('end.sheet', v); render(); })));
    const sh = sheet(u.end.sheet);
    const outs = sh ? [...new Set(sh.outcomes.map((o) => o.id).concat(sh.default ? [sh.default] : []))] : [];
    outs.forEach((o) => { u.end.outcomes[o] ||= { title: o, text: '' };
      b.append(h('div', { style: 'border-top:1px solid var(--line);padding:4px 0' }, h('span', { class: 'mono' }, o),
        row('Title', lt(u.end.outcomes[o].title, (v) => api.setUI(`end.outcomes.${o}.title`, v))),
        row('Text', lt(u.end.outcomes[o].text, (v) => api.setUI(`end.outcomes.${o}.text`, v))))); });
    b.append(h('h3', {}, 'Scene by scene'), h('p', { class: 'hint' }, 'A row per scene on the end screen: its chapter, what happened and 0–3 marks. Texts can hold {formulas}, e.g. {pursuit.curves}. A click replays from that scene, keeping the ones before it.'));
    (u.end.report || []).forEach((r, i) => {
      const s = sheet(r.sheet), [me, mr] = exprInput(String(r.marks ?? '0'), (x) => api.setReport(i, { marks: x }));
      b.append(h('div', { style: 'border-top:1px solid var(--line);padding:6px 0' }, h('div', { class: 'formula' }, h('span', { class: 'mono' }, r.sheet), h('button', { class: 'small danger', onclick: () => { api.removeReport(i); render(); } }, '×')), row('Title (empty = its chapter\'s)', lt(r.title, (v) => api.setReport(i, { title: v }))), row('Marks', me), mr,
        ...[...new Set((s?.outcomes || []).map((o) => o.id).concat(s?.default ? [s.default] : []))].map((o) => row(o, lt(r.text?.[o], (v) => api.setReport(i, { text: { ...r.text, [o]: v } }))))));
    });
    const rs = input({ type: 'select', options: doc.sheets.map((s) => s.id).filter((id) => !(u.end.report || []).some((r) => r.sheet === id)) }, '', () => {});
    b.append(h('div', { class: 'add' }, rs, h('button', { onclick: () => { if (rs.value) { api.addReport({ sheet: rs.value }); render(); } } }, '+ Scene')));
    b.append(row('Ask before replaying a scene', input({ type: 'bool' }, !!u.end.confirm, (v) => api.setUI('end.confirm', v))), row('Unfolds in (s, 0 = at once)', input({ type: 'number', step: 0.1 }, u.end.reveal || 0, (v) => api.setUI('end.reveal', v))));
    b.append(row('Replay label', lt(u.end.replay, (v) => api.setUI('end.replay', v))),
      row('Replay-from label', lt(u.end.replayFrom?.label, (v) => api.setUI('end.replayFrom.label', v))),
      row('Replay-from (s)', input({ type: 'number', step: 0.1 }, u.end.replayFrom?.t, (v) => api.setUI('end.replayFrom.t', v))),
      h('h3', {}, 'Secrets (collectibles)'));
    (u.secrets || []).forEach((s, i) => b.append(h('div', { class: 'formula' }, input({ type: 'text' }, s.id, (v) => { s.id = v; touch('ui'); }), lt(s.name, (v) => { s.name = v; touch('ui'); }), input({ type: 'select', options: icons }, s.icon || '', (v) => { s.icon = v || undefined; touch('ui'); }), h('button', { class: 'small danger', onclick: () => api.removeSecret(i) }, '×'))));
    const si = h('input', { placeholder: 'id' }), sn = h('input', { placeholder: 'name' });
    b.append(h('div', { class: 'add' }, si, sn, h('button', { onclick: () => { if (si.value.trim()) api.addSecret(si.value.trim(), sn.value.trim()); } }, '+')));
  }

  render();
  status(dirty.size ? 'Unsaved changes' : 'Ready');
  return api;
}
