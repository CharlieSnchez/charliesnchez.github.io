// Ludo — Piece player
//
// Plays a ludoclip described entirely by data, so designers build pieces in the Studio
// without writing code:
//   piece.json     song, input scheme, scene (prefabs), shots, sheets (mechanics as formulas),
//                  bindings (formulas → scene/frame), rules, simulate presets, ui
//   cues.json      when things happen (shots, sheet start/end, events, end)
//   timeline.json  Theatre keyframes (camera override + free "keys" for bindings)
//
// URL modes: ?debug · ?sim=<preset id> (simulated input) · ?from=<song seconds> · ?studio

import * as THREE from 'three';
import { AudioClock } from './clock.js';
import { bindLanes, AD_LANES } from './input.js';
import { CueTrack } from './cues.js';
import { World } from './world.js';
import { SongPlayer, loadSong } from './song.js';
import { SheetRunner, Bindings, Rules, makeScope } from './sheets.js';
import { SceneKit, PREFABS } from './prefabs.js';
import { Assets } from './assets.js';
import { resolveShot, blendPose, easeInOut } from './shots.js';
import { PieceUI, tr, WORD_OUT } from './ui.js';
import { PerfMeter, resolveBudget } from './perf.js';
import { createDirector } from './director.js';
import { PostFX, TRANSITION_TYPES } from './post.js';
import { WorldBend } from './bend.js';
import { ToonShade } from './toon.js';
import { AudioFeatures } from './analysis.js';
import { Sounds } from './sounds.js';
import { compile } from './expr.js';

const LANES = { AD: AD_LANES, FJ: undefined };
// frame.* binding targets: aspect (0 = full screen), open (0..1: the aspect's black bars open to the whole screen), grain (× ui.grain, the grain over everything), fade, exposure, shake, zoom (fov multiplier), flash (white overlay)
//   warp: the picture flows like liquid (0 = off, 1 = strong; worlds melting into each other — needs post effects)
const FRAME_DEFAULTS = { aspect: 0, open: 0, grain: 1, fade: 0, exposure: 1.05, shake: 0, zoom: 1, flash: 0, roll: 0, warp: 0, fisheye: 0, bend: 0, twist: 0, coil: 0, coilUp: 0, coilLen: 120, bendStart: 12, double: 1, timeScale: 1 };   // double: × the shot's doubleMix · timeScale: slow motion for what entities animate on their own (fire, motes, dancers…)   // bend…bendStart: the world curls ahead (bend.js)   // fisheye: barrel lens 0..1   // roll: extra camera bank (radians), e.g. into a curve
// ui.* binding targets (see ui.js): intensity 0..1, quality -1..1, pulse 0..1, bar 0..1 (-1 hidden), …
const UI_DEFAULTS = { intensity: 0, quality: 1, pulse: 0, bar: -1, choice: -2, caption: '', barArt: 0, card: -1, prompt: -1, promptK: 0, balance: -9, iconX: -1, iconY: -1, iconRot: 0, iconScale: 1, captionAt: 0 };

async function fetchJSON(url, fallback) {
  try { const r = await fetch(url, { cache: 'no-cache' }); if (r.ok) return await r.json(); } catch (e) { /* missing */ }
  return fallback;
}

