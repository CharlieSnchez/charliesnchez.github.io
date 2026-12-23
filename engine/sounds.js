// Ludo — Sounds: the player plays the song.
//
// piece.json → "sounds": { "root": "A3", "scale": "major pentatonic", "list": [ … ] }. Each sound of the list:
//   when    formula; the sound plays each time its value goes UP (false → true, or a counter: "longing.lit")
//   note    formula: the step of the scale, 0 = the root, going up (and past the octave: with 5 notes, 5 = the root an octave higher)
//   voice   in tune: bell | pluck | mallet (soft, sits inside a song) | glass (a plucked, shining kalimba) | pad | bass | pop | message (a phone's two notes)
//           effects: drum | breath | step (a footfall) | tick (a clock) | swish | hit | stone (a chisel) | crash
//           for loops: engine | wind | grind | swell (in tune: its note is a step of the scale and glides through the fractions)
//           nylon (a Spanish guitar string) | choir (voices; also as a loop, where tone opens the vowel: 0 "oo" … 1 "ah") | switch (a relay, a light turned on)
//           heart (one beat, lub-dub)
//           hum (loop: electricity; its note is how hard it works)
//   take    a version's name: the sound only plays while that version is the active one ("sounds".take). Sounds without it always play.
//           With ?takes in the player's address a small panel switches between them while playing, to compare by ear
//   chord   more steps on top of the note, e.g. "0 2 5" · strum: seconds between them (0.03 a strum, 0.14 an arpeggio)
//   loop    true: it sounds for as long as "when" is true, and gain, note and pan are followed live.
//           For engine, wind and grind the note is how hard it works, 0..1 (revs, speed, pressure)
//   pan     formula, −1 left … 1 right · tone formula, 0..1: how bright (1 = as it is, lower = muffled, as if from the song's own room)
//   title   true: it is also heard on the title screen (ui.start.backdrop.drive), before the song; titleTime (s), titleSpeed (m/s) and titleRun (m) tell it
//           what the ride is doing, and stay above 0 until the opening shot ends: "titleTime > 0", with a gain that fades with t, hands over to the song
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
export const VOICES = ['bell', 'pluck', 'mallet', 'glass', 'pad', 'bass', 'pop', 'message', 'drum', 'breath', 'step', 'tick', 'swish', 'hit', 'stone', 'crash', 'nylon', 'choir', 'switch', 'heart', 'engine', 'wind', 'grind', 'swell', 'hum'];
export const LOOPS = ['engine', 'wind', 'grind', 'swell', 'hum', 'choir'];
export const SNAPS = { none: 0, beat: 1, half: 2, quarter: 4 };
export const SOUND_DEFAULTS = { when: '0', note: '0', voice: 'bell', gain: '0.2', snap: 'none', length: 1, space: 0.3, pan: '0', tone: 1, chord: '', strum: 0.03, loop: false };
const TRIM = { breath: 3, step: 2, tick: 2.5, swish: 4, pop: 1.8, stone: 2, wind: 2.2, grind: 2.5, choir: 3, hum: 3, switch: 2.2, nylon: 1.2 };   // evens the voices out: the same gain is about as loud in all of them
const SNAP_LATE = 0.06, MAX_VOICES = 32, NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "A3", "F#4", "Bb2" → MIDI note number. */
export function midiOf(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(String(name || '').trim()); if (!m) return 57;
  return NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12;
}
/** The frequency of a step of the scale. */
export function pitch(root, scale, step) {
  if (step !== Math.round(step) && step === step) { const a = Math.floor(step), k = step - a; return pitch(root, scale, a) ** (1 - k) * pitch(root, scale, a + 1) ** k; }   // between two steps: a glide
  const s = SCALES[scale] || SCALES['major pentatonic'], n = Math.round(step) || 0, o = Math.floor(n / s.length);
  return 440 * 2 ** ((midiOf(root) + s[n - o * s.length] + 12 * o - 69) / 12);
}

export class Sounds {
  /** @param {AudioContext} ctx  @param {{ grid:(t:number, parts:number)=>number }} o  grid: the first beat division at or after t */
  constructor(ctx, { grid } = {}) { this.ctx = ctx; this.grid = grid; this.list = []; this.errors = new Map(); this.live = new Set(); this.loops = new Map(); this.vol = 1; }

