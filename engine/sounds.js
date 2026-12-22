// Ludo — Sounds: the player plays the song.
//
// piece.json → "sounds": { "root": "A3", "scale": "major pentatonic", "list": [ … ] }. Each sound of the list:
//   when    formula; the sound plays each time its value goes UP (false → true, or a counter: "longing.lit")
//   note    formula: the step of the scale, 0 = the root, going up (and past the octave: with 5 notes, 5 = the root an octave higher)
//   voice   bell | pluck | pad | bass | drum | breath (the last two have no pitch)
//   gain    formula, 0..1 (loudness; the song's volume control applies on top)
//   snap    none | beat | half | quarter: waits for the next beat (or half, or quarter of one), so what the player does lands in time.
//           Just after one (SNAP_LATE), it plays at once.
//   length  how long it rings, × the voice's own (1) · space 0..1: how much room (reverb) it has
//   duck (of the whole block, 0..1, default 0.2): how much the song dips under each sound, so the two together don't clip.
//           A sound can have its own duck (0 = the song stays as it is)
// Everything is synthesised: nothing to download. Silent while the piece is being simulated (jumps, scrubbing) or muted.

import { compile } from './expr.js';

export const SCALES = {
  'major pentatonic': [0, 2, 4, 7, 9], 'minor pentatonic': [0, 3, 5, 7, 10], major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10],
  'harmonic minor': [0, 2, 3, 5, 7, 8, 11], phrygian: [0, 1, 3, 5, 7, 8, 10], chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};
export const VOICES = ['bell', 'pluck', 'pad', 'bass', 'drum', 'breath'];
export const SNAPS = { none: 0, beat: 1, half: 2, quarter: 4 };
export const SOUND_DEFAULTS = { when: '0', note: '0', voice: 'bell', gain: '0.2', snap: 'none', length: 1, space: 0.3 };
const SNAP_LATE = 0.06, MAX_VOICES = 24, NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "A3", "F#4", "Bb2" → MIDI note number. */
export function midiOf(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(String(name || '').trim()); if (!m) return 57;
  return NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12;
}
/** The frequency of a step of the scale. */
export function pitch(root, scale, step) {
  const s = SCALES[scale] || SCALES['major pentatonic'], n = Math.round(step) || 0, o = Math.floor(n / s.length);
  return 440 * 2 ** ((midiOf(root) + s[n - o * s.length] + 12 * o - 69) / 12);
}

export class Sounds {
  /** @param {AudioContext} ctx  @param {{ grid:(t:number, parts:number)=>number }} o  grid: the first beat division at or after t */
  constructor(ctx, { grid } = {}) { this.ctx = ctx; this.grid = grid; this.list = []; this.errors = new Map(); this.live = new Set(); this.vol = 1; }

  setDefs(def) {
    this.def = def || {}; this.errors.clear();
    this.list = (this.def.list || []).map((d, i) => {
      const s = { ...SOUND_DEFAULTS, ...d };
      try { return { ...s, i, prev: null, whenFn: compile(String(s.when)).fn, noteFn: compile(String(s.note)).fn, gainFn: compile(String(s.gain)).fn }; }
      catch (e) { this.errors.set(i, e.message); return null; }
    }).filter(Boolean);
  }
  reset() { for (const s of this.list) s.prev = null; }
  set volume(v) { this.vol = v; if (this.out) this.out.gain.value = v; }

  /** Once per tick. at(T) = the audio context's time for song time T; silent: only keep track. */
  update(env, t, { silent = false, at } = {}) {
    for (const s of this.list) {
      let v = 0; try { v = +s.whenFn(env) || 0; } catch (e) { this.errors.set(s.i, e.message); continue; }
      const up = s.prev !== null && v > s.prev; s.prev = v;
      if (!up || silent) continue;
      try {
        const parts = SNAPS[s.snap] || 0; let T = t;
        if (parts && this.grid) { const late = this.grid(t - SNAP_LATE, parts); T = late <= t ? t : late; }
        this.play(s, +s.noteFn(env) || 0, +s.gainFn(env) || 0, at ? at(T) : this.ctx.currentTime);
      } catch (e) { this.errors.set(s.i, e.message); }
    }
  }

