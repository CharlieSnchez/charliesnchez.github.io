// Ludo — Facial muscles: expressions take time. A mouth or a brow never jumps to a pose: it eases there, opens faster than
// it closes, and overshoots nothing. Shared by avatars (VRM expressions) and modelled heads (blend shapes).

const RATE = { blink: [0.012, 0.03], open: [0.055, 0.10], brows: [0.09, 0.16], angry: [0.09, 0.16], wide: [0.05, 0.12] }, REST = [0.07, 0.13];   // seconds: [tightening, relaxing]

/** A face at rest; ease(name, target, dt) → where that muscle is now. A jump in time (a seek, a rewind, a hidden stretch) lands on the pose at once. */
export function muscles() {
  const now = new Map();
  return { ease(name, target, dt) {
    const a = now.get(name); if (a === undefined || !(dt > 0) || dt > 0.25) { if (dt !== 0 || a === undefined) now.set(name, target); return now.get(name); }
    const [up, down] = RATE[name] || REST, v = a + (target - a) * (1 - Math.exp(-dt / (Math.abs(target) > Math.abs(a) ? up : down))); now.set(name, v); return v;
  }, put(name, v) { now.set(name, v); return v; }, last: (name) => now.get(name), reset() { now.clear(); } };
}

/** What a modelled face does for an avatar's expression props (× jaw: how far its mouth opens at most). */
export function mimic(q, jaw = 1) {
  const c = (v) => Math.max(0, Math.min(1, v || 0)), shout = c(q.shout), open = Math.max(c(q.aa), shout, 0.6 * c(q.oh), 0.4 * c(q.ou), 0.25 * c(q.surprised)) * jaw;
  return { open, smile: Math.max(c(q.happy), 0.35 * c(q.relaxed)), grit: Math.max(c(q.ee), 0.7 * c(q.ih), 0.55 * c(q.angry), 0.4 * shout), angry: Math.max(c(q.angry), 0.8 * shout),
    brows: Math.max(c(q.surprised), 0.7 * c(q.sad)), wide: Math.max(c(q.surprised), 0.5 * shout), blink: c(q.blink) };
}
