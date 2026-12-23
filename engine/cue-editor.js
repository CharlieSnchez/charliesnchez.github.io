// Ludo — Cue editor (Studio panel): the rundown as an editable timeline.
//
// Rows:  SHOTS      blocks from each "shot" cue to the next, labelled with the shot name
//        MECHANICS  coloured segments from "mechanic.start" to "mechanic.end" (rundown colour code)
//        EVENTS     every other cue as a marker
// Drag any cue to retime it (snaps to 0.1 s; hold Shift for free), click to inspect/edit its JSON,
// "+ Cue" adds one at the playhead, Delete removes the selection, Save writes cues.json.
// Shot blocks are marked ◐ dissolve, ⤢ zoom-through, ☀ luma, ⇶ whip, ✸ burn, ≈ warp, ▣ window, ↝ camera blend (cue fields transition/fade/zoom/dir/edge, blend).
// Wheel scrubs, Ctrl/⌘ + wheel zooms. Every edit calls onChange(cues) so the experience can
// rebuild its state deterministically.

const CSS = `
#cuePanel { position: fixed; left: 12px; right: 12px; bottom: 12px; z-index: 150; background: rgba(12,12,12,.96); color: #eee;
  border: 1px solid rgba(255,255,255,.16); border-radius: 10px; font: 12px/1.2 system-ui, sans-serif; box-shadow: 0 10px 40px rgba(0,0,0,.5); user-select: none; display: grid; grid-template-columns: 1fr 260px; }
#cuePanel .cp-bar { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 7px 10px; border-bottom: 1px solid rgba(255,255,255,.1); }
#cuePanel b { letter-spacing: .14em; font-size: 11px; color: #ff5a5a; margin-right: 4px; }
#cuePanel button, #cuePanel select { font: inherit; color: #fff; background: #262626; border: 1px solid rgba(255,255,255,.18); border-radius: 6px; padding: 4px 9px; cursor: pointer; }
#cuePanel button:hover { border-color: #fff; }
#cuePanel button.primary { background: #fff; color: #000; }
#cuePanel button.primary.dirty::after { content: " •"; color: #ff2a2a; }
#cuePanel .info { color: #aaa; font-variant-numeric: tabular-nums; }
#cuePanel .hint { color: #777; margin-left: auto; }
#cuePanel canvas { display: block; width: 100%; height: 128px; cursor: default; }
#cuePanel textarea { width: 100%; height: 128px; resize: none; background: #000; color: #ddd; border: 0; border-left: 1px solid rgba(255,255,255,.1);
  font: 11px/1.4 ui-monospace, Consolas, monospace; padding: 8px; outline: none; }
#cuePanel textarea.err { box-shadow: inset 0 0 0 1px #ff4d4d; }
#cuePanel.collapsed canvas, #cuePanel.collapsed textarea, #cuePanel.collapsed .hint { display: none; }
@media (max-width: 900px) { #cuePanel { grid-template-columns: 1fr; } #cuePanel textarea { height: 80px; border-left: 0; } #cuePanel .hint { display: none; } }
`;

const ROWS = ['SHOTS', 'MECHANICS', 'EVENTS'];
const isStart = (c) => c.type === 'mechanic.start' || c.type === 'sheet.start';
const isEnd = (c) => c.type === 'mechanic.end' || c.type === 'sheet.end';
const rowOf = (c) => (c.type === 'shot' ? 0 : isStart(c) || isEnd(c) ? 1 : 2);
const mmss = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

/**
 * @param {object} o
 * @param {import('./director.js').Director} o.director
 * @param {object[]} o.cues
 * @param {number} o.from  first second of the piece/slice on the song timeline
 * @param {number} o.to
 * @param {Record<string,string>} [o.colors]  mechanic id → colour
 * @param {(cues:object[]) => void} o.onChange
 * @param {(json:string) => Promise<string>} o.onSave
 */
