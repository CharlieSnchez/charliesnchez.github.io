// Ludo — Song analysis (synaesthesia)
//
// The thesis extracted the song's bass and treble with Adobe Audition to drive animation by hand.
// Here the Studio does it in the browser and saves experiences/<slug>/analysis.json:
//   bpm, offset (first beat, s), beatsPerBar, band envelopes (low / mid / high, 100 Hz) and
//   onsets (kick-like hits). Formulas then read it as functions of song time:
//
//   beat(k)     1 → 0 pulse on every beat (k = sharpness, default 6)
//   downbeat(k) pulse on the first beat of each bar        every(n, k) pulse every n beats
//   beatPhase() 0..1 inside the beat   barPhase() 0..1 inside the bar   beatIndex()
//   kick(k)     pulse on detected low-end hits (the drums, not the grid)
//   low() mid() high() energy()   0..1 smoothed loudness per band
//
// Beats are tracked (they follow tempo changes between sections). The Studio (Project → Rhythm) can
// switch to a fixed grid (BPM + first beat), nudge everything, and pick which beat starts the bar.

const RATE = 100; // envelope frames per second

function onePoleLP(x, sr, fc) {
  const a = Math.exp((-2 * Math.PI * fc) / sr), y = new Float32Array(x.length);
  let s = 0; for (let i = 0; i < x.length; i++) { s = (1 - a) * x[i] + a * s; y[i] = s; } return y;
}
function envelope(x, sr) {
  const hop = Math.round(sr / RATE), n = Math.floor(x.length / hop), e = new Float32Array(n);
  for (let f = 0; f < n; f++) { let acc = 0; const o = f * hop; for (let i = 0; i < hop; i++) { const v = x[o + i]; acc += v * v; } e[f] = Math.sqrt(acc / hop); }
  return e;
}
function normalize(e) {
  const s = Float32Array.from(e).sort(), ref = s[Math.floor(s.length * 0.98)] || 1;
  return e.map((v) => Math.min(1, v / ref));
}
const toB64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));

