// Silhouettes built from the real image (shared by template.html and review.html).
// mode 'alpha': the image's own transparency is the mask (country shapes, logos).
const loadImg = src => new Promise((res, rej) => {
  const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => rej(new Error('image failed: ' + src)); i.src = src;
});
/* Silhouette from the real image (prototype; CI will use a segmentation model after audit).
   mode 'flood': background = region connected to the chosen edges with similar colour (or transparent).
   mode 'light': foreground = light pixels (white symbol on a coloured logo). crop = [x, y, w, h] fractions. */
async function makeSilhouette(src, opt = {}) {
  if (opt.mode === 'alpha' && !opt.crop) { await loadImg(src); return src; } // the file's transparency is already the mask
  const img = await loadImg(src);
  const [cx, cy, cw, ch] = opt.crop || [0, 0, 1, 1];
  const sx = cx * img.naturalWidth, sy = cy * img.naturalHeight, sw = cw * img.naturalWidth, sh = ch * img.naturalHeight;
  const W = 640, H = Math.round(W * sh / sw);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  const d = ctx.getImageData(0, 0, W, H), p = d.data, fg = new Uint8Array(W * H);
  const lum = i => 0.299 * p[i * 4] + 0.587 * p[i * 4 + 1] + 0.114 * p[i * 4 + 2];
  if (opt.mode === 'alpha') {
    for (let i = 0; i < W * H; i++) fg[i] = p[i * 4 + 3] > 128 ? 1 : 0;
  } else if (opt.mode === 'light') {
    for (let i = 0; i < W * H; i++) fg[i] = p[i * 4 + 3] > 128 && lum(i) > 200 ? 1 : 0;
  } else {
    const bg = new Uint8Array(W * H), stack = [], edges = opt.edges || 'tlrb', tol = opt.tol ?? 22, seedTol = opt.seedTol ?? 70;
    const clear = i => p[i * 4 + 3] < 40;
    const dist = (a, b) => Math.abs(p[a * 4] - p[b * 4]) + Math.abs(p[a * 4 + 1] - p[b * 4 + 1]) + Math.abs(p[a * 4 + 2] - p[b * 4 + 2]);
    const seeds = [];
    for (let x = 0; x < W; x++) { if (edges.includes('t')) seeds.push(x); if (edges.includes('b')) seeds.push((H - 1) * W + x); }
    for (let y = 0; y < H; y++) { if (edges.includes('l')) seeds.push(y * W); if (edges.includes('r')) seeds.push(y * W + W - 1); }
    const opaque = seeds.filter(i => !clear(i));
    const avg = [0, 1, 2].map(k => opaque.reduce((s, i) => s + p[i * 4 + k], 0) / Math.max(1, opaque.length));
    const nearSeed = i => Math.abs(p[i * 4] - avg[0]) + Math.abs(p[i * 4 + 1] - avg[1]) + Math.abs(p[i * 4 + 2] - avg[2]) < seedTol * 3;
    // Each background region keeps the colour of the edge seed it grew from (handles gradient / two-tone backdrops).
    const ref = new Int32Array(W * H).fill(-1), minLum = opt.minSeedLum ?? 0;
    const nearRef = (n, s) => opt.localRef ? dist(n, s) < seedTol * 3 : nearSeed(n);
    for (const s of seeds) if (clear(s) || (lum(s) >= minLum && (opt.localRef || nearSeed(s)))) { bg[s] = 1; ref[s] = s; stack.push(s); }
    while (stack.length) {
      const i = stack.pop(), x = i % W, y = (i / W) | 0;
      for (const n of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) {
        if (n < 0 || bg[n]) continue;
        if ((clear(n) && clear(i)) || (!clear(n) && !clear(i) && dist(i, n) < tol && nearRef(n, ref[i]))) { bg[n] = 1; ref[n] = ref[i]; stack.push(n); }
      }
    }
    for (let i = 0; i < W * H; i++) fg[i] = bg[i] ? 0 : 1;
  }
  for (let i = 0; i < W * H; i++) { p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = 0; p[i * 4 + 3] = fg[i] ? 255 : 0; }
  ctx.putImageData(d, 0, 0);
  const o = document.createElement('canvas'); o.width = W * 2; o.height = H * 2;
  const octx = o.getContext('2d'); octx.filter = 'blur(1.2px)'; octx.drawImage(c, 0, 0, W * 2, H * 2);
  return o.toDataURL('image/png');
}
