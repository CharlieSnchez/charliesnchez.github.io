// Beast Runtime — Director (sequencer timeline, powered by Theatre.js)
//
// Play mode   (normal visitors): loads @theatre/core only (~100 KB) and the experience's
//             timeline.json; the AudioClock drives the sequence position every frame.
// Studio mode (?studio):        also loads @theatre/studio — a full keyframe sequencer UI
//             (like Unreal's Sequencer) over the live experience, with the soundtrack
//             attached so scrubbing plays the music. "Save timeline" writes timeline.json.
//
// Experiences declare *what* is animatable (objects + props); designers decide *how*.

// Official no-bundler builds (they expose window.Theatre = { core, studio? }).
// The jsDelivr "+esm" conversions load but the studio never mounts its UI, so don't use them.
const BUNDLES = 'https://cdn.jsdelivr.net/npm/@theatre/browser-bundles@0.7.2/dist/';
const CORE_ONLY = BUNDLES + 'core-only.min.js';          // ~100 KB — every visitor
const CORE_AND_STUDIO = BUNDLES + 'core-and-studio.js';  // ~2.6 MB — Studio mode only

function loadScript(src) {
  if (window.Theatre) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.async = true; s.crossOrigin = 'anonymous';
    s.onload = resolve; s.onerror = () => reject(new Error(`Could not load ${src}`));
    document.head.append(s);
  });
}

/** Ensure a Theatre on-disk state has a 'Main' sheet whose sequence covers the whole song. */
function withLength(state, length) {
  const s = state && typeof state === 'object' ? structuredClone(state) : { sheetsById: {}, definitionVersion: '0.4.0', revisionHistory: [] };
  s.sheetsById ||= {};
  const main = (s.sheetsById.Main ||= { staticOverrides: { byObject: {} } });
  main.staticOverrides ||= { byObject: {} };
  main.sequence ||= { subUnitsPerUnit: 30, length, type: 'PositionalSequence', tracksByObject: {} };
  main.sequence.length = Math.max(main.sequence.length || 0, length);
  return s;
}

/**
 * @param {object} o
 * @param {string} o.projectId   unique per experience (Theatre stores studio drafts under it)
 * @param {number} o.length      song length in seconds
 * @param {string} o.stateUrl    URL of timeline.json (may not exist yet)
 * @param {boolean} [o.studio]   load the editor UI
 */
export async function createDirector({ projectId, length, stateUrl, studio = false }) {
  // The studio bundle's update check reads process.env (Node) — shim it in the browser.
  if (studio && !window.process) window.process = { env: { NODE_ENV: 'production' } };
  // Files on disk are the source of truth: drop Theatre's browser copy of this project so
  // timeline.json always loads (the Studio warns before leaving with unsaved keyframes).
  if (studio) {
    try {
      const key = 'theatre-0.4.persistent', j = JSON.parse(localStorage.getItem(key) || 'null');
      if (j?.historic?.innerState?.coreByProject?.[projectId]) { delete j.historic.innerState.coreByProject[projectId]; localStorage.setItem(key, JSON.stringify(j)); }
    } catch (e) { /* storage unavailable */ }
  }
  await loadScript(studio ? CORE_AND_STUDIO : CORE_ONLY);
  const core = window.Theatre.core;
  // Only touch Theatre.studio in studio mode: the core-only bundle logs a warning on access.
  const studioApi = studio ? window.Theatre.studio : null;
  if (studioApi) studioApi.initialize();
  let state = null;
  try { const r = await fetch(stateUrl, { cache: 'no-cache' }); if (r.ok) state = await r.json(); } catch (e) { /* no timeline yet */ }
  const project = core.getProject(projectId, { state: withLength(state, length) });
  await project.ready;
  return new Director({ core, studioApi, project, length, projectId });
}

export class Director {
  constructor({ core, studioApi, project, length, projectId }) {
    this.core = core; this.studio = studioApi; this.project = project; this.length = length; this.projectId = projectId;
    this.sheet = project.sheet('Main');
    this.types = core.types;
  }

  /** Declare an animatable object. `props` uses Theatre types, e.g. { fov: types.number(62, {range:[20,120]}) }. */
  object(name, props) { return this.sheet.object(name, props); }

  /** Drive the timeline from the audio clock (play mode). */
  seek(t) { this.sheet.sequence.position = Math.min(this.length, Math.max(0, t)); }

  /** Current timeline position (studio mode: the sequencer's playhead). */
  get position() { return this.sheet.sequence.position; }

  /** Studio: attach the soundtrack so the sequencer plays/scrubs with music. */
  async attachAudio(buffer, audioContext) {
    await this.sheet.sequence.attachAudio({ source: buffer, audioContext, destinationNode: audioContext.destination });
  }

  play(opts) { return this.sheet.sequence.play(opts); }
  pause() { this.sheet.sequence.pause(); }
  get playing() { return this.core.val(this.sheet.sequence.pointer.playing); }

  /** Studio: current state as timeline.json content. */
  save() {
    if (!this.studio) throw new Error('Studio not loaded');
    return this.studio.createContentOfSaveFile(this.projectId);
  }
}

/** Write a text file into the repo via the local dev server, or download it elsewhere. */
export async function saveToRepo(repoPath, text) {
  if (['localhost', '127.0.0.1'].includes(location.hostname)) {
    const r = await fetch(`/__dev/write?path=${encodeURIComponent(repoPath)}`, { method: 'PUT', body: text });
    if (r.ok) return `Saved to ${repoPath}`;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = repoPath.split('/').pop(); a.click();
  return `Downloaded — place it at ${repoPath}`;
}

/** Save timeline.json for the current Studio state. */
export function saveTimeline(director, repoPath) {
  return saveToRepo(repoPath, JSON.stringify(director.save(), null, 2));
}
