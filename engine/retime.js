// Ludo — Retime: move moments of the song and everything that depends on them.
//
// A piece writes song times in many places: cues, chapters, and formulas such as `t >= 58 && t < 75.8`,
// `smoothstep(54.1, 54.6, t)` or `(t - 36.3) / 1.3`. Moving one cut by hand means finding them all.
//   pairs   [[old, new], …]: each old time goes to its new time; times in between move in proportion,
//           0 stays 0, and after the last pair they keep that pair's shift.
// Only numbers that are song times change (compared with t, subtracted from t, or the edges of a
// smoothstep / clamp over t). Durations, amounts and speeds stay: `left` lists the formulas over t that
// still hold a number inside the moved stretch, to check by eye (e.g. a value computed from two times).

const N = '(\\d+(?:\\.\\d+)?)(?![\\w.])', T = '(?<![\\w.])t(?![\\w.(])';
const round = (x) => Math.round(x * 100) / 100;

export function timeMap(pairs) {
  const P = pairs.map(([a, b]) => [+a, +b]).filter((p) => p.every(Number.isFinite)).sort((a, b) => a[0] - b[0]);
  if (P.length && P[0][0] > 0) P.unshift([0, 0]); // the start of the song never moves
  for (let i = 1; i < P.length; i++) if (P[i][0] === P[i - 1][0] || P[i][1] <= P[i - 1][1]) throw new Error(`Times must keep their order (${P[i - 1].join(' > ')}, ${P[i].join(' > ')})`);
  return (t) => {
    if (!P.length) return t;
    if (t <= P[0][0]) return P[0][1];
    const i = P.findIndex((p) => p[0] >= t);
    if (i < 0) return round(t + P.at(-1)[1] - P.at(-1)[0]);
    const [a, A] = P[i - 1], [b, B] = P[i];
    return round(A + ((t - a) / (b - a)) * (B - A));
  };
}

const RULES = [
  [new RegExp(`(clamp\\(\\s*t\\s*,\\s*)${N}(\\s*,\\s*)${N}(\\s*\\)\\s*-\\s*)${N}`, 'g'), [2, 4, 6]],
  [new RegExp(`(clamp\\(\\s*t\\s*,\\s*)${N}(\\s*,\\s*)${N}`, 'g'), [2, 4]],
  [new RegExp(`(smoothstep\\(\\s*)${N}(\\s*,\\s*)${N}(?=\\s*,\\s*t\\s*\\))`, 'g'), [2, 4]],
  [new RegExp(`(${T}\\s*(?:>=|<=|==|<|>)\\s*)${N}`, 'g'), [2]],
  [new RegExp(`(${T}\\s*-\\s*)${N}(?!\\s*[*/])`, 'g'), [2]],
  [new RegExp(`(?<![\\w.*/]|[*/]\\s)${N}(\\s*(?:-|>=|<=|<|>)\\s*t(?![\\w.(])(?!\\s*[*/]))`, 'g'), [1]],
];
/** A formula with its song times moved. Returns { expr, rest } (rest = the formula without them). */
export function retimeExpr(src, map) {
  const found = []; // moved numbers wait behind a mark, so no rule moves one twice
  let s = src;
  for (const [re, at] of RULES) s = s.replace(re, (...m) => {
    const n = m.findIndex((x, i) => i > 0 && typeof x === 'number');
    return m.slice(1, n).map((x, i) => (at.includes(i + 1) ? `§${found.push(map(+x)) - 1}§` : x)).join('');
  });
  return { expr: s.replace(/§(\d+)§/g, (_, i) => found[i]), rest: s.replace(/§\d+§/g, '') };
}

/** Moves the times of a piece (doc and cues change in place). Returns { formulas, cues, left }. */
export function retimePiece(doc, cues, pairs) {
  const map = timeMap(pairs), first = Math.min(...pairs.map((p) => +p[0])), last = Math.max(...pairs.map((p) => +p[0])), left = [];
  let formulas = 0;
  const usesT = new RegExp(T);
  const walk = (o, path) => {
    for (const k of Object.keys(o)) {
      const v = o[k], p = path ? `${path}.${o[k]?.id || o[k]?.target || k}` : k;
      if (v && typeof v === 'object') walk(v, p);
      else if (typeof v === 'string' && usesT.test(v)) {
        const r = retimeExpr(v, map);
        if (r.expr !== v) { o[k] = r.expr; formulas++; }
        if ((r.rest.match(/(?<![\w.])\d+(?:\.\d+)?(?![\w.])/g) || []).some((x) => +x > 5 && +x >= first && +x <= last)) left.push(`${p}: ${v}`);
      }
    }
  };
  for (const k of ['sheets', 'bindings', 'rules', 'shots', 'sounds']) if (doc[k]) walk(doc[k], k);
  const shots = cues.filter((c) => c.type === 'shot').sort((a, b) => a.t - b.t), seen = new Set();
  shots.forEach((c, i) => { // a shot's move lasts as long as before, in proportion to its new length
    const s = doc.shots[c.shot], next = shots[i + 1]; if (!s || !next || seen.has(s)) return; seen.add(s);
    if (typeof s.duration === 'number' && s.duration > 0 && next.t > c.t) s.duration = round((s.duration * (map(next.t) - map(c.t))) / (next.t - c.t));
  });
  for (const c of cues) c.t = map(c.t);
  cues.sort((a, b) => a.t - b.t);
  for (const c of doc.chapters || []) { c.t = map(c.t); if (typeof c.word === 'number') c.word = map(c.word); }
  const v = doc.ui?.visualizer; if (v) for (const k of ['from', 'to']) if (typeof v[k] === 'number') v[k] = map(v[k]);
  return { formulas, cues: cues.length, left };
}

/** Pairs that put every hard cut (a shot with no blend) on its nearest beat. lead: seconds before the beat. */
export function cutsToBeats(cues, beatNear, { lead = 0.02 } = {}) {
  const out = [];
  for (const c of cues) {
    if (c.type !== 'shot' || c.blend || !(c.t > 0) || out.some((p) => p[0] === c.t)) continue;
    const to = round(beatNear(c.t) - lead);
    if (!out.length || to > out.at(-1)[1]) out.push([c.t, to]);
  }
  return out;
}
