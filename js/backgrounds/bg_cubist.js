// Tło „Niska Woda” (poziom 9): kubizm w duchu Picassa z lat 1907–1920.
// Rozbite płaszczyzny o płaskich wypełnieniach i ostrym konturze: niebo z trójkątów,
// twarz z profilu i en face naraz, gitara, arlekinowe romby, domki jak w Horcie,
// a na wierzchu ciemne odłamki skały. Warstwy ruszają się z różną prędkością
// (także w pionie), a odblaski na twarzy migoczą w draw().

Backgrounds.cubist = (() => {
  const LH = H + 48;
  const OUT = '#120e0c';

  const hex = s => {
    const n = parseInt(s.slice(1), 16);
    return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
  };

  const surf = (w, h) => {
    const c = mkCanvas(w, h);
    const g = c.getContext('2d');
    const img = g.createImageData(w, h);
    return { c, g, img, d: new Uint32Array(img.data.buffer), w, h };
  };
  const flush = s => { s.g.putImageData(s.img, 0, 0); return s.c; };
  const put = (s, x, y, col) => {
    if (y < 0 || y >= s.h) return;
    s.d[y * s.w + ((x % s.w) + s.w) % s.w] = col;
  };

  const line = (s, x0, y0, x1, y1, col) => {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      put(s, x0, y0, col);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  };

  const poly = (s, pts, fill, edge) => {
    if (fill) {
      const f = hex(fill);
      let y0 = Infinity, y1 = -Infinity;
      for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(s.h - 1, Math.ceil(y1)); y++) {
        const yc = y + 0.5, xs = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
        }
        xs.sort((p, q) => p - q);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          for (let x = Math.ceil(xs[k] - 0.5); x < xs[k + 1] - 0.5; x++) put(s, x, y, f);
        }
      }
    }
    if (edge) {
      const e = hex(edge);
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        line(s, a[0], a[1], b[0], b[1], e);
      }
    }
  };

  const disc = (s, cx, cy, r, fill, edge) => {
    const f = hex(fill), e = hex(edge);
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = x * x + y * y;
      if (d <= r * r + r * 0.6) put(s, cx + x, cy + y, d >= (r - 1) * (r - 1) + 1 ? e : f);
    }
  };

  const ngon = (cx, cy, rx, ry, n, rot) => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = rot + i * 2 * Math.PI / n;
      pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return pts;
  };

  const xf = (pts, ox, oy, ang) => {
    const c = Math.cos(ang), s = Math.sin(ang);
    return pts.map(([x, y]) => [ox + x * c - y * s, oy + x * s + y * c]);
  };

  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

  // niebo: siatka trójkątów o zmąconych wierzchołkach, od błękitu u góry do brązu u dołu
  const buildSky = () => {
    const r = seeded(909);
    const s = surf(384, LH);
    const cw = 48, ch = 44, cols = 8, rows = Math.ceil(LH / ch) + 1;
    const pt = [];
    for (let i = 0; i < cols; i++) {
      pt.push([]);
      for (let j = 0; j <= rows; j++) pt[i].push([Math.round((r() - 0.5) * 22), Math.round((r() - 0.5) * 18)]);
    }
    const P = (i, j) => { const o = pt[i % cols][j]; return [i * cw + o[0], j * ch + o[1]]; };
    const bands = [
      ['#1c2a44', '#223250', '#2a3b5c'],
      ['#2a3b5c', '#34476b', '#2f3f5a'],
      ['#34476b', '#3b3a4a', '#2f3f5a', '#4a3e38'],
      ['#3b3a4a', '#4a3e38', '#3a3028', '#34476b'],
      ['#3a2c22', '#4a3a2a', '#2a2420', '#5a4630'],
    ];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
      const band = bands[Math.min(bands.length - 1, Math.floor(j * bands.length / rows))];
      const flip = r() < 0.5;
      const tris = flip ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
      for (const t of tris) poly(s, t, pick(r, band), '#141c2c');
    }
    return flush(s);
  };

  // twarz z profilu i en face naraz oraz gitara, okres 512 px
  const buildFace = () => {
    const s = surf(512, LH);
    // szyja i ramiona
    poly(s, [[116, 184], [150, 206], [190, 180], [250, 236], [60, 252], [70, 204]], '#3a2c22', OUT);
    poly(s, [[150, 206], [190, 180], [250, 236], [160, 240]], '#4a3a2a', OUT);
    // włosy
    poly(s, [[188, 48], [216, 38], [210, 90], [200, 84]], '#2a3b5c', OUT);
    poly(s, [[100, 70], [84, 50], [114, 42]], '#2a3b5c', OUT);
    // połowa z profilu
    poly(s, [[150, 30], [112, 44], [98, 70], [100, 96], [80, 122], [98, 130], [100, 142], [112, 150], [116, 184], [150, 206]], '#a07a3c', OUT);
    // połowa en face
    poly(s, [[150, 30], [188, 48], [200, 84], [196, 130], [186, 176], [150, 206]], '#5c7396', OUT);
    poly(s, [[150, 120], [196, 130], [186, 176], [150, 206]], '#46597a', OUT);
    poly(s, [[112, 44], [150, 30], [150, 70], [104, 74]], '#c0994f', OUT);
    poly(s, [[150, 30], [188, 48], [196, 70], [150, 70]], '#7a92b4', OUT);
    // policzek i nos
    poly(s, [[100, 96], [150, 100], [150, 150], [116, 150], [100, 142]], '#8a6a3a', OUT);
    poly(s, [[80, 122], [100, 96], [150, 100], [142, 128], [98, 130]], '#7a5a2c', OUT);
    poly(s, [[150, 70], [160, 70], [168, 132], [150, 138]], '#8a6a3a', OUT);
    // oko od frontu i oko z profilu
    poly(s, [[158, 84], [176, 72], [196, 82], [176, 94]], '#e0d2a8', OUT);
    disc(s, 177, 83, 5, '#1c2a44', OUT);
    disc(s, 177, 83, 2, '#e0d2a8', OUT);
    poly(s, [[110, 78], [136, 84], [112, 94]], '#e0d2a8', OUT);
    disc(s, 123, 85, 3, '#1c2a44', OUT);
    // usta, rozsunięte na dwie płaszczyzny
    poly(s, [[118, 160], [166, 150], [172, 160], [124, 174]], '#8a4a3e', OUT);
    poly(s, [[124, 166], [168, 156], [170, 160], [126, 170]], '#c98a7a', null);
    // linie konstrukcyjne
    line(s, 98, 70, 200, 84, OUT);
    line(s, 150, 30, 150, 206, OUT);
    line(s, 100, 142, 196, 130, OUT);
    // gitara przechylona w prawo
    const T = (pts, a) => xf(pts, 410, 150, a);
    const a = -0.42;
    poly(s, T([[-4, -112], [4, -112], [5, -30], [-5, -30]], a), '#3a2c22', OUT);
    poly(s, T([[-8, -126], [8, -126], [6, -108], [-6, -108]], a), '#5a4630', OUT);
    poly(s, T(ngon(0, -12, 28, 24, 7, 0.3), a), '#b08a46', OUT);
    poly(s, T(ngon(0, 26, 38, 34, 8, 0.4), a), '#4a5f80', OUT);
    poly(s, T([[0, -36], [26, -20], [30, 6], [0, 8]], a), '#8a6a3a', OUT);
    poly(s, T([[0, 8], [32, 4], [38, 40], [8, 60]], a), '#34476b', OUT);
    const hole = xf([[0, 12]], 410, 150, a)[0];
    disc(s, Math.round(hole[0]), Math.round(hole[1]), 9, '#120e0c', '#c0994f');
    for (const dx of [-3, -1, 1, 3]) {
      const p0 = xf([[dx, -110]], 410, 150, a)[0], p1 = xf([[dx * 1.6, 56]], 410, 150, a)[0];
      line(s, p0[0], p0[1], p1[0], p1[1], hex('#e0d2a8'));
    }
    // butelka obok
    poly(s, [[300, 236], [300, 160], [306, 140], [306, 120], [316, 120], [316, 140], [322, 160], [322, 236]], '#34476b', OUT);
    poly(s, [[311, 160], [322, 160], [322, 236], [311, 236]], '#27385a', OUT);
    poly(s, [[304, 176], [318, 172], [318, 204], [304, 208]], '#e0d2a8', OUT);
    return flush(s);
  };

  // odblaski nakładane na twarz, migoczą w draw()
  const buildGlint = () => {
    const s = surf(512, LH);
    const L = '#e0d2a8';
    poly(s, [[112, 44], [150, 30], [150, 52]], L, null);
    poly(s, [[188, 48], [196, 70], [170, 62]], L, null);
    poly(s, [[100, 96], [124, 98], [110, 118]], L, null);
    poly(s, [[388, 128], [406, 118], [398, 150]], L, null);
    poly(s, [[310, 140], [314, 124], [316, 150]], L, null);
    return flush(s);
  };

  // rozbite płaszczyzny, romby arlekina i butelka, okres 384 px
  const buildShards = () => {
    const r = seeded(1907);
    const s = surf(384, LH);
    const cols = ['#2f3f5a', '#3b4a68', '#4a3e38', '#5a4630', '#3b3a4a', '#4a5f80', '#6b5430'];
    for (let i = 0; i < 18; i++) {
      const cx = Math.floor(r() * 384), cy = 20 + Math.floor(r() * (LH - 40));
      const n = 3 + Math.floor(r() * 3), rad = 22 + r() * 44, rot = r() * 6.28;
      const pts = [];
      for (let k = 0; k < n; k++) {
        const ang = rot + k * 2 * Math.PI / n + (r() - 0.5) * 0.7;
        pts.push([cx + Math.cos(ang) * rad * (0.6 + r() * 0.5), cy + Math.sin(ang) * rad * (0.6 + r() * 0.5)]);
      }
      poly(s, pts, pick(r, cols), '#161210');
    }
    // arlekin: szachownica rombów
    const hc = ['#8a6a3a', '#2a3b5c', '#a8803a', '#4a3e38'];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) {
      const cx = 40 + i * 18 + (j % 2) * 9, cy = 66 + j * 12;
      poly(s, [[cx, cy - 12], [cx + 9, cy], [cx, cy + 12], [cx - 9, cy]], hc[(i + j) % hc.length], '#161210');
    }
    // butelka i kieliszek
    poly(s, [[270, 214], [270, 170], [275, 156], [275, 140], [283, 140], [283, 156], [288, 170], [288, 214]], '#4a3e38', '#161210');
    poly(s, [[278, 170], [288, 170], [288, 214], [278, 214]], '#34261c', '#161210');
    poly(s, [[320, 146], [346, 146], [333, 170]], '#6b5430', '#161210');
    line(s, 333, 170, 333, 196, hex('#161210'));
    poly(s, [[322, 196], [344, 196], [340, 202], [326, 202]], '#5a4630', '#161210');
    return flush(s);
  };

  // domki jak w Horcie: sześciany o trzech ścianach i trójkątnych dachach, okres 320 px
  const buildHouses = () => {
    const r = seeded(1909);
    const s = surf(320, LH);
    const base = LH - 6;
    const sets = [
      ['#8a6a3a', '#5a4630', '#a8803a'],
      ['#4a5f80', '#2f3f5a', '#6a82a6'],
      ['#6b5430', '#3a2c22', '#8a6a3a'],
    ];
    const cube = (x, y, w, h, set) => {
      const sk = Math.round(w * 0.35);
      poly(s, [[x, y - h], [x + w, y - h + 5], [x + w, y + 5], [x, y]], set[0], OUT);
      poly(s, [[x + w, y - h + 5], [x + w + sk, y - h - 4], [x + w + sk, y - 4], [x + w, y + 5]], set[1], OUT);
      poly(s, [[x, y - h], [x + sk, y - h - 9], [x + w + sk, y - h - 4], [x + w, y - h + 5]], set[2], OUT);
      for (let wy = 10; wy < h - 6; wy += 17) {
        poly(s, [[x + 5, y - h + wy], [x + 12, y - h + wy + 1], [x + 12, y - h + wy + 8], [x + 5, y - h + wy + 7]], '#241a14', OUT);
      }
    };
    let x = 4;
    while (x < 300) {
      const set = pick(r, sets);
      const w = 22 + Math.floor(r() * 16), h = 26 + Math.floor(r() * 56);
      cube(x, base, w, h, set);
      if (r() < 0.6) {
        const w2 = 14 + Math.floor(r() * 12), h2 = 16 + Math.floor(r() * 26);
        cube(x + 4, base - h - 8, w2, h2, pick(r, sets));
      } else {
        const top = base - h - 9;
        poly(s, [[x - 2, top + 8], [x + Math.round(w / 2), top - 14], [x + w + 8, top + 4]], '#5a3a2a', OUT);
      }
      x += w + 14 + Math.floor(r() * 26);
    }
    return flush(s);
  };

  // ciemne odłamki skały z góry i z dołu, okres 256 px
  const buildRocks = () => {
    const r = seeded(1912);
    const s = surf(256, LH);
    const shard = (x, w, h, up) => {
      const y0 = up ? 0 : LH, y1 = up ? h : LH - h;
      const tip = x + Math.round(w * (0.3 + r() * 0.4));
      poly(s, [[x, y0], [tip, y1], [x + w, y0]], '#171019', '#2a2030');
      poly(s, [[x, y0], [tip, y1], [tip - 2, y0]], '#2a2030', null);
      line(s, x, y0, tip, y1, hex('#8a6a3a'));
    };
    for (let i = 0; i < 5; i++) shard(i * 52 + Math.floor(r() * 14), 22 + Math.floor(r() * 24), 26 + Math.floor(r() * 56), true);
    for (let i = 0; i < 5; i++) shard(i * 52 + 24 + Math.floor(r() * 14), 20 + Math.floor(r() * 28), 24 + Math.floor(r() * 50), false);
    return flush(s);
  };

  const lay = (ctx, img, period, par, vf) => {
    const off = -(Math.floor(Camera.x * par) % period);
    const y = -Math.floor(Camera.y * vf);
    for (let x = off; x < W; x += period) ctx.drawImage(img, x, y);
  };

  return {
    build() {
      return {
        sky: buildSky(),
        face: buildFace(),
        glint: buildGlint(),
        shards: buildShards(),
        houses: buildHouses(),
        rocks: buildRocks(),
      };
    },

    draw(ctx, bg) {
      lay(ctx, bg.sky, 384, 0.03, 0.03);
      lay(ctx, bg.face, 512, 0.1, 0.06);
      ctx.globalAlpha = 0.05 + 0.08 * (0.5 + 0.5 * Math.sin(Date.now() / 900));
      lay(ctx, bg.glint, 512, 0.1, 0.06);
      ctx.globalAlpha = 1;
      lay(ctx, bg.shards, 384, 0.2, 0.09);
      lay(ctx, bg.houses, 320, 0.34, 0.13);
      lay(ctx, bg.rocks, 256, 0.55, 0.16);
    },
  };
})();
