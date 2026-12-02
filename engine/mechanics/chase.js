// Mechanic: CHASE — flee by alternating the two inputs ("Escape" in Tentación).
//
// Tangibilization (TFG): alternating, fast keystrokes = anxiety and struggle.
// The faster and cleaner the alternation, the faster the runner (and her animation) moves.
// Same-side double presses make her stumble. There is no "game over": being caught is an
// outcome the piece continues with, and being caught on purpose (no input in the first
// seconds) is a secret.
//
// outputs (read by the scene every frame):
//   runnerSpeed, chaserSpeed (m/s) · gap (m) · progress 0..1 (gap / maxGap)
//   effort 0..1 (how hard the player is pushing) · animRate (runner run-cycle speed factor)
//   caught (bool) · stumble 0..1 (decaying flash on same-side presses)

export function chase({ grammar, params = {} }) {
  const P = {
    targetRate: 6,        // alternating presses/s for full speed
    runnerMax: 7.2,       // m/s at full effort
    chaserSpeed: 5.4,     // m/s, constant pressure
    runnerIdle: 4.1,      // m/s she keeps by inertia at first (she was already fleeing)
    startGap: 2.6,        // m between them when control starts
    maxGap: 10,
    catchDistance: 0.55,
    secretWindow: 3,      // s: caught this early with zero presses → secret
    inertiaFade: 1.2,     // s for the initial inertia to fade without input
    ...params,
  };
  const out = { runnerSpeed: P.runnerIdle, chaserSpeed: P.chaserSpeed, gap: P.startGap, progress: P.startGap / P.maxGap,
    effort: 0, animRate: P.runnerIdle / P.runnerMax, caught: false, stumble: 0 };
  let t0 = 0, presses = 0, caughtAt = null, lastLane = -1;

  return {
    outputs: out,
    enter(t) { t0 = t; },
    press(lane) {
      presses++;
      if (lane === lastLane) out.stumble = 1;   // same side twice: lose rhythm
      lastLane = lane;
    },
    update(t, dt) {
      if (out.caught) { out.runnerSpeed = Math.max(0, out.runnerSpeed - 12 * dt); out.chaserSpeed = out.runnerSpeed; out.effort *= 0.9; return; }
      const since = t - t0;
      const rate = grammar.alternateRate(t, 0.8);
      const clean = grammar.alternation(t, 1.2);
      const effort = Math.min(1.15, rate / P.targetRate) * (0.4 + 0.6 * clean);
      out.effort += (Math.min(1, effort) - out.effort) * Math.min(1, dt * 6);
      // Initial inertia fades if the player does nothing.
      const inertia = presses === 0 ? Math.max(0, 1 - since / P.inertiaFade) : 0;
      let target = Math.max(P.runnerIdle * inertia, P.runnerMax * effort);
      target *= 1 - out.stumble * 0.5;
      out.runnerSpeed += (target - out.runnerSpeed) * Math.min(1, dt * 4);
      out.stumble = Math.max(0, out.stumble - dt * 2.5);
      out.gap = Math.min(P.maxGap, out.gap + (out.runnerSpeed - out.chaserSpeed) * dt);
      out.progress = Math.max(0, out.gap) / P.maxGap;
      out.animRate = Math.max(0.15, out.runnerSpeed / P.runnerMax);
      if (out.gap <= P.catchDistance) { out.caught = true; out.gap = P.catchDistance; caughtAt = since; }
    },
    exit() {
      if (!out.caught) return 'escaped';
      return presses === 0 && caughtAt <= P.secretWindow ? 'secret' : 'caught';
    },
  };
}
