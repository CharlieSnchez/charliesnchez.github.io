// Ludo — Logic sheets: mechanics and behaviours built from formulas, no code.
//
// A sheet (piece.json → "sheets") is started/ended by cues ("sheet.start" / "sheet.end"):
// {
//   "id": "escape", "label": "Huida", "input": true, "teach": "alternate", "color": "#3ddc84",
//   "params":  { "targetRate": 6, ... },              constants the designer tunes
//   "vars":    { "gap": "startGap", "presses": 0 },   state; initial value = number or formula
//   "onPress": [ { "set": "presses", "expr": "presses + 1" } ],   run on every press (has `lane`)
//   "onRelease": [],
//   "update":  [ { "set": "gap", "expr": "min(maxGap, gap + (runnerSpeed - chaserSpeed) * dt)" } ],
//   "outcomes": [ { "id": "caught", "when": "caught" } ],   first true wins at the end…
//   "default": "escaped",                                    …otherwise this one
//   "auto": { "left": "floor(t * 14) % 2 == 0", "right": "..." }  visualizer: when the ghost player holds each button
//   "assist": { "while": "since < 1.5", "left": "…", "right": "…" }   an assisted start: while the formula holds, the sheet plays itself
//                                                           (left/right: when each button is held; empty = the "auto" ones), so the player sees what
//                                                           to do. Their first press takes over for good. "assist" in the sheet's formulas = it is
//                                                           playing itself now (e.g. so its presses don't count: "assist ? presses : presses + 1")
//   "controlTo": 200                                       song time the player loses it again (the sheet keeps running on its own)
//   "watch": "69.8-71.5, 72.5-74.6"                      parts in between that are only watched (cutaways): as before controlFrom; `interactive` is 0,
//                                                           so the formulas can steer by themselves meanwhile
//   "controlFrom": 16                                      song time the player takes control (input sheets): before it the sheet
//                                                           runs on its own (a watch-only intro), held()/rates read nothing, no presses
// }
// Inside a sheet: its params/vars by bare name, plus t, dt, since (time since start), lane (in
// onPress/onRelease) and the input grammar: altRate(w) rate(w) alternation(w) held(l) heldFor(l)
// chord() idle() holdAndTap(w). Anything else in the piece by dotted name (scope).

import { compile } from './expr.js';
import { TwoButtonGrammar } from './grammar.js';

/** Global scope shared by sheets, bindings and rules. */
export function makeScope({ sheets, world, extra = {} }) {
  return (name) => {
    if (name in extra) return typeof extra[name] === 'function' ? extra[name]() : extra[name];
    const dot = name.indexOf('.');
    if (dot < 0) return undefined;
    const head = name.slice(0, dot), rest = name.slice(dot + 1);
    if (head === 'world') return world.vars[rest];
    if (head === 'outcome') return sheets.outcomes[rest] ?? null;
    if (head === 'active') return sheets.isActive(rest);
    if (head === 'secret') return world.has(rest);
    const ns = extra[head];
    if (ns && typeof ns === 'object') return ns[rest];
    return sheets.value(head, rest);
  };
}

/** "69.8-71.5, 72.5-74.6": whether t falls in one of the parts that are only watched. */
const watching = (text, t) => String(text).split(',').some((q) => { const [a, b] = q.split('-').map(Number); return t >= a && t < b; });

export class SheetRunner {
  constructor({ world, scope, fns = {} }) {
    this.world = world; this.scope = scope;   // scope(name) for dotted names
    this.extraFns = fns;                      // e.g. audio functions: beat(), kick(), low()…
    this.grammar = new TwoButtonGrammar();
    this.defs = new Map(); this.compiled = new Map(); this.errors = new Map();
    this.reset();
  }

  /** (Re)compile all sheet definitions. Formula errors are collected, not thrown. */
  setDefs(defs = []) {
    this.defs.clear(); this.compiled.clear(); this.errors.clear();
    for (const d of defs) {
      this.defs.set(d.id, d);
      const c = { vars: {}, onPress: [], onRelease: [], update: [], outcomes: [] };
      const comp = (key, src) => { try { return compile(src).fn; } catch (e) { this.errors.set(`${d.id}:${key}`, e.message); return () => NaN; } };
      for (const [k, v] of Object.entries(d.vars || {})) c.vars[k] = typeof v === 'string' ? comp(`vars.${k}`, v) : () => v;
      for (const sec of ['onPress', 'onRelease', 'update']) (d[sec] || []).forEach((f, i) => c[sec].push({ set: f.set, fn: comp(`${sec}.${i}`, f.expr) }));
      (d.outcomes || []).forEach((o, i) => c.outcomes.push({ id: o.id, fn: comp(`outcomes.${i}`, o.when) }));
      c.auto = d.auto && (d.auto.left || d.auto.right) ? [comp('auto.left', d.auto.left || 'false'), comp('auto.right', d.auto.right || 'false')] : null;
      const as = d.assist; c.assist = as?.while ? { on: comp('assist.while', as.while), lanes: [comp('assist.left', as.left || d.auto?.left || 'false'), comp('assist.right', as.right || d.auto?.right || 'false')] } : null;
      this.compiled.set(d.id, c);
    }
  }

