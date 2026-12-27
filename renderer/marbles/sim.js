// Marble race physics on a tilted board (2D, circles against bars, pegs and turning crosses). Same seed, same race, in Node and in Chrome.
export const R = .34, HALF = 3.1, FINISH = -62, STEP = 1 / 240, KEEP = 2, G = 13;
// Only + - * / and sqrt are used while the race runs: they give the same bits in every engine, sin/cos/hypot do not.
const hyp = (a, b) => Math.sqrt(a * a + b * b);
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// The course: bars {a, b, r}, pegs {x, y, r, e}, crosses {x, y, arm, w}. e = bounce.
export function course() {
  const bars = [], pegs = [], crosses = [], bar = (ax, ay, bx, by, r = .1, kind = 'rail') => bars.push({ ax, ay, bx, by, r, kind });
  bar(-HALF, 3, -HALF, -67, .12, 'wall'); bar(HALF, 3, HALF, -67, .12, 'wall'); bar(-HALF, -66.6, HALF, -66.6, .12, 'wall');
  [[-1, -2.2], [1, -4.9], [-1, -7.6], [1, -10.3]].forEach(([s, y]) => bar(s * HALF, y, -s * 1.55, y - 1.35));
  for (let i = 0; i < 7; i++) for (let j = 0; j < (i % 2 ? 4 : 5); j++) pegs.push({ x: (j - (i % 2 ? 1.5 : 2)) * 1.24, y: -13.6 - i * 1.18, r: .13, e: .5, kind: 'peg' });
  [[-1.45, -24.4, 1.9], [1.45, -26.9, -1.9], [-1.45, -29.4, 2.2]].forEach(([x, y, w]) => crosses.push({ x, y, arm: 1.2, w, r: .1 }));
  bar(-HALF, -32, -.98, -34.4); bar(HALF, -32, .98, -34.4); pegs.push({ x: 0, y: -36.3, r: .3, e: .6, kind: 'post' }); bar(-1.05, -37.4, -1.05, -40.6, .1, 'lane'); bar(1.05, -37.4, 1.05, -40.6, .1, 'lane');
  [[-1.8, -43.6], [0, -42.9], [1.8, -43.6], [-.95, -45.6], [.95, -45.6], [-2, -47.6], [0, -47.4], [2, -47.6]].forEach(([x, y]) => pegs.push({ x, y, r: .42, e: 1.25, kind: 'bumper' }));
  [[1, -50.2], [-1, -53], [1, -55.8]].forEach(([s, y]) => bar(s * HALF, y, -s * 1.55, y - 1.5));
  return { bars, pegs, crosses };
}
export function race(seed, n = 8, max = 45) {
  const rand = rng(seed), C = course(), m = Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * .73 + (rand() - .5) * .04, y: .75 + (rand() - .5) * .06, vx: (rand() - .5) * .3, vy: 0, done: 0 })), track = [], hits = [], order = [];
  const hit = (t, v, kind, y) => { if (v > .55 && t > 0) hits.push([+t.toFixed(3), +Math.min(1, v / 6).toFixed(2), kind, +y.toFixed(1)]); };
  function solve(p, nx, ny, depth, e, t, kind, wx = 0, wy = 0) { p.x += nx * depth; p.y += ny * depth; const v = (p.vx - wx) * nx + (p.vy - wy) * ny; if (v < 0) { hit(t, -v, kind, p.y); const b = -v < .35 ? 0 : e; p.vx -= (1 + b) * v * nx; p.vy -= (1 + b) * v * ny; } }
  function segment(p, ax, ay, bx, by, r, e, t, kind, w, cx, cy) { const dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / (dx * dx + dy * dy))), qx = ax + dx * k, qy = ay + dy * k, ex = p.x - qx, ey = p.y - qy, d = hyp(ex, ey) || 1e-6; if (d < R + r) solve(p, ex / d, ey / d, R + r - d, e, t, kind, w ? -w * (qy - cy) : 0, w ? w * (qx - cx) : 0); }
  const turn = C.crosses.map((c) => { const a = c.w * STEP; return { c: 1, s: 0, dc: 1 - a * a / 2 + a ** 4 / 24, ds: a - a * a * a / 6 }; });
  let endAt = max; const steps = max / STEP;
  for (let s = 0; s <= steps; s++) { const t = s * STEP;
    if (s % KEEP === 0) track.push(m.map((p) => [p.x, p.y, p.vx, p.vy])); if (t > endAt) break;
    for (const p of m) { p.vy -= G * STEP; p.vx *= 1 - .15 * STEP; p.vy *= 1 - .15 * STEP; p.x += p.vx * STEP; p.y += p.vy * STEP; }
    for (const q of turn) { const c = q.c * q.dc - q.s * q.ds; q.s = q.s * q.dc + q.c * q.ds; q.c = c; }
    for (let it = 0; it < 2; it++) {
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = m[i], b = m[j], dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy); if (d < 2 * R && d > 0) { const nx = dx / d, ny = dy / d, o = (2 * R - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { hit(t, -v, 'marble', a.y); const q = -(1 + (v < -.35 ? .55 : 0)) * v / 2; a.vx -= q * nx; a.vy -= q * ny; b.vx += q * nx; b.vy += q * ny; } } }
      for (const p of m) { for (const b of C.bars) if (p.y < Math.max(b.ay, b.by) + 1 && p.y > Math.min(b.ay, b.by) - 1) segment(p, b.ax, b.ay, b.bx, b.by, b.r, b.kind === 'wall' ? .45 : .3, t, b.kind);
        for (const c of C.pegs) { const dx = p.x - c.x, dy = p.y - c.y, d = hyp(dx, dy) || 1e-6; if (d < R + c.r) solve(p, dx / d, dy / d, R + c.r - d, c.e, t, c.kind); }
        for (let q = 0; q < C.crosses.length; q++) { const c = C.crosses[q]; if (Math.abs(p.y - c.y) < 2) for (let k = 0; k < 2; k++) { const X = (k ? -turn[q].s : turn[q].c) * c.arm, Y = (k ? turn[q].c : turn[q].s) * c.arm; segment(p, c.x - X, c.y - Y, c.x + X, c.y + Y, c.r, .4, t, 'cross', c.w, c.x, c.y); } } }
    }
    m.forEach((p, i) => { if (!p.done && p.y < FINISH) { p.done = t; order.push([i, +t.toFixed(3)]); if (order.length === 1) endAt = Math.min(endAt, t + 6); } });
  }
  const at = (s) => track[Math.min(track.length - 1, s)], rank = (s) => at(s).map((p, i) => [i, p[1]]).sort((a, b) => a[1] - b[1]).map((a) => a[0]);
  let changes = 0, last = -1; for (let s = 60; s < (order[0]?.[1] ?? 0) / STEP / KEEP; s += 30) { const l = rank(s)[0]; if (last >= 0 && l !== last) changes++; last = l; }
  const half = order[0] ? rank(Math.floor(order[0][1] / STEP / KEEP * .72)) : []; return { track, hits, order, changes, was: half.indexOf(order[0]?.[0]) + 1, rank };
}