/** Analyse an AudioBuffer. Takes ~1 s for a 3–4 min song. */
export function analyzeSong(buffer, { minBpm = 70, maxBpm = 180 } = {}) {
  const sr = buffer.sampleRate, ch = buffer.numberOfChannels, len = buffer.length;
  const mono = new Float32Array(len);
  for (let c = 0; c < ch; c++) { const d = buffer.getChannelData(c); for (let i = 0; i < len; i++) mono[i] += d[i] / ch; }
  const lowSig = onePoleLP(onePoleLP(mono, sr, 160), sr, 160);
  const lp3k = onePoleLP(mono, sr, 3000);
  const midSig = lp3k.map((v, i) => v - lowSig[i]);
  const highSig = mono.map((v, i) => v - lp3k[i]);
  const low = normalize(envelope(lowSig, sr)), mid = normalize(envelope(midSig, sr)), high = normalize(envelope(highSig, sr));

  // Onset strength: positive change of log-energy, low end (drums/bass) + everything above it.
  const eL = envelope(lowSig, sr), eA = envelope(mono.map((v, i) => v - lowSig[i]), sr);
  const n = eL.length, flux = new Float32Array(n), lowFlux = new Float32Array(n);
  for (let f = 1; f < n; f++) {
    lowFlux[f] = Math.max(0, Math.log(1e-4 + eL[f]) - Math.log(1e-4 + eL[f - 1]));
    flux[f] = lowFlux[f] + Math.max(0, Math.log(1e-4 + eA[f]) - Math.log(1e-4 + eA[f - 1]));
  }

  // Local tempo: autocorrelation over 8 s windows every second, then the smoothest path through
  // the candidates (songs change tempo between sections; a single global grid drifts off them).
  const L0 = Math.round((60 / maxBpm) * RATE), L1 = Math.round((60 / minBpm) * RATE), K = L1 - L0 + 1, H = RATE, W = 8 * RATE;
  const frames = [];
  for (let c = 0; c < n; c += H) {
    const seg = flux.subarray(Math.max(0, c - W / 2), Math.min(n, c + W / 2));
    let m = 0; for (const v of seg) m += v; m /= seg.length || 1;
    const row = new Float32Array(K);
    for (let k = 0; k < K; k++) {
      const lag = L0 + k; let s = 0, s2 = 0;
      for (let f = lag; f < seg.length; f++) s += (seg[f] - m) * (seg[f - lag] - m);
      for (let f = 2 * lag; f < seg.length; f++) s2 += (seg[f] - m) * (seg[f - 2 * lag] - m);
      const prior = Math.exp(-0.5 * Math.pow(Math.log2((60 * RATE) / lag / 100) / 0.9, 2));
      row[k] = prior * (s / Math.max(1, seg.length - lag) + 0.5 * s2 / Math.max(1, seg.length - 2 * lag));
    }
    let mx = 0; for (const v of row) mx = Math.max(mx, Math.abs(v)); frames.push(row.map((v) => v / (mx || 1)));
  }
  let V = Float32Array.from(frames[0]); const back = [];
  for (let i = 1; i < frames.length; i++) {
    const nv = new Float32Array(K), bk = new Int16Array(K);
    for (let k = 0; k < K; k++) {
      let best = -1e9, bi = 0;
      for (let j = 0; j < K; j++) { const v = V[j] - 160 * Math.pow(Math.log((L0 + k) / (L0 + j)), 2); if (v > best) { best = v; bi = j; } }
      nv[k] = best + frames[i][k]; bk[k] = bi;
    }
    V = nv; back.push(bk);
  }
  let kk = V.indexOf(Math.max(...V)); const per = [kk + L0];
  for (let i = back.length - 1; i >= 0; i--) { kk = back[i][kk]; per.unshift(kk + L0); }

  // Beat tracking (dynamic programming): beats on strong onsets, spaced close to the local period.
  const P = (f) => per[Math.min(per.length - 1, Math.floor(f / H))];
  let mean = 0; for (const v of flux) mean += v; mean /= n;
  const sc = new Float32Array(n), bp = new Int32Array(n).fill(-1);
  for (let f = 0; f < n; f++) {
    const p = P(f); let best = 0, bi = -1;
    for (let q = Math.max(0, Math.round(f - 2 * p)); q <= f - Math.round(p / 2); q++) {
      const v = sc[q] - 100 * mean * Math.pow(Math.log((f - q) / p), 2);
      if (v > best) { best = v; bi = q; }
    }
    sc[f] = flux[f] + best; bp[f] = bi;
  }
  let f = n - 1, bs = -1; for (let i = Math.max(0, n - 2 * RATE); i < n; i++) if (sc[i] > bs) { bs = sc[i]; f = i; }
  const beatF = []; while (f >= 0) { beatF.unshift(f); f = bp[f]; }
  const beats = beatF.map((x) => Math.round((x / RATE) * 1000) / 1000);
  // Downbeat: the beat-in-bar position that carries the most low-end attack.
  const bpb = 4, acc = [0, 0, 0, 0]; beatF.forEach((x, i) => { acc[i % bpb] += Math.max(lowFlux[x] || 0, lowFlux[x + 1] || 0); });
  const downbeat = acc.indexOf(Math.max(...acc));
  const ibi = beats.slice(1).map((b, i) => b - beats[i]).sort((x, y) => x - y);
  const bpm = Math.round((60 / (ibi[ibi.length >> 1] || 0.5)) * 10) / 10;

  // Kicks: only clearly audible low-end hits — a strong attack (well above the local average),
  // loud bass at that moment, and on (or very near) a tracked beat. Subtle sounds are ignored.
  const onsets = [];
  const win = RATE; let last = -1e9, bi = 0;
  for (let g = 2; g < n - 2; g++) {
    const lf = lowFlux[g]; if (lf <= 0) continue;
    let m2 = 0, sq = 0, cnt = 0;
    for (let j = Math.max(1, g - win / 2); j < Math.min(n, g + win / 2); j++) { const v = lowFlux[j]; m2 += v; sq += v * v; cnt++; }
    m2 /= cnt; const sd = Math.sqrt(Math.max(0, sq / cnt - m2 * m2));
    if (!(lf > m2 + 2.6 * sd && lf >= lowFlux[g - 1] && lf >= lowFlux[g + 1] && g - last >= 0.25 * RATE)) continue;
    const peak = Math.max(low[g], low[g + 1] || 0, low[g + 2] || 0, low[g + 3] || 0); if (peak < 0.45) continue;
    while (bi < beatF.length - 1 && beatF[bi + 1] <= g) bi++;
    const near = Math.min(Math.abs(g - beatF[bi]), Math.abs((beatF[bi + 1] ?? 1e9) - g));
    if (near > 0.07 * RATE) continue;
    onsets.push(Math.round((g / RATE) * 1000) / 1000); last = g;
  }

  const q = (e) => toB64(Uint8Array.from(e, (v) => Math.round(v * 255)));
  return { version: 2, rate: RATE, duration: len / sr, grid: 'tracked', bpm, offset: beats[downbeat] ?? 0, beatsPerBar: bpb,
    downbeat, nudge: 0, beats, bands: { low: q(low), mid: q(mid), high: q(high) }, onsets };
}

