class MovingPlatform {
  constructor(t) {
    this.w = t.w * TS; this.h = 8;
    this.x0 = t.x; this.y0 = t.y; this.x = t.x; this.y = t.y;
    this.axis = t.axis || 'x'; this.range = t.range * TS; this.speed = t.speed || 0.6;
    this.d = 0; this.dir = 1; this.dx = 0; this.dy = 0; this.wait = 0;
  }

  update() {
    const ox = this.x, oy = this.y;
    if (this.wait > 0) this.wait--;
    else {
      this.d += this.dir * this.speed;
      if (this.d >= this.range) { this.d = this.range; this.dir = -1; this.wait = 40; }
      else if (this.d <= 0) { this.d = 0; this.dir = 1; this.wait = 40; }
    }
    if (this.axis === 'x') this.x = this.x0 + this.d; else this.y = this.y0 - this.d;
    this.dx = this.x - ox; this.dy = this.y - oy;
  }

  draw(ctx) {
    const x = Math.round(this.x - Camera.x), y = Math.round(this.y - Camera.y), w = this.w;
    ctx.fillStyle = '#3a2810'; ctx.fillRect(x, y, w, 10);
    ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x + 1, y + 1, w - 2, 8);
    ctx.fillStyle = '#b8843f'; ctx.fillRect(x + 1, y + 1, w - 2, 2);
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x + 1, y + 6, w - 2, 3);
    ctx.fillStyle = '#6a4420';
    for (let i = 6; i < w - 8; i += 9) ctx.fillRect(x + i, y + 4, 5, 1);
    ctx.fillStyle = '#e0c890'; ctx.fillRect(x, y + 1, 4, 8); ctx.fillRect(x + w - 4, y + 1, 4, 8);
    ctx.fillStyle = '#b8945a'; ctx.fillRect(x + 1, y + 3, 2, 4); ctx.fillRect(x + w - 3, y + 3, 2, 4);
    ctx.fillStyle = '#3a2810'; ctx.fillRect(x, y, 4, 1); ctx.fillRect(x, y + 9, 4, 1);
    ctx.fillRect(x + w - 4, y, 4, 1); ctx.fillRect(x + w - 4, y + 9, 4, 1);
    ctx.fillStyle = '#4cd23c';
    for (let i = 8; i < w - 8; i += 14) ctx.fillRect(x + i, y - 1, 3, 1);
  }
}

function drawVine(ctx, t, players, time) {
  const sx = t.x + 4, sy = t.y + 4;
  let ex = sx + Math.sin(time / 40 + t.x) * 2, ey = sy + t.len;
  const p = players.find(q => q.hook && q.hook.ref === t && !q.dead);
  if (p) { ex = p.cx; ey = p.y + 3; }
  const n = Math.max(1, Math.floor(Math.hypot(ex - sx, ey - sy) / 2));
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const x = Math.round(sx + (ex - sx) * f - Camera.x), y = Math.round(sy + (ey - sy) * f - Camera.y);
    ctx.fillStyle = '#145018'; ctx.fillRect(x - 1, y, 3, 2);
    ctx.fillStyle = '#3fa34d'; ctx.fillRect(x, y, 1, 2);
    if (i % 6 === 3) {
      const side = (i / 6) % 2 ? 1 : -1;
      for (let k = 0; k < 6; k++) {
        const w = k === 0 || k === 5 ? 1 : 3;
        ctx.fillStyle = '#145018'; ctx.fillRect(x + side * (k + 1) - (w > 1 ? 1 : 0), y + k * 1.5 | 0, w, 2);
        if (w > 1) { ctx.fillStyle = k % 2 ? '#4cd23c' : '#7be85a'; ctx.fillRect(x + side * (k + 1), y + (k * 1.5 | 0), 1, 2); }
      }
    }
  }
}

function drawWaterfallTile(ctx, px, py, fr) {
  ctx.fillStyle = '#2f6be0'; ctx.fillRect(px, py, TS, TS);
  for (let y = 0; y < TS; y += 4) {
    const k = ((y >> 2) + fr) % 4;
    ctx.fillStyle = k === 0 ? '#ffffff' : k === 1 ? '#9fd0ff' : '#3f86f0';
    ctx.fillRect(px, py + y, TS, 2);
    ctx.fillStyle = '#1f4ab8';
    for (let x = (k % 2) * 4; x < TS; x += 8) ctx.fillRect(px + x, py + y + 2, 3, 2);
  }
  ctx.fillStyle = '#1f3a9c'; ctx.fillRect(px, py, 1, TS); ctx.fillRect(px + TS - 1, py, 1, TS);
}

