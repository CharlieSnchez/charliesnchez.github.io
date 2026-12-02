// Beast Runtime — Two-button grammar
//
// The ludoclip speaks with two inputs, and *how* they are pressed carries meaning
// (Tentación: alternating = discord, simultaneous = attraction, steady joint presses = breathing,
// hold one + tap the other = control). This turns raw presses/releases (in song time) into
// the vocabulary mechanics are designed with.

export class TwoButtonGrammar {
  constructor({ chordWindow = 0.09, memory = 6 } = {}) {
    this.chordWindow = chordWindow;   // presses closer than this count as "together"
    this.memory = memory;             // seconds of history kept
    this.reset();
  }

  reset() {
    this.events = [];                 // { t, lane, kind: 'down' | 'up' }
    this.downAt = [null, null];       // time each lane went down (null = up)
  }

  press(lane, t) { this.events.push({ t, lane, kind: 'down' }); this.downAt[lane] = t; this._prune(t); }
  release(lane, t) { this.events.push({ t, lane, kind: 'up' }); this.downAt[lane] = null; this._prune(t); }
  _prune(t) { const cut = t - this.memory; while (this.events.length && this.events[0].t < cut) this.events.shift(); }

  /** Presses in (now - window, now]. */
  presses(now, window = 1) { return this.events.filter((e) => e.kind === 'down' && e.t > now - window && e.t <= now); }

  /** Presses per second over the window. */
  rate(now, window = 1) { return this.presses(now, window).length / window; }

  /** Alternating presses (lane differs from the previous press) per second — "mash L/R". */
  alternateRate(now, window = 1) {
    const all = this.events.filter((e) => e.kind === 'down' && e.t <= now);
    let n = 0;
    for (let i = 1; i < all.length; i++) if (all[i].t > now - window && all[i].lane !== all[i - 1].lane) n++;
    return n / window;
  }

  /** 0..1 share of consecutive presses that switched lane (1 = perfect alternation). */
  alternation(now, window = 1.5) {
    const p = this.presses(now, window);
    if (p.length < 2) return 1;
    let ok = 0; for (let i = 1; i < p.length; i++) if (p[i].lane !== p[i - 1].lane) ok++;
    return ok / (p.length - 1);
  }

  isHeld(lane) { return this.downAt[lane] !== null; }
  heldFor(lane, now) { return this.downAt[lane] === null ? 0 : now - this.downAt[lane]; }

  /** Both lanes down and pressed within the chord window of each other. */
  chord() {
    const [a, b] = this.downAt;
    return a !== null && b !== null && Math.abs(a - b) <= this.chordWindow;
  }

  /** One lane held while the other is being tapped: returns the held lane or -1. */
  holdAndTap(now, window = 1) {
    for (const h of [0, 1]) {
      if (!this.isHeld(h)) continue;
      const taps = this.presses(now, window).filter((e) => e.lane !== h && e.t > this.downAt[h]);
      if (taps.length) return h;
    }
    return -1;
  }

  lastPress(lane) {
    for (let i = this.events.length - 1; i >= 0; i--) { const e = this.events[i]; if (e.kind === 'down' && (lane === undefined || e.lane === lane)) return e.t; }
    return null;
  }

  /** Seconds since the last press (Infinity if none in memory). */
  idleFor(now) { const t = this.lastPress(); return t === null ? Infinity : now - t; }
}