  /** Cut everything that is ringing or waiting (pause, seek, end). */
  stop() {
    for (const n of this.live) { try { n.g.gain.cancelScheduledValues(0); n.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02); n.src.forEach((o) => o.stop(this.ctx.currentTime + 0.12)); } catch (e) { /* ended */ } }
    this.live.clear();
  }

  _room() {
    if (this.room) return this.room;
    const c = this.ctx, sr = c.sampleRate, n = Math.floor(sr * 1.8), b = c.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.35; d[i] = lp * (1 - i / n) ** 3; } }
    this.room = c.createConvolver(); this.room.buffer = b; this.room.connect(this.out); return this.room;
  }

  play(s, step, gain, when) {
    const c = this.ctx; if (c.state !== 'running' || !(gain > 0) || this.live.size >= MAX_VOICES) return;
    if (!this.out) { this.out = c.createGain(); this.out.gain.value = this.vol; this.out.connect(c.destination); }
    const t0 = Math.max(c.currentTime + 0.005, when), L = Math.max(0.05, +s.length || 1), f = pitch(this.def.root, this.def.scale, step), g = c.createGain(), src = [];
    g.gain.value = Math.min(1, gain); g.connect(this.out);
    if (s.space > 0) { const w = c.createGain(); w.gain.value = +s.space; g.connect(w).connect(this._room()); }
    this.onPlay?.(+(s.duck ?? this.def.duck ?? 0.2), t0);
    let end = t0;
    // one layer: an oscillator (or a noise) with its own attack and decay
    const layer = (node, level, attack, decay, dest = g) => {
      const e = c.createGain(), stop = t0 + attack + decay; e.gain.setValueAtTime(0.0001, t0); e.gain.linearRampToValueAtTime(level, t0 + attack); e.gain.exponentialRampToValueAtTime(0.0001, stop);
      node.connect(e).connect(dest); node.start(t0); node.stop(stop + 0.02); src.push(node); end = Math.max(end, stop + 0.02); return node;
    };
    const osc = (type, freq, det = 0) => { const o = c.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = det; return o; };
    const low = (from, to, time) => { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(from, t0); q.frequency.exponentialRampToValueAtTime(to, t0 + time); q.connect(g); return q; };
    if (s.voice === 'pluck') { const q = low(Math.min(9000, f * 9), f * 1.5, 0.35 * L); layer(osc('triangle', f), 0.8, 0.003, 0.7 * L, q); layer(osc('sawtooth', f), 0.18, 0.003, 0.35 * L, q); }
    else if (s.voice === 'pad') { const q = low(f * 5, f * 2, 1.6 * L); layer(osc('sawtooth', f, -7), 0.3, 0.18, 1.8 * L, q); layer(osc('sawtooth', f, 7), 0.3, 0.18, 1.8 * L, q); }
    else if (s.voice === 'bass') { layer(osc('sine', f), 0.9, 0.006, 0.7 * L); layer(osc('triangle', f * 2), 0.12, 0.004, 0.2 * L); }
    else if (s.voice === 'drum') { const o = osc('sine', 150); o.frequency.setValueAtTime(150, t0); o.frequency.exponentialRampToValueAtTime(48, t0 + 0.09); layer(o, 1, 0.002, 0.32 * L); }
    else if (s.voice === 'breath') {
      if (!this.noise) { this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true; const q = c.createBiquadFilter(); q.type = 'bandpass'; q.Q.value = 0.9; q.frequency.setValueAtTime(1500, t0); q.frequency.exponentialRampToValueAtTime(500, t0 + 0.7 * L); q.connect(g); layer(n, 0.6, 0.06 * L, 0.7 * L, q);
    } else { layer(osc('sine', f), 0.7, 0.004, 1.7 * L); layer(osc('sine', f * 2), 0.22, 0.003, 0.9 * L); layer(osc('sine', f * 3), 0.1, 0.002, 0.4 * L); layer(osc('sine', f * 5.4), 0.05, 0.001, 0.09); }
    const entry = { g, src }; this.live.add(entry);
    let left = src.length; src.forEach((o) => { o.onended = () => { if (--left === 0) { this.live.delete(entry); setTimeout(() => g.disconnect(), 50); } }; });
    this.played = { i: s.i, step, freq: f, at: t0, end };   // the last one (tools, tests)
  }
}