function drawLogTile(ctx, px, py, first, last) {
  ctx.fillStyle = '#3a2810'; ctx.fillRect(px, py, TS, 11);
  ctx.fillStyle = '#8b5a2b'; ctx.fillRect(px, py + 1, TS, 9);
  ctx.fillStyle = '#b8843f'; ctx.fillRect(px, py + 1, TS, 2);
  ctx.fillStyle = '#5a3a1a'; ctx.fillRect(px, py + 7, TS, 3);
  ctx.fillStyle = '#6a4420'; ctx.fillRect(px + 3, py + 4, 5, 1); ctx.fillRect(px + 10, py + 5, 4, 1);
  if (first) { ctx.fillStyle = '#e0c890'; ctx.fillRect(px, py + 1, 4, 9); ctx.fillStyle = '#b8945a'; ctx.fillRect(px + 1, py + 3, 2, 4); }
  if (last) { ctx.fillStyle = '#e0c890'; ctx.fillRect(px + TS - 4, py + 1, 4, 9); ctx.fillStyle = '#b8945a'; ctx.fillRect(px + TS - 3, py + 3, 2, 4); }
  ctx.fillStyle = '#4cd23c'; ctx.fillRect(px + 6, py - 1, 3, 1);
}

function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function seeded(seed) {
  let s = seed;
  return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

function pixEllipse(g, cx, cy, rx, ry, fill, edge) {
  for (let y = -ry; y <= ry; y++) {
    const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    g.fillStyle = edge; g.fillRect(cx - hw, cy + y, hw * 2 + 1, 1);
    if (hw > 1 && Math.abs(y) < ry) { g.fillStyle = fill; g.fillRect(cx - hw + 1, cy + y, hw * 2 - 1, 1); }
  }
}

function leafShape(g, cx, cy, rx, ry, c, ang) {
  const ca = Math.cos(ang), sa = Math.sin(ang), R = rx + 2;
  const inside = (dx, dy) => {
    const u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
    const t = Math.abs(u) / rx;
    return t <= 1 && Math.abs(v) <= ry * (1 - Math.pow(t, 1.7)) + 0.4;
  };
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    if (!inside(dx, dy)) continue;
    const u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
    const edge = !inside(dx - 1, dy) || !inside(dx + 1, dy) || !inside(dx, dy - 1) || !inside(dx, dy + 1);
    let col = v < 0 ? c.hi : c.mid;
    if (edge || Math.abs(v) < 0.6) col = c.edge;
    else if (Math.round(u + Math.abs(v) * 1.2) % 4 === 0) col = c.edge;
    g.fillStyle = col; g.fillRect(cx + dx, cy + dy, 1, 1);
  }
}

const TRUNKS = [
  { x: 14, w: 22, c: ['#e0d0a0', '#bfae7e', '#8a7a58'] },
  { x: 88, w: 18, c: ['#9aaac8', '#7a8aa8', '#4a5a78'] },
  { x: 142, w: 24, c: ['#e0d0a0', '#bfae7e', '#8a7a58'] },
  { x: 214, w: 18, c: ['#9aaac8', '#7a8aa8', '#4a5a78'] },
];

const Backgrounds = {};

