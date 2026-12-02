// Beast Runtime — Chart (beatmap) data
//
// experiences/<slug>/chart.json
//   { "version": 1, "bpm": 104, "offset": 0, "lanes": 2,
//     "notes": [ { "b": 16, "lane": 0 }, { "b": 17, "lane": 1 }, … ] }
//
// Notes are stored in BEATS (b), not seconds: the chart survives tempo tweaks and
// snapping stays exact. offset = seconds from the start of the audio to beat 0.

export const beatsToTime = (b, bpm, offset = 0) => offset + (b * 60) / bpm;
export const timeToBeats = (t, bpm, offset = 0) => ((t - offset) * bpm) / 60;

const byTime = (a, b) => a.t - b.t || a.lane - b.lane;

/** Load chart.json → [{t, lane}] sorted by time, or null if missing/invalid. */
export async function loadChart(url, fallbackBpm) {
  try {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) return null;
    const c = await r.json();
    const bpm = c.bpm || fallbackBpm, offset = c.offset || 0;
    return c.notes.map((n) => ({ t: beatsToTime(n.b, bpm, offset), lane: n.lane })).sort(byTime);
  } catch (e) { return null; }
}

/** [{t, lane}] → chart.json object (beats rounded to 1/1000). */
export function serializeChart(notes, { bpm, offset = 0, lanes = 2 }) {
  return {
    version: 1, bpm, offset, lanes,
    notes: [...notes].sort(byTime).map((n) => ({ b: Math.round(timeToBeats(n.t, bpm, offset) * 1000) / 1000, lane: n.lane })),
  };
}

export const sortNotes = (notes) => notes.sort(byTime);