export function createCueEditor({ director, cues, from, to, colors = {}, onChange, onSave }) {
  if (!document.getElementById('cueCss')) { const s = document.createElement('style'); s.id = 'cueCss'; s.textContent = CSS; document.head.append(s); }
  let list = cues.map((c) => ({ ...c })).sort((a, b) => a.t - b.t);
  let sel = null, pps = 40, dirty = false, collapsed = false;
  const history = [];

  const el = document.createElement('div'); el.id = 'cuePanel';
  el.innerHTML = `<div class="cp-bar"><b>CUES</b>
      <button data-a="play">▶ Play</button>
      <select data-a="type"><option value="shot">shot</option><option value="mechanic.start">mechanic.start</option>
        <option value="mechanic.end">mechanic.end</option><option value="custom">custom event</option><option value="end">end</option></select>
      <button data-a="add">+ Cue at playhead</button><button data-a="del">Delete</button><button data-a="undo">Undo</button>
      <span data-a="tr" style="display:none">· transition <select data-a="trType"><option value="">cut</option><option>dissolve</option><option>zoom</option><option>luma</option><option>whip</option><option>burn</option><option>warp</option><option>window</option></select>
        <input data-a="trFade" type="number" min="0.1" max="5" step="0.1" style="width:4em" title="seconds">
        <select data-a="trDir" title="whip direction"><option>left</option><option>right</option><option>up</option><option>down</option></select>
        <input data-a="trEdge" type="color" title="burn edge colour">
        <input data-a="trAmount" type="number" min="0" max="3" step="0.1" style="width:3.5em" title="warp: how far shapes bend (1 = default)">
        <input data-a="trRect" type="text" style="width:9em" title="window: the frame in the old picture the new shot shows through: centre x y, width, height (0..1 of the screen, y upwards)">
        <label title="keep the outgoing shot moving (drawn live in its own world) instead of a frozen last frame"><input data-a="trLive" type="checkbox"> live</label></span>
      <label data-a="ifBox" style="display:none" title="a formula: the cue is skipped if it is false when its time comes (empty = always)">only if <input data-a="cueIf" type="text" placeholder="verdict.score &lt; 6" style="width:11em"></label>
      <span class="info" data-a="info"></span>
      <span class="hint">drag to retime (Shift = no snap) · click to edit · wheel scrub · ctrl+wheel zoom</span>
      <button data-a="save" class="primary">Save cues</button><button data-a="collapse">▾</button></div>
    <canvas></canvas><textarea spellcheck="false" placeholder="Select a cue to edit its JSON"></textarea>`;
  document.body.append(el);
  const $ = (a) => el.querySelector(`[data-a="${a}"]`);
  const cv = el.querySelector('canvas'), g = cv.getContext('2d'), ta = el.querySelector('textarea');

  const RULER = 18, LABEL = 76;
  let W = 0, H = 0, DPR = 1;
  const rowH = () => (H - RULER) / ROWS.length;
  const t0 = () => Math.max(from - 2, director.position - (W - LABEL) * 0.3 / pps);
  const xOf = (t) => LABEL + (t - t0()) * pps;
  const tOf = (x) => t0() + (x - LABEL) / pps;

  const changed = () => { list.sort((a, b) => a.t - b.t); dirty = true; $('save').classList.add('dirty'); onChange(list.map((c) => ({ ...c }))); };
  const snapshot = () => { history.push(list.map((c) => ({ ...c }))); if (history.length > 100) history.shift(); };
  // shot cues: their transition is edited with the controls in the bar (or as JSON below)
  const syncTr = () => {
    const shot = sel?.type === 'shot'; $('tr').style.display = shot ? '' : 'none'; if (!shot) return;
    const ty = sel.transition || ''; $('trType').value = ty; $('trFade').value = sel.fade ?? 0.8; $('trFade').disabled = !ty;
    $('trDir').value = sel.dir || 'left'; $('trDir').style.display = ty === 'whip' ? '' : 'none';
    $('trEdge').value = sel.edge || '#ff7a20'; $('trEdge').style.display = ty === 'burn' ? '' : 'none';
    $('trAmount').value = sel.amount ?? 1; $('trAmount').style.display = ty === 'warp' ? '' : 'none';
    $('trRect').value = [...(sel.at || [0.5, 0.5]), ...(sel.size || [0.3, 0.2])].join(' '); $('trRect').style.display = ty === 'window' ? '' : 'none';
    $('trLive').checked = !!sel.live; $('trLive').disabled = !ty;
  };
  const select = (c) => { sel = c; ta.value = c ? JSON.stringify(c, null, 2) : ''; ta.classList.remove('err'); syncTr(); $('ifBox').style.display = c ? '' : 'none'; $('cueIf').value = c?.when ?? ''; };
  const setTr = (patch) => {
    if (sel?.type !== 'shot') return; snapshot();
    for (const [k, v] of Object.entries(patch)) { if (v === '' || v == null) delete sel[k]; else sel[k] = v; }
    if (!sel.transition) ['fade', 'dir', 'edge', 'live', 'amount', 'at', 'size'].forEach((k) => delete sel[k]);
    select(sel); changed();
  };
  $('cueIf').onchange = (e) => { if (!sel) return; snapshot(); const v = e.target.value.trim(); if (v) sel.when = v; else delete sel.when; select(sel); changed(); };
  $('trType').onchange = (e) => setTr({ transition: e.target.value, ...(e.target.value === 'whip' && !sel.dir ? { dir: 'left' } : {}), ...(e.target.value === 'burn' && !sel.edge ? { edge: '#ff7a20' } : {}) });
  $('trFade').onchange = (e) => setTr({ fade: Math.max(0.1, +e.target.value || 0.8) });
  $('trDir').onchange = (e) => setTr({ dir: e.target.value });
  $('trEdge').onchange = (e) => setTr({ edge: e.target.value });
  $('trRect').onchange = (e) => { const v = e.target.value.trim().split(/[\s,]+/).map(Number); if (v.length === 4 && v.every(Number.isFinite) && v[2] > 0 && v[3] > 0) setTr({ at: v.slice(0, 2), size: v.slice(2) }); else syncTr(); };
  $('trAmount').onchange = (e) => setTr({ amount: e.target.value === '' ? null : Math.max(0, +e.target.value) });
  $('trLive').onchange = (e) => setTr({ live: e.target.checked || null });

  function hit(x, y) {
    const row = Math.floor((y - RULER) / rowH());
    let best = null, bd = 7;
    for (const c of list) { if (rowOf(c) !== row) continue; const d = Math.abs(xOf(c.t) - x); if (d < bd) { bd = d; best = c; } }
    return best;
  }

  let drag = null;
  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    cv.setPointerCapture(e.pointerId);
    if (y < RULER) { director.seek(tOf(x)); drag = { scrub: true }; return; }
    const c = hit(x, y); select(c);
    if (c) { snapshot(); drag = { cue: c, moved: false }; }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left;
    if (drag.scrub) { director.seek(tOf(x)); return; }
    let t = Math.max(0, tOf(x)); if (!e.shiftKey) t = Math.round(t * 10) / 10;
    if (t !== drag.cue.t) { drag.cue.t = t; drag.moved = true; select(drag.cue); }
  });
  cv.addEventListener('pointerup', () => { if (drag?.moved) changed(); else if (drag?.cue) history.pop(); drag = null; });
  cv.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) pps = Math.max(8, Math.min(400, pps * (e.deltaY > 0 ? 0.9 : 1.1)));
    else director.seek(director.position + (e.deltaY + e.deltaX) / pps);
  }, { passive: false });

  ta.addEventListener('change', () => {
    if (!sel) return;
    try {
      const v = JSON.parse(ta.value);
      if (typeof v.t !== 'number' || typeof v.type !== 'string') throw new Error('needs t (number) and type (string)');
      snapshot(); Object.keys(sel).forEach((k) => delete sel[k]); Object.assign(sel, v); ta.classList.remove('err'); changed();
    } catch (err) { ta.classList.add('err'); }
  });

  $('play').onclick = () => { director.playing ? director.pause() : director.play().catch(() => {}); };
  $('add').onclick = () => {
    const type = $('type').value, t = Math.round(director.position * 10) / 10;
    const c = { t, type: type === 'custom' ? 'event' : type };
    if (type === 'shot') c.shot = 'newShot';
    if (type.startsWith('mechanic.')) c.id = 'escape';
    if (type === 'custom') c.name = 'myEvent';
    snapshot(); list.push(c); select(c); changed();
  };
  $('del').onclick = () => { if (!sel) return; snapshot(); list = list.filter((c) => c !== sel); select(null); changed(); };
  $('undo').onclick = () => { if (!history.length) return; list = history.pop(); select(null); changed(); };
  $('collapse').onclick = () => { collapsed = !collapsed; el.classList.toggle('collapsed', collapsed); $('collapse').textContent = collapsed ? '▴' : '▾'; };
  $('save').onclick = async () => {
    try { const msg = await onSave(JSON.stringify(list, null, 2) + '\n'); dirty = false; $('save').classList.remove('dirty'); flashMsg = msg; flashUntil = performance.now() + 3000; }
    catch (err) { flashMsg = 'Save failed: ' + err.message; flashUntil = performance.now() + 3000; }
  };
  addEventListener('keydown', (e) => {
    const tgt = e.composedPath ? e.composedPath()[0] : e.target;
    if (tgt && /^(INPUT|TEXTAREA|SELECT)$/.test(tgt.tagName)) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); $('del').click(); }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); $('undo').click(); }
  });
  addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  let flashMsg = '', flashUntil = 0;

  function draw() {
    requestAnimationFrame(draw);
    if (collapsed) return;
    if (cv.clientWidth !== W || cv.clientHeight !== H) { DPR = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * DPR; cv.height = H * DPR; }
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.fillStyle = '#0c0c0c'; g.fillRect(0, 0, W, H);
    const rh = rowH(), a = t0(), b = tOf(W);
    ROWS.forEach((name, i) => { g.fillStyle = i % 2 ? '#121212' : '#151515'; g.fillRect(0, RULER + i * rh, W, rh); g.fillStyle = '#777'; g.font = '10px system-ui'; g.textBaseline = 'middle'; g.fillText(name, 8, RULER + i * rh + rh / 2); });
    // outside the slice
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(LABEL, RULER, Math.max(0, xOf(from) - LABEL), H); g.fillRect(xOf(to), RULER, W, H);
    // ruler
    g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, 0, W, RULER);
    const step = pps > 60 ? 0.5 : pps > 20 ? 1 : 5;
    for (let t = Math.ceil(a / step) * step; t <= b; t += step) {
      const x = Math.round(xOf(t)) + 0.5, major = Math.abs(t % (step * 2)) < 1e-6;
      g.strokeStyle = major ? 'rgba(255,255,255,.25)' : 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(x, major ? 0 : RULER - 5); g.lineTo(x, H); g.stroke();
      if (major) { g.fillStyle = '#999'; g.fillText(mmss(t), x + 3, RULER / 2); }
    }
    // shots (blocks), mechanics (segments), events (diamonds)
    const shots = list.filter((c) => c.type === 'shot');
    shots.forEach((c, i) => {
      const x1 = xOf(c.t), x2 = xOf(shots[i + 1]?.t ?? to), y = RULER + 3;
      g.fillStyle = c === sel ? 'rgba(255,90,90,.55)' : i % 2 ? 'rgba(120,160,200,.28)' : 'rgba(120,160,200,.18)';
      g.fillRect(x1, y, Math.max(2, x2 - x1 - 1), rh - 6);
      g.fillStyle = '#ddd'; g.save(); g.beginPath(); g.rect(x1, y, Math.max(0, x2 - x1 - 4), rh - 6); g.clip(); g.fillText((c.transition ? ({ zoom: '⤢ ', luma: '☀ ', whip: '⇶ ', burn: '✸ ', warp: '≈ ', window: '▣ ' }[c.transition] || '◐ ') : c.blend ? '↝ ' : '') + (c.shot || '?'), x1 + 4, y + (rh - 6) / 2); g.restore();
    });
    list.filter(isStart).forEach((s) => {
      const e = list.find((c) => isEnd(c) && c.id === s.id && c.t >= s.t);
      const x1 = xOf(s.t), x2 = xOf(e ? e.t : to), y = RULER + rh + 4;
      g.fillStyle = colors[s.id] || '#3ddc84'; g.globalAlpha = (s === sel || e === sel) ? 0.95 : 0.6;
      g.fillRect(x1, y, Math.max(2, x2 - x1), rh - 8); g.globalAlpha = 1;
      g.fillStyle = '#000'; g.fillText(s.id, x1 + 4, y + (rh - 8) / 2);
    });
    for (const c of list) {
      if (rowOf(c) !== 2) continue;
      const x = xOf(c.t), y = RULER + 2 * rh + rh / 2;
      g.fillStyle = c === sel ? '#ff5a5a' : '#ffb800';
      g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 6, y); g.lineTo(x, y + 6); g.lineTo(x - 6, y); g.fill();
      g.fillStyle = '#bbb'; g.fillText(c.name || c.type, x + 9, y);
    }
    // playhead
    const px = Math.round(xOf(director.position)) + 0.5;
    g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(px, 0); g.lineTo(px, H); g.stroke();
    const info = performance.now() < flashUntil ? flashMsg : `${mmss(director.position)} · ${list.length} cues${sel ? ' · ' + sel.type + ' @ ' + sel.t.toFixed(2) : ''}`;
    if ($('info').textContent !== info) $('info').textContent = info;
    const pl = director.playing ? '❚❚ Pause' : '▶ Play'; if ($('play').textContent !== pl) $('play').textContent = pl;
  }
  requestAnimationFrame(draw);

  return {
    el, get cues() { return list; }, select,
    /** Replace the list from outside (API / scripts) without echoing onChange. */
    setCues(next) { list = next.map((c) => ({ ...c })).sort((a, b) => a.t - b.t); select(null); },
  };
}
