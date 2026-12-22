// Ludo — Song (a real audio file as the master clock)
//
// Ludoclips are built on licensed songs, not synthesized ones. The song file is decoded once
// and played with sample accuracy; the AudioClock is aligned so "song time" = position in the
// song, even when starting mid-song (a slice, a retry, a Studio jump).

/** Try each URL in order; resolve the first that decodes, or null. */
export async function loadSong(ctx, urls) {
  for (const url of [].concat(urls)) {
    try {
      const r = await fetch(url, { cache: 'force-cache' });
      if (!r.ok) continue;
      return await ctx.decodeAudioData(await r.arrayBuffer());
    } catch (e) { /* try next */ }
  }
  return null;
}

export class SongPlayer {
  /**
   * @param {BaseAudioContext} ctx
   * @param {AudioBuffer} buffer
   * @param {{startsAt?:number}} [o]  song time of the first sample (a placeholder may cover only part of the song)
   */
  constructor(ctx, buffer, { startsAt = 0 } = {}) {
    this.ctx = ctx; this.buffer = buffer; this.startsAt = startsAt;
    this.out = ctx.createGain(); this.dip = ctx.createGain(); this.out.connect(this.dip).connect(ctx.destination);
    this.src = null;
  }

  get end() { return this.startsAt + this.buffer.duration; }

  /** Start playing from song time `from`, `lead` seconds from now, and align the clock to it. */
  play(clock, from, lead = 0.25) {
    this.stop();
    const when = this.ctx.currentTime + lead;
    const s = this.ctx.createBufferSource();
    s.buffer = this.buffer; s.connect(this.out);
    s.start(when, Math.max(0, from - this.startsAt));
    this.src = s;
    clock.startAt = when - from;   // song time 0 would have been at this ctx time
    clock.last = from - lead;
    clock.running = true;
  }

  stop() { if (this.src) { try { this.src.stop(); } catch (e) { /* already stopped */ } this.src.disconnect(); this.src = null; } }
  set volume(v) { this.out.gain.value = v; }
  /** Make room for another sound at ctx time `at`: the song dips by k (0..1) and comes back over `time` seconds. */
  duck(k, at, time = 0.6) {
    const g = this.dip.gain, t0 = Math.max(this.ctx.currentTime, at - 0.02);
    g.cancelScheduledValues(t0); g.setTargetAtTime(1 - k, t0, 0.008); g.setTargetAtTime(1, t0 + 0.08, time / 3);
  }
}
