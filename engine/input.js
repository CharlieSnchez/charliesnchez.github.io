// Beast Runtime — Input
// Maps keyboard, touch/mouse (screen zones) and gamepads to abstract "lanes" (actions).
// Every press/release carries a performance.now()-domain timestamp so the clock can judge it
// precisely, independent of frame rate. Releases matter for holds, chords and "breathing" inputs.

const DEFAULT_LANES = [
  { keys: ['KeyF', 'KeyD', 'KeyA', 'ArrowLeft', 'Numpad4', 'KeyZ'], pads: [4, 14, 2, 6] },   // LB, d-left, X, LT
  { keys: ['KeyJ', 'KeyK', 'KeyL', 'ArrowRight', 'Numpad6', 'KeyM'], pads: [5, 15, 1, 7] },  // RB, d-right, B, RT
];

/** Two-button scheme of the original Tentación ludoclip: A / D, ← / → (also numpad 4 / 6), or the left / right half of the screen. */
export const AD_LANES = [
  { keys: ['KeyA', 'ArrowLeft', 'Numpad4', 'KeyF'], pads: [4, 14, 2, 6] },
  { keys: ['KeyD', 'ArrowRight', 'Numpad6', 'KeyJ'], pads: [5, 15, 1, 7] },
];

/**
 * @param {object} o
 * @param {HTMLElement} o.surface    element whose area is split into zones for touch/mouse
 * @param {(lane:number, ts:number, source:string)=>void} o.onPress
 * @param {(lane:number, ts:number, source:string)=>void} [o.onRelease]
 * @param {Array<{keys:string[], pads:number[]}>} [o.lanes]
 * @param {(e:KeyboardEvent)=>void} [o.onOtherKey]  keys not bound to lanes (pause, start…)
 * @returns {{ poll():void, dispose():void, lanes:number, held(lane:number):boolean }}
 */
export function bindLanes({ surface, onPress, onRelease, lanes = DEFAULT_LANES, onOtherKey }) {
  const keyMap = new Map();
  lanes.forEach((l, i) => l.keys.forEach((k) => keyMap.set(k, i)));
  // A lane is "held" while any of its sources (keys, pointers, pad buttons) is down.
  const holders = lanes.map(() => new Set());
  const down = (lane, id, ts, src) => {
    const was = holders[lane].size > 0;
    holders[lane].add(id);
    if (!was) onPress(lane, ts, src);
  };
  const up = (lane, id, ts, src) => {
    if (!holders[lane].delete(id)) return;
    if (holders[lane].size === 0) onRelease?.(lane, ts, src);
  };

  const onKeyDown = (e) => {
    const lane = keyMap.get(e.code);
    if (lane === undefined) { if (!e.repeat) onOtherKey?.(e); return; }
    e.preventDefault();
    if (!e.repeat) down(lane, 'k:' + e.code, e.timeStamp, 'keyboard');
  };
  const onKeyUp = (e) => {
    const lane = keyMap.get(e.code);
    if (lane !== undefined) up(lane, 'k:' + e.code, e.timeStamp, 'keyboard');
  };
  const pointerLane = new Map();
  const onPointerDown = (e) => {
    e.preventDefault();
    const r = surface.getBoundingClientRect();
    const lane = Math.min(lanes.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * lanes.length)));
    pointerLane.set(e.pointerId, lane);
    try { surface.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ }
    down(lane, 'p:' + e.pointerId, e.timeStamp, e.pointerType || 'pointer');
  };
  const onPointerUp = (e) => {
    const lane = pointerLane.get(e.pointerId);
    if (lane === undefined) return;
    pointerLane.delete(e.pointerId);
    up(lane, 'p:' + e.pointerId, e.timeStamp, e.pointerType || 'pointer');
  };
  // Losing focus must not leave lanes stuck "held".
  const onBlur = () => holders.forEach((h, lane) => { if (h.size) { h.clear(); onRelease?.(lane, performance.now(), 'blur'); } });

  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', onKeyUp);
  addEventListener('blur', onBlur);
  surface.addEventListener('pointerdown', onPointerDown);
  surface.addEventListener('pointerup', onPointerUp);
  surface.addEventListener('pointercancel', onPointerUp);

  // Gamepads have no events for buttons: poll once per frame, detect edges.
  const prev = new Map();
  function poll() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (!gp) continue;
      const was = prev.get(gp.index) || [];
      const now = gp.buttons.map((b) => b.pressed || b.value > 0.5);
      const ts = gp.timestamp || performance.now();
      lanes.forEach((l, lane) => l.pads.forEach((bi) => {
        if (now[bi] && !was[bi]) down(lane, `g:${gp.index}:${bi}`, ts, 'gamepad');
        else if (!now[bi] && was[bi]) up(lane, `g:${gp.index}:${bi}`, ts, 'gamepad');
      }));
      prev.set(gp.index, now);
    }
  }

  return {
    poll,
    lanes: lanes.length,
    held: (lane) => holders[lane].size > 0,
    dispose() {
      removeEventListener('keydown', onKeyDown); removeEventListener('keyup', onKeyUp); removeEventListener('blur', onBlur);
      surface.removeEventListener('pointerdown', onPointerDown); surface.removeEventListener('pointerup', onPointerUp);
      surface.removeEventListener('pointercancel', onPointerUp);
    },
  };
}
