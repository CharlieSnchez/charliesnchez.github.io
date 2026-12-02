// Beast Runtime — Cue track (the "Global Sequencer" events of the original Unreal ludoclip)
//
// experiences/<slug>/cues.json:  [ { "t": 82, "type": "shot", "shot": "pullout" },
//                                  { "t": 74.5, "type": "mechanic.start", "id": "escape" }, … ]
// t is song time in seconds. Cues fire once when the song crosses them. seek() rebuilds the
// world deterministically by resetting and replaying every cue up to the new time
// (the original's "jump to any frame emulating all events prior to it").

export async function loadCues(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`cues: HTTP ${r.status} for ${url}`);
  return normalize(await r.json());
}

export const normalize = (cues) => [...cues].sort((a, b) => a.t - b.t);

export class CueTrack {
  /**
   * @param {object[]} cues
   * @param {(cue:object, info:{replay:boolean, late:number})=>void} handler
   */
  constructor(cues, handler) {
    this.cues = normalize(cues);
    this.handler = handler;
    this.i = 0;
  }

  /** Fire every cue with t <= now that hasn't fired yet. */
  update(now) {
    while (this.i < this.cues.length && this.cues[this.i].t <= now) {
      const c = this.cues[this.i++];
      this.handler(c, { replay: false, late: now - c.t });
    }
  }

  /** Jump: reset the world (callback), then replay every cue up to `t` silently. */
  seek(t, reset) {
    reset?.();
    this.i = 0;
    while (this.i < this.cues.length && this.cues[this.i].t <= t) this.handler(this.cues[this.i++], { replay: true, late: t - this.cues[this.i - 1].t });
  }

  /** Latest cue of a type at or before `t` (e.g. the active shot). */
  last(type, t) {
    let found = null;
    for (const c of this.cues) { if (c.t > t) break; if (c.type === type) found = c; }
    return found;
  }

  setCues(cues) { this.cues = normalize(cues); this.i = 0; }
}