export async function createPlayer({ container = document.body, base = location.href, mode, params = new URLSearchParams(location.search), doc: givenDoc } = {}) {
  const STUDIO = mode ? mode === 'studio' : params.has('studio');
  const DEBUG = params.has('debug');
  // Visualizer: the piece plays itself (sheets' "auto" formulas), loops, and needs no click.
  // ?visualizer&muted = silent (Archive previews); otherwise a click turns the sound on.
  const VIS = !STUDIO && (mode === 'visualizer' || params.has('visualizer'));
  const MUTED = params.has('muted');
  // ?visualizer&hold (site previews): show the first frame, say so to the parent page, and only start moving when it
  // answers "play" — the poster (that same frame) turns into the live piece without a jump
  const HOLD = VIS && params.has('hold');
  const url = (f) => new URL(f, base).href;

  const boot = window.__ludoBoot;   // the page's loader (engine/boot.js): progress while loading, gone on the first frame
  const doc = givenDoc || await fetchJSON(url('piece.json'), null);
  if (!doc) throw new Error('piece.json not found next to this page');
  const cueList = await fetchJSON(url('cues.json'), []);
  const analysisData = await fetchJSON(url('analysis.json'), null);
  boot?.progress(0.1);
  const FROM = () => doc.song?.from ?? 0, TO = () => doc.song?.to ?? 60;

  /* ---------- rendering ---------- */
  const stage = document.createElement('div');
  stage.style.cssText = 'position:fixed;inset:0;touch-action:none';
  container.append(stage);
  // the scene is antialiased in post.js's own MSAA target; the canvas only receives the finished frame (?nofx: drawn straight, as before)
  const NOFX = params.has('nofx');
  const renderer = new THREE.WebGLRenderer({ antialias: NOFX, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
  stage.append(renderer.domElement);
  // Shot transitions (cue "transition": "dissolve" | "zoom" | "luma" | "whip" | "burn" | "warp" | "window", "fade": seconds): the last frame of the
  // outgoing shot is kept on this canvas and melts into the new one (zoom: it also grows, as if the
  // camera flew through it). Works between distant worlds, where a camera "blend" can't.
  const veil = document.createElement('canvas');
  veil.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;transform-origin:50% 50%';
  stage.append(veil);
  const veilG = veil.getContext('2d');
  let veilCue = null;   // the transition cue the veil currently holds a frame for
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1500);
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();
  const assets = new Assets(url);
  const kit = new SceneKit(scene, renderer, assets);
  const perf = new PerfMeter(renderer, resolveBudget(doc.budget));
  // ?nofx: draw without the scene's look (to compare / measure)
  const post = NOFX ? null : new PostFX(renderer, { bloom: resolveBudget(doc.budget).tier !== 'low' });
  const bender = new WorldBend(scene);
  const toon = new ToonShade(scene);   // cel shading (look.toon)
  if ((DEBUG && !params.has('takes')) || STUDIO) perf.mount(document.body, { bottom: STUDIO ? 200 : 8 });

  /* ---------- logic ---------- */
  const world = new World(doc.secretsKey || doc.slug || 'piece', doc.world || {});
  const frame = { ...FRAME_DEFAULTS, ...(doc.frame || {}) };
  const uiProps = { ...UI_DEFAULTS };
  const live = { t: FROM(), dt: 0, shot: null, events: {}, keys: {} };
  const playable = () => sheets.playable(live.t);   // the player has control (an input sheet runs, past its controlFrom)
  const audio = new AudioFeatures(analysisData, () => live.t);
  const audioFns = audio.fns();
  audioFns.ground = (id, x, z) => { const y = kit.entities.get(id)?.inst?.heightAt?.(x, z); return Number.isFinite(y) ? y : 0; };   // the height of a terrain at x / z, in any formula
  let sheets;
  const baseScope = (name) => makeScope({ sheets, world, extra: { t: () => live.t, dt: () => live.dt, shot: () => live.shot?.name ?? null, fromTitle: () => (live.fromTitle ? 1 : 0), interactive: () => (playable() ? 1 : 0), cabin: () => (shotInCabin(live.shot) ? 1 : 0), keys: live.keys, event: live.events } })(name);
  const scope = (name) => {
    const v = baseScope(name); if (v !== undefined) return v;
    const dot = name.indexOf('.'); if (dot < 0) return undefined;
    const e = kit.entities.get(name.slice(0, dot)), k = name.slice(dot + 1);
    if (!e) return undefined;
    if (k === 'distance') return e.inst?.dist; if (k === 'velocity') return e.inst?.vel;
    // a prop bound further down the list has not been set yet this frame: read last frame's value, not the resting one
    return e.fresh?.has(k) || !e.last || !(k in e.last) ? e.props[k] : e.last[k];
  };
  sheets = new SheetRunner({ world, scope, fns: audioFns });
  sheets.onAssist = (l, on) => { if (simulating) return; if (on) ui.flash(l, false); ui.hold(l, on); };   // the assisted start shows its presses
  const bindings = new Bindings(), rules = new Rules();
  const env = { get: scope, fn: (n) => audioFns[n] };
  const cues = new CueTrack(cueList, onCue);

  /** The chapter word on screen at song time t (chapters[].word: from when; it lands on the first kick, or beat, after that). */
  function chapterWord(t) {
    const hold = doc.ui?.wordHold ?? 0.8;
    for (const c of doc.chapters || []) {
      if (c.word == null || !(c.word >= 0) || t < c.word || t > c.word + 2 + hold) continue;
      const age = t - audio.hitAfter(c.word); if (age >= 0 && age < hold + WORD_OUT) return { text: c.call ?? c.title, color: c.wordColor, age, hold };
    }
    return null;
  }
  function applyAll() {
    kit.build(doc.scene?.entities || []);
    sheets.setDefs(doc.sheets || []); bindings.setDefs(doc.bindings || []); rules.setDefs(doc.rules || []);
    bender.setDefs(doc.bindings, doc.frame); sounds?.setDefs(doc.sounds);
    ui.configure(doc.ui || {}, { secretsHave: (id) => world.has(id), url });
    renderer.toneMappingExposure = frame.exposure;
  }

  /* ---------- UI ---------- */
  const ui = new PieceUI(document.body);
  if (VIS) ui.root.classList.add('preview');   // previews show the piece, never its game interface
  // ui.start.backdrop: the title screen over the piece itself, held live at song time BACKDROP.t (see ui.js)
  const BACKDROP = !STUDIO && !VIS && doc.ui?.start?.backdrop ? doc.ui.start.backdrop : null;
  const backdropT = () => BACKDROP?.t ?? FROM();
  live.fromTitle = !!BACKDROP && !params.has('autoplay') && !params.has('from');
  ui.onExit = () => {
    running = false; paused = false; cd = null; song?.stop(); sounds.stop(); ui.countdown(null); ui.showPause(null); ui.setPlaying(false); ui.hideEnd(); ui.showStart(true);
    if (BACKDROP) { live.fromTitle = true; live.menu = true; simulateTo(backdropT()); lastT = backdropT(); }   // back on the title's live frame
  };
  ui.onPause = () => pause();
  ui.onVolume = (v) => { if (song) song.volume = v; sounds.volume = v; };

  /* ---------- simulation ---------- */
  let sounds = null;     // made with the audio context, below
  /** ?takes: a panel to compare the versions of the sounds (sounds[].take) while playing. */
  function takesPanel() {
    if (!params.has('takes') || !sounds.takes.length) return;
    const el = document.createElement('div'); el.style.cssText = 'position:fixed;left:8px;bottom:44px;z-index:60;display:flex;flex-wrap:wrap;gap:6px;max-width:min(94vw,560px);font:600 13px system-ui,sans-serif';
    const draw = () => { el.innerHTML = ''; const add = (text, on, fn) => { const b = document.createElement('button'); b.textContent = text; b.style.cssText = `padding:9px 12px;border-radius:8px;border:1px solid #fff5;cursor:pointer;font:inherit;background:${on ? '#f2ece6' : '#000c'};color:${on ? '#111' : '#f2ece6'}`; b.onclick = () => { b.blur(); fn(); draw(); }; el.append(b); };
      sounds.takes.forEach((k, i) => add(`${i + 1} · ${k}`, k === sounds.take, () => { sounds.take = k; })); add('↻', false, () => resumeAt(+params.get('from') || FROM())); };
    for (const e of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'click']) el.addEventListener(e, (v) => v.stopPropagation());
    addEventListener('keydown', (e) => { const k = sounds.takes[+e.key - 1]; if (k) { sounds.take = k; draw(); } }); draw(); document.body.append(el);
  }
  let outgoing = null;   // the shot a live transition is leaving (see onCue)
  let simulating = false, running = false, simPreset = VIS ? 'auto' : (params.get('sim') || (STUDIO ? doc.simulate?.[0]?.id : null));
  const bot = { next: 0, lane: 0, held: [false, false] };

  function resetSim() {
    world.reset(); sheets.reset(); bindings.reset(); rules.reset(); kit.resetState(); sounds?.reset();
    Object.assign(frame, FRAME_DEFAULTS, doc.frame || {});
    live.t = FROM(); live.dt = 0; live.shot = null; live.events = {}; outgoing = null; bot.next = 0; bot.lane = 0; bot.held = [false, false];
    cues.i = 0;
  }

  /** A cue can have a condition ("when": a formula): it is skipped if that is false when its time comes. */
  const cueHolds = (c) => { if (c.when == null || c.when === '') return true; try { return !!compile(String(c.when)).fn(env); } catch (e) { console.warn(`cue ${c.t} "${c.when}":`, e.message); return true; } };
  function onCue(c, { replay }) {
    if (!cueHolds(c)) return;
    switch (c.type) {
      case 'shot': {
        ctx.dt = 0; const prev = live.shot ? poseFor(live.shot, c.t) : null;
        // a "live" transition keeps drawing the outgoing shot, in the world it showed (what was visible, its fog and look)
        outgoing = c.live && TRANSITIONS[c.transition] && live.shot && !simulating ? {
          shot: live.shot, cue: c, fog: scene.fog, look: scene.userData.look,
          vis: new Map([...kit.entities.values()].filter((e) => e.inst?.object).map((e) => [e.inst.object, e.inst.object.visible])),
        } : null;
        live.shot = { name: c.shot, t0: c.t, blend: c.blend || 0, prev, cue: c };
        break;
      }
      case 'sheet.start': case 'mechanic.start': {
        if (!sheets.defs.has(c.id)) break;
        sheets.start(c.id, c.t);
        const d = sheets.defs.get(c.id);
        if (d.input && !replay && !simulating) live.teach = c.id;   // the hint waits until the player can steer (controlFrom, watch)
        break;
      }
      case 'sheet.end': case 'mechanic.end': sheets.end(c.id, c.t); if (live.teach === c.id) live.teach = null; break;
      case 'event': live.events[c.name] = c.t; break;
      case 'end': live.ended = true; if (!replay && !simulating) finish(); break;
    }
  }

  function botStep(t) {
    if (simPreset === 'auto') {   // ghost player from the sheets' autoplay formulas
      const want = sheets.autoLanes(t);
      want.forEach((on, l) => {
        if (on === bot.held[l]) return; bot.held[l] = on;
        if (on) { sheets.press(l, t); if (!simulating) ui.flash(l, false); } else sheets.release(l, t);
        if (!simulating) ui.hold(l, on);
      });
      return;
    }
    const p = (doc.simulate || []).find((s) => s.id === simPreset);
    if (!p || !p.rate || p.pattern === 'none') return;
    if (!sheets.playable(t)) { bot.next = 0; return; }
    if (bot.next === 0) bot.next = t;
    while (bot.next <= t) {
      const lanes = p.pattern === 'together' ? [0, 1] : p.pattern === 'single' ? [0] : [bot.lane];
      lanes.forEach((l) => { sheets.press(l, bot.next); sheets.release(l, bot.next + Math.min(0.05, 0.5 / p.rate)); });
      bot.lane ^= 1; bot.next += 1 / p.rate;
    }
  }

  function setTarget(target, v) {
    if (target.startsWith('frame.')) { const k = target.slice(6); if (k in frame) frame[k] = v; return; }
    if (target.startsWith('ui.')) { const k = target.slice(3); if (k in uiProps) uiProps[k] = v; return; }
    if (target.startsWith('world.')) { world.set(target.slice(6), v); return; }
    kit.set(target, v);
  }

  function step(t, dt) {
    live.t = t; live.dt = dt; sheets.noAssist = simPreset === 'auto';
    cues.update(t);
    if (simPreset) botStep(t);
    sheets.update(t, dt);
    Object.assign(frame, FRAME_DEFAULTS, doc.frame || {});
    Object.assign(uiProps, UI_DEFAULTS);
    for (const e of kit.entities.values()) { e.last = e.props; e.props = { ...e.defaults }; e.fresh?.clear(); }   // last: what a formula reads of a prop not bound yet this frame
    bindings.evaluate(env, dt, setTarget);
    // Rules act on live play only: skipped (not consumed) while fast-forwarding, so a jump
    // that lands after a condition became true still fires it when play resumes. The Studio
    // never unlocks real secrets.
    if (!simulating && !STUDIO && !VIS && !live.menu) rules.evaluate(env, (r) => {
      if (r.unlock) { if (world.unlock(r.unlock) && r.toast) ui.toast(r.toast); }
      else if (r.toast) ui.toast(r.toast);
    });
    kit.step(dt);
    sounds?.update(env, t, { silent: simulating || MUTED || VIS || live.menu, at: soundTime });
  }

  function simulateTo(target) {
    simulating = true; sounds?.stop();
    resetSim();
    const f = FROM();
    for (let t = f, n = 0; t < target && n < 20000; n++) { const e = Math.min(target, t + 1 / 60); step(e, e - t); t = e; }
    if (target <= f) step(f, 0);
    simulating = false;
  }

  /* ---------- camera ---------- */
  const ctx = { anchor: (id, part) => kit.anchor(id, part), yaw: (id) => kit.yaw(id), quat: (id) => kit.quat(id), ground: (id, x, z) => { const y = kit.entities.get(id)?.inst?.heightAt?.(x, z); return Number.isFinite(y) ? y : null; }, prev: null, mem: {}, dt: 0 };
  function poseFor(shot, t) {
    const def = doc.shots?.[shot.name]; if (!def) return shot.prev || null;
    ctx.prev = shot.prev;
    let p = resolveShot(def, t - shot.t0, ctx);
    if (p && shot.blend && shot.prev && t - shot.t0 < shot.blend) p = blendPose(shot.prev, p, easeInOut((t - shot.t0) / shot.blend));
    if (p) {   // lens: the shot's depth of field. focus 0 = on its subject (the target it follows), else on the point it looks at
      const at = def.target && ctx.anchor(def.target, def.part || 'root');
      const q = at ? [at.x, at.y, at.z] : p.look;
      let aperture = def.aperture || 0, focus = def.focus > 0 ? def.focus : Math.hypot(q[0] - p.pos[0], q[1] - p.pos[1], q[2] - p.pos[2]);
      if (shot.blend && shot.prev?.focus && t - shot.t0 < shot.blend) {   // a blend also racks the lens from the previous shot's
        const e = easeInOut((t - shot.t0) / shot.blend);
        aperture = shot.prev.aperture + (aperture - shot.prev.aperture) * e; focus = 1 / (1 / shot.prev.focus + (1 / focus - 1 / shot.prev.focus) * e);
      }
      p = { ...p, aperture, focus };
    }
    return p || shot.prev;
  }
  let camObj = null, keysObj = null, lensShot = null;
  const look = new THREE.Vector3();
  // The entity a chase / orbit shot rides with, when the camera is inside its bounds (in a car): motion blur is then measured in its frame
  const _cab = { box: new THREE.Box3(), v: new THREE.Vector3(), w: new THREE.Vector3(), inv: new THREE.Matrix4(), m: new THREE.Matrix4() };
  function localBox(o) {   // an object's bounds in its own axes (once)
    let lb = o.userData._localBox;
    if (!lb) {
      o.updateMatrixWorld(true); _cab.inv.copy(o.matrixWorld).invert(); lb = new THREE.Box3();
      o.traverse((m) => { if (!m.geometry || !m.visible) return; m.geometry.boundingBox || m.geometry.computeBoundingBox(); lb.union(_cab.box.copy(m.geometry.boundingBox).applyMatrix4(_cab.m.multiplyMatrices(_cab.inv, m.matrixWorld))); });
      o.userData._localBox = lb;
    }
    return lb;
  }
  // a chase shot whose camera sits inside its target (a car's cabin): read by expressions as `cabin` (lights, exposure),
  // from the shot itself so the light is right on the cut's very first frame
  function shotInCabin(shot) {
    const def = shot && doc.shots[shot.name]; if (def?.type !== 'chase' || !def.target || !def.offset) return false;
    const o = kit.entities.get(def.target)?.inst?.object; if (!o) return false;
    o.updateMatrixWorld(); const w = o.localToWorld(_cab.w.fromArray(def.offset));   // the camera, roughly (a rider's frame works too)
    for (const e of kit.entities.values()) {
      const v = e.type === 'vehicle' && e.props?.visible !== 0 && e.inst?.object; if (!v) continue;
      const lb = localBox(v); if (lb.isEmpty()) continue;
      v.updateMatrixWorld(); if (lb.containsPoint(_cab.v.copy(w).applyMatrix4(_cab.inv.copy(v.matrixWorld).invert()))) return true;
    }
    return false;
  }
  function cabinOf(shot) {
    const def = shot && doc.shots[shot.name], id = def?.target; if (!id) return null;
    const o = kit.entities.get(id)?.inst?.object; if (!o) return null;
    const lb = localBox(o);
    if (lb.isEmpty()) return null;
    o.updateMatrixWorld(); _cab.inv.copy(o.matrixWorld).invert();
    return lb.containsPoint(_cab.v.copy(camera.position).applyMatrix4(_cab.inv)) ? o : null;
  }
  function applyCamera(t, dt = 0) {
    if (!live.shot) return;
    ctx.dt = dt;
    let p = poseFor(live.shot, t); if (!p) return;
    const cam = camObj?.value;
    if (cam && cam.override > 0) {
      const a = kit.anchor(doc.camera?.anchor, 'root') || new THREE.Vector3();
      const ov = { pos: [a.x + cam.position.x, a.y + cam.position.y, a.z + cam.position.z], look: [a.x + cam.target.x, a.y + cam.target.y, a.z + cam.target.z], fov: cam.fov, roll: cam.roll };
      p = blendPose(p, ov, cam.override);
    }
    const j = frame.shake || 0;
    camera.position.set(p.pos[0] + Math.sin(t * 7.3) * j, p.pos[1] + Math.sin(t * 9.1 + 1) * j, p.pos[2]);
    if (p.up) camera.up.set(...p.up); else camera.up.set(0, 1, 0);
    look.set(...p.look); camera.lookAt(look);
    if (p.roll || frame.roll) camera.rotateZ((p.roll || 0) + (frame.roll || 0));
    const fov = p.fov * (frame.zoom || 1), near = p.near ?? 0.1;
    if (Math.abs(camera.fov - fov) > 0.01 || camera.near !== near) { camera.fov = fov; camera.near = near; camera.updateProjectionMatrix(); }
    if (post) {   // the focus follows its subject like a focus puller (a quarter of a second behind); a cut snaps it
      const L = post.lens, f = p.focus || 10, a = p.aperture || 0;
      if (lensShot !== live.shot || !(dt > 0) || !(L.focus > 0)) { L.focus = f; L.aperture = a; lensShot = live.shot; }
      else { const k = 1 - Math.exp(-dt / 0.25); L.focus = 1 / (1 / L.focus + (1 / f - 1 / L.focus) * k); L.aperture += (a - L.aperture) * k; }
    }
  }

  /** Double exposure: the active shot's "double" shot, filmed into post.dbl this frame (post.double tells render() how to lay it over). */
  function renderDoubleExposure(t) {
    if (!post) return; post.double = null;
    const def = live.shot && doc.shots?.[live.shot.name], k = (def?.doubleMix ?? 0) * (frame.double ?? 1);
    if (!def?.double || !doc.shots[def.double] || !(k > 0.001)) return;
    const p = poseFor({ name: def.double, t0: live.shot.t0, blend: 0, prev: null }, t); if (!p) return;
    const pos = camera.position.clone(), q = camera.quaternion.clone(), up = camera.up.clone(), fov = camera.fov, near = camera.near;
    camera.position.set(...p.pos); camera.up.set(...(p.up || [0, 1, 0])); look.set(...p.look); camera.lookAt(look);
    if (p.roll) camera.rotateZ(p.roll);
    camera.fov = p.fov; camera.near = p.near ?? 0.1; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    post.renderDouble(scene, camera, scene.userData.look);
    camera.position.copy(pos); camera.quaternion.copy(q); camera.up.copy(up); camera.fov = fov; camera.near = near; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    post.double = { k, mode: def.doubleMode || 'screen' };
  }

  /** The outgoing shot of a live transition, drawn this frame into the transition's old image. */
  function renderOutgoing(t) {
    const o = outgoing, p = poseFor(o.shot, t); if (!p) return;
    const pos = camera.position.clone(), q = camera.quaternion.clone(), up = camera.up.clone(), fov = camera.fov, near = camera.near;
    const now = [], fog = scene.fog, lk = scene.userData.look;
    for (const [obj, v] of o.vis) { now.push([obj, obj.visible]); obj.visible = v; }
    scene.fog = o.fog; scene.userData.look = o.look;
    camera.position.set(...p.pos); camera.up.set(...(p.up || [0, 1, 0])); look.set(...p.look); camera.lookAt(look);
    if (p.roll) camera.rotateZ(p.roll);
    camera.fov = p.fov; camera.near = p.near ?? 0.1; camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    post.renderPrev(scene, camera, o.look, { aperture: p.aperture || 0, focus: p.focus || 10 });
    for (const [obj, v] of now) obj.visible = v;
    scene.fog = fog; scene.userData.look = lk;
    camera.position.copy(pos); camera.quaternion.copy(q); camera.up.copy(up); camera.fov = fov; camera.near = near; camera.updateProjectionMatrix();
  }

  // with post-processing every type runs on the GPU (post.js); without it (?nofx) dissolve / zoom use the veil and the rest dissolve
  const TRANSITIONS = TRANSITION_TYPES;
  /** Before rendering: the transition in progress for this frame (post.js mixes it in). */
  function transitionState(t) {
    if (!post) return;
    const playing = running || STUDIO, sh = live.shot, c = sh?.cue, fade = c?.fade ?? 0.8;
    post.trans = playing && c && c === veilCue && t - sh.t0 < fade
      ? { type: c.transition, k: easeInOut(Math.max(0, Math.min(1, (t - sh.t0) / fade))), zoom: c.zoom, dir: c.dir, edge: c.edge, amount: c.amount, at: c.at, size: c.size } : null;
  }
  function transition(t, dt) {
    // Grab the outgoing frame while a transition cue is about to fire (right after rendering, the
    // drawing buffer is still valid), then mix it into the new shot.
    const playing = running || STUDIO;
    const next = playing ? cues.cues.find((c) => c.type === 'shot' && TRANSITIONS[c.transition] && c.t > t && c.t <= t + Math.max(0.05, dt * 2.5)) : null;
    if (next) {
      veilCue = next;
      if (post) { post.grab(); return; }
      const cv = renderer.domElement;
      if (veil.width !== cv.width || veil.height !== cv.height) { veil.width = cv.width; veil.height = cv.height; }
      veilG.drawImage(cv, 0, 0); veil.style.opacity = '0'; return;
    }
    if (post) return;
    const sh = live.shot, c = sh?.cue, fade = c?.fade ?? 0.8;
    if (!playing || !c || c !== veilCue || t - sh.t0 >= fade) { if (veil.style.opacity !== '0') veil.style.opacity = '0'; return; }
    const k = Math.max(0, Math.min(1, (t - sh.t0) / fade));
    veil.style.opacity = String(1 - easeInOut(k));
    veil.style.transform = c.transition === 'zoom' ? `scale(${1 + ((c.zoom ?? 3) - 1) * easeInOut(k)})` : '';
  }

  /* ---------- audio ---------- */
  const actx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  const clock = new AudioClock(actx);
  // the player's own sounds (doc.sounds), in time with the song: soundTime = when the audio hardware has to play what belongs at song time T
  const soundTime = (T) => (song?.src && clock.running && !free && !STUDIO ? clock.toContext(T) : actx.currentTime + Math.max(0, T - live.t));
  sounds = new Sounds(actx, { grid: (t, parts) => audio.gridAfter(t, parts) }); sounds.volume = ui.volume; sounds.setDefs(doc.sounds); sounds.onPlay = (k, at) => { if (k > 0) song?.duck(k, at); }; takesPanel();
  let song = null;
  async function prepareAudio() {
    const buf = doc.song?.file ? await loadSong(actx, url(doc.song.file)) : null;
    if (buf) { song = new SongPlayer(actx, buf, { startsAt: 0 }); song.volume = ui.volume; return true; }
    song = new SongPlayer(actx, actx.createBuffer(2, Math.ceil(actx.sampleRate * (TO() + 2)), actx.sampleRate), { startsAt: 0 });   // silence
    return false;
  }

  /* ---------- run control ---------- */
  let free = null;   // visualizer without sound: a wall-clock instead of the audio clock
  let holding = HOLD, shownFrames = 0, posterAsk = null;   // preview hold (see HOLD)
  /** keep: an earlier playthrough ({ outcomes, state }) whose scenes before `from` still count. */
  async function start(from = FROM(), keep = null) {
    if (VIS && (MUTED || actx.state !== 'running')) {
      song.stop(); simulateTo(from); free = { t0: from, p0: performance.now() }; shownFrames = 0;
      running = true; lastT = from; ui.showStart(false); ui.hideEnd(); return;
    }
    free = null;
    const fromBackdrop = BACKDROP && ui.startShown && Math.abs(from - backdropT()) < 1e-3;   // the title's frame comes alive
    live.fromTitle = !!fromBackdrop; live.menu = false;
    await actx.resume();
    song.stop();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* n/a */ }
    simulateTo(from);
    if (keep) for (const id of Object.keys(sheets.outcomes)) if (id in keep.outcomes) { sheets.outcomes[id] = keep.outcomes[id]; if (keep.state.has(id)) sheets.state.set(id, keep.state.get(id)); }
    song.play(clock, from);
    running = true; lastT = from; paused = false; cd = null;
    if (fromBackdrop) ui.leaveStart(BACKDROP.blend ?? 1.4); else ui.showStart(false);
    ui.hideEnd(); ui.showPause(null); ui.countdown(null); ui.setPlaying(!VIS);
  }

  /* ---------- pause · countdown (control comes back after 3 · 2 · 1, on the song's beat) ---------- */
  let paused = false, cd = null;   // cd: { at, p0, beat } while counting down (world frozen, input ignored)
  function pause() {
    if (STUDIO || VIS) return;
    if (cd) { cd = null; ui.countdown(null); }
    else if (running) {
      running = false; song.stop(); sounds.stop();
      for (let l = 0; l < input.lanes; l++) if (input.held(l)) { sheets.release(l, lastT); ui.hold(l, false); }   // no stuck holds
    } else return;
    paused = true; ui.setPlaying(false);
    ui.showPause({ onResume: () => resumeAt(lastT), onRestart: () => resumeAt(FROM()), onMenu: () => ui.onExit() });
  }
  /** Jump (or stay) at song time t and give control back after a countdown. Call from a click/tap/key. */
  function resumeAt(t) {
    if (STUDIO || VIS) return;
    actx.resume();   // inside the gesture: sound may start when the count ends
    song.stop(); running = false; paused = false;
    ui.showPause(null); ui.showStart(false); ui.hideEnd(); ui.setPlaying(true);
    if (Math.abs(t - lastT) > 1e-4 || cues.i === 0) simulateTo(t);
    lastT = t;
    let beat = audio.beatLen || 0.6; while (beat < 0.45) beat *= 2; beat = Math.min(1, beat);
    cd = { at: t, p0: performance.now(), beat, n: 0 };
  }
  function countdownStep(now) {
    const n = 3 - Math.floor(Math.max(0, now - cd.p0) / 1000 / cd.beat);
    if (n > 0) { if (n !== cd.n) { cd.n = n; ui.countdown(n, cd.beat); tick(n === 1 ? 1320 : 880); } return; }
    const at = cd.at; cd = null; ui.countdown(null);
    free = null; song.play(clock, at, 0.05); running = true; lastT = at;
  }
  function tick(freq) {   // a short blip at the song's volume
    if (actx.state !== 'running' || MUTED) return;
    const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime;
    o.frequency.value = freq; o.type = 'triangle'; g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.18 * ui.volume + 0.0001, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
    o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + 0.16);
  }
  if (!STUDIO && !VIS) document.addEventListener('visibilitychange', () => { if (document.hidden && (running || cd)) pause(); });
  let loopPending = false;
  const VIS_FROM = () => doc.ui?.visualizer?.from ?? FROM();
  function finish() {
    if (STUDIO) return;
    if (VIS) { loopPending = true; return; }
    running = false; song.stop(); sounds.stop(); ui.setPlaying(false);
    if (doc.ui?.end?.returnToMenu) { ui.showStart(true); return; }   // like the original: the piece ends back on the title screen
    const run = { outcomes: { ...sheets.outcomes }, state: new Map(sheets.state) };   // this playthrough: replaying one scene keeps the scenes before it
    ui.showEnd(sheets.outcomes[doc.ui?.end?.sheet] ?? null, { onReplay: () => start(), onReplayFrom: (t) => start(t, run), report: endReport() });
  }
  /** ui.end.report → the rows of the end screen: how each scene went (its chapter's title and icon, the text of its outcome, its marks). */
  function endReport() {
    const value = (src) => { try { return compile(String(src)).fn(env); } catch (e) { console.warn(`ui.end.report "${src}":`, e.message); return 0; } };
    return (doc.ui?.end?.report || []).map((r) => {
      const at = cues.cues.find((c) => /^(sheet|mechanic)\.start$/.test(c.type) && c.id === r.sheet)?.t; if (at == null) return null;
      const ch = [...(doc.chapters || [])].reverse().find((c) => c.t <= at) || { t: at, title: sheets.defs.get(r.sheet)?.label || r.sheet };
      const text = tr(r.text?.[sheets.outcomes[r.sheet]] ?? '').replace(/\{([^}]+)\}/g, (_, x) => { const v = value(x); return typeof v === 'number' ? String(Math.round(v)) : String(v); });
      return { title: r.title || ch.title, icon: ch.icon, t: ch.t, text, marks: Math.max(0, Math.min(3, Math.floor(+value(r.marks ?? 0) || 0))) };
    }).filter(Boolean);
  }

  const input = bindLanes({
    surface: stage, lanes: LANES[doc.input?.scheme || 'AD'],
    onPress: (lane, ts) => {
      if (!running && !cd && !paused && !STUDIO && !VIS && ui.startShown && ui.onPlay) { ui.onPlay(); return; }   // any game key starts from the title screen
      if (!running || simPreset) return; ui.flash(lane); sheets.press(lane, clock.input(ts)); ui.hold(lane, true); },
    onRelease: (lane, ts) => { ui.hold(lane, false); if (!running || simPreset) return; sheets.release(lane, clock.input(ts)); },
    onOtherKey: (e) => {
      if (STUDIO || VIS) return;
      if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (paused) resumeAt(lastT); else pause(); return; }
      if ((e.code === 'Space' || e.code === 'Enter') && !running && !cd) { e.preventDefault(); if (paused) resumeAt(lastT); else if (ui.startShown) start(); }
    },
  });

  /* ---------- director (Theatre) ---------- */
  let director = null;
  const directorReady = createDirector({ projectId: doc.slug || 'piece', length: TO() + 1, stateUrl: url('timeline.json'), studio: STUDIO }).then((d) => {
    const ty = d.types;
    camObj = d.object('Camera', {
      override: ty.number(0, { range: [0, 1], nudgeMultiplier: 0.05 }),
      position: ty.compound({ x: ty.number(0), y: ty.number(2), z: ty.number(10) }),
      target: ty.compound({ x: ty.number(0), y: ty.number(1.3), z: ty.number(-3) }),
      roll: ty.number(0, { range: [-3.15, 3.15], nudgeMultiplier: 0.01 }), fov: ty.number(42, { range: [5, 120] }),
    });
    keysObj = d.object('Keys', Object.fromEntries(['k1', 'k2', 'k3', 'k4', 'k5', 'k6'].map((k) => [k, ty.number(0, { nudgeMultiplier: 0.01 })])));
    director = d; return d;
  }).catch((e) => { console.warn('Timeline unavailable:', e); return null; });

  /* ---------- loop ---------- */
  let last = performance.now(), lastT = FROM();
  // ui.start.backdrop.sway: the title's camera floats on a closed path (seamless), and eases back onto the shot after Play
  let swayW = 0, swayOff = 0; const swayP0 = performance.now(), swayKeep = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  function sway(now, idle) {
    const sw = BACKDROP?.sway; if (!sw) return false;
    if (idle) { swayW = 1; swayOff = 0; }
    else if (swayW > 0) { if (!swayOff) swayOff = now; const k = Math.min(1, (now - swayOff) / 1000 / (BACKDROP.blend ?? 1.4)); swayW = 1 - k * k * (3 - 2 * k); }
    if (swayW <= 0) return false;
    swayKeep.p.copy(camera.position); swayKeep.q.copy(camera.quaternion);
    const ph = (2 * Math.PI * (now - swayP0)) / 1000 / (sw.period || 8), w = swayW, D = Math.PI / 180;
    camera.translateX(w * (sw.x || 0) * Math.sin(ph)); camera.translateY(w * (sw.y || 0) * Math.sin(2 * ph)); camera.translateZ(w * (sw.z || 0) * Math.cos(ph));
    camera.rotateY(w * (sw.yaw || 0) * D * Math.sin(ph + 0.9)); camera.rotateX(w * (sw.pitch || 0) * D * Math.sin(2 * ph + 0.4)); camera.rotateZ(w * (sw.roll || 0) * D * Math.cos(ph));
    camera.updateMatrixWorld(); return true;
  }
  let primed = false, bootDone = false;   // the first frame evaluates the timeline once (visibility bindings), even before play: otherwise every scene is drawn at once
  let fxT = FROM(), fxLast = FROM();   // the entities' own clock (frame.timeScale)
  const listeners = new Set();
  function frameLoop(now) {
    requestAnimationFrame(frameLoop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    input.poll();
    if (keysObj) Object.assign(live.keys, keysObj.value);
    let t = lastT;
    if (STUDIO && director) {
      t = Math.min(TO(), Math.max(FROM(), director.position));
      if (t < lastT - 1e-4 || t - lastT > 0.25) simulateTo(t);
      else if (t > lastT) step(t, t - lastT);
    } else if (cd) countdownStep(now);
    else if (running) {
      // never backwards: during the song's short lead-in the clock reads a bit before where play resumes
      t = holding ? lastT : Math.max(lastT, Math.min(TO() + 1, Math.max(FROM(), free ? free.t0 + (now - free.p0) / 1000 : clock.now(now))));
      for (let s = lastT, n = 0; s < t && n < 900; n++) { const e = Math.min(t, s + 1 / 60); step(e, e - s); s = e; }
      director?.seek(t);
      if (VIS && (loopPending || (doc.ui?.visualizer?.to && t >= doc.ui.visualizer.to))) { loopPending = false; start(VIS_FROM()); t = lastT; }
    }
    if (!primed) { primed = true; if (!running && !cd) { if (BACKDROP && ui.startShown) t = backdropT(); simulateTo(t); } }
    lastT = t;
    const idle = BACKDROP && !running && !cd && !paused && ui.startShown;   // the title's live frame: song time held, the world's own clock runs
    const moving = (running && !holding) || STUDIO || idle;   // a held preview stays on its first frame
    scene.userData.look = null;   // the visible look entity claims it in kit.update
    // frame.timeScale: slow motion for what entities animate on their own clock (fire, motes, clips…); a jump or a seek is not slowed
    const dT = t - fxLast; fxLast = t; const ts = Math.max(0, frame.timeScale ?? 1);
    fxT += Math.abs(dT) > 0.25 ? dT : dT * ts;
    if (idle) fxT += dt * ts;
    kit.update(moving ? dt * ts : 0, fxT, t);   // fxT: the entities' own (slowed) clock; t: song time, for timelines written against the song
    applyCamera(t, moving ? dt : 0);
    const swayed = sway(now, idle);
    renderer.toneMappingExposure = frame.exposure;
    ui.frame(frame, uiProps, dt);
    if (!STUDIO) ui.progress(t, !running && !cd);
    ui.word(idle ? null : chapterWord(t));
    ui.indicators(playable());
    transitionState(t);
    if (outgoing && !(post?.trans && live.shot?.cue === outgoing.cue)) outgoing = null;
    bender.update(frame, camera);
    toon.update(scene.userData.look);
    renderDoubleExposure(t);
    if (outgoing && post) renderOutgoing(t);
    if (live.teach && sheets.controls(live.teach, live.t)) { ui.teach(sheets.defs.get(live.teach).teach); live.teach = null; }
    if (post) { post.motionFrame = cabinOf(live.shot); post.interactive = playable(); }   // a camera inside a car: motion blur in the car's frame
    if (post) { post.fisheye = frame.fisheye; post.flow = frame.warp; post.time = t; post.dt = dt || 1 / 60; post.fx = perf.fx; perf.reserved = post.textureCount; post.render(scene, camera, scene.userData.look); } else renderer.render(scene, camera);
    if (swayed) { camera.position.copy(swayKeep.p); camera.quaternion.copy(swayKeep.q); camera.updateMatrixWorld(); }   // the shot's own camera stays untouched
    transition(t, dt);
    perf.sample(dt);
    listeners.forEach((f) => f(t));
    if (boot && !bootDone) { bootDone = true; boot.done(); }
    if (HOLD && running) {
      if (posterAsk) { posterAsk.source.postMessage({ bx: 'preview', ev: 'poster', url: posterURL() }, '*'); posterAsk = null; }
      if (holding && ++shownFrames === 3) parent.postMessage({ bx: 'preview', ev: 'ready', t: lastT }, '*');
    }
  }

  const modelFiles = Assets.filesOf(doc.scene?.entities, PREFABS);   // glTF models the scene uses, before it is built
  let modelsIn = 0;
  const songReady = prepareAudio();   // the song downloads and decodes alongside the models
  await Promise.all(modelFiles.map((f) => assets.load(f).then(() => boot?.progress(0.1 + 0.6 * (++modelsIn / modelFiles.length)))));
  boot?.progress(0.7);
  applyAll();
  resetSim(); cues.update(FROM());
  const hasSong = await songReady;
  boot?.progress(0.85);
  ui.note(hasSong ? (doc.song?.credit || '') : 'No song file yet — add it in the Studio (Project → Song).');
  await new Promise((r) => setTimeout(r, 30));   // let the bar paint before the shader compile blocks the thread
  warmUp();
  boot?.progress(0.97);
  requestAnimationFrame(frameLoop);

  /**
   * Compile every scene's shaders while loading. three.js builds a material's program for the
   * lights that are visible, so each world (its own lights) would otherwise compile on the frame
   * it first appears — a visible hitch right on the cut. Jump to each shot cue (bindings only,
   * no full simulation: what matters is which entities and lights are visible there), compile,
   * upload the textures, then rewind.
   */
  function warmUp() {
    const times = [...new Set(cues.cues.filter((c) => c.type === 'shot' && c.t >= FROM() && c.t <= TO()).map((c) => c.t + 0.05))].sort((a, b) => a - b);
    if (!times.length) return;
    const t0 = performance.now(), before = renderer.info.programs?.length ?? 0, textures = new Set();
    // the cel look rewrites the materials' shaders: before compiling, or all of them would be compiled again as they appear, mid-play
    if ([...kit.entities.values()].some((e) => e.type === 'look' && e.def.params?.toon > 0)) toon.patchAll();
    simulating = true; resetSim();
    for (const t of times) {
      step(t, 0); kit.update(0, t, t); applyCamera(t, 0);
      // only what is on screen at this cut: compile() would otherwise build every material for these lights
      const off = [];
      scene.traverse((c) => {
        if (!c.material) return;
        for (let a = c; a; a = a.parent) if (!a.visible) { off.push([c, c.material]); c.material = null; return; }
      });
      try { renderer.compile(scene, camera); } catch (e) { /* a material that can't compile here compiles on first draw */ }
      for (const [c, m] of off) c.material = m;
    }
    scene.traverse((o) => [].concat(o.material || []).forEach((m) => {
      for (const v of Object.values(m)) if (v?.isTexture && !v.isRenderTargetTexture) textures.add(v);
      for (const u of Object.values(m.uniforms || {})) if (u?.value?.isTexture && !u.value.isRenderTargetTexture) textures.add(u.value);
    }));
    textures.forEach((tx) => { try { renderer.initTexture(tx); } catch (e) { /* not ready yet */ } });
    simulating = false; resetSim(); cues.update(FROM());
    if (DEBUG) console.info(`[warmUp] ${times.length} cuts, ${(renderer.info.programs?.length ?? 0) - before} programs, ${textures.size} textures, ${Math.round(performance.now() - t0)} ms`);
  }
  if (VIS) {
    ui.showStart(false); start(VIS_FROM());
    if (!MUTED) stage.addEventListener('pointerdown', async () => {   // click = sound on, same moment
      if (!free) return; const at = lastT; await actx.resume(); song.play(clock, at); free = null;
    });
  }
  if (!STUDIO) ui.chapters((doc.chapters || []).slice().sort((a, b) => a.t - b.t), FROM(), TO(), VIS ? null : (t) => resumeAt(t));
  if (!STUDIO && !VIS) {
    const from = params.has('from') ? +params.get('from') : null;
    ui.ready(from != null ? `Play from ${from}` : tr({ en: 'Play', es: 'Jugar' }), () => start(from ?? FROM()));
    // ?autoplay (the site's theatre player): skip the title if the browser lets sound start without a tap here
    if (params.has('autoplay')) Promise.race([actx.resume().then(() => actx.state === 'running'), new Promise((r) => setTimeout(() => r(false), 500))])
      .then((ok) => { if (ok && !running) start(from ?? FROM()); });
  } else ui.showStart(false);

  /** The frame on screen as an image, with the page's vignette and fade on top (= what a preview shows). */
  function posterURL(type = 'image/jpeg', q = 0.86) {
    const src = renderer.domElement, c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const g = c.getContext('2d'); g.drawImage(src, 0, 0);
    const vg = ui.root.querySelector('.bx-vignette');
    if (getComputedStyle(vg).display !== 'none') {   // CSS: radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.65) 100%)
      g.save(); g.translate(c.width / 2, c.height / 2); g.scale((c.width / 2) * Math.SQRT2, (c.height / 2) * Math.SQRT2);
      const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0.55, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,.65)');
      g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore();
    }
    const fo = +getComputedStyle(ui.root.querySelector('.bx-fade')).opacity || 0;
    if (fo > 0) { g.fillStyle = `rgba(0,0,0,${fo})`; g.fillRect(0, 0, c.width, c.height); }
    return c.toDataURL(type, q);
  }
  if (HOLD) addEventListener('message', (e) => {
    const m = e.data; if (!m || m.bx !== 'preview') return;
    if (m.cmd === 'play' && holding) { holding = false; if (free) free.p0 = performance.now(); }
    if (m.cmd === 'poster') posterAsk = { source: e.source };
  });

  const player = {
    doc, cues, sheets, bindings, rules, world, kit, frame, uiProps, live, ui, actx, sounds, camera, renderer, post, audio,
    /** Replace the song analysis (Studio: Analyze / edit BPM). */
    setAnalysis(data) { audio.set(data); simulateTo(lastT); },
    get director() { return director; }, directorReady,
    get t() { return lastT; }, get song() { return song; }, get simPreset() { return simPreset; },
    set simPreset(v) { simPreset = v; simulateTo(lastT); },
    simulateTo, start, prepareAudio, step,   // step(t, dt): advance logic one tick (tests, tools)
    /** Re-apply a part of the document after an edit (Studio). */
    apply(part) {
      if (part === 'scene') kit.build(doc.scene?.entities || []);
      else if (part?.startsWith('entity:')) { const d = doc.scene.entities.find((e) => e.id === part.slice(7)); if (d) kit.rebuild(d); else kit.remove(part.slice(7)); }
      else if (part === 'sheets') sheets.setDefs(doc.sheets || []);
      else if (part === 'bindings') { bindings.setDefs(doc.bindings || []); bender.setDefs(doc.bindings, doc.frame); }
      else if (part === 'rules') rules.setDefs(doc.rules || []);
      else if (part === 'sounds') sounds.setDefs(doc.sounds);
      else if (part === 'ui') ui.configure(doc.ui || {}, { secretsHave: (id) => world.has(id), url });
      simulateTo(lastT);
    },
    setCues(list) { cues.setCues(list); simulateTo(lastT); },
    onFrame(f) { listeners.add(f); return () => listeners.delete(f); },
    poster: posterURL,
    url,
  };
  if (DEBUG || STUDIO) window.__player = player;
  return player;
}
