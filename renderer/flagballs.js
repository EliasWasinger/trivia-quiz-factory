// Animated flag characters for Shorts: glossy flag balls that live in the gallery (original design, 2D canvas).
// flagballs.html?scene=<name>&lang=en|es -> window.renderAtTime(t), window.total, window.beats, window.mix()
// A scene is renderer/flagscenes/<name>.js: export flags, and default (kit) => ({ total, beats, draw(t), sfx(audio) }).
const qs = new URLSearchParams(location.search), name = qs.get('scene'), lang = qs.get('lang') || 'en';
const W = 1080, H = 1920, CX = 510; // CX: visual centre that keeps clear of the Shorts buttons on the right
const out = document.getElementById('out'), x = out.getContext('2d');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, a, d) => clamp((t - a) / d), ease = (k) => 1 - (1 - k) ** 3, inout = (k) => k * k * (3 - 2 * k);
const back = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2);
const rnd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const GOLD = '#e3bd62', INK = '#fbf4e2', RED = '#e5484d', GREEN = '#43b36b', NAVY = '#0b1630';
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

const mod = await import(`./flagscenes/${name}.js`), flags = {}, balls = {};
await Promise.all(mod.flags.map(async (id) => { const i = new Image(); i.src = `/out/flags/${id}.png`; await i.decode(); flags[id] = i; }));
await Promise.all(['900 80px "Playfair Display"', '900 60px Inter', '800 60px Inter', '600 40px Inter'].map((f) => document.fonts.load(f)));
await document.fonts.load('800 60px "Noto Sans JP"', 'コケッー');

// Copy of a flag with its pixels changed: fn(r,g,b,px,py) -> [r,g,b]. Used for forgeries.
function repaint(id, as, fn) {
  const f = flags[id], c = mk(f.width, f.height), g = c.getContext('2d'); g.drawImage(f, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0, p = 0; i < a.length; i += 4, p++) { const r = fn(a[i], a[i + 1], a[i + 2], (p % c.width) / c.width, Math.floor(p / c.width) / c.height); a[i] = r[0]; a[i + 1] = r[1]; a[i + 2] = r[2]; }
  g.putImageData(d, 0, 0); flags[as] = c;
}
// The whole flag wrapped on the visible half of a ball.
function skin(id) {
  if (balls[id]) return balls[id];
  const f = flags[id], S = 440, src = mk(660, 660), sg = src.getContext('2d'); sg.imageSmoothingQuality = 'high'; sg.drawImage(f, 0, 0, 660, 660);
  const s = sg.getImageData(0, 0, 660, 660).data, c = mk(S, S), g = c.getContext('2d'), d = g.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const nx = clamp((i + .5) / S * 2 - 1, -1, 1), ny = clamp((j + .5) / S * 2 - 1, -1, 1), k = 4 * (j * S + i);
    const u = clamp((.5 + Math.asin(nx) / Math.PI) * 660 - .5, 0, 658.99), v = clamp((.5 + Math.asin(ny) / Math.PI) * 660 - .5, 0, 658.99), a = u | 0, b = v | 0, fu = u - a, fv = v - b, o = 4 * (b * 660 + a);
    for (let q = 0; q < 3; q++) d.data[k + q] = lerp(lerp(s[o + q], s[o + 4 + q], fu), lerp(s[o + 2640 + q], s[o + 2644 + q], fu), fv);
    d.data[k + 3] = 255;
  }
  g.putImageData(d, 0, 0); return (balls[id] = c);
}
const circle = (cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, 7); };
const oval = (cx, cy, a, b) => { x.beginPath(); x.ellipse(cx, cy, a, b, 0, 0, 7); };
const rr = (X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };

