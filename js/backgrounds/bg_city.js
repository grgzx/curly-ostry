const SIGN_FONT = 8;
// Pasy wysokości szyldów dla warstw 1 i 2: szyldy z różnych warstw nie mogą się na siebie nałożyć przy żadnym przesunięciu paralaksy.
const SIGN_BANDS = [null, [64, 124], [126, 186]];

Backgrounds.city = {
  build() {
    const r = seeded(71);
    const neon = ['#f45cba', '#57dfec', '#f7d66b'];
    const sky = mkCanvas(W, H);
    const sg = sky.getContext('2d');
    ['#090e24', '#111831', '#1b2040', '#282345'].forEach((c, i) => {
      sg.fillStyle = c; sg.fillRect(0, i * 54, W, 54);
    });
    for (let y = 18; y < 120; y += 27) {
      sg.fillStyle = '#161c36';
      for (let x = 0; x < W; x++) sg.fillRect(x, y + Math.round(Math.sin(x / 42 + y) * 4), 1, 3);
    }

    const signs = [];
    const layers = [];
    for (let depth = 0; depth < 3; depth++) {
      const image = mkCanvas(384, H);
      const g = image.getContext('2d');
      const base = 184 + depth * 8;
      for (let x = 0, n = 0; x < 384; n++) {
        const w = 22 + Math.floor(r() * 23);
        const h = 38 + depth * 12 + Math.floor(r() * (64 + depth * 8));
        const y = base - h;
        g.fillStyle = ['#151d36', '#18243a', '#11192c'][depth];
        g.fillRect(x, y, w - 3, h);
        g.fillStyle = ['#25304b', '#2b3a52', '#30415a'][depth];
        g.fillRect(x + 1, y, w - 5, 2);
        g.fillRect(x + w - 6, y + 2, 2, h - 2);
        g.fillStyle = '#30415a';
        g.fillRect(x + 6, y - 7, 1, 7);
        g.fillRect(x + 4, y - 3, 5, 1);
        for (let wx = 4; wx < w - 8; wx += 6) for (let wy = y + 7; wy < base - 3; wy += 8) {
          g.fillStyle = r() < 0.45 ? '#25304b' : depth === 0 ? '#526078' : neon[(n + wx + wy) % 3];
          g.fillRect(x + wx, wy, 2, depth === 0 ? 2 : 3);
        }
        if (depth > 0) {
          const color = neon[(n + depth) % 3];
          const words = ['BAR', 'KINO', 'TAXI', 'PIZZA', 'HOTEL', 'DISCO', 'CAFE', 'BANAN'];
          g.font = 'bold ' + SIGN_FONT + 'px monospace'; g.textBaseline = 'alphabetic'; g.textAlign = 'center';
          const room = w - 7;
          const fit = t => Math.ceil(g.measureText(t).width) + 6;
          const word = words.map((_, i) => words[(n + i) % words.length]).find(t => fit(t) <= room);
          const band = SIGN_BANDS[depth];
          const sh = 11, sy = band ? Math.min(Math.max(y + 12, band[0]), band[1] - sh) : 0;
          if (word && x + w <= 384 && sy >= y + 2 && sy + sh <= base - 2) {
            const sw = fit(word), sx = x + 2 + ((room - sw) >> 1);
            g.fillStyle = '#090e24'; g.fillRect(sx - 1, sy - 1, sw + 2, sh + 2);
            g.fillStyle = color;
            g.fillRect(sx, sy, sw, 1); g.fillRect(sx, sy + sh - 1, sw, 1);
            g.fillRect(sx, sy, 1, sh); g.fillRect(sx + sw - 1, sy, 1, sh);
            const cx = sx + sw / 2, baseline = sy + 8, m = g.measureText(word);
            g.fillStyle = '#e5ffff'; g.fillText(word, cx, baseline);
            g.textAlign = 'left';
            signs.push({
              x: sx, y: sy, w: sw, h: sh, color, depth, phase: n * 3 + depth, text: word, size: SIGN_FONT,
              ink: { x0: cx - m.actualBoundingBoxLeft, x1: cx + m.actualBoundingBoxRight, y0: baseline - m.actualBoundingBoxAscent, y1: baseline + m.actualBoundingBoxDescent },
              building: { x, y, w: w - 3, bottom: base },
            });
            // Połamane odbicia neonów w mokrej ulicy, nie pełne lustrzane wieże.
            for (let ry = base + 2; ry < H; ry += 3) {
              g.fillStyle = ry % 2 ? '#49304f' : '#254451';
              g.fillRect(sx + ((ry + n) % 5) - 2, ry, sw - ((ry + n) % 7), 1);
            }
          }
          g.textAlign = 'left';
        }
        g.fillStyle = '#090e24'; g.fillRect(x, base, w - 3, 2);
        x += w;
      }
      layers.push({ image, par: [0.12, 0.28, 0.46][depth] });
    }
    const rain = [];
    for (let i = 0; i < 90; i++) rain.push({ x: Math.floor(r() * (W + 24)), y: Math.floor(r() * (H + 16)), len: 3 + i % 5, speed: 0.045 + (i % 3) * 0.015 });
    return { sky, layers, signs, rain };
  },

  draw(ctx, bg) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bg.sky, 0, 0);
    const now = Date.now();
    for (let depth = 0; depth < bg.layers.length; depth++) {
      const layer = bg.layers[depth];
      const off = -((Math.floor(Camera.x * layer.par) % 384 + 384) % 384);
      for (let x = off; x < W; x += 384) ctx.drawImage(layer.image, x, 0);
      for (const s of bg.signs) {
        if (s.depth !== depth) continue;
        const dim = Math.floor(now / 180 + s.phase) % 29 === 0;
        for (let x = off + s.x; x < W; x += 384) {
          ctx.fillStyle = dim ? '#49304f' : s.color;
          ctx.fillRect(x + 2, s.y + s.h - 1, s.w - 4, 1);
          ctx.fillRect(x + 3, 204 + s.phase % 5, s.w - 6, 1);
        }
      }
    }
    for (let i = 0; i < bg.rain.length; i++) {
      const drop = bg.rain[i];
      const y = Math.floor((drop.y + now * drop.speed) % (H + 16)) - 8;
      const x = Math.floor(((drop.x - now * drop.speed * 0.3 - Camera.x * 0.08) % (W + 24) + W + 24) % (W + 24)) - 8;
      ctx.fillStyle = i % 3 ? '#526078' : '#7a9aac';
      for (let k = 0; k < drop.len; k++) ctx.fillRect(x - (k >> 2), y + k, 1, 1);
    }
    if (Game.level && Game.level.funfair) Backgrounds.funfair.draw(ctx, Game.level);
    ctx.restore();
  },
};
