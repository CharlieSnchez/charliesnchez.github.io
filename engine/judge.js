// Beast Runtime — Judge
// Hit/miss judgement for a rhythm chart, scoring, combo and latency calibration.

export const DEFAULT_WINDOWS = { PERFECT: 0.05, GREAT: 0.1, GOOD: 0.15 };
const POINTS = { PERFECT: 300, GREAT: 200, GOOD: 100 };
const WEIGHT = { PERFECT: 1, GREAT: 0.7, GOOD: 0.4 };

export class Judge {
  /** @param {{t:number, lane:number}[]} chart  sorted by time */
  constructor(chart, windows = DEFAULT_WINDOWS) {
    this.windows = windows;
    this.reset(chart);
  }

  reset(chart = this.notes) {
    this.notes = chart.map((n) => ({ ...n, judged: false, hitT: -1, grade: null }));
    this.first = 0;            // index of the first note that may still matter
    this.score = 0; this.combo = 0; this.maxCombo = 0; this.points = 0;
    this.errors = [];          // signed timing errors (s) of hits — for calibration
  }

  /** A press on `lane` at song time `t`. Returns {note, grade, error} or null (ghost tap, no penalty). */
  press(lane, t) {
    const { GOOD } = this.windows;
    let best = null, bd = Infinity;
    for (let i = this.first; i < this.notes.length; i++) {
      const n = this.notes[i];
      if (n.t - t > GOOD) break;
      if (n.judged || n.lane !== lane) continue;
      const d = Math.abs(n.t - t);
      if (d < bd) { bd = d; best = n; }
    }
    if (!best || bd > GOOD) return null;
    const grade = bd <= this.windows.PERFECT ? 'PERFECT' : bd <= this.windows.GREAT ? 'GREAT' : 'GOOD';
    best.judged = true; best.hitT = t; best.grade = grade;
    const error = t - best.t;
    this.errors.push(error);
    this.combo++; this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.score += POINTS[grade] * (1 + Math.min(3, Math.floor(this.combo / 10)));
    this.points += WEIGHT[grade];
    return { note: best, grade, error };
  }

  /** Advance to song time `t`: returns notes that just became misses. */
  update(t, keepHitFor = 0.2, keepMissFor = 0.6) {
    const missed = [];
    for (let i = this.first; i < this.notes.length; i++) {
      const n = this.notes[i];
      if (n.t > t) break;
      if (!n.judged && t - n.t > this.windows.GOOD) { n.judged = true; n.grade = 'MISS'; this.combo = 0; missed.push(n); }
    }
    while (this.first < this.notes.length) {
      const n = this.notes[this.first];
      const done = n.judged && (n.hitT >= 0 ? t - n.hitT > keepHitFor : t - n.t > keepMissFor);
      if (!done) break;
      this.first++;
    }
    return missed;
  }

  get accuracy() { return this.notes.length ? this.points / this.notes.length : 0; }
  get rank() { const a = this.accuracy; return a >= 0.95 ? 'S' : a >= 0.85 ? 'A' : a >= 0.7 ? 'B' : a >= 0.5 ? 'C' : 'D'; }

  /** Median timing error in ms (positive = late). null if too few hits to be meaningful. */
  medianErrorMs(minHits = 10) {
    if (this.errors.length < minHits) return null;
    const s = [...this.errors].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)] * 1000;
  }
}
