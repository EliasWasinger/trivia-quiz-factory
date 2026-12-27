// Three rounds of four framed flags; one of them is a forgery (real flags repainted by code, never another country's flag).
export const flags = ['de', 'jp', 'se', 'ar', 'jm', 'ca', 'it', 'tr', 'kr', 'us', 'mx', 'br'];
export default (k) => {
  const { x, CX, L, prog, ease, back, clamp, blink } = k, R = 5.5, G = 3.6, bg = k.room('navy');
  k.repaint('de', 'de!', (r, g, b, u, v) => (v < 1 / 3 ? [0, 0, 0] : v < 2 / 3 ? [255, 206, 0] : [221, 0, 0]));                       // black, gold, red
  k.repaint('jm', 'jm!', (r, g, b) => (r > 150 && g > 120 ? [r, g, b] : g > 90 && r < 90 ? [0, 0, 0] : [0, 155, 58]));               // green and black change places
  k.repaint('kr', 'kr!', (r, g, b) => { const q = Math.max(r, g, b) - Math.min(r, g, b); return q > 40 ? (r > b ? [0, 71, 160] : [205, 46, 58]) : [r, g, b]; }); // red and blue change places
  const N = { de: ['Germany', 'Alemania'], jm: ['Jamaica', 'Jamaica'], kr: ['South Korea', 'Corea del Sur'] };
  const rounds = [{ set: ['jp', 'de!', 'ar', 'se'], fake: 1 }, { set: ['ca', 'it', 'jm!', 'tr'], fake: 2 }, { set: ['us', 'mx', 'br', 'kr!'], fake: 3 }];
  const pos = [[268, 640], [752, 640], [268, 1020], [752, 1020]], W = 380, total = 3 * R + 2.1;
  return { total, beats: [0, 1, 3.2, 4.2, 5.2, 6, 9.3, 10.4, 11.4, 14.9, 16, 18], draw(t) {
    x.drawImage(bg, 0, 0); const n = Math.min(2, Math.floor(t / R)), u = t - n * R, rd = rounds[n], end = t >= 3 * R, rev = u - G, id = rd.set[rd.fake].slice(0, 2);
    if (end) { const e = t - 3 * R; k.title(L('How many did you *get?*', '¿Cuántas *acertaste?*'), L('Be honest 👀', 'Sin mentir 👀'), e);
      ['de', 'jm', 'kr'].forEach((f, i) => { const q = back(prog(e, i * .12, .4)); k.framed(f, 200 + i * 310, 640, 230, { scale: q || .001 }); k.text(L(...N[f]), 200 + i * 310, 765, 40, { fam: 800, max: 270, alpha: q }); }); k.text(L('the real ones', 'las verdaderas'), CX, 850, 44, { fam: 600, color: k.GOLD, alpha: prog(e, .4, .3) });
      ['us', 'br', 'jp'].forEach((f, i) => k.ball(f, 210 + i * 300, 1350 - Math.abs(Math.sin(e * 6 + i)) * 60, 130, { mouth: 'open', shadow: 1490, look: [0, -.5] })); return; }
    k.title(L('One flag is *FAKE*', 'Una bandera es *FALSA*'), rev < 0 ? L('Can you spot it?', '¿La encuentras?') : L(`${N[id][0]} is the fake!`, `¡Es la de ${N[id][1]}!`), n ? 9 : t); k.timer(1 - u / G); k.dots(n, 3);
    rd.set.forEach((f, i) => { const inn = n === 0 && u < .3 ? 1 : back(prog(u, i * .06, .35)), F = i === rd.fake, sh = F && rev > 0 ? Math.sin(rev * 55) * .06 * clamp(1 - rev * 1.6) : Math.sin(t * 1.3 + i) * .006;
      const swap = F && rev > 1; k.framed(swap ? f.slice(0, 2) : f, ...pos[i], W, { scale: (inn || .001) * (F && rev > 0 ? 1 + .07 * ease(prog(rev, 0, .25)) : 1), rot: sh, alpha: !F && rev > 0 ? 1 - .55 * prog(rev, 0, .25) : 1, glow: F && rev > 0 ? (swap ? k.GREEN : k.RED) : null });
      if (F && rev > 0) { k.stamp(L('FAKE', 'FALSA'), pos[i][0], pos[i][1], prog(rev, .12, .16) * (swap ? 0 : 1)); if (swap) k.stamp(L('REAL', 'REAL'), pos[i][0], pos[i][1] - 150, prog(rev, 1, .16), k.GREEN, 50); } });
    // the guard ball walks past the frames, suspicious, and jumps when the forgery shows
    const g = n === 0 ? 'jp' : n === 1 ? 'ca' : 'br', p = pos[rd.fake], walk = CX + Math.sin(u * 1.7 + n) * 250, jump = rev > 0 ? (rev < .45 ? Math.sin(rev / .45 * Math.PI) * 90 : Math.abs(Math.sin((rev - .45) * 6)) * 22) : Math.abs(Math.sin(u * 7)) * 12, gx = rev > 0 ? k.lerp(CX + Math.sin(G * 1.7 + n) * 250, p[0], ease(prog(rev, 0, .4))) : walk;
    k.ball(g, gx, 1352 - jump, 138, { shadow: 1492, look: rev > 0 ? [0, -1] : [Math.sin(u * 3.1), -.8], lid: rev > 0 ? 0 : Math.max(.22, blink(t, 3)), mouth: rev > 0 ? 'o' : 'flat', rot: rev > 0 ? Math.sin(rev * 8) * .12 : Math.cos(u * 1.7 + n) * .16, brow: rev > 0 ? 0 : 1 });
  }, sfx(a) { for (let n = 0; n < 3; n++) { const s = n * R; if (n) a.whoosh(s, .3); for (let i = 0; i < 4; i++) a.tick(s + .6 + i * .75, i === 3 ? 1.25 : 1); a.buzz(s + G); a.thud(s + G + .2); a.win(s + G + 1); } for (let i = 0; i < 3; i++) a.pop(3 * R + i * .12, 1 + i * .2); } };
};