function buildBackground(name) {
  if (Backgrounds[name]) return Backgrounds[name].build();
  if (name !== 'jungle') return null;
  const r = seeded(7);
  const hills = mkCanvas(256, 110);
  const hg = hills.getContext('2d');
  for (let x = 0; x < 256; x++) {
    const a = 2 * Math.PI * x / 256;
    const h1 = Math.round(52 + 22 * Math.sin(a * 2 + 1) + 10 * Math.sin(a * 5));
    hg.fillStyle = '#5a4aa0'; hg.fillRect(x, 110 - h1, 1, h1);
    hg.fillStyle = '#7a62c0'; hg.fillRect(x, 110 - h1, 1, 2);
    const h2 = Math.round(30 + 12 * Math.sin(a * 3 + 2) + 6 * Math.sin(a * 9));
    hg.fillStyle = '#1f5a3a'; hg.fillRect(x, 110 - h2, 1, h2);
    hg.fillStyle = '#2e8a4a'; hg.fillRect(x, 110 - h2, 1, 2);
  }

  const sky = mkCanvas(W, H);
  const sg = sky.getContext('2d');
  const bands = ['#1f3fe0', '#2f5ff0', '#4f86f5', '#7fb0ff', '#a8d0ff'];
  const bh = 36;
  bands.forEach((c, i) => { sg.fillStyle = c; sg.fillRect(0, i * bh, W, i === bands.length - 1 ? H : bh); });
  for (let i = 1; i < bands.length; i++) {
    for (let y = i * bh - 6; y < i * bh + 6; y += 2) for (let x = 0; x < W; x += 2) {
      sg.fillStyle = ((x >> 1) + (y >> 1)) % 2 ? bands[i] : bands[i - 1];
      sg.fillRect(x, y, 2, 2);
    }
  }

  const trunks = mkCanvas(256, H);
  const tg = trunks.getContext('2d');
  for (const t of TRUNKS) {
    const [hi, base, sh] = t.c, x = t.x, w = t.w;
    tg.fillStyle = '#2a2230'; tg.fillRect(x - 1, 0, w + 2, H);
    tg.fillStyle = base; tg.fillRect(x, 0, w, H);
    tg.fillStyle = hi; tg.fillRect(x + 2, 0, 3, H);
    tg.fillStyle = sh; tg.fillRect(x + w - 5, 0, 4, H);
    for (let y = 24; y < H; y += 7 + Math.floor(r() * 8)) {
      tg.fillStyle = sh; tg.fillRect(x + 6 + Math.floor(r() * (w - 14)), y, 1, 3 + Math.floor(r() * 3));
    }
    for (let k = 0; k < 2; k++) {
      const ky = 60 + Math.floor(r() * 120);
      pixEllipse(tg, x + Math.floor(w / 2), ky, 4, 5, sh, '#2a2230');
      tg.fillStyle = hi; tg.fillRect(x + Math.floor(w / 2) - 1, ky - 1, 2, 2);
    }
    const sy = 90 + Math.floor(r() * 50);
    tg.fillStyle = '#2a2230'; tg.fillRect(x + w, sy - 1, 9, 7);
    tg.fillStyle = base; tg.fillRect(x + w, sy, 7, 5);
    tg.fillStyle = hi; tg.fillRect(x + w + 6, sy, 2, 5);
  }

  const canopy = mkCanvas(256, 64);
  const cg = canopy.getContext('2d');
  cg.fillStyle = '#14501c'; cg.fillRect(0, 0, 256, 18);
  const rows = [
    { cy: 8, pal: { hi: '#2e9a3a', mid: '#1f7a2a', edge: '#0f3a14' }, rx: [13, 17], ry: [4, 5] },
    { cy: 18, pal: { hi: '#4cd23c', mid: '#2e9a3a', edge: '#145018' }, rx: [12, 16], ry: [4, 5] },
    { cy: 28, pal: { hi: '#7be85a', mid: '#4cd23c', edge: '#1f7a2a' }, rx: [12, 16], ry: [4, 5] },
    { cy: 38, pal: { hi: '#4cd23c', mid: '#2e9a3a', edge: '#145018' }, rx: [11, 15], ry: [4, 5] },
    { cy: 48, pal: { hi: '#7be85a', mid: '#4cd23c', edge: '#1f7a2a' }, rx: [10, 14], ry: [3, 5] },
    { cy: 57, pal: { hi: '#4cd23c', mid: '#2e9a3a', edge: '#145018' }, rx: [9, 13], ry: [3, 4] },
  ];
  rows.forEach((row, ri) => {
    for (let x = (ri * 5) % 16; x < 256 + 20; x += 11) {
      const cx = x + Math.floor(r() * 6) - 3, cy = row.cy + Math.floor(r() * 5) - 2;
      const rx = row.rx[0] + Math.floor(r() * (row.rx[1] - row.rx[0])), ry = row.ry[0] + Math.floor(r() * (row.ry[1] - row.ry[0]));
      const ang = (0.55 + r() * 0.55) * ((((x / 11) | 0) + ri) % 2 ? 1 : -1);
      for (const off of [0, -256, 256]) leafShape(cg, cx + off, cy, rx, ry, row.pal, ang);
    }
  });

  return { sky, hills, trunks, canopy };
}

function drawJungleBackground(ctx, bg) {
  ctx.drawImage(bg.sky, 0, 0);
  const lay = (img, par, y) => {
    const off = -(Math.floor(Camera.x * par) % 256);
    for (let x = off; x < W; x += 256) ctx.drawImage(img, x, y);
  };
  lay(bg.hills, 0.2, 90);
  lay(bg.trunks, 0.45, 0);
  lay(bg.canopy, 0.45, 0);
}
