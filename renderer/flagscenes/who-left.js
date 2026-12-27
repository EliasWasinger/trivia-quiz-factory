// Memory game: the lights go out and one flag leaves the gallery.
export const flags = ['jp', 'br', 'fr', 'ca', 'ar', 'za', 'kr', 'se', 'mx', 'us', 'de', 'gb', 'it', 'in', 'tr'];
const NAME = { fr: ['France', 'Francia'], in: ['India', 'India'] };
export default (k) => {
  const { x, CX, L, prog, ease, inout, back, clamp, rnd, blink, lerp } = k, bg = k.room('plum', 1560);
  const rounds = [{ s: 0, see: 3.8, ids: ['jp', 'br', 'fr', 'ca', 'ar', 'za', 'kr', 'se', 'mx'], cols: 3, r: 118, gone: 'fr' }, { s: 10.2, see: 4.2, ids: ['us', 'de', 'br', 'gb', 'in', 'it', 'mx', 'jp', 'tr', 'ca', 'kr', 'ar'], cols: 3, r: 100, gone: 'in' }];
  const DARK = 1.1, GUESS = 3.4, REV = 1.9, end = 10.2 + 4.2 + DARK + GUESS + REV, total = end + 1.9;
  const at = (rd, i) => { const rows = Math.ceil(rd.ids.length / rd.cols), dy = rows === 3 ? 330 : 268, y0 = rows === 3 ? 640 : 590; return [CX + (i % 3 - 1) * 292, y0 + Math.floor(i / 3) * dy]; };
  // After the dark the flags stand in other places; the empty place is not shown.
  rounds.forEach((rd, q) => { const left = rd.ids.filter((f) => f !== rd.gone); rd.after = left.map((f, i) => [f, rnd(i * 7 + q * 31 + 2)]).sort((a, b) => a[1] - b[1]).map((e) => e[0]); });
  const spot = (rd, i, m) => { const full = Math.floor(m / 3), row = Math.floor(i / 3), c = row < full ? 3 : m % 3, [, y] = at(rd, i); return [CX + (i % 3 - (c - 1) / 2) * 292, y]; };
  return { total, beats: [0, 1.5, 4.1, 5.2, 7, 8.6, 9.6, 11, 15, 16.4, 19.4, 22], draw(t) {
    x.drawImage(bg, 0, 0);
    if (t >= end) { const e = t - end; k.title(L('Did you get *both?*', '¿Acertaste *las dos?*'), L('Tell me your score', 'Deja tu puntaje'), e); [['fr', 260], ['in', 760]].forEach(([f, X], i) => { k.ball(f, X, 900 - Math.abs(Math.sin(e * 5 + i)) * 90, 200, { mouth: 'open', shadow: 1130, rot: Math.sin(e * 5 + i) * .1 }); k.text(L(...NAME[f]), X, 1200, 70, { fam: 900 }); }); return; }
    const n = t < rounds[1].s ? 0 : 1, rd = rounds[n], u = t - rd.s, d0 = rd.see, g0 = d0 + DARK, r0 = g0 + GUESS, rev = u - r0;
    const head = () => { const l2 = u < d0 ? L('One of them will leave…', 'Uno se va a ir…') : u < g0 ? '' : rev < 0 ? L('Who is missing?', '¿Quién falta?') : L(`${NAME[rd.gone][0]}!`, `¡${NAME[rd.gone][1]}!`);
    k.title(u < d0 ? L('*Memorize* the flags', '*Memoriza* las banderas') : u < g0 ? L('*Lights out!*', '*¡Se apagó la luz!*') : L('Who *left?*', '¿Quién *se fue?*'), l2, n ? 9 : t); }; head();
    if (u < d0) k.timer(1 - u / d0); else if (u > g0 && rev < 0) k.timer(1 - (u - g0) / GUESS);
    if (u < d0 + DARK / 2) rd.ids.forEach((f, i) => { const [X, Y] = at(rd, i), q = n === 0 && t < .3 ? 1 : back(prog(u, i * .03, .35)), hop = Math.max(0, Math.sin(t * 5 + i * 1.7)) * 16; k.ball(f, X, Y - hop, rd.r * q, { shadow: Y + rd.r + 6, look: [Math.sin(t * .9 + i * 2), Math.cos(t * .7 + i)], lid: blink(t, i), mouth: i % 4 === 1 ? 'open' : 'smile' }); });
    else rd.after.forEach((f, i) => { const [X, Y] = spot(rd, i, rd.after.length), hop = Math.max(0, Math.sin(t * 5 + i * 1.7)) * 10; k.ball(f, X, Y - hop, rd.r, { shadow: Y + rd.r + 6, look: rev > 0 ? [clamp((CX - X) / 200, -1, 1), 1] : [Math.sin(t * 2.2 + i * 2), 0], lid: blink(t, i), mouth: rev > 0 ? 'open' : i % 3 ? 'o' : 'flat', alpha: rev > 0 ? 1 - .6 * prog(rev, 0, .3) : 1 }); });
    if (rev > 0) { const q = back(prog(rev, 0, .4)), Y = lerp(1900, 980, q); x.save(); const g = x.createRadialGradient(CX, 980, 60, CX, 980, 430); g.addColorStop(0, 'rgba(255,225,150,.75)'); g.addColorStop(1, 'rgba(255,225,150,0)'); x.fillStyle = g; x.globalAlpha = q; x.fillRect(0, 500, 1080, 960); x.restore(); k.confetti(rev - .2, CX, 980, 90); k.ball(rd.gone, CX, Y, 235, { mouth: 'open', rot: Math.sin(rev * 9) * .08, look: [0, 0] }); }
    // blackout: only eyes in the dark, and one pair sneaks out
    const dk = u >= d0 && u < g0 ? Math.min(prog(u, d0, .08), 1 - prog(u, g0 - .12, .12)) : 0;
    if (dk > 0) { x.fillStyle = `rgba(2,3,10,${.97 * dk})`; x.fillRect(0, 0, 1080, 1920); head(); const m = inout(prog(u, d0 + .15, .8)), ex = lerp(CX, 1180, m), ey = 1430 - Math.abs(Math.sin(m * 14)) * 26; if (dk > .9) for (const s of [-1, 1]) { x.fillStyle = '#fff'; k.oval(ex + s * 34, ey, 24, 30); x.fill(); x.fillStyle = '#111'; k.oval(ex + s * 34 + 9, ey, 13, 17); x.fill(); } }
  }, sfx(a) { for (const rd of rounds) { const s = rd.s, d = s + rd.see, g = d + DARK; if (s) a.whoosh(s, .3); for (let i = 1; i < rd.see; i++) a.tick(s + i, 1); a.tone(d, 420, 60, .35, .5, 'sawtooth'); for (let i = 0; i < 5; i++) a.hiss(d + .25 + i * .15, .05, .22, 420); a.pop(g - .1, 1.5); for (let i = 0; i < 4; i++) a.tick(g + .4 + i * .8, i === 3 ? 1.3 : 1.1); a.whoosh(g + GUESS - .1, .25); a.win(g + GUESS + .15); } a.pop(end, 1.2); a.pop(end + .15, 1.5); } };
};