// Character. o: look [-1..1, -1..1], lid 0 open..1 shut, mouth smile|open|o|sad|flat, talk 0..1, rot, sq (squash), alpha, shadow (floor y)
function ball(id, cx, cy, r, o = {}) {
  const { look = [0, 0], lid = 0, mouth = 'smile', talk = 0, rot = 0, sq = 0, alpha = 1, shadow = null, dark = 0, brow = 0 } = o;
  if (alpha <= 0 || r <= 0) return;
  x.save(); x.globalAlpha *= alpha;
  if (shadow !== null) { const h = clamp((shadow - cy - r) / 260), g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(0,0,0,${.55 * (1 - h * .7)})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.save(); x.translate(cx, shadow); x.scale(1 - h * .35, .16); x.fillStyle = g; circle(0, 0, r); x.fill(); x.restore(); }
  x.translate(cx, cy + r * sq * .9); x.scale(1 + sq * .6, 1 - sq * .9); x.rotate(rot);
  x.save(); circle(0, 0, r); x.clip(); x.drawImage(skin(id), -r, -r, 2 * r, 2 * r); x.rotate(-rot);
  let g = x.createRadialGradient(-r * .3, -r * .38, r * .2, 0, 0, r * 1.02); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(.5, 'rgba(0,0,20,.04)'); g.addColorStop(.85, 'rgba(0,0,25,.34)'); g.addColorStop(1, 'rgba(0,0,30,.62)');
  x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r);
  g = x.createLinearGradient(0, r * .55, 0, r); g.addColorStop(0, 'rgba(255,215,140,0)'); g.addColorStop(1, 'rgba(255,215,140,.28)'); x.fillStyle = g; x.fillRect(-r, 0, 2 * r, r);
  x.save(); x.translate(-r * .38, -r * .66); x.rotate(-.5); g = x.createRadialGradient(0, 0, 0, 0, 0, r * .36); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.scale(1, .5); x.fillStyle = g; circle(0, 0, r * .36); x.fill(); x.restore();
  x.restore();
  // face
  const ex = r * .30, ey = -r * .10, ew = r * .215, eh = r * .27;
  for (const s of [-1, 1]) {
    x.fillStyle = 'rgba(0,0,0,.28)'; oval(s * ex, ey + r * .02, ew * 1.1, eh * 1.08); x.fill();
    x.save(); oval(s * ex, ey, ew, eh); x.fillStyle = '#fff'; x.fill(); x.clip();
    const px = s * ex + look[0] * ew * .42, py = ey + look[1] * eh * .42; x.fillStyle = '#17130f'; oval(px, py, ew * .56, eh * .56); x.fill();
    x.fillStyle = '#fff'; circle(px - ew * .2, py - eh * .22, ew * .2); x.fill(); circle(px + ew * .2, py + eh * .2, ew * .09); x.fill();
    if (lid > 0) { x.fillStyle = '#2a211b'; x.fillRect(s * ex - ew * 1.2, ey - eh * 1.1, ew * 2.4, eh * 2.2 * lid); }
    x.restore(); x.lineWidth = Math.max(2, r * .025); x.strokeStyle = 'rgba(20,14,8,.8)'; oval(s * ex, ey, ew, eh); x.stroke();
    if (brow) { x.lineCap = 'round'; x.lineWidth = r * .07; x.strokeStyle = '#17130f'; x.beginPath(); x.moveTo(s * (ex - ew), ey - eh * 1.32 - brow * r * .07); x.lineTo(s * (ex + ew * .8), ey - eh * 1.32 + brow * r * .07); x.stroke(); }
  }
  const my = r * .36; x.lineCap = 'round'; x.lineJoin = 'round';
  const line = (path) => { x.beginPath(); path(); x.lineWidth = r * .105; x.strokeStyle = 'rgba(255,255,255,.85)'; x.stroke(); x.lineWidth = r * .055; x.strokeStyle = '#17130f'; x.stroke(); };
  if (talk > 0 || mouth === 'open' || mouth === 'o') {
    const a = mouth === 'o' ? r * .12 : r * .2, b = mouth === 'open' ? r * .17 : mouth === 'o' && !talk ? r * .14 : r * (.04 + .2 * talk);
    oval(0, my + r * .03, a, b); x.lineWidth = r * .07; x.strokeStyle = 'rgba(255,255,255,.85)'; x.stroke(); x.fillStyle = '#3a0d12'; x.fill();
    x.save(); x.clip(); x.fillStyle = '#e8646a'; oval(0, my + r * .03 + b * .75, a * .75, b * .6); x.fill(); x.restore();
  } else if (mouth === 'sad') line(() => x.arc(0, my + r * .2, r * .17, Math.PI * 1.2, Math.PI * 1.8));
  else if (mouth === 'flat') line(() => { x.moveTo(-r * .14, my + r * .05); x.lineTo(r * .14, my + r * .05); });
  else line(() => x.arc(0, my - r * .1, r * .2, Math.PI * .18, Math.PI * .82));
  if (dark) { x.fillStyle = `rgba(4,7,18,${dark})`; circle(0, 0, r * 1.01); x.fill(); }
  x.restore();
}
// Natural blink for character n at time t.
const blink = (t, n) => { const p = 2.3 + rnd(n) * 1.7, k = (t + rnd(n + 5) * p) % p; return k < .14 ? Math.sin(k / .14 * Math.PI) : 0; };

