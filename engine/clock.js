// Beast Runtime — AudioClock
// The audio hardware is the master clock. Everything (notes, camera, timeline, lyrics)
// is a pure function of "song time as heard", never of frame count or video.currentTime.

export class AudioClock {
  /** @param {AudioContext} ctx */
  constructor(ctx) {
    this.ctx = ctx;
    this.startAt = 0;      // ctx time at which song time = 0
    this.offsetMs = 0;     // user input-latency calibration (positive = taps registered earlier)
    this.last = 0;         // last value returned by now() (monotonic for rendering)
    this.running = false;
  }

  /** Start the song `leadIn` seconds from now. */
  begin(leadIn = 0.5) {
    this.startAt = this.ctx.currentTime + leadIn;
    this.last = -leadIn;
    this.running = true;
  }

  /** Context time at which a given song time plays (for scheduling audio). */
  toContext(songT) { return this.startAt + songT; }

  /**
   * Song time *as heard* at a performance.now()-domain timestamp (event.timeStamp, rAF time…).
   * Uses getOutputTimestamp() to compensate output latency; falls back to outputLatency/baseLatency.
   */
  at(perfNow = performance.now()) {
    const c = this.ctx;
    if (c.state !== 'running') return this.last;
    let ctxT;
    if (c.getOutputTimestamp) {
      const ts = c.getOutputTimestamp();
      if (ts && ts.performanceTime > 0 && isFinite(ts.contextTime)) {
        ctxT = ts.contextTime + (perfNow - ts.performanceTime) / 1000;
        if (Math.abs(ctxT - c.currentTime) > 0.5) ctxT = undefined;
      }
    }
    if (ctxT === undefined) ctxT = c.currentTime - (c.outputLatency || c.baseLatency || 0) - (performance.now() - perfNow) / 1000;
    return ctxT - this.startAt;
  }

  /** Monotonic song time for rendering this frame. */
  now(perfNow = performance.now()) {
    const t = Math.max(this.last, this.at(perfNow));
    this.last = t;
    return t;
  }

  /** Song time of an input event, with the user's calibration applied. */
  input(perfTs) { return this.at(perfTs) - this.offsetMs / 1000; }
}

/** Beat helpers for a fixed tempo. */
export function tempo(bpm, beatsPerBar = 4) {
  const BEAT = 60 / bpm;
  return {
    bpm, BEAT, STEP: BEAT / 4, BAR: BEAT * beatsPerBar,
    /** 0..1 phase inside the current beat */
    phase: (t) => (((t % BEAT) + BEAT) % BEAT) / BEAT,
    /** decaying 1→0 envelope on every beat */
    pulse: (t, sharpness = 6) => Math.exp(-((((t % BEAT) + BEAT) % BEAT) / BEAT) * sharpness),
    barOf: (t) => Math.floor(t / (BEAT * beatsPerBar)),
  };
}
