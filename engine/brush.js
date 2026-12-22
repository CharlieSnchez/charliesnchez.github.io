// Ludo — Brush lettering: strokes painted by a wide, half-dry brush, for titles (ui.cards[].brush).
//
// Strokes are text, one per line (or separated by ";"): points "x,y,w" separated by spaces, x 0..100 across the lettering,
// y in the same unit (down), w = the brush's width there. The brush follows a smooth curve through them:
//   "18,4,1 24,8,7 38,26,8"     a stroke that lands thin, swells and ends blunt
// Add "dry" and a number (0..1) to a stroke to leave it drier than the rest at its end: "… dry 0.8".
// The same strokes always give the same bristles, so the lettering never flickers between frames or devices.

const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** "x,y,w x,y,w … dry 0.5" lines → [{ pts: [[x, y, w]…], dry }]. */
export function parseStrokes(text) {
  return String(text || '').split(/[;\n]+/).map((line) => {
    const dry = /\bdry\s+([\d.]+)/.exec(line), pts = line.replace(/\bdry\s+[\d.]+/, '').trim().split(/\s+/).map((p) => p.split(',').map(Number)).filter((p) => p.length === 3 && p.every(Number.isFinite));
    return { pts, dry: dry ? Math.min(1, Number(dry[1])) : null };
  }).filter((s) => s.pts.length > 1);
}

/** The box the strokes fill, brush width included: { x, y, w, h }. */
export function strokesBox(strokes) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const s of strokes) for (const [x, y, w] of s.pts) { const r = w / 2 + 0.6; a = Math.min(a, x - r); b = Math.min(b, y - r); c = Math.max(c, x + r); d = Math.max(d, y + r); }
  return { x: a, y: b, w: c - a, h: d - b };
}

function curve(pts, step = 0.25) {   // Catmull-Rom through the points (width too), evenly enough spaced
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)], n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3))); }
  }
  return out;
}

/** Paints the strokes on a canvas `width` px wide. o = { color, shadow, shadowX, shadowY (in stroke units), dry 0..1, rough 0..1 }. */
export function drawBrush(canvas, strokes, width, { color = '#8a0a0a', shadow = '', shadowX = 0.9, shadowY = 0.8, dry = 0.35, rough = 0.5 } = {}) {
  const box = strokesBox(strokes), pad = shadow ? [Math.max(0, shadowX), Math.max(0, shadowY)] : [0, 0], k = width / (box.w + pad[0]);
  canvas.width = Math.max(1, Math.round(width)); canvas.height = Math.max(1, Math.round((box.h + pad[1]) * k));
  const ink = document.createElement('canvas'); ink.width = canvas.width; ink.height = canvas.height;
  const c = ink.getContext('2d'); c.scale(k, k); c.translate(-box.x, -box.y); c.lineCap = 'butt'; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = color;
  strokes.forEach((s, si) => {
    const q = curve(s.pts), n = q.length, D = s.dry ?? dry;
    const nor = q.map((_, i) => { const a = q[Math.max(0, i - 2)], b = q[Math.min(n - 1, i + 2)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l, dx / l, dy / l]; });
    const maxW = Math.max(...s.pts.map((p) => p[2])), B = Math.max(5, Math.round(maxW * 13));   // bristles
    for (let b = 0; b < B; b++) {
      const h = (j) => hash(si * 91.7 + b * 3.13 + j), u = (b + 0.5) / B * 2 - 1, edge = Math.abs(u) ** 3;
      // each bristle lands and lifts at its own moment (ragged ends) and runs out of ink towards the end
      const from = Math.floor(n * 0.05 * h(1) * rough), lift = Math.max(from + 2, n - 1 - Math.floor(n * 0.1 * h(2) * rough)), out = 1 - D * (0.12 + 0.5 * h(3) ** 1.6 + 0.25 * edge);
      c.lineWidth = Math.max(0.1, (maxW / B) * (1.4 + 1.1 * h(6))); let on = false; c.beginPath();
      for (let i = from; i <= lift; i++) {
        const t = i / (n - 1), [x, y, w] = q[i], [nx, ny] = nor[i], wob = (hash(Math.floor(i / 5) + b * 17.3 + si * 7) - 0.5) * 0.22 * rough * (0.4 + edge) * Math.min(1, w / 3);
        // past its ink the bristle skips: longer and longer gaps
        const skip = t > out && hash(Math.floor((i + h(4) * 40) / (7 + 16 * h(5))) * 1.37 + Math.floor(b / 2) * 5.1 + si * 11) < 0.15 + 0.85 * (t - out) / Math.max(0.05, 1 - out) * D;
        if (skip || w < 0.05) { on = false; continue; }
        const o = u * Math.max(0, w) / 2 + wob, px = x + nx * o, py = y + ny * o;
        if (on) c.lineTo(px, py); else { c.moveTo(px, py); on = true; }
      }
      c.stroke();
    }
  });
  const g = canvas.getContext('2d'); g.clearRect(0, 0, canvas.width, canvas.height);
  if (shadow) {   // a hard copy in the shadow's colour, under the ink
    g.drawImage(ink, shadowX * k, shadowY * k); g.globalCompositeOperation = 'source-in'; g.fillStyle = shadow; g.fillRect(0, 0, canvas.width, canvas.height); g.globalCompositeOperation = 'source-over';
  }
  g.drawImage(ink, 0, 0);
  return canvas;
}
