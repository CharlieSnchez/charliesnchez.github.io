// Beast Runtime — Mechanics
//
// A ludoclip chains mechanics whose rules change with the song (Tentación has seven). Each one
// is a small module with a lifecycle, started and ended by cues on the timeline:
//
//   factory(ctx) -> { enter(t), press(lane,t), release(lane,t), update(t,dt), exit(t) -> outcome, outputs }
//
// ctx = { grammar, world, params }. `outputs` is a plain object the scene reads every frame
// (speeds, progress, intensity…) — that's how input reshapes the presentation, not just a score.

import { TwoButtonGrammar } from './grammar.js';

export class MechanicManager {
  constructor({ world, onOutcome } = {}) {
    this.world = world; this.onOutcome = onOutcome;
    this.registry = new Map();
    this.active = null;
    this.grammar = new TwoButtonGrammar();
    this.last = {};          // last outputs per mechanic id (persist after it ends)
  }

  register(id, factory) { this.registry.set(id, factory); return this; }

  start(id, t, params = {}) {
    if (this.active) this.end(t);
    const factory = this.registry.get(id);
    if (!factory) throw new Error(`Unknown mechanic "${id}"`);
    this.grammar.reset();
    const m = factory({ grammar: this.grammar, world: this.world, params });
    this.active = { id, m, t0: t };
    m.enter?.(t);
    return m;
  }

  press(lane, t) { this.grammar.press(lane, t); this.active?.m.press?.(lane, t); }
  release(lane, t) { this.grammar.release(lane, t); this.active?.m.release?.(lane, t); }

  update(t, dt) {
    if (!this.active) return;
    this.active.m.update?.(t, dt);
    this.last[this.active.id] = this.active.m.outputs;
  }

  end(t) {
    if (!this.active) return null;
    const { id, m } = this.active;
    const outcome = m.exit?.(t) ?? null;
    this.last[id] = m.outputs;
    this.active = null;
    this.onOutcome?.(id, outcome, m.outputs);
    return outcome;
  }

  /** Outputs of the active mechanic, or the last ones of `id`. */
  outputs(id) { return this.active?.id === id ? this.active.m.outputs : this.last[id]; }
  isActive(id) { return this.active?.id === id; }
  reset() { this.active = null; this.last = {}; this.grammar.reset(); }
}
