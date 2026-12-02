// Beast Runtime — Offline audio
// Renders a procedurally scheduled soundtrack to an AudioBuffer (faster than real time).
// Used by Studio mode (the sequencer needs a buffer to scrub) and to export a WAV for
// trailers / social clips.

/**
 * Render a song whose events are scheduled procedurally.
 *
 * Events are scheduled in small windows (like the live lookahead scheduler) using
 * OfflineAudioContext.suspend(): creating every node up front makes the engine process
 * thousands of idle nodes per audio block, which turns an 80 s song into minutes of rendering.
 *
 * @param {number} seconds
 * @param {object} o
 * @param {(ctx: OfflineAudioContext) => any} o.setup              build the graph once, return your state
 * @param {(state:any, from:number, to:number) => void} o.schedule schedule events with from <= t < to
 * @param {number} [o.chunk]  window size in seconds
 */
export async function renderOffline(seconds, { setup, schedule, chunk = 1, sampleRate = 44100 }) {
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * sampleRate), sampleRate);
  const state = await setup(ctx);
  const lead = 0.5; // schedule each window this far ahead of the suspend point
  schedule(state, 0, chunk + lead);
  for (let t = chunk; t + lead < seconds; t += chunk) {
    const from = t + lead, to = t + chunk + lead;
    ctx.suspend(t).then(() => { schedule(state, from, to); ctx.resume(); });
  }
  return ctx.startRendering();
}

/** AudioBuffer → 16-bit PCM WAV Blob. */
export function toWav(buffer) {
  const ch = buffer.numberOfChannels, len = buffer.length, rate = buffer.sampleRate;
  const out = new DataView(new ArrayBuffer(44 + len * ch * 2));
  const str = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); out.setUint32(4, 36 + len * ch * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true); out.setUint32(24, rate, true);
  out.setUint32(28, rate * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); str(36, 'data');
  out.setUint32(40, len * ch * 2, true);
  const data = Array.from({ length: ch }, (_, c) => buffer.getChannelData(c));
  let o = 44;
  for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) {
    const v = Math.max(-1, Math.min(1, data[c][i]));
    out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2;
  }
  return new Blob([out], { type: 'audio/wav' });
}