/** Formula functions over an analysis, evaluated at the current song time (getT). */
export class AudioFeatures {
  constructor(data, getT) {
    this.getT = getT;
    this.set(data);
  }
  set(data) {
    this.data = data || null;
    if (!data) { this.bands = null; return; }
    this.bands = Object.fromEntries(Object.entries(data.bands || {}).map(([k, b]) => [k, fromB64(b)]));
    this.onsets = data.onsets || [];
    this.beats = data.beats || null;
  }
  get bpm() { return this.data?.bpm || 120; }
  get beatLen() { return 60 / this.bpm; }
  /** Beat index (i) and 0..1 phase inside the beat at song time t. 'tracked' follows the detected
   *  beats (tempo may change); 'grid' uses the fixed BPM + first beat. nudge shifts both (s). */
  _phase(t) {
    const d = this.data || {}; t -= d.nudge || 0;
    const B = d.grid !== 'grid' ? this.beats : null;
    if (B && B.length > 1) {
      let lo = 0, hi = B.length - 1, r = -1;
      while (lo <= hi) { const m = (lo + hi) >> 1; if (B[m] <= t) { r = m; lo = m + 1; } else hi = m - 1; }
      const shift = d.downbeat || 0;
      if (r < 0) { const p = B[1] - B[0], b = (t - B[0]) / p; return { i: Math.floor(b) - shift, ph: b - Math.floor(b) }; }
      if (r >= B.length - 1) { const p = B[r] - B[r - 1], b = (t - B[r]) / p; return { i: r + Math.floor(b) - shift, ph: b - Math.floor(b) }; }
      return { i: r - shift, ph: (t - B[r]) / (B[r + 1] - B[r]) };
    }
    const b = (t - (d.offset || 0)) / this.beatLen; return { i: Math.floor(b), ph: b - Math.floor(b) };
  }
  _band(name, t) {
    const b = this.bands?.[name]; if (!b) return 0;
    const x = t * (this.data.rate || RATE), i = Math.floor(x), k = x - i;
    const a = b[Math.max(0, Math.min(b.length - 1, i))], c = b[Math.max(0, Math.min(b.length - 1, i + 1))];
    return (a + (c - a) * k) / 255;
  }
  _lastOnset(t) { // binary search
    const o = this.onsets; let lo = 0, hi = o.length - 1, r = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (o[m] <= t) { r = m; lo = m + 1; } else hi = m - 1; }
    return r < 0 ? null : o[r];
  }
  /** The first hit at or after song time t: a drum hit within `within` seconds, else the first beat, else t itself. */
  hitAfter(t, within = 1.2) {
    const next = (list) => list?.find((x) => x >= t - 1e-3 && x <= t + within);
    return next(this.onsets) ?? (this.data?.grid === 'grid' ? this.gridAfter(t) : next(this.beats) ?? t);
  }
  /** The first beat (parts 1), half beat (2), quarter (4)… at or after song time t. */
  gridAfter(t, parts = 1) {
    if (!this.data) return t;
    const nudge = this.data.nudge || 0, { ph } = this._phase(t), B = this.data.grid !== 'grid' ? this.beats : null;
    let len = this.beatLen;
    if (B?.length > 1) { let r = B.findIndex((b) => b > t - nudge); r = r < 0 ? B.length - 1 : Math.max(1, r); len = B[r] - B[r - 1]; }
    const next = Math.ceil(ph * parts - 1e-6) / parts;
    return t + (next - ph) * len;
  }
  /** The beat nearest to song time t. */
  beatNear(t) { const b = this.gridAfter(t), a = this.gridAfter(Math.max(0, b - this.beatLen * 1.01)); return Math.abs(a - t) < Math.abs(b - t) ? a : b; }
  /** Functions exposed to formulas. */
  fns() {
    const T = () => this.getT();
    const bpb = () => this.data?.beatsPerBar || 4;
    return {
      beat: (k = 6) => (this.data ? Math.exp(-this._phase(T()).ph * k) : 0),
      beatPhase: () => this._phase(T()).ph,
      beatIndex: () => this._phase(T()).i,
      barPhase: () => { const { i, ph } = this._phase(T()); return (((i % bpb()) + bpb()) % bpb() + ph) / bpb(); },
      downbeat: (k = 6) => { const { i, ph } = this._phase(T()); return ((i % bpb()) + bpb()) % bpb() === 0 ? Math.exp(-ph * k) : 0; },
      every: (n = 2, k = 6) => { const { i, ph } = this._phase(T()); return ((i % n) + n) % n === 0 ? Math.exp(-ph * k) : 0; },
      kick: (k = 8) => { const t = T(), o = this._lastOnset(t); return o === null ? 0 : Math.exp(-(t - o) * k); },
      low: () => this._band('low', T()), mid: () => this._band('mid', T()), high: () => this._band('high', T()),
      energy: () => (this._band('low', T()) + this._band('mid', T()) + this._band('high', T())) / 3,
    };
  }
}

export const AUDIO_FUNCTION_NAMES = ['beat(', 'downbeat(', 'every(', 'beatPhase()', 'barPhase()', 'beatIndex()', 'kick(', 'low()', 'mid()', 'high()', 'energy()'];
