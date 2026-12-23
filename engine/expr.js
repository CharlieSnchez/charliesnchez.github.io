// Ludo — Formula language (for designers; no JavaScript involved)
//
// Spreadsheet-like expressions used by logic sheets, bindings and rules:
//   clamp(altRate(0.8) / targetRate, 0, 1.15) * (0.4 + 0.6 * alternation(1.2))
//   outcome.escape == "caught" ? 1 : lerp(1.33, 2.2, pow(escape.progress, 0.8))
//
// Numbers, "strings", true/false, names (dotted: escape.gap), + - * / % ^, comparisons
// == != < <= > >=, && || !, ternary a ? b : c, and calls to whitelisted functions only.
// It's parsed once and turned into one function: only what the parser accepts can run, never the text itself.

const FUNCS = {
  clamp: (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp: (a, b, k) => a + (b - a) * k,
  remap: (x, a, b, c, d) => c + ((x - a) / (b - a || 1)) * (d - c),
  min: Math.min, max: Math.max, abs: Math.abs, sign: Math.sign, floor: Math.floor, ceil: Math.ceil, round: Math.round,
  sqrt: Math.sqrt, pow: Math.pow, exp: Math.exp, sin: Math.sin, cos: Math.cos, PI: () => Math.PI,
  atan2: Math.atan2, fract: (x) => x - Math.floor(x), mod: (x, m) => ((x % m) + m) % m,
  step: (edge, x) => (x >= edge ? 1 : 0),
  smoothstep: (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a || 1))); return k * k * (3 - 2 * k); },
  ease: (k) => { k = Math.min(1, Math.max(0, k)); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
  // a value through key points: keys(x, x0, v0, x1, v1, ...) — a smooth curve that stops at the peaks (never overshoots); before the first / after the last it holds
  keys: (x, ...k) => {
    const n = k.length >> 1, X = (i) => k[2 * i], V = (i) => k[2 * i + 1]; if (!n) return 0; if (x <= X(0)) return V(0); if (x >= X(n - 1)) return V(n - 1);
    let i = 0; while (x >= X(i + 1)) i++;
    const h = X(i + 1) - X(i), d = (j) => (V(j + 1) - V(j)) / (X(j + 1) - X(j) || 1), m = (j) => { if (j <= 0) return d(0); if (j >= n - 1) return d(n - 2); const a = d(j - 1), b = d(j); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
    const u = (x - X(i)) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * V(i) + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * V(i + 1) + (u3 - u2) * h * m(i + 1);
  },
  noise: (x) => Math.sin(x * 12.9898) * 0.5 + Math.sin(x * 4.1414 + 1.7) * 0.5,
  between: (x, a, b) => x >= a && x < b,
  hypot: Math.hypot,
  // bit masks (e.g. which bricks / floors / statues are still standing): bit(m, i) → true if bit i is on · setbit(m, i, on) → new mask · bits(m) → how many are on
  bit: (m, i) => i >= 0 && Math.floor(m / 2 ** Math.floor(i)) % 2 === 1,
  setbit: (m, i, on = 1) => { if (i < 0) return m; const k = 2 ** Math.floor(i), has = Math.floor(m / k) % 2 === 1; return on ? (has ? m : m + k) : has ? m - k : m; },
  bits: (m) => { let n = 0; for (let x = Math.floor(m); x > 0; x = Math.floor(x / 2)) n += x % 2; return n; },
  // firstoff(m, n) / lastoff(m, n) → the lowest / highest of the first n bits still off (−1 = none left)
  firstoff: (m, n) => { for (let i = 0; i < n; i++) if (Math.floor(m / 2 ** i) % 2 < 1) return i; return -1; },
  lastoff: (m, n) => { for (let i = n - 1; i >= 0; i--) if (Math.floor(m / 2 ** i) % 2 < 1) return i; return -1; },
  // lists (something with a value at each height, step or place — a block being carved, a wall being painted): a var that holds many numbers. Places run 0..1 along the list.
  // list(n, v) → n times v · shape(n, x0, v0, x1, v1, …) → n numbers along a curve through those points · at(l, x) → the value at x
  // carve(l, x, w, amount) → a new list with amount taken off around x (w = reach to each side, soft at its edges), never under 0 · most(l, a, b) / mean(l, a, b) → the largest / the average between a and b
  list: (n, v = 0) => new Array(Math.max(1, Math.min(512, Math.floor(n) || 1))).fill(v),
  shape: (n, ...k) => { const m = Math.max(2, Math.min(512, Math.floor(n) || 2)); return Array.from({ length: m }, (_, i) => FUNCS.keys(i / (m - 1), ...k)); },
  at: (l, x) => { if (!Array.isArray(l)) return 0; const u = Math.min(1, Math.max(0, x || 0)) * (l.length - 1), i = Math.floor(u), j = Math.min(l.length - 1, i + 1); return l[i] + (l[j] - l[i]) * (u - i); },
  carve: (l, x, w, amount) => (Array.isArray(l) && amount ? l.map((v, i) => { const d = Math.abs(i / (l.length - 1) - x) / (w || 1e-6); return d >= 1 ? v : Math.max(0, v - amount * Math.cos(d * Math.PI / 2) ** 2); }) : l),
  most: (l, a = 0, b = 1) => { let m = 0; if (Array.isArray(l)) l.forEach((v, i) => { const x = i / (l.length - 1); if (x >= a && x <= b) m = Math.max(m, v); }); return m; },
  mean: (l, a = 0, b = 1) => { let s = 0, n = 0; if (Array.isArray(l)) l.forEach((v, i) => { const x = i / (l.length - 1); if (x >= a && x <= b) { s += v; n++; } }); return n ? s / n : 0; },
};
export const FUNCTION_NAMES = Object.keys(FUNCS);

class ExprError extends Error { constructor(msg, pos) { super(`${msg} (at ${pos})`); this.pos = pos; } }

function tokenize(src) {
  const toks = []; let i = 0;
  const two = ['==', '!=', '<=', '>=', '&&', '||'];
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) { const m = /^(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/.exec(src.slice(i)); if (!m) throw new ExprError('bad number', i); toks.push({ k: 'num', v: parseFloat(m[0]), p: i }); i += m[0].length; continue; }
    if (/[A-Za-z_]/.test(c)) { const m = /^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*)*/.exec(src.slice(i)); toks.push({ k: 'id', v: m[0], p: i }); i += m[0].length; continue; }
    if (c === '"' || c === "'") { const j = src.indexOf(c, i + 1); if (j < 0) throw new ExprError('unclosed string', i); toks.push({ k: 'str', v: src.slice(i + 1, j), p: i }); i = j + 1; continue; }
    const t2 = src.slice(i, i + 2);
    if (two.includes(t2)) { toks.push({ k: 'op', v: t2, p: i }); i += 2; continue; }
    if ('+-*/%^<>!?:(),'.includes(c)) { toks.push({ k: 'op', v: c, p: i }); i++; continue; }
    throw new ExprError(`unexpected "${c}"`, i);
  }
  toks.push({ k: 'eof', p: src.length });
  return toks;
}

