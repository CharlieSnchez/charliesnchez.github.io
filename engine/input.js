// Beast Runtime — Input
// Maps keyboard, touch/mouse (screen zones) and gamepads to abstract "lanes" (actions).
// Every press carries a performance.now()-domain timestamp so the clock can judge it precisely,
// independent of frame rate.

const DEFAULT_LANES = [
  { keys: ['KeyF', 'KeyD', 'KeyA', 'ArrowLeft', 'KeyZ'], pads: [4, 14, 2, 6] },   // LB, d-left, X, LT
  { keys: ['KeyJ', 'KeyK', 'KeyL', 'ArrowRight', 'KeyM'], pads: [5, 15, 1, 7] },  // RB, d-right, B, RT
];

/**
 * @param {object} o
 * @param {HTMLElement} o.surface    element whose area is split into zones for touch/mouse
 * @param {(lane:number, ts:number, source:string)=>void} o.onPress
 * @param {Array<{keys:string[], pads:number[]}>} [o.lanes]
 * @param {(e:KeyboardEvent)=>void} [o.onOtherKey]  keys not bound to lanes (pause, start…)
 * @returns {{ poll():void, dispose():void, lanes:number }}
 */
export function bindLanes({ surface, onPress, lanes = DEFAULT_LANES, onOtherKey }) {
  const keyMap = new Map();
  lanes.forEach((l, i) => l.keys.forEach((k) => keyMap.set(k, i)));

  const onKey = (e) => {
    if (e.repeat) return;
    const lane = keyMap.get(e.code);
    if (lane !== undefined) { e.preventDefault(); onPress(lane, e.timeStamp, 'keyboard'); }
    else onOtherKey?.(e);
  };
  const onPointer = (e) => {
    e.preventDefault();
    const r = surface.getBoundingClientRect();
    const lane = Math.min(lanes.length - 1, Math.floor(((e.clientX - r.left) / r.width) * lanes.length));
    onPress(lane, e.timeStamp, e.pointerType || 'pointer');
  };
  addEventListener('keydown', onKey);
  surface.addEventListener('pointerdown', onPointer);

  // Gamepads have no events for buttons: poll once per frame, detect rising edges.
  const prev = new Map();
  function poll() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (!gp) continue;
      const was = prev.get(gp.index) || [];
      const now = gp.buttons.map((b) => b.pressed || b.value > 0.5);
      lanes.forEach((l, lane) => {
        if (l.pads.some((bi) => now[bi] && !was[bi])) onPress(lane, gp.timestamp || performance.now(), 'gamepad');
      });
      prev.set(gp.index, now);
    }
  }

  return {
    poll,
    lanes: lanes.length,
    dispose() { removeEventListener('keydown', onKey); surface.removeEventListener('pointerdown', onPointer); },
  };
}
