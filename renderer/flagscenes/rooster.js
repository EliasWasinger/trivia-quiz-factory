// One rooster, eight countries. Words checked in Wiktionary (cock-a-doodle-doo, translations) on 2026-12-27.
export const flags = ['us', 'fr', 'de', 'jp', 'it', 'id', 'mx', 'vn'];
export default (k) => {
  const { x, CX, L, prog, ease, back, clamp, blink, lerp } = k, I = 1.5, S = 1.8, bg = k.room('wine', 1330);
  const list = [['us', 'Cock-a-doodle-doo!', '', ['USA', 'EE. UU.'], 5], ['fr', 'Cocorico!', '', ['France', 'Francia'], 4], ['de', 'Kikeriki!', '', ['Germany', 'Alemania'], 4], ['jp', 'コケコッコー!', 'kokekokkō', ['Japan', 'Japón'], 5], ['it', 'Chicchirichì!', '', ['Italy', 'Italia'], 4], ['mx', '¡Quiquiriquí!', '', ['Mexico', 'México'], 5], ['id', 'Kukuruyuk!', '', ['Indonesia', 'Indonesia'], 4], ['vn', 'Ò ó o o!', '', ['Vietnam', 'Vietnam'], 4]];
  const fin = I + list.length * S, total = fin + 2.6, GY = 1310;
  // when each syllable sounds, relative to the start of a turn; the last one is held
  const syl = (n) => Array.from({ length: n }, (_, i) => [.3 + i * .15, i === n - 1 ? .5 : .12]);
  const voice = (u, n) => { for (const [a, d] of syl(n)) if (u >= a && u < a + d) return .45 + .55 * Math.sin(clamp((u - a) / d) * Math.PI); return 0; };
  function rooster(X, Y, s, open, up) { // original bird, drawn from simple shapes; Y = ground
    x.save(); x.translate(X, Y); x.scale(s, s); x.lineJoin = x.lineCap = 'round'; const O = '#2a130b', P = (f, p, lw = 6) => { x.fillStyle = f; x.beginPath(); p(); x.fill(); x.lineWidth = lw; x.strokeStyle = O; x.stroke(); };
    x.fillStyle = 'rgba(0,0,0,.4)'; k.oval(0, 4, 130, 16); x.fill();
    x.strokeStyle = '#e39a25'; x.lineWidth = 13; for (const q of [-22, 30]) { x.beginPath(); x.moveTo(q, -80); x.lineTo(q, -6); x.lineTo(q + 30, 0); x.moveTo(q, -6); x.lineTo(q - 20, 0); x.stroke(); }
    [['#145c46', -20], ['#1c7f5e', 10], ['#d9822b', 40], ['#8f2432', 68]].forEach(([f, q], i) => P(f, () => { x.moveTo(-60, -150); x.bezierCurveTo(-150, -330 + q, -260, -300 + q, -235 + i * 8, -150 + q); x.bezierCurveTo(-215, -220 + q, -150, -200 + q, -70, -95); }));
    P('#b5482a', () => { x.moveTo(-95, -170); x.bezierCurveTo(-110, -40, 60, -40, 100, -140); x.bezierCurveTo(125, -210, 100, -270, 100, -290); x.lineTo(40, -290); x.bezierCurveTo(20, -200, -40, -190, -95, -170); });
    P('#8a2f1f', () => { x.moveTo(-70, -165); x.bezierCurveTo(-40, -70, 40, -90, 45, -165); x.bezierCurveTo(10, -140, -30, -150, -70, -165); });
    x.save(); x.translate(72, -270); x.rotate(-.42 * up); P('#f0a83c', () => { x.moveTo(-42, 40); x.bezierCurveTo(-46, -40, -40, -90, 0, -96); x.bezierCurveTo(44, -92, 46, -50, 40, 40); x.lineTo(20, 22); x.lineTo(4, 46); x.lineTo(-16, 24); x.closePath(); });
    P('#dc2f36', () => { x.moveTo(-34, -78); x.quadraticCurveTo(-58, -128, -26, -112); x.quadraticCurveTo(-18, -152, 4, -118); x.quadraticCurveTo(24, -150, 32, -108); x.quadraticCurveTo(56, -108, 34, -72); x.quadraticCurveTo(0, -104, -34, -78); });
    P('#dc2f36', () => { x.ellipse(36, -14 + open * 14, 13, 25, 0, 0, 7); }); P('#f6c33d', () => { x.moveTo(34, -66); x.quadraticCurveTo(72, -66 - open * 26, 92, -50 - open * 30); x.lineTo(36, -44); x.closePath(); }); P('#e0a02a', () => { x.moveTo(36, -44); x.lineTo(80, -40 + open * 26); x.quadraticCurveTo(56, -26 + open * 22, 34, -32); x.closePath(); });
    x.fillStyle = '#fff'; k.circle(12, -62, 14); x.fill(); x.lineWidth = 4; x.stroke(); x.fillStyle = '#111'; k.circle(15, -62, 7); x.fill(); x.restore(); x.restore();
  }
  function rays(X, Y, a) { if (a <= 0) return; x.save(); x.globalAlpha = a; x.strokeStyle = k.GOLD; x.lineWidth = 10; x.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = -.75 + i * .4; x.beginPath(); x.moveTo(X + Math.cos(q) * 40, Y + Math.sin(q) * 40); x.lineTo(X + Math.cos(q) * (80 + 26 * a), Y + Math.sin(q) * (80 + 26 * a)); x.stroke(); } x.restore(); }
  return { total, music: .32, beats: [0, .8, 2.1, 3.9, 5.7, 7.6, 9.4, 11.2, 13, 14.8, 16.6, 18], draw(t) {
    x.drawImage(bg, 0, 0); const n = Math.floor((t - I) / S), u = t - I - n * S;
    if (t < fin) k.title(L('Same rooster,', 'El mismo gallo,'), t < I ? L('*8 countries*', '*8 países*') : L('*wait for Vietnam*', '*espera a Vietnam*'), t);
    else k.title(L('How does it sound', '¿Cómo canta el gallo'), L('*where you live?*', '*donde vives tú?*'), t - fin);
    if (t < I) { const v = voice(t, 4); rooster(CX + 40, GY, 1.85 + .05 * Math.sin(t * 7), v, v); rays(CX + 355, GY - 650, v); return; }
    if (t < fin) { const [f, w, sub, nm, c] = list[n], v = voice(u, c), inn = back(prog(u, 0, .3)), o = ease(prog(u, S - .16, .16)); rooster(232, GY + 30, .88, v, v);
      const X = lerp(1320, 655, inn) - o * 1100 * (n < list.length - 1 ? 1 : 0), Y = 1062 - v * 34; k.ball(f, X, Y, 225, { talk: v, mouth: 'smile', shadow: GY + 2, look: [-.5, v ? -.3 : 0], lid: blink(t, n + 1), rot: -.06 * v, sq: v ? 0 : .02 * Math.sin(t * 9) });
      if (!o) { k.bubble(w, CX, 690, prog(u, .26, .22), { size: 104, sub, max: 780, tail: 140 }); k.text(L(...nm), 655, 1400, 84, { fam: 900, scale: inn, max: 560 }); }
      for (let i = 0; i < 8; i++) { k.circle(CX + (i - 3.5) * 44, 372, 10); x.fillStyle = i <= n ? k.GOLD : 'rgba(255,255,255,.25)'; x.fill(); } return; }
    const e = t - fin, v = voice(e, 5); list.forEach(([f], i) => { const X = CX + (i % 4 - 1.5) * 226, Y = 560 + Math.floor(i / 4) * 262; k.ball(f, X, Y - v * 40 * (i % 2 ? 1 : .6) - Math.abs(Math.sin(e * 5 + i * .8)) * 16, 100 * back(prog(e, i * .03, .3)), { talk: v, look: [0, .4], shadow: Y + 118, lid: blink(t, i), rot: Math.sin(e * 5 + i) * .08 }); }); rooster(CX, GY + 60, .98, v, v); rays(CX + 165, GY - 290, v);
  }, sfx(a) {
    // rooster: two detuned saws through a throat-like filter, one note per syllable, the last held with a fall
    const crow = (t0, n, base = 1, vol = .3) => syl(n).forEach(([s, d], i) => { const t = t0 + s, last = i === n - 1, f = base * (last ? 640 : 430 + 70 * i), { c, m } = a, g = c.createGain(), p = c.createBiquadFilter(), q = c.createBiquadFilter(); p.type = 'bandpass'; p.frequency.setValueAtTime(1100, t); p.frequency.linearRampToValueAtTime(last ? 1900 : 1500, t + d * .4); p.Q.value = 1.3; q.type = 'peaking'; q.frequency.value = 2600; q.gain.value = 9;
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .025); g.gain.setValueAtTime(vol, t + d * .7); g.gain.exponentialRampToValueAtTime(.0001, t + d); p.connect(q).connect(g).connect(m); for (const z of [1, 1.012]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .85 * z, t); o.frequency.linearRampToValueAtTime(f * 1.1 * z, t + d * .35); o.frequency.linearRampToValueAtTime(f * (last ? .72 : .95) * z, t + d); if (last) { const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 27; vg.gain.value = 22; v.connect(vg).connect(o.frequency); v.start(t); v.stop(t + d); } o.connect(p); o.start(t); o.stop(t + d + .02); } });
    crow(0, 4, 1, .36); list.forEach((e, i) => { const t = I + i * S; a.whoosh(t - .05, .22); a.pop(t + .27, 1 + i * .06); crow(t, e[4], .92 + (i * 37 % 5) * .05, .32); }); crow(fin, 5, 1, .26); crow(fin + .03, 5, 1.25, .18); crow(fin + .05, 5, .8, .18); } };
};