const BIN = { '||': 2, '&&': 3, '==': 4, '!=': 4, '<': 5, '<=': 5, '>': 5, '>=': 5, '+': 6, '-': 6, '*': 7, '/': 7, '%': 7, '^': 8 };

function parse(src) {
  const toks = tokenize(src); let i = 0;
  const peek = () => toks[i], next = () => toks[i++];
  const expect = (v) => { const t = next(); if (t.v !== v) throw new ExprError(`expected "${v}"`, t.p); };
  function primary() {
    const t = next();
    if (t.k === 'num') return { n: 'lit', v: t.v };
    if (t.k === 'str') return { n: 'lit', v: t.v };
    if (t.k === 'id') {
      if (t.v === 'true' || t.v === 'false') return { n: 'lit', v: t.v === 'true' };
      if (t.v === 'null') return { n: 'lit', v: null };
      if (peek().v === '(') {
        next(); const args = [];
        if (peek().v !== ')') { do { args.push(expr(0)); } while (peek().v === ',' && next()); }
        expect(')'); return { n: 'call', f: t.v, args, p: t.p };
      }
      return { n: 'name', v: t.v };
    }
    if (t.v === '(') { const e = expr(0); expect(')'); return e; }
    if (t.v === '-') return { n: 'neg', a: unary() };
    if (t.v === '!') return { n: 'not', a: unary() };
    throw new ExprError(t.k === 'eof' ? 'unexpected end' : `unexpected "${t.v}"`, t.p);
  }
  function unary() { return primary(); }
  function expr(minPrec) {
    let left = unary();
    for (;;) {
      const t = peek();
      if (t.v === '?' && minPrec <= 1) { next(); const a = expr(1); expect(':'); const b = expr(1); left = { n: 'tern', c: left, a, b }; continue; }
      const prec = t.k === 'op' ? BIN[t.v] : undefined;
      if (prec === undefined || prec < minPrec) return left;
      next();
      const right = expr(t.v === '^' ? prec : prec + 1);
      left = { n: 'bin', op: t.v, a: left, b: right };
    }
  }
  const ast = expr(0);
  if (peek().k !== 'eof') throw new ExprError(`unexpected "${peek().v}"`, peek().p);
  return ast;
}