  reset() { this.helping = new Map(); this.state = new Map(); this.active = new Map(); this.outcomes = {}; this.grammar.reset(); }

  _env(id, extra) {
    const d = this.defs.get(id), s = this.state.get(id);
    const g = this.grammar, off = d.input && !this.controls(id, extra.t);   // not yet the player's: the buttons read as untouched
    const fns = off ? { ...this.extraFns, altRate: () => 0, rate: () => 0, alternation: () => 0, held: () => false, heldFor: () => 0, chord: () => false, idle: () => 1e9, holdAndTap: () => 0 } : {
      ...this.extraFns,
      altRate: (w = 1) => g.alternateRate(extra.t, w), rate: (w = 1) => g.rate(extra.t, w), alternation: (w = 1.5) => g.alternation(extra.t, w),
      held: (l) => g.isHeld(l), heldFor: (l) => g.heldFor(l, extra.t), chord: () => g.chord(), idle: () => g.idleFor(extra.t),
      holdAndTap: (w = 1) => g.holdAndTap(extra.t, w),
    };
    return {
      get: (name) => {
        if (name in extra) return extra[name];
        if (name === 'assist') return this.helping.has(id);
        if (s && name in s) return s[name];
        if (d.params && name in d.params) return d.params[name];
        return this.scope(name);
      },
      fn: (n) => fns[n],
    };
  }

  start(id, t) {
    const d = this.defs.get(id), c = this.compiled.get(id);
    if (!d) throw new Error(`Unknown sheet "${id}"`);
    if (d.input) {   // fresh input history, but a button still held from the previous section stays held (from now)
      const held = this.grammar.downAt.map((v) => v !== null); this.grammar.reset();
      held.forEach((h, l) => { if (h) this.grammar.downAt[l] = t; });
    }
    const s = {}; this.state.set(id, s);
    const env = this._env(id, { t, dt: 0, since: 0 });
    for (const [k, fn] of Object.entries(c.vars)) s[k] = fn(env);
    this.active.set(id, t);
    delete this.outcomes[id]; this.helping.delete(id);
    if (c.assist && !this.noAssist && !this.grammar.isHeld(0) && !this.grammar.isHeld(1)) this.helping.set(id, [false, false]);   // already holding: already playing
  }

  _run(id, list, extra) {
    const s = this.state.get(id), env = this._env(id, extra);
    for (const f of list) s[f.set] = f.fn(env);
  }

  /** The assisted start: the sheet's own presses, until its formula says so or the player presses. */
  _assist(id, t0, t, dt) {
    const held = this.helping.get(id); if (!held || !this.controls(id, t)) return;
    const c = this.compiled.get(id), env = this._env(id, { t, dt, since: t - t0 });
    if (!c.assist || !c.assist.on(env)) { this._endAssist(id, t); return; }
    c.assist.lanes.forEach((fn, l) => {
      const on = !!fn(env); if (on === held[l]) return; held[l] = on;
      if (on) this._press(l, t); else this._release(l, t); this.onAssist?.(l, on);
    });
  }
  _endAssist(id, t) {   // its last releases still count as its own
    const held = this.helping.get(id); if (!held) return;
    held.forEach((on, l) => { if (on) { this._release(l, t); this.onAssist?.(l, false); } }); this.helping.delete(id);
  }

  press(lane, t) { for (const id of [...this.helping.keys()]) if (this.controls(id, t)) this._endAssist(id, t); this._press(lane, t); }
  release(lane, t) { for (const h of this.helping.values()) if (h[lane]) return; this._release(lane, t); }
  _press(lane, t) {
    this.grammar.press(lane, t);   // always tracked, so a sheet that starts while it is held sees it
    for (const [id, t0] of this.active) if (this.controls(id, t)) this._run(id, this.compiled.get(id).onPress, { t, dt: 0, since: t - t0, lane });
  }
  _release(lane, t) {
    this.grammar.release(lane, t);
    for (const [id, t0] of this.active) if (this.controls(id, t)) this._run(id, this.compiled.get(id).onRelease, { t, dt: 0, since: t - t0, lane });
  }

  update(t, dt) {
    if (this.helping.size) for (const [id, t0] of this.active) this._assist(id, t0, t, dt);
    for (const [id, t0] of this.active) this._run(id, this.compiled.get(id).update, { t, dt, since: t - t0 });
  }