  setDefs(def) {
    this.def = def || {}; this.take = this.def.take || ''; this.errors.clear(); this._stopLoops();
    this.list = (this.def.list || []).map((d, i) => {
      const s = { ...SOUND_DEFAULTS, ...d };
      try { return { ...s, i, prev: null, whenFn: compile(String(s.when)).fn, noteFn: compile(String(s.note)).fn, gainFn: compile(String(s.gain)).fn, panFn: compile(String(s.pan)).fn, toneFn: compile(String(s.tone)).fn, steps: String(s.chord ?? '').split(/[\s,]+/).filter(Boolean).map(Number).filter(Number.isFinite) }; }
      catch (e) { this.errors.set(i, e.message); return null; }
    }).filter(Boolean);
  }
  /** The versions there are (sounds[].take). */
  get takes() { return [...new Set(this.list.map((s) => s.take).filter(Boolean))]; }
  reset() { for (const s of this.list) s.prev = null; }
  set volume(v) { this.vol = v; if (this.out) this.out.gain.value = v; }

  /** Once per tick. at(T) = the audio context's time for song time T; silent: only keep track. */
  update(env, t, { silent = false, at, title = false } = {}) {   // title: only those of the title screen
    for (const s of this.list) {
      if (title && !s.title) continue;
      if (s.take && s.take !== this.take) { s.prev = null; if (s.loop) this._endLoop(s.i); continue; }
      let v = 0; try { v = +s.whenFn(env) || 0; } catch (e) { this.errors.set(s.i, e.message); continue; }
      if (s.loop) { try { this._loop(s, v > 0 && !silent, env); } catch (e) { this.errors.set(s.i, e.message); } continue; }
      const up = s.prev !== null && v > s.prev; s.prev = v;
      if (!up || silent) continue;
      try {
        const parts = SNAPS[s.snap] || 0; let T = t;
        if (parts && this.grid) { const late = this.grid(t - SNAP_LATE, parts); T = late <= t ? t : late; }
        this.strike({ ...s, tone: +s.toneFn(env) }, Math.round(+s.noteFn(env) || 0), +s.gainFn(env) || 0, at ? at(T) : this.ctx.currentTime, +s.panFn(env) || 0);
      } catch (e) { this.errors.set(s.i, e.message); }
    }
  }

  /** Play a sound with its chord, if it has one. */
  strike(s, step, gain, when, pan = 0) {
    const steps = s.steps?.length ? s.steps : [0], each = gain / Math.sqrt(steps.length), t0 = Math.max(this.ctx.currentTime, when);
    steps.forEach((d, i) => this.play(i ? { ...s, duck: 0 } : s, step + d, each, t0 + i * (+s.strum || 0), pan));
  }

