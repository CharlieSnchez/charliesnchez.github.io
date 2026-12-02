// Beast Runtime — Beatmap editor (Studio panel)
//
// A piano-roll of note lanes over the song's waveform, locked to the Director's playhead
// (the same one Theatre's sequencer uses), with a bar/beat grid and snapping.
//
//   click lane          add note (snapped)          drag note      move (time + lane)
//   right-click note    delete                      wheel          scrub
//   Ctrl/⌘ + wheel      zoom                        Ctrl/⌘ + Z     undo
//   REC + play          tap the lane keys (F / J…) to record notes live, quantized to the snap
//
// Generic: any experience passes its lanes, bpm and notes; it gets notes back via onChange.

import { beatsToTime, timeToBeats, serializeChart, sortNotes } from './chart.js';

const CSS = `
#bmPanel { position: fixed; left: 12px; right: 12px; bottom: 12px; z-index: 150; background: rgba(12,12,12,.96); color: #eee;
  border: 1px solid rgba(255,255,255,.16); border-radius: 10px; font: 12px/1.2 system-ui, sans-serif; box-shadow: 0 10px 40px rgba(0,0,0,.5); user-select: none; }
#bmPanel .bm-bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 7px 10px; border-bottom: 1px solid rgba(255,255,255,.1); }
#bmPanel b { letter-spacing: .14em; font-size: 11px; color: #ff5a5a; margin-right: 4px; }
#bmPanel button, #bmPanel select { font: inherit; color: #fff; background: #262626; border: 1px solid rgba(255,255,255,.18); border-radius: 6px; padding: 4px 9px; cursor: pointer; }
#bmPanel button:hover { border-color: #fff; }
#bmPanel button.on { background: #ff2a2a; border-color: #ff2a2a; }
#bmPanel button.primary { background: #fff; color: #000; }
#bmPanel button.primary.dirty::after { content: " •"; color: #ff2a2a; }
#bmPanel label { display: flex; gap: 5px; align-items: center; color: #aaa; }
#bmPanel input[type=range] { width: 90px; accent-color: #ff2a2a; }
#bmPanel .info { color: #aaa; font-variant-numeric: tabular-nums; }
#bmPanel .hint { color: #777; margin-left: auto; }
#bmPanel canvas { display: block; width: 100%; height: 132px; cursor: crosshair; }
#bmPanel.collapsed canvas, #bmPanel.collapsed .hint { display: none; }
@media (max-width: 900px) { #bmPanel .hint { display: none; } }
`;

/**
 * @param {object} o
 * @param {import('./director.js').Director} o.director
 * @param {number} o.bpm
 * @param {number} [o.offset]            seconds from audio start to beat 0
 * @param {{label:string,color:string,keys:string[]}[]} o.lanes
 * @param {{t:number,lane:number}[]} o.notes
 * @param {AudioBuffer} [o.buffer]       soundtrack, for the waveform
 * @param {() => number} [o.latencyMs]   input latency compensation for recording
 * @param {(notes:{t:number,lane:number}[]) => void} o.onChange
 * @param {(chartJson:string) => Promise<string>} o.onSave   returns a status message
 * @param {number} [o.beatsPerBar]
 */