  /** End a sheet: evaluate its outcomes (first true wins, else default). */
  end(id, t) {
    if (!this.active.has(id)) return null;
    const d = this.defs.get(id), c = this.compiled.get(id), t0 = this.active.get(id);
    const env = this._env(id, { t, dt: 0, since: t - t0 });
    this._endAssist(id, t); let outcome = d.default ?? null;
    for (const o of c.outcomes) if (o.fn(env)) { outcome = o.id; break; }
    this.active.delete(id);
    this.outcomes[id] = outcome;
    return outcome;
  }

  /** Visualizer: which buttons the ghost player holds now (from the active sheets' "auto" formulas). */
  autoLanes(t) {
    const out = [false, false];
    for (const [id, t0] of this.active) {
      const c = this.compiled.get(id); if (!c.auto || !this.controls(id, t)) continue;
      const env = this._env(id, { t, dt: 0, since: t - t0 });
      c.auto.forEach((fn, l) => { try { if (fn(env)) out[l] = true; } catch (e) { /* formula error already listed */ } });
    }
    return out;
  }

  isActive(id) { return this.active.has(id); }
  /** Whether the player steers this sheet at time t (an input sheet, between its controlFrom and controlTo, outside its watch parts). */
  controls(id, t) { const d = this.defs.get(id); return !!d?.input && !(t < d.controlFrom) && !(t >= d.controlTo) && !(d.watch && watching(d.watch, t)); }
  /** Whether the player has control now (some active sheet takes input). */
  playable(t) { for (const id of this.active.keys()) if (this.controls(id, t)) return true; return false; }
  value(id, name) { const s = this.state.get(id); return s && name in s ? s[name] : this.defs.get(id)?.params?.[name]; }   // vars, else params
  values(id) { return { ...(this.defs.get(id)?.params || {}), ...(this.state.get(id) || {}) }; }
}

/**
 * Bindings: piece property ← formula, every frame.
 *   { "target": "sky.dawn", "expr": "...", "smooth": 0.9 }    smooth = follow speed (1/s); omit for instant
 */
export class Bindings {
  constructor() { this.list = []; this.errors = new Map(); this.cur = []; }   // cur: each binding's value now
  setDefs(defs = []) {
    this.errors.clear();
    this.list = defs.map((b, i) => {
      try { const c = compile(b.expr); return { ...b, fn: c.fn, names: c.names, i }; } catch (e) { this.errors.set(i, e.message); return null; }
    }).filter(Boolean);
    this.cur = [];
  }
  reset() { this.cur = []; }
  /** The bindings that decide what is seen, and what those and the sheets read (names: what the sheets' formulas mention): enough to run through the song in a hurry. */
  essential(names) {
    const need = new Set(names), pick = new Set();
    for (let more = true; more;) { more = false;
      for (const b of this.list) { if (pick.has(b)) continue; const [id, k] = b.target.split('.');
        if (k !== 'visible' && !need.has(b.target) && !need.has(`${id}.distance`) && !need.has(`${id}.velocity`)) continue;
        pick.add(b); more = true; b.names.forEach((n) => need.add(n)); } }
    return { list: this.list.filter((b) => pick.has(b)), movers: new Set([...need].filter((n) => /\.(distance|velocity)$/.test(n)).map((n) => n.split('.')[0])) };
  }
  /** @param env  {get, fn}   @param set (target, value)   @param list  only these (see essential) */
  evaluate(env, dt, set, list = this.list) {
    for (const b of list) {
      if (b.enabled === false) continue;
      let v;
      try { v = b.fn(env); } catch (e) { this.errors.set(b.i, e.message); continue; }
      if (v === undefined || v === null || (typeof v === 'number' && !Number.isFinite(v))) continue;   // e.g. a sheet var read before its sheet starts: keep the resting / last value
      if (b.smooth && typeof v === 'number') {
        const c = this.cur[b.i] ?? v;
        v = c + (v - c) * Math.min(1, dt * b.smooth);
      }
      this.cur[b.i] = v;
      set(b.target, v);
    }
  }
  value(i) { return this.cur[i]; }
}

/**
 * Rules: when a condition becomes true, do something once.
 *   { "when": "outcome.escape == \"secret\"", "unlock": "mortar", "toast": "Secreto · Mortero" }
 */
export class Rules {
  constructor() { this.list = []; this.errors = new Map(); this.fired = new Set(); }
  setDefs(defs = []) {
    this.errors.clear();
    this.list = defs.map((r, i) => { try { return { ...r, fn: compile(r.when).fn, i }; } catch (e) { this.errors.set(i, e.message); return null; } }).filter(Boolean);
    this.fired.clear();
  }
  reset() { this.fired.clear(); }
  evaluate(env, act) {
    for (const r of this.list) {
      if (this.fired.has(r.i)) continue;
      let ok = false; try { ok = !!r.fn(env); } catch (e) { this.errors.set(r.i, e.message); }
      if (ok) { this.fired.add(r.i); act(r); }
    }
  }
}