/* The gallery: panelled wall, gold rail, wooden floor, spotlights. */
function room(hue, floorY = 1500) {
  const c = mk(W, H), g = c.getContext('2d'); let q = g.createRadialGradient(CX, 760, 80, CX, 800, 1250);
  const [a, b, d] = { navy: ['#2c4a86', '#132447', '#070e1f'], green: ['#2e6a57', '#123a30', '#061712'], wine: ['#7a3047', '#3d1424', '#17060d'], plum: ['#54408c', '#271c4b', '#0e0920'] }[hue];
  q.addColorStop(0, a); q.addColorStop(.55, b); q.addColorStop(1, d); g.fillStyle = q; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,225,160,.045)'; g.lineWidth = 2; for (let i = -H; i < W; i += 54) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H, H); g.moveTo(i + H, 0); g.lineTo(i, H); g.stroke(); }
  for (const s of [180, 510, 840]) { q = g.createLinearGradient(s, 0, s, 1300); q.addColorStop(0, 'rgba(255,236,190,.16)'); q.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(s - 22, 0); g.lineTo(s + 22, 0); g.lineTo(s + 250, 1300); g.lineTo(s - 250, 1300); g.fill(); }
  q = g.createLinearGradient(0, floorY, 0, H); q.addColorStop(0, '#6b4322'); q.addColorStop(.35, '#4a2c15'); q.addColorStop(1, '#1d0f06'); g.fillStyle = q; g.fillRect(0, floorY, W, H - floorY);
  g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 3; for (let i = -9; i <= 9; i++) { g.beginPath(); g.moveTo(CX + i * 95, floorY); g.lineTo(CX + i * 260, H); g.stroke(); }
  q = g.createRadialGradient(0, 0, 0, 0, 0, 560); q.addColorStop(0, 'rgba(255,214,140,.30)'); q.addColorStop(1, 'rgba(255,214,140,0)'); g.save(); g.translate(CX, floorY + 95); g.scale(1, .2); g.fillStyle = q; g.fillRect(-600, -480, 1200, 1200); g.restore();
  q = g.createLinearGradient(0, floorY - 34, 0, floorY); q.addColorStop(0, '#f0d48a'); q.addColorStop(.5, '#b98c36'); q.addColorStop(1, '#5d4214'); g.fillStyle = q; g.fillRect(0, floorY - 26, W, 26);
  return c;
}
// Flag in a gold gallery frame, (X,Y) = centre.
function framed(id, X, Y, w, o = {}) {
  const f = flags[id], h = o.h || w * .66, m = w * .055, { rot = 0, scale = 1, glow = null, alpha = 1 } = o; x.save(); x.globalAlpha *= alpha; x.translate(X, Y); x.rotate(rot); x.scale(scale, scale);
  x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 34; x.shadowOffsetY = 18; let g = x.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); for (const [k, c] of [[0, '#fbe7a8'], [.3, '#c4943a'], [.55, '#f6db92'], [.8, '#a87826'], [1, '#e6c06a']]) g.addColorStop(k, c);
  x.fillStyle = g; rr(-w / 2 - m, -h / 2 - m, w + 2 * m, h + 2 * m, 8); x.fill(); x.shadowColor = 'transparent';
  if (glow) { x.strokeStyle = glow; x.lineWidth = 14; rr(-w / 2 - m - 9, -h / 2 - m - 9, w + 2 * m + 18, h + 2 * m + 18, 14); x.stroke(); }
  x.strokeStyle = 'rgba(70,44,8,.75)'; x.lineWidth = 5; x.strokeRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4);
  x.fillStyle = '#fff'; x.fillRect(-w / 2, -h / 2, w, h);
  const ar = f.width / f.height, fw = Math.min(w, h * ar), fh = fw / ar, cover = Math.abs(ar - w / h) < .6; // near sizes are stretched slightly less than 10 %, square flags stay square
  if (cover) x.drawImage(f, -w / 2, -h / 2, w, h); else { x.fillStyle = '#e9e2d0'; x.fillRect(-w / 2, -h / 2, w, h); x.drawImage(f, -fw / 2, -fh / 2, fw, fh); }
  g = x.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, 'rgba(255,255,255,.20)'); g.addColorStop(.35, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-w / 2, -h / 2, w, h); x.restore();
}
/* Text. Words between * * are gold. */
const font = (s, fam) => fam === 'serif' ? `900 ${s}px "Playfair Display"` : `${fam || 800} ${s}px Inter, "Noto Sans JP"`;
function text(str, X, Y, size, o = {}) {
  const { fam = 'serif', color = INK, max = 900, align = 'center', alpha = 1, scale = 1, rot = 0, outline = true } = o; const parts = str.split('*'); let s = size;
  x.save(); x.globalAlpha *= alpha; x.font = font(s, fam); while (x.measureText(parts.join('')).width > max && s > 20) x.font = font(--s, fam);
  const w = x.measureText(parts.join('')).width; x.translate(X, Y); x.rotate(rot); x.scale(scale, scale); x.textBaseline = 'middle'; x.textAlign = 'left'; let q = align === 'center' ? -w / 2 : 0;
  parts.forEach((p, i) => { if (outline) { x.lineJoin = 'round'; x.lineWidth = s * .16; x.strokeStyle = 'rgba(5,9,22,.85)'; x.strokeText(p, q, 0); } x.fillStyle = i % 2 ? GOLD : color; x.fillText(p, q, 0); q += x.measureText(p).width; });
  x.restore(); return { w, s };
}
function title(l1, l2, t = 9) { const k = back(prog(t, -.25, .45)); text(l1, CX, 178, 92, { scale: k }); if (l2) text(l2, CX, 284, 76, { scale: k }); }
// Countdown bar with a gold star at its end. k = part of the time left.
function timer(k, y = 372) {
  if (k <= 0) return; const w = 640, X = CX - w / 2; x.fillStyle = 'rgba(5,9,22,.65)'; rr(X - 6, y - 15, w + 12, 30, 15); x.fill(); x.fillStyle = k < .3 ? RED : GOLD; rr(X, y - 9, Math.max(18, w * k), 18, 9); x.fill();
  x.fillStyle = '#fff'; circle(X + Math.max(18, w * k) - 9, y, 15); x.fill();
}
function dots(n, of, y = 430) { for (let i = 0; i < of; i++) { circle(CX + (i - (of - 1) / 2) * 44, y, 10); x.fillStyle = i <= n ? GOLD : 'rgba(255,255,255,.25)'; x.fill(); } }
function stamp(str, X, Y, k, color = RED, size = 86) { if (k <= 0) return; const s = lerp(2.4, 1, ease(k)); x.save(); x.globalAlpha *= clamp(k * 2); x.translate(X, Y); x.rotate(-.16); x.scale(s, s); x.font = font(size, 900); const w = x.measureText(str).width + 50; x.fillStyle = color; rr(-w / 2, -size * .68, w, size * 1.36, 16); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 7; rr(-w / 2 + 9, -size * .68 + 9, w - 18, size * 1.36 - 18, 10); x.stroke(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(str, 0, size * .04); x.restore(); }
function bubble(str, X, Y, k, o = {}) {
  if (k <= 0) return; const { size = 76, sub = '', max = 800, tail = 0 } = o; x.save(); x.translate(X, Y); const s = back(k); x.scale(s, s); let z = size; x.font = font(z, 900); while (x.measureText(str).width > max && z > 24) x.font = font(--z, 900);
  const w = Math.max(x.measureText(str).width, 200) + 80, h = z * 1.5 + (sub ? 62 : 24); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 26; x.shadowOffsetY = 12; x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(-w / 2, -h, w, h, 44); x.moveTo(tail - 34, -4); x.lineTo(tail, 58); x.lineTo(tail + 38, -4); x.fill(); x.shadowColor = 'transparent';
  x.fillStyle = NAVY; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(str, 0, -h + z * .5 + (sub ? 34 : h / 2 - z * .5 + 2)); if (sub) { x.font = font(40, 600); x.fillStyle = '#8b6a24'; x.fillText(sub, 0, -44); } x.restore();
}
function confetti(t, X, Y, n = 60) { if (t <= 0 || t > 2.2) return; x.save(); for (let i = 0; i < n; i++) { const a = rnd(i) * 6.28, v = 300 + rnd(i + 99) * 620, px = X + Math.cos(a) * v * t * (1 - t * .18), py = Y + Math.sin(a) * v * t * .8 - 260 * t + 620 * t * t; x.save(); x.globalAlpha = clamp((2.2 - t) * 1.6); x.translate(px, py); x.rotate(i + t * 7); x.scale(1, Math.cos(t * 9 + i)); x.fillStyle = [GOLD, '#fff', RED, '#4aa3df', GREEN][i % 5]; x.fillRect(-9, -6, 18, 12); x.restore(); } x.restore(); }

// Brings the whole track to about -17 dB RMS and rounds the peaks softly.
function loud(b, rms = .14) { const a = [0, 1].map((k) => b.getChannelData(k)); let s = 0; for (const d of a) for (const v of d) s += v * v; const g = rms / Math.sqrt(s / (2 * a[0].length)); for (const d of a) for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * g); return b; }
/* Sound: everything is synthesised here, so there are no third-party samples. */
const SR = 48000;
async function mix(scene) {
  const c = new OfflineAudioContext(2, Math.ceil(scene.total * SR), SR), m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 5; m.connect(c.destination);
  const env = (t, a, d, v, to = m) => { const n = c.createGain(); n.gain.setValueAtTime(.0001, t); n.gain.linearRampToValueAtTime(v, t + a); n.gain.exponentialRampToValueAtTime(.0001, t + a + d); n.connect(to); return n; };
  const tone = (t, f0, f1, d, v, type = 'sine', to) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(env(t, .005, d, v, to)); o.start(t); o.stop(t + d + .05); };
  const nb = c.createBuffer(1, SR * 2, SR), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = rnd(i) * 2 - 1;
  const hiss = (t, d, v, f, type = 'bandpass', a = .01) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const q = c.createBiquadFilter(); q.type = type; q.frequency.value = f; s.connect(q).connect(env(t, a, d, v)); s.start(t, rnd(t)); s.stop(t + a + d + .05); };
  const hz = (n) => 440 * 2 ** ((n - 69) / 12);
  const A = { c, m, env, tone, hiss, hz, pop: (t, k = 1) => tone(t, 380 * k, 900 * k, .09, .3), tick: (t, k = 1) => { tone(t, 1500 * k, 1300 * k, .04, .16, 'triangle'); hiss(t, .02, .1, 5000); },
    whoosh: (t, d = .3) => hiss(t, d, .3, 900, 'bandpass', d * .5), thud: (t) => { tone(t, 170, 50, .28, .7); hiss(t, .07, .3, 700); }, win: (t) => [72, 76, 79, 84].forEach((n, i) => { tone(t + i * .075, hz(n), hz(n), .42, .2, 'triangle'); tone(t + i * .075, hz(n + 12), hz(n + 12), .25, .07); }), buzz: (t) => { tone(t, 150, 110, .3, .22, 'square'); } };
  // Light marimba and bass loop under everything: 112 bpm, C - Am - F - G.
  const bus = c.createGain(); bus.gain.value = scene.music ?? .5; bus.connect(m); const B = 60 / 112 / 2, ch = [[48, 64, 67, 72], [45, 60, 64, 69], [41, 60, 65, 69], [43, 59, 62, 67]], pat = [1, 0, 2, 3, 0, 2, 1, 3];
  for (let i = 0; i * B < scene.total - .1; i++) { const t = i * B, k = ch[Math.floor(i / 8) % 4]; if (i % 4 === 0) tone(t, hz(k[0]), hz(k[0]), .34, .34, 'triangle', bus); const p = pat[i % 8]; if (p) { const f = hz(k[p] + 12); tone(t, f, f, .22, .13, 'sine', bus); tone(t, f * 4, f * 4, .05, .035, 'sine', bus); } if (i % 2) tone(t, 6200, 5200, .02, .018, 'square', bus); }
  scene.sfx(A); return loud(await c.startRendering());
}