  /** Cut everything that is ringing or waiting (pause, seek, end). */
  stop() {
    for (const n of this.live) { try { n.g.gain.cancelScheduledValues(0); n.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02); n.src.forEach((o) => o.stop(this.ctx.currentTime + 0.12)); } catch (e) { /* ended */ } }
    this.live.clear(); this._stopLoops();
  }
  _stopLoops() { for (const id of [...this.loops.keys()]) this._endLoop(id); }
  _endLoop(id) {
    const n = this.loops.get(id); if (!n) return; this.loops.delete(id); const t = this.ctx.currentTime;
    n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, 0.06); n.src.forEach((o) => o.stop(t + 0.4)); setTimeout(() => n.pan.disconnect(), 600);
  }
  _open() { if (!this.out) { this.out = this.ctx.createGain(); this.out.gain.value = this.vol; const l = this.ctx.createDynamicsCompressor(); l.threshold.value = -5; l.knee.value = 4; l.ratio.value = 14; l.attack.value = 0.002; l.release.value = 0.12; this.out.connect(l).connect(this.ctx.destination); } }   // a limiter: many at once never crackle
  _noise() {
    const c = this.ctx; if (!this.noise) { this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true; n.loopStart = Math.random(); return n;
  }
  /** A sound that lasts: made when it is first needed, then steered. */
  _loop(s, on, env) {
    const c = this.ctx; let n = this.loops.get(s.i);
    if (!on || c.state !== 'running') { if (n) this._endLoop(s.i); return; }
    const tuned = s.voice === 'swell' || s.voice === 'choir', raw = +s.noteFn(env) || 0, k = tuned ? 0 : Math.max(0, Math.min(1.5, raw)), tone = s.toneFn ? Math.max(0, Math.min(1, +s.toneFn(env) || 0)) : +s.tone, gain = Math.max(0, Math.min(1, +s.gainFn(env) || 0)) * (TRIM[s.voice] || 1), t = c.currentTime;
    if (!n) {
      this._open(); const g = c.createGain(), pan = c.createStereoPanner(), lp = c.createBiquadFilter(), src = [], steer = [];
      g.gain.value = 0; lp.type = 'lowpass'; const bus = c.createGain();   // the oscillators' way in
      if (s.voice === 'engine') { const w = c.createWaveShaper(), hp = c.createBiquadFilter(); w.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 3.2)); hp.type = 'peaking'; hp.frequency.value = 620; hp.Q.value = 0.7; hp.gain.value = 11; bus.connect(w).connect(hp).connect(lp); } else if (s.voice === 'choir') this._vowel(bus, lp, steer); else bus.connect(lp);   // driven, with the body where small speakers can play it
      lp.connect(g).connect(pan).connect(this.out); if (s.space > 0) { const w = c.createGain(); w.gain.value = +s.space; pan.connect(w).connect(this._room()); }
      const osc = (type, mul, level) => { const o = c.createOscillator(), e = c.createGain(); o.type = type; e.gain.value = level; o.connect(e).connect(bus); src.push(o); steer.push((f) => o.frequency.setTargetAtTime(f * mul, c.currentTime, 0.08)); };
      const air = (type, q, level, freq) => { const o = this._noise(), b = c.createBiquadFilter(), e = c.createGain(); b.type = type; b.Q.value = q; e.gain.value = level; o.connect(b).connect(e).connect(g); src.push(o); steer.push((f, x) => b.frequency.setTargetAtTime(freq(x), c.currentTime, 0.1)); };
      if (s.voice === 'engine') { osc('sawtooth', 1, 0.42); osc('sawtooth', 1.503, 0.2); osc('square', 0.5, 0.22); osc('sawtooth', 2.01, 0.2); air('bandpass', 0.6, 0.16, (x) => 500 + 900 * x); }
      else if (s.voice === 'choir') { for (const m of [0.994, 1, 1.007, 0.5]) osc('sawtooth', m, 0.3); }
      else if (s.voice === 'hum') { osc('sawtooth', 1, 0.3); osc('square', 2, 0.16); osc('sawtooth', 3.004, 0.1); osc('sine', 0.5, 0.3); air('bandpass', 1.5, 0.12, (x) => 2200 + 2500 * x); }
      else if (tuned) { osc('sawtooth', 1, 0.2); osc('sawtooth', 1.006, 0.2); osc('sine', 1, 0.3); osc('triangle', 2.003, 0.16); osc('sine', 3, 0.06); }
      else if (s.voice === 'grind') { air('bandpass', 2.2, 0.8, (x) => 700 + 1500 * x); air('lowpass', 0.7, 0.5, (x) => 160 + 200 * x); }
      else air('bandpass', 0.8, 1, (x) => 260 + 1100 * x);
      const lfo = c.createOscillator(), amp = c.createGain(); lfo.frequency.value = s.voice === 'grind' ? 17 : s.voice === 'engine' ? 9 : s.voice === 'hum' ? 25 : tuned ? 5.5 : 0.4; amp.gain.value = s.voice === 'grind' ? 0.35 : 0.1; lfo.connect(amp); src.push(lfo);
      n = { g, pan, lp, src, steer, amp }; amp.connect(g.gain); src.forEach((o) => o.start(t)); this.loops.set(s.i, n);
    }
    n.steer.forEach((f) => f(tuned ? pitch(this.def.root, this.def.scale, raw) : s.voice === 'hum' ? pitch(this.def.root, this.def.scale, 0) / 4 : 58 + 92 * k, tuned ? tone : k)); n.lp.frequency.setTargetAtTime(s.voice === 'choir' ? 5200 : s.voice === 'hum' ? 300 + 3600 * k * k : tuned ? 200 * 30 ** tone : (s.voice === 'engine' ? 900 + 2600 * k : 260 + 1500 * k) * (0.3 + 0.7 * tone), t, 0.1);
    n.g.gain.setTargetAtTime(gain, t, 0.08); n.amp.gain.setTargetAtTime(gain * (s.voice === 'grind' ? 0.45 : 0.12), t, 0.08); n.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, +s.panFn(env) || 0)), t, 0.06);
  }

  /** A mouth: three resonances between "oo" and "ah". */
  _vowel(from, to, steer = null, open = 1) {
    for (const [oo, ah, Q, g] of [[320, 760, 5, 1.5], [800, 1180, 7, 1.1], [2300, 2700, 9, 0.5]]) {
      const b = this.ctx.createBiquadFilter(), e = this.ctx.createGain(), at = (x) => oo * (ah / oo) ** Math.max(0, Math.min(1, x));
      b.type = 'bandpass'; b.Q.value = Q; b.frequency.value = at(open); e.gain.value = g; from.connect(b).connect(e).connect(to); steer?.push((f, x) => b.frequency.setTargetAtTime(at(x), this.ctx.currentTime, 0.08));
    }
  }
  /** A plucked gut string (Karplus-Strong), computed once per note. */
  _string(f) {
    const key = Math.round(f * 10); this.strings ||= new Map(); if (this.strings.has(key)) return this.strings.get(key);
    const sr = this.ctx.sampleRate, N = Math.max(8, Math.round(sr / f)), n = Math.floor(sr * 2.6), b = this.ctx.createBuffer(1, n, sr), d = b.getChannelData(0), ex = new Float32Array(N), pick = Math.max(1, Math.round(N * 0.17));
    let lp = 0; for (let i = 0; i < N; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.42; ex[i] = lp; }
    const loss = 0.5 ** (1 / (f * Math.min(1.1, 240 / f) + 1)), line = Float32Array.from(ex, (v, i) => v - ex[(i + N - pick) % N]); let j = 0, prev = 0, max = 0;
    for (let i = 0; i < n; i++) { const v = line[j]; d[i] = v; max = Math.max(max, Math.abs(v)); line[j] = loss * (0.62 * v + 0.38 * prev); prev = v; j = (j + 1) % N; }
    for (let i = 0; i < n; i++) d[i] *= 0.9 / max * Math.min(1, (n - i) / 4000);
    const o = { b, rate: f * (N + 0.38) / sr }; this.strings.set(key, o); return o;
  }

  _room() {
    if (this.room) return this.room;
    const c = this.ctx, sr = c.sampleRate, n = Math.floor(sr * 1.8), b = c.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.35; d[i] = lp * (1 - i / n) ** 3; } }
    this.room = c.createConvolver(); this.room.buffer = b; this.room.connect(this.out); return this.room;
  }

  play(s, step, gain, when, pan = 0) {
    const c = this.ctx; if (c.state !== 'running' || !(gain > 0) || this.live.size >= MAX_VOICES) return;
    this._open();
    const t0 = Math.max(c.currentTime + 0.005, when), L = Math.max(0.05, +s.length || 1), f = pitch(this.def.root, this.def.scale, step), g = c.createGain(), src = [];
    g.gain.value = Math.min(1, gain) * (TRIM[s.voice] || 1); let last = g;
    if (s.tone < 1) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = 350 * 40 ** Math.max(0, +s.tone); last.connect(q); last = q; }
    if (pan) { const q = c.createStereoPanner(); q.pan.value = Math.max(-1, Math.min(1, pan)); last.connect(q); last = q; }
    last.connect(this.out);
    if (s.space > 0) { const w = c.createGain(); w.gain.value = +s.space; last.connect(w).connect(this._room()); }
    this.onPlay?.(+(s.duck ?? this.def.duck ?? 0.2), t0);
    let end = t0;
    // one layer: an oscillator (or a noise) with its own attack and decay
    const layer = (node, level, attack, decay, dest = g) => {
      const e = c.createGain(), stop = t0 + attack + decay; e.gain.setValueAtTime(0.0001, t0); e.gain.linearRampToValueAtTime(level, t0 + attack); e.gain.exponentialRampToValueAtTime(0.0001, stop);
      node.connect(e).connect(dest); node.start(t0); node.stop(stop + 0.02); src.push(node); end = Math.max(end, stop + 0.02); return node;
    };
    const osc = (type, freq, det = 0) => { const o = c.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = det; return o; };
    const low = (from, to, time) => { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(from, t0); q.frequency.exponentialRampToValueAtTime(to, t0 + time); q.connect(g); return q; };
    // a burst of filtered noise, from one pitch to another
    const burst = (type, q, from, to, level, attack, decay) => { const b = c.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(from, t0); b.frequency.exponentialRampToValueAtTime(to, t0 + attack + decay); b.connect(g); layer(this._noise(), level, attack, decay, b); };
    const drop = (from, to, level, decay) => { const o = osc('sine', from); o.frequency.setValueAtTime(from, t0); o.frequency.exponentialRampToValueAtTime(to, t0 + decay * 0.7); layer(o, level, 0.003, decay); };
    const vary = 0.92 + 0.16 * Math.random();   // no two steps alike
    if (s.voice === 'mallet') { layer(osc('sine', f), 0.7, 0.022, 1.5 * L); layer(osc('sine', f, 6), 0.3, 0.05, 1.9 * L); layer(osc('triangle', f * 2), 0.07, 0.012, 0.35 * L); layer(osc('sine', f / 2), 0.2, 0.03, 1.1 * L); }
    else if (s.voice === 'glass') {   // the tok of the finger, two strings slightly apart, and light on top
      burst('bandpass', 2.5, Math.min(9000, f * 5), f * 3, 0.22, 0.001, 0.03);
      layer(osc('sine', f, -4), 0.42, 0.004, 1.9 * L); layer(osc('sine', f, 5), 0.42, 0.006, 2.3 * L); layer(osc('triangle', f * 2, 3), 0.2, 0.003, 0.9 * L);
      layer(osc('sine', f * 4, 7), 0.12, 0.002, 0.5 * L); layer(osc('sine', f * 6.27), 0.05, 0.001, 0.16 * L); layer(osc('sine', f / 2), 0.16, 0.012, 0.8 * L);
    }
    else if (s.voice === 'nylon') {
      const { b, rate } = this._string(f), n = c.createBufferSource(), body = c.createBiquadFilter(), warm = c.createBiquadFilter(); n.buffer = b; n.playbackRate.value = rate; n.detune.value = 6 * Math.random() - 3;
      body.type = 'peaking'; body.frequency.value = 230; body.Q.value = 1.1; body.gain.value = 5; warm.type = 'lowpass'; warm.frequency.value = 5200; body.connect(warm).connect(g);
      layer(n, 1, 0.001, 2.2 * L, body); burst('bandpass', 1.2, 900, 500, 0.12, 0.001, 0.03);
    }
    else if (s.voice === 'choir') {
      const m = c.createGain(), vib = c.createOscillator(), depth = c.createGain(); this._vowel(m, g); vib.frequency.value = 5.1; depth.gain.setValueAtTime(0, t0); depth.gain.linearRampToValueAtTime(14, t0 + 0.6 * L); vib.connect(depth);
      for (const det of [-11, -3, 5, 12]) { const o = osc('sawtooth', f, det); depth.connect(o.detune); layer(o, 0.3, 0.07, 1.9 * L, m); }
      layer(this._noise(), 0.05, 0.05, 0.5 * L, m); vib.start(t0); vib.stop(t0 + 2 * L + 0.1); src.push(vib);
    }
    else if (s.voice === 'heart') {
      for (const [at, l, top] of [[0, 1, 300], [0.15 * L, 0.65, 240]]) for (const [type, m, k] of [['sine', 1, 1], ['triangle', 1.9, 0.5]]) {
        const o = osc(type, top * m), e = c.createGain(), a = t0 + at; o.frequency.setValueAtTime(top * m, a); o.frequency.exponentialRampToValueAtTime(62 * m, a + 0.1); e.gain.setValueAtTime(0.0001, t0); e.gain.setValueAtTime(0.0001, a); e.gain.linearRampToValueAtTime(l * k, a + 0.004); e.gain.exponentialRampToValueAtTime(0.0001, a + 0.2);
        o.connect(e).connect(g); o.start(t0); o.stop(a + 0.22); src.push(o); end = Math.max(end, a + 0.22);
      }
    }
    else if (s.voice === 'switch') {   // the lever, then the relay behind it
      burst('bandpass', 3, 3000 * vary, 2300, 1, 0.0008, 0.02); burst('bandpass', 5, 1500 * vary, 1250, 0.9, 0.001, 0.035 * L); drop(330, 95, 0.6, 0.07 * L);
      const n = this._noise(), b = c.createBiquadFilter(), e = c.createGain(), a = t0 + 0.055; b.type = 'bandpass'; b.Q.value = 4; b.frequency.value = 2100 * vary; e.gain.setValueAtTime(0.0001, t0); e.gain.setValueAtTime(0.6, a); e.gain.exponentialRampToValueAtTime(0.0001, a + 0.03); n.connect(b).connect(e).connect(g); n.start(t0); n.stop(a + 0.05); src.push(n);
    }
    else if (s.voice === 'message') {
      const two = (m, at) => { for (const [h, l, d] of [[1, 0.62, 0.3], [2, 0.26, 0.16], [3, 0.14, 0.07]]) { const o = osc('sine', f * m * h), e = c.createGain(), a = t0 + at; e.gain.setValueAtTime(0.0001, t0); e.gain.setValueAtTime(0.0001, a); e.gain.linearRampToValueAtTime(l, a + 0.004); e.gain.exponentialRampToValueAtTime(0.0001, a + d * L); o.connect(e).connect(g); o.start(a); o.stop(a + d * L + 0.02); src.push(o); end = Math.max(end, a + d * L); } };
      two(1, 0); two(1.5, 0.095);
    }
    else if (s.voice === 'pop') { const o = osc('sine', f); o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * 1.9, t0 + 0.07); layer(o, 0.8, 0.004, 0.13 * L); layer(osc('sine', f * 3), 0.1, 0.002, 0.04); }
    else if (s.voice === 'step') { burst('lowpass', 0.8, 1500 * vary, 260, 0.32, 0.006, 0.11 * L); burst('bandpass', 0.8, 2600 * vary, 1100, 0.75, 0.004, 0.075 * L); burst('bandpass', 1.4, 4200 * vary, 2600, 0.3, 0.03, 0.11 * L); drop(190 * vary, 75, 0.22, 0.09 * L); }
    else if (s.voice === 'tick') { burst('bandpass', 5, 3400, 2900, 1, 0.001, 0.055 * L); layer(osc('triangle', f * 4), 0.35, 0.001, 0.045 * L); }
    else if (s.voice === 'swish') { burst('bandpass', 1.1, 500, 2600, 0.9, 0.09 * L, 0.22 * L); }
    else if (s.voice === 'hit') { drop(170, 48, 0.95, 0.24 * L); burst('lowpass', 0.7, 2400, 200, 0.6, 0.002, 0.16 * L); }
    else if (s.voice === 'stone') { burst('bandpass', 6, 2500 * vary, 2100, 1, 0.001, 0.07 * L); layer(osc('triangle', 1720 * vary), 0.22, 0.001, 0.09 * L); drop(210, 80, 0.5, 0.09 * L); }
    else if (s.voice === 'crash') { burst('lowpass', 0.6, 6000, 240, 0.8, 0.003, 0.9 * L); burst('highpass', 0.7, 2500, 5000, 0.22, 0.01, 0.55 * L); drop(130, 38, 0.9, 0.5 * L); }
    else if (s.voice === 'pluck') { const q = low(Math.min(9000, f * 9), f * 1.5, 0.35 * L); layer(osc('triangle', f), 0.8, 0.003, 0.7 * L, q); layer(osc('sawtooth', f), 0.18, 0.003, 0.35 * L, q); }
    else if (s.voice === 'pad') { const q = low(f * 5, f * 2, 1.6 * L); layer(osc('sawtooth', f, -7), 0.3, 0.18, 1.8 * L, q); layer(osc('sawtooth', f, 7), 0.3, 0.18, 1.8 * L, q); }
    else if (s.voice === 'bass') { layer(osc('sine', f), 0.9, 0.006, 0.7 * L); layer(osc('triangle', f * 2), 0.12, 0.004, 0.2 * L); }
    else if (s.voice === 'drum') { const o = osc('sine', 150); o.frequency.setValueAtTime(150, t0); o.frequency.exponentialRampToValueAtTime(48, t0 + 0.09); layer(o, 1, 0.002, 0.32 * L); }
    else if (s.voice === 'breath') {
      const n = this._noise(), q = c.createBiquadFilter(); q.type = 'bandpass'; q.Q.value = 0.9; q.frequency.setValueAtTime(1500, t0); q.frequency.exponentialRampToValueAtTime(500, t0 + 0.7 * L); q.connect(g); layer(n, 0.6, 0.06 * L, 0.7 * L, q);
    } else { layer(osc('sine', f), 0.7, 0.004, 1.7 * L); layer(osc('sine', f * 2), 0.22, 0.003, 0.9 * L); layer(osc('sine', f * 3), 0.1, 0.002, 0.4 * L); layer(osc('sine', f * 5.4), 0.05, 0.001, 0.09); }
    const entry = { g, src }; this.live.add(entry);
    let left = src.length; src.forEach((o) => { o.onended = () => { if (--left === 0) { this.live.delete(entry); setTimeout(() => { g.disconnect(); last.disconnect(); }, 50); } }; });
    this.played = { i: s.i, step, freq: f, at: t0, end };   // the last one (tools, tests)
  }
}
