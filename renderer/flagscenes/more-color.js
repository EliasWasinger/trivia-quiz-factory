// Duels: which flag has more of one colour? The shares are counted from the pixels of the real flags, not typed in.
export const flags = ['us', 'cl', 'ca', 'no', 'br', 'ng'];
export default (k) => {
  const { x, CX, L, prog, ease, inout, back, clamp, rnd, blink, lerp } = k, R = 6.1, G = 2.8, D = 1.7, bg = k.room('green');
  const N = { us: ['USA', 'EE. UU.'], cl: ['Chile', 'Chile'], ca: ['Canada', 'Canadá'], no: ['Norway', 'Noruega'], br: ['Brazil', 'Brasil'], ng: ['Nigeria', 'Nigeria'] };
  const C = { blue: { hex: '#2f7be8', n: ['BLUE', 'AZUL'], h: [185, 265] }, red: { hex: '#e23a3f', n: ['RED', 'ROJO'], h: [335, 378] }, green: { hex: '#22a356', n: ['GREEN', 'VERDE'], h: [80, 185] } };
  const rounds = [{ c: 'blue', f: ['cl', 'us'] }, { c: 'red', f: ['ca', 'no'] }, { c: 'green', f: ['ng', 'br'] }], facts = {};
  function study(id, col) { // share of the colour, and the flag without it
    const f = k.flags[id], c = k.mk(f.width, f.height), g = c.getContext('2d'); g.drawImage(f, 0, 0); const im = g.getImageData(0, 0, c.width, c.height), a = im.data, dots = []; let n = 0;
    for (let i = 0; i < a.length; i += 4) { const [r, q, b] = [a[i], a[i + 1], a[i + 2]], M = Math.max(r, q, b), d = M - Math.min(r, q, b); if (M < 70 || d < 55) continue; let h = M === r ? (((q - b) / d + 6) % 6) * 60 : M === q ? ((b - r) / d + 2) * 60 : ((r - q) / d + 4) * 60; if (h < 18) h += 360; if (h >= C[col].h[0] && h <= C[col].h[1]) { n++; const p = i / 4; if (rnd(p) < 260 / (a.length / 4 * .5)) dots.push([(p % c.width) / c.width, Math.floor(p / c.width) / c.height]); a[i + 3] = 0; } }
    g.putImageData(im, 0, 0); return { share: n / (a.length / 4), rest: c, dots };
  }
  for (const r of rounds) { r.d = r.f.map((f) => study(f, r.c)); r.win = r.d[0].share > r.d[1].share ? 0 : 1; facts[r.c] = r.f.map((f, i) => `${f} ${(r.d[i].share * 100).toFixed(1)}`); }
  const X = [262, 758], FY = 640, W = 400, HH = 264, JY = 1000, JH = 380, total = 3 * R + 2;
  function jar(cx, lvl, hex, t) { const w = 250, y = JY, h = JH; x.save(); k.rr(cx - w / 2, y, w, h, [18, 18, 46, 46]); x.fillStyle = 'rgba(255,255,255,.10)'; x.fill(); x.clip(); if (lvl > 0) { const top = y + h - h * lvl; x.fillStyle = hex; x.beginPath(); x.moveTo(cx - w / 2, y + h); for (let i = 0; i <= 20; i++) x.lineTo(cx - w / 2 + w * i / 20, top + Math.sin(i * .8 + t * 6) * 7); x.lineTo(cx + w / 2, y + h); x.fill(); const g = x.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(.25, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); x.fillStyle = g; x.fillRect(cx - w / 2, top, w, h); } x.restore(); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 7; k.rr(cx - w / 2, y, w, h, [18, 18, 46, 46]); x.stroke(); x.fillStyle = 'rgba(255,255,255,.35)'; k.rr(cx - w / 2 + 22, y + 26, 16, h - 90, 8); x.fill(); }
  return { total, facts, music: .5, beats: [0, 1, 3.2, 3.8, 4.4, 5.4, 7, 10, 11.5, 13, 16.4, 19.5], draw(t) {
    x.drawImage(bg, 0, 0); const n = Math.min(2, Math.floor(t / R)), u = t - n * R, rd = rounds[n], c = C[rd.c];
    if (t >= 3 * R) { const e = t - 3 * R; k.title(L('Did you get all *three?*', '¿Acertaste *las tres?*'), L('Which one tricked you?', '¿Cuál te engañó?'), e); ['us', 'ca', 'br'].forEach((f, i) => { k.ball(f, 200 + i * 310, 900 - Math.abs(Math.sin(e * 5 + i)) * 90, 140, { mouth: 'open', shadow: 1070 }); k.text(L(...N[f]), 200 + i * 310, 1130, 50, { fam: 900, max: 280, alpha: prog(e, .1, .3) }); }); return; }
    const p = back(prog(t, -.25, .45)), l = L(`Which has more`, `¿Cuál tiene más`); k.text(l, CX, 172, 86, { scale: n ? 1 : p }); k.text(L(c.n[0] + '?', c.n[1] + '?'), CX, 286, 120, { fam: 900, color: rd.c === 'blue' ? '#6fa9ff' : rd.c === 'red' ? '#ff6a6e' : '#4fdc87', scale: back(prog(u, n ? 0 : -.3, .35)) }); k.timer(1 - u / G, 384); k.dots(n, 3, 434);
    const dr = prog(u, G, D), done = u - G - D;
    rd.f.forEach((f, i) => { const inn = n === 0 && u < .3 ? 1 : back(prog(u, i * .08, .35)), d = rd.d[i], w = done > 0 && i === rd.win; k.framed(f, X[i], FY, W, { h: HH, scale: inn || .001, glow: w ? k.GOLD : null });
      if (dr > 0) { x.save(); x.globalAlpha = inout(clamp(dr * 1.6)); x.fillStyle = '#e9e2d0'; x.fillRect(X[i] - W / 2, FY - HH / 2, W, HH); x.drawImage(d.rest, X[i] - W / 2, FY - HH / 2, W, HH); x.restore(); }
      jar(X[i], d.share * inout(clamp((dr - .12) / .88)), c.hex, t);
      if (dr > 0 && dr < 1) for (let j = 0; j < d.dots.length; j++) { const s = (dr - rnd(j + 3) * .62) / .38; if (s <= 0 || s >= 1) continue; const [a, b] = d.dots[j], sx = X[i] - W / 2 + a * W, sy = FY - HH / 2 + b * HH, y = lerp(sy, JY + JH - JH * d.share * .7, s * s); x.fillStyle = c.hex; k.circle(lerp(sx, X[i] + (a - .5) * 190, Math.min(1, s * 1.5)), y, 9); x.fill(); }
      if (u > G + .2) { const v = d.share * 100 * inout(clamp((dr - .12) / .88)); k.text(`${v.toFixed(done > 0 ? 1 : 0)}%`, X[i], JY + JH + 62, 82, { fam: 900, color: w ? k.GOLD : k.INK, scale: w ? 1 + .15 * Math.sin(clamp(done * 3) * Math.PI) : 1 }); }
      k.text(L(...N[f]), X[i], FY + 205, 54, { fam: 900, max: 380, alpha: inn });
      const Y = 905, look = u < G ? [i ? -1 : 1, .2] : [0, dr < 1 ? 1 : 0]; k.ball(f, X[i], Y + 62 - (w ? Math.abs(Math.sin(done * 8)) * 46 : 0), 74, { look, lid: blink(t, i + n * 2), mouth: done > 0 ? (w ? 'open' : 'sad') : 'flat' }); });
    if (done > 0) k.confetti(done, X[rd.win], 900, 46);
  }, sfx(a) { for (let n = 0; n < 3; n++) { const s = n * R; if (n) a.whoosh(s, .3); for (let i = 0; i < 3; i++) a.tick(s + .6 + i * .75, i === 2 ? 1.25 : 1); a.whoosh(s + G, .3); for (let i = 0; i < 26; i++) a.tone(s + G + .25 + i * .052, 420 + i * 26 + k.rnd(i) * 160, 760 + i * 30, .05, .09); a.win(s + G + D); } a.pop(3 * R, 1.3); } };
};