const L = (en, es) => (lang === 'es' ? es : en);
const kit = { x, W, H, CX, lang, L, clamp, lerp, prog, ease, inout, back, rnd, blink, flags, repaint, ball, room, framed, text, title, timer, dots, stamp, bubble, confetti, circle, oval, rr, mk, GOLD, INK, RED, GREEN, NAVY };
const scene = mod.default(kit);
window.renderAtTime = (t) => { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, W, H); scene.draw(t); };
window.mix = () => mix(scene); Object.assign(window, { total: scene.total, beats: scene.beats, facts: scene.facts || null });
// Frame by frame path for the cloud (JPEG as base64) and a real-time recorder for a PC with Chrome.
const b64 = (b) => new Promise((q) => { const f = new FileReader(); f.onload = () => q(f.result.split(',')[1]); f.readAsDataURL(b); });
window.frame = async (t) => { window.renderAtTime(t); return b64(await new Promise((q) => out.toBlob(q, 'image/jpeg', .93))); };
const peak = (a) => { let p = 0; for (let k = 0; k < 2; k++) for (const v of a.getChannelData(k)) p = Math.max(p, Math.abs(v)); return p; };
// The first encoder of a browser loses about a second of frames while it starts: a throwaway recording takes that hit.
async function warmUp() { const rec = new MediaRecorder(out.captureStream(30), { mimeType: 'video/mp4;codecs=avc1.640028', videoBitsPerSecond: 12e6 }); rec.start(); const t0 = performance.now(); await new Promise((q) => { const f = () => { const t = (performance.now() - t0) / 1000; if (t > 5) return q(); window.renderAtTime(t / 5 * scene.total); requestAnimationFrame(f); }; f(); }); await new Promise((q) => { rec.onstop = q; rec.stop(); }); }
window.record = async (file) => {
  await warmUp();
  const audio = await mix(scene), pk = peak(audio), ac = new AudioContext({ sampleRate: SR }); await ac.resume(); const src = ac.createBufferSource(); src.buffer = audio; const v = ac.createGain(); v.gain.value = .8 / pk; const dst = ac.createMediaStreamDestination(); src.connect(v).connect(dst); window.renderAtTime(0);
  const st = new MediaStream([...out.captureStream(30).getVideoTracks(), ...dst.stream.getAudioTracks()]), rec = new MediaRecorder(st, { mimeType: 'video/mp4;codecs=avc1.640028,mp4a.40.2', videoBitsPerSecond: 12e6, audioBitsPerSecond: 192e3 }), parts = []; rec.ondataavailable = (e) => parts.push(e.data);
  rec.start(); const t0 = ac.currentTime + .1; src.start(t0); let n = 0, last = 0, worst = 0; await new Promise((res) => { const f = () => { const t = ac.currentTime - t0; if (t >= scene.total) return res(); window.renderAtTime(Math.max(0, t)); n++; worst = Math.max(worst, t - last); last = t; requestAnimationFrame(f); }; f(); });
  await new Promise((r) => { rec.onstop = r; rec.stop(); }); await fetch(`/save/${file}`, { method: 'POST', body: new Blob(parts) }); return { total: scene.total, fps: +(n / scene.total).toFixed(1), worstGap: +worst.toFixed(3), peak: +pk.toFixed(2) };
};
window.sheet = async (times, file) => { const n = 6, w = 324, h = 576, c = mk(w * Math.min(n, times.length), h * Math.ceil(times.length / n)), g = c.getContext('2d'); times.forEach((t, i) => { window.renderAtTime(t); g.drawImage(out, (i % n) * w, Math.floor(i / n) * h, w, h); g.fillStyle = '#f0f'; g.font = '18px Arial'; g.fillText(t.toFixed(1), (i % n) * w + 6, Math.floor(i / n) * h + 20); }); await fetch(`/save/${file}`, { method: 'POST', body: await new Promise((r) => c.toBlob(r)) }); };
mod.flags.forEach(skin); for (let t = 0; t < scene.total; t += .5) window.renderAtTime(t); // everything is prepared before a recording starts
window.ready = true;