export function createBeatmapEditor({ director, bpm, offset = 0, lanes, notes, buffer, latencyMs = () => 0, onChange, onSave, beatsPerBar = 4 }) {
  if (!document.getElementById('bmCss')) {
    const st = document.createElement('style'); st.id = 'bmCss'; st.textContent = CSS; document.head.append(st);
  }
  let list = sortNotes(notes.map((n) => ({ t: n.t, lane: n.lane })));
  let snap = 0.5, pps = 180, rec = false, dirty = false, collapsed = false;
  const history = [];

  const el = document.createElement('div');
  el.id = 'bmPanel';
  el.innerHTML = `<div class="bm-bar">
      <b>BEATMAP</b>
      <button data-a="play" title="Play / pause (Space also works)">▶ Play</button>
      <button data-a="rec" title="Record: tap ${lanes.map((l) => l.label).join(' / ')} while playing">● Rec</button>
      <label>Snap <select data-a="snap">
        <option value="1">1 beat</option><option value="0.5" selected>1/2</option><option value="0.25">1/4</option>
        <option value="0.3333333333">1/3 (triplet)</option><option value="0.125">1/8</option></select></label>
      <label>Zoom <input data-a="zoom" type="range" min="50" max="700" value="${pps}"></label>
      <span class="info" data-a="info"></span>
      <span class="hint">click add · drag move · right-click delete · wheel scrub · ctrl+wheel zoom · ctrl+Z undo</span>
      <button data-a="undo">Undo</button>
      <button data-a="save" class="primary">Save chart</button>
      <button data-a="collapse" title="Collapse">▾</button>
    </div><canvas></canvas>`;
  document.body.append(el);
  const $ = (a) => el.querySelector(`[data-a="${a}"]`);
  const cv = el.querySelector('canvas'), g = cv.getContext('2d');

  // Waveform peaks (10 ms buckets)
  let peaks = null, peakRate = 100;
  if (buffer) {
    const d = buffer.getChannelData(0), step = Math.floor(buffer.sampleRate / peakRate);
    peaks = new Float32Array(Math.ceil(d.length / step));
    for (let i = 0; i < peaks.length; i++) {
      let m = 0; for (let j = i * step, e = Math.min(d.length, j + step); j < e; j++) { const v = Math.abs(d[j]); if (v > m) m = v; }
      peaks[i] = m;
    }
    const max = Math.max(...peaks) || 1; for (let i = 0; i < peaks.length; i++) peaks[i] /= max;
  }

  /* ---------- geometry ---------- */
  const RULER = 20;
  let W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * DPR; cv.height = H * DPR;
  }
  const laneH = () => (H - RULER) / lanes.length;
  const t0 = () => director.position - (W * 0.25) / pps;
  const xToT = (x) => t0() + x / pps;
  const tToX = (t) => (t - t0()) * pps;
  const laneAt = (y) => Math.max(0, Math.min(lanes.length - 1, Math.floor((y - RULER) / laneH())));
  const snapT = (t) => { const b = timeToBeats(t, bpm, offset); return beatsToTime(Math.round(b / snap) * snap, bpm, offset); };

  /* ---------- editing ---------- */
  function commit(mut) {
    history.push(list.map((n) => ({ ...n }))); if (history.length > 200) history.shift();
    mut(); sortNotes(list); dirty = true; $('save').classList.add('dirty'); onChange(list);
  }
  function add(t, lane) {
    if (t < 0 || t > director.length) return null;
    if (list.some((n) => n.lane === lane && Math.abs(n.t - t) < 0.002)) return null;
    const n = { t, lane }; commit(() => list.push(n)); return n;
  }
  function hit(x, y) {
    const lane = laneAt(y);
    // 1) the note sitting on the grid cell under the cursor (what a click there would create)
    const ts = snapT(xToT(x));
    const onCell = list.find((n) => n.lane === lane && Math.abs(n.t - ts) < 0.002);
    if (onCell) return onCell;
    // 2) otherwise the nearest note within a few pixels (off-grid notes)
    let best = null, bd = 8;
    for (const n of list) { if (n.lane !== lane) continue; const d = Math.abs(tToX(n.t) - x); if (d < bd) { bd = d; best = n; } }
    return best;
  }
  function undo() {
    if (!history.length) return;
    list = history.pop(); dirty = true; $('save').classList.add('dirty'); onChange(list);
  }

  /* ---------- pointer ---------- */
  let drag = null; // {note} | {scrub, x0, p0}
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    cv.setPointerCapture(e.pointerId);
    if (y < RULER) { director.seek(xToT(x)); drag = { scrub: true, x0: x, p0: director.position }; return; }
    const n = hit(x, y);
    if (e.button === 2 || e.altKey) { if (n) commit(() => { list = list.filter((m) => m !== n); }); return; }
    if (n) { history.push(list.map((m) => ({ ...m }))); drag = { note: n }; }
    else { const added = add(snapT(xToT(x)), laneAt(y)); if (added) drag = { note: added, fresh: true }; }
  });
  cv.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    hover = { x, y };
    if (!drag) return;
    if (drag.scrub) { director.seek(drag.p0 - (x - drag.x0) / pps); return; }
    const n = drag.note, t = snapT(xToT(x)), lane = laneAt(y);
    if (n.t !== t || n.lane !== lane) { n.t = t; n.lane = lane; sortNotes(list); dirty = true; $('save').classList.add('dirty'); onChange(list); }
  });
  const end = () => { drag = null; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('pointerleave', () => { hover = null; });
  cv.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) { pps = Math.max(50, Math.min(700, pps * (e.deltaY > 0 ? 0.9 : 1.1))); $('zoom').value = pps; }
    else director.seek(director.position + (e.deltaY + e.deltaX) / pps);
  }, { passive: false });
  let hover = null;

  /* ---------- toolbar ---------- */
  $('play').onclick = () => { director.playing ? director.pause() : director.play().catch(() => {}); };
  $('rec').onclick = () => { rec = !rec; $('rec').classList.toggle('on', rec); };
  $('snap').onchange = (e) => { snap = +e.target.value; };
  $('zoom').oninput = (e) => { pps = +e.target.value; };
  $('undo').onclick = undo;
  $('collapse').onclick = () => { collapsed = !collapsed; el.classList.toggle('collapsed', collapsed); $('collapse').textContent = collapsed ? '▴' : '▾'; };
  $('save').onclick = async () => {
    const json = JSON.stringify(serializeChart(list, { bpm, offset, lanes: lanes.length }), null, 1);
    try { const msg = await onSave(json); dirty = false; $('save').classList.remove('dirty'); flash(msg); }
    catch (e) { flash('Save failed: ' + e.message); }
  };
  let flashMsg = '', flashUntil = 0;
  const flash = (m) => { flashMsg = m; flashUntil = performance.now() + 3000; };

  /* ---------- keyboard: live recording + undo ---------- */
  const keyLane = new Map(); lanes.forEach((l, i) => l.keys.forEach((k) => keyLane.set(k, i)));
  const onKey = (e) => {
    const target = e.composedPath ? e.composedPath()[0] : e.target;
    if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)) return;
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); undo(); return; }
    if (!rec || e.repeat || !keyLane.has(e.code)) return;
    e.preventDefault(); e.stopPropagation();
    add(snapT(director.position - latencyMs() / 1000), keyLane.get(e.code));
  };
  addEventListener('keydown', onKey, true);
  const onUnload = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
  addEventListener('beforeunload', onUnload);

  /* ---------- drawing ---------- */
  function draw() {
    raf = requestAnimationFrame(draw);
    if (collapsed) return;
    if (cv.clientWidth !== W || cv.clientHeight !== H) resize();
    const pos = director.position, a = t0(), b = a + W / pps, lh = laneH();
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.fillStyle = '#0c0c0c'; g.fillRect(0, 0, W, H);

    // lanes background + waveform
    lanes.forEach((l, i) => { g.fillStyle = i % 2 ? '#121212' : '#151515'; g.fillRect(0, RULER + i * lh, W, lh); });
    if (peaks) {
      g.fillStyle = 'rgba(255,255,255,.07)';
      const mid = RULER + (H - RULER) / 2, amp = (H - RULER) / 2 - 4;
      for (let x = 0; x < W; x += 2) {
        const i = Math.floor((a + x / pps) * peakRate);
        if (i < 0 || i >= peaks.length) continue;
        const h = peaks[i] * amp; g.fillRect(x, mid - h, 2, h * 2);
      }
    }

    // grid
    const bStart = Math.ceil(timeToBeats(a, bpm, offset) / snap) * snap, bEnd = timeToBeats(b, bpm, offset);
    g.font = '10px system-ui, sans-serif'; g.textBaseline = 'middle';
    for (let beat = bStart; beat <= bEnd; beat += snap) {
      const x = Math.round(tToX(beatsToTime(beat, bpm, offset))) + 0.5;
      const isBeat = Math.abs(beat - Math.round(beat)) < 1e-6, isBar = isBeat && Math.round(beat) % beatsPerBar === 0;
      g.strokeStyle = isBar ? 'rgba(255,255,255,.42)' : isBeat ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.06)';
      g.beginPath(); g.moveTo(x, isBar ? 0 : RULER); g.lineTo(x, H); g.stroke();
      if (isBar && beat >= 0) { g.fillStyle = '#aaa'; g.fillText(String(Math.round(beat) / beatsPerBar + 1), x + 4, RULER / 2); }
    }
    g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, 0, W, RULER);

    // lane labels
    lanes.forEach((l, i) => { g.fillStyle = l.color; g.globalAlpha = .55; g.fillText(l.label, 6, RULER + i * lh + lh / 2); g.globalAlpha = 1; });

    // notes
    for (const n of list) {
      if (n.t < a - 0.1 || n.t > b + 0.1) continue;
      const x = tToX(n.t), y = RULER + n.lane * lh;
      const past = n.t < pos - 0.001;
      g.fillStyle = lanes[n.lane].color; g.globalAlpha = past ? .45 : 1;
      g.fillRect(x - 3, y + 6, 6, lh - 12);
      g.globalAlpha = 1;
      if (drag && drag.note === n) { g.strokeStyle = '#fff'; g.strokeRect(x - 5, y + 4, 10, lh - 8); }
    }

    // hover ghost
    if (hover && hover.y > RULER && !drag) {
      const t = snapT(xToT(hover.x)), x = tToX(t), ln = laneAt(hover.y);
      g.strokeStyle = lanes[ln].color; g.globalAlpha = .6; g.setLineDash([3, 3]);
      g.strokeRect(x - 3, RULER + ln * lh + 6, 6, lh - 12); g.setLineDash([]); g.globalAlpha = 1;
    }

    // playhead
    const px = Math.round(tToX(pos)) + 0.5;
    g.strokeStyle = rec ? '#ff2a2a' : '#fff'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(px, 0); g.lineTo(px, H); g.stroke(); g.lineWidth = 1;

    // info
    const beatNow = timeToBeats(pos, bpm, offset), bar = Math.floor(beatNow / beatsPerBar) + 1, bt = Math.floor(beatNow % beatsPerBar) + 1;
    const info = performance.now() < flashUntil ? flashMsg : `${list.length} notes · ${bar}:${bt} · ${pos.toFixed(2)}s${rec ? ' · REC' : ''}`;
    if ($('info').textContent !== info) $('info').textContent = info;
    const pl = director.playing ? '❚❚ Pause' : '▶ Play';
    if ($('play').textContent !== pl) $('play').textContent = pl;
  }
  let raf = requestAnimationFrame(draw);

  return {
    el,
    get notes() { return list; },
    setNotes(n) { list = sortNotes(n.map((x) => ({ ...x }))); onChange(list); },
    destroy() { cancelAnimationFrame(raf); removeEventListener('keydown', onKey, true); removeEventListener('beforeunload', onUnload); el.remove(); },
  };
}