function compileNode(node, names) {
  switch (node.n) {
    case 'lit': { const v = node.v; return () => v; }
    case 'name': { names.add(node.v); const k = node.v; return (env) => env.get(k); }
    case 'neg': { const a = compileNode(node.a, names); return (e) => -a(e); }
    case 'not': { const a = compileNode(node.a, names); return (e) => !a(e); }
    case 'tern': { const c = compileNode(node.c, names), a = compileNode(node.a, names), b = compileNode(node.b, names); return (e) => (c(e) ? a(e) : b(e)); }
    case 'call': {
      const args = node.args.map((x) => compileNode(x, names)), name = node.f;
      const builtin = FUNCS[name];
      if (builtin) return (e) => builtin(...args.map((a) => a(e)));
      return (e) => { const f = e.fn(name); if (!f) throw new Error(`unknown function ${name}()`); return f(...args.map((a) => a(e))); };
    }
    case 'bin': {
      const a = compileNode(node.a, names), b = compileNode(node.b, names);
      switch (node.op) {
        case '+': return (e) => a(e) + b(e); case '-': return (e) => a(e) - b(e);
        case '*': return (e) => a(e) * b(e); case '/': return (e) => a(e) / b(e);
        case '%': return (e) => a(e) % b(e); case '^': return (e) => Math.pow(a(e), b(e));
        case '==': return (e) => a(e) === b(e); case '!=': return (e) => a(e) !== b(e);
        case '<': return (e) => a(e) < b(e); case '<=': return (e) => a(e) <= b(e);
        case '>': return (e) => a(e) > b(e); case '>=': return (e) => a(e) >= b(e);
        case '&&': return (e) => a(e) && b(e); case '||': return (e) => a(e) || b(e);
      }
    }
  }
  throw new Error('bad node');
}

/**
 * Compile a formula. Returns { fn(env), names } or throws ExprError with a position.
 * env = { get(name) -> value, fn(name) -> function|undefined }
 */
export function compile(src) {
  const names = new Set(), ast = parse(String(src));
  const slow = compileNode(ast, names); let fn = slow;
  // The same tree written as one plain function: many times faster than walking it (a jump to a later chapter evaluates millions).
  // Only what parse() accepts gets here (numbers, quoted names, the functions above), never the author's text. Where a page forbids it: the tree.
  try { fn = new Function('F', 'ext', names.has('t') ? `return (e) => { const t = e.get('t'); return ${emit(ast)}; };` : `return (e) => ${emit(ast)};`)(FUNCS, extFn); } catch (e) { fn = slow; }
  return { fn, names: [...names], src };
}
const extFn = (e, name) => { const f = e.fn(name); if (!f) throw new Error(`unknown function ${name}()`); return f; };
const JS_OP = { '==': '===', '!=': '!==' };
function emit(n) {
  switch (n.n) {
    case 'lit': return typeof n.v === 'number' ? `(${n.v})` : JSON.stringify(n.v);
    case 'name': return n.v === 't' ? 't' : `e.get(${JSON.stringify(n.v)})`;   // (the song time is read once: nearly every formula uses it, often many times)
    case 'neg': return `(-${emit(n.a)})`;
    case 'not': return `(!${emit(n.a)})`;
    case 'tern': return `(${emit(n.c)} ? ${emit(n.a)} : ${emit(n.b)})`;
    case 'call': return `${Object.hasOwn(FUNCS, n.f) ? `F.${n.f}` : `ext(e, ${JSON.stringify(n.f)})`}(${n.args.map(emit).join(', ')})`;
    case 'bin': if (n.op === '^') return `Math.pow(${emit(n.a)}, ${emit(n.b)})`; if (n.op in BIN) return `(${emit(n.a)} ${JS_OP[n.op] || n.op} ${emit(n.b)})`;
  }
  throw new Error('bad node');
}

/** Compile without throwing: { ok, fn?, error? } — for live editing in the Studio. */
export function tryCompile(src) {
  try { return { ok: true, ...compile(src) }; } catch (e) { return { ok: false, error: e.message }; }
}

/** Build an env from a resolver and extra functions. */
export function makeEnv(get, fns = {}) { return { get, fn: (n) => fns[n] }; }
