// Tło jaskini (poziom 8): ciemny fiolet, żeby kafle na pierwszym planie były jaśniejsze.
// Warstwy: odległe żyły rudy, stalaktyty i stalagmity w trzech głębiach, kryształy
// w czterech barwach, pylisty kurz oraz mgła przy dnie. Bufory rysowane raz; poziome
// warstwy są bezszwowe co 256 px.

Backgrounds.cave = {
  build() {
    const r = seeded(81);
    const wrap3 = fn => { for (const off of [0, -256, 256]) fn(off); };

    const sky = mkCanvas(W, H);
    const sg = sky.getContext('2d');
    const bands = ['#100d29', '#151238', '#1c1745', '#231d52', '#2b245f'];
    bands.forEach((c, i) => { sg.fillStyle = c; sg.fillRect(0, i * 44, W, 44); });
    for (let i = 0; i < 56; i++) {
      const x = Math.floor(r() * W), y = 12 + Math.floor(r() * 155);
      sg.fillStyle = i % 3 ? '#4c3b78' : '#6b55a0';
      sg.fillRect(x, y, 1, 1);
    }

    const far = mkCanvas(256, 126);
    const fg = far.getContext('2d');
    for (let x = 0; x < 256; x++) {
      const h = 28 + Math.round(Math.sin(x * 0.055) * 10 + Math.sin(x * 0.13) * 5);
      fg.fillStyle = '#21194c'; fg.fillRect(x, 126 - h, 1, h);
      if (x % 7 === 0) { fg.fillStyle = '#342765'; fg.fillRect(x, 126 - h, 1, 2); }
    }

    // żyły rudy w głębi ściany: cienkie, łamane, miedziane i turkusowe
    const veins = mkCanvas(256, 150);
    const vg = veins.getContext('2d');
    const vein = (x0, y0, len, col, glow) => {
      let x = x0, y = y0;
      for (let i = 0; i < len; i++) {
        x += r() < 0.5 ? 1 : 0; y += r() < 0.7 ? 1 : (r() < 0.5 ? 0 : -1);
        wrap3(off => {
          vg.fillStyle = glow; vg.fillRect(x + off - 1, y, 3, 1);
          vg.fillStyle = col; vg.fillRect(x + off, y, 1, 1);
        });
      }
    };
    for (let i = 0; i < 7; i++) vein(Math.floor(r() * 256), 20 + Math.floor(r() * 60), 28 + Math.floor(r() * 30), i % 2 ? '#8a5a62' : '#3f7f8a', i % 2 ? '#2a1d48' : '#1f2b52');

    // stalaktyty z sufitu i stalagmity z dna w trzech głębiach: ciemniejsze = dalej
    const spikes = (w, h, count, minH, maxH, fill, edge, up) => {
      const c = mkCanvas(w, h);
      const g = c.getContext('2d');
      for (let i = 0; i < count; i++) {
        const x = Math.floor(i * w / count + r() * (w / count) * 0.6);
        const hh = minH + Math.floor(r() * (maxH - minH)), bw = 3 + Math.floor(hh / 7);
        wrap3(off => {
          for (let y = 0; y < hh; y++) {
            const half = Math.max(0, Math.round(bw * (1 - y / hh)));
            const yy = up ? h - 1 - y : y;
            g.fillStyle = edge; g.fillRect(x + off - half - 1, yy, half * 2 + 3, 1);
            g.fillStyle = fill; g.fillRect(x + off - half, yy, half * 2 + 1, 1);
            if (half > 1) { g.fillStyle = edge; g.fillRect(x + off + half - 1, yy, 1, 1); }
          }
        });
      }
      return c;
    };
    const ceilFar = spikes(256, 60, 12, 12, 34, '#1d1745', '#150f37', false);
    const ceilMid = spikes(256, 80, 9, 18, 52, '#2a2060', '#1c1646', false);
    const ceilNear = spikes(256, 100, 6, 26, 76, '#352872', '#241a56', false);
    const floorFar = spikes(256, 60, 12, 10, 28, '#1d1745', '#150f37', true);
    const floorMid = spikes(256, 70, 8, 16, 42, '#2a2060', '#1c1646', true);

    const rocks = mkCanvas(256, 150);
    const rg = rocks.getContext('2d');
    for (let x = 0; x < 256; x += 18) {
      const h = 48 + Math.floor(r() * 45), w = 9 + Math.floor(r() * 8);
      rg.fillStyle = '#30265e'; rg.fillRect(x, 150 - h, w, h);
      rg.fillStyle = '#45357b'; rg.fillRect(x + 2, 150 - h + 3, 2, h - 5);
      rg.fillStyle = '#19143b'; rg.fillRect(x + w - 2, 150 - h + 8, 2, h - 8);
    }

    // kryształy w czterech barwach (fiolet, turkus, róż, złoto); poświata rysowana osobno
    const palettes = [
      { base: '#513890', mid: '#9e7cff', top: '#d6c8ff', glow: '#714fd0' },
      { base: '#1f6a80', mid: '#4fd6d0', top: '#c9fffa', glow: '#2a9aa8' },
      { base: '#8a3a78', mid: '#ff7cc8', top: '#ffd2ee', glow: '#c0509c' },
      { base: '#8a6a20', mid: '#ffd24a', top: '#fff2b8', glow: '#c09a30' },
    ];
    const crystals = mkCanvas(256, 142);
    const cg = crystals.getContext('2d');
    const lights = [];
    for (let i = 0; i < 18; i++) {
      const pal = palettes[i % 4];
      const x = 4 + Math.floor(r() * 248), y = 44 + Math.floor(r() * 88), h = 5 + Math.floor(r() * 9);
      cg.fillStyle = pal.base; cg.fillRect(x, y, 3, h);
      cg.fillStyle = pal.mid; cg.fillRect(x + 1, y - 2, 1, h - 1);
      cg.fillStyle = pal.top; cg.fillRect(x + 1, y - 2, 1, 2);
      if (i % 2 === 0) { cg.fillStyle = pal.glow; cg.fillRect(x - 2, y + 3, 7, 2); }
      lights.push({ x: x + 1, y: y + h / 2, c: pal.mid, p: i });
    }
    const glows = mkCanvas(256, 142);
    const gg = glows.getContext('2d');
    for (const l of lights) {
      wrap3(off => {
        gg.globalAlpha = 0.16; gg.fillStyle = l.c;
        gg.fillRect(l.x + off - 5, l.y - 4, 11, 9);
        gg.globalAlpha = 0.18; gg.fillRect(l.x + off - 3, l.y - 6, 7, 13);
      });
    }
    gg.globalAlpha = 1;

    // kurz i iskry: ruszają się z paralaksą, pozycje na stałe
    const points = [];
    for (let i = 0; i < 20; i++) points.push({ x: Math.floor(r() * W), y: 18 + Math.floor(r() * 140), p: i });
    const dust = [];
    for (let i = 0; i < 26; i++) dust.push({ x: Math.floor(r() * 256), y: 10 + Math.floor(r() * 170), s: 0.2 + r() * 0.5, p: r() * 6 });

    // mgła przy dnie: dwa pasy o miękkich krawędziach z kropek
    const fog = mkCanvas(256, 40);
    const og = fog.getContext('2d');
    for (let y = 0; y < 40; y++) {
      const a = Math.max(0, 1 - Math.abs(y - 24) / 16);
      for (let x = 0; x < 256; x++) {
        const n = Math.sin(x * 0.07 + y * 0.3) + Math.sin(x * 0.19 - y * 0.2);
        if (a * (0.55 + 0.25 * n) > 0.34) { og.fillStyle = '#a090e0'; og.fillRect(x, y, 1, 1); }
      }
    }

    return { sky, far, veins, ceilFar, ceilMid, ceilNear, floorFar, floorMid, rocks, crystals, glows, fog, points, dust };
  },

  draw(ctx, bg) {
    const mod = (v, m) => ((v % m) + m) % m;
    ctx.drawImage(bg.sky, 0, 0);
    const lay = (img, par, y, py) => {
      const off = -mod(Math.floor(Camera.x * par), 256);
      for (let x = off; x < W; x += 256) ctx.drawImage(img, x, y - Camera.y * (py === undefined ? 0.08 : py));
    };
    lay(bg.far, 0.12, 94);
    lay(bg.veins, 0.16, 40);
    lay(bg.rocks, 0.27, 66);
    lay(bg.ceilFar, 0.14, -16, 0.04);
    lay(bg.floorFar, 0.18, 146, 0.02);
    lay(bg.ceilMid, 0.24, -22, 0.06);
    lay(bg.floorMid, 0.3, 150, 0.02);
    lay(bg.crystals, 0.48, 74);
    const now = Date.now();
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(now / 760);
    lay(bg.glows, 0.48, 74);
    ctx.globalAlpha = 1;
    lay(bg.ceilNear, 0.36, -30, 0.1);

    for (const p of bg.points) {
      ctx.globalAlpha = 0.25 + 0.35 * Math.sin(now / 430 + p.p);
      ctx.fillStyle = '#cab7ff'; ctx.fillRect(p.x, p.y, 2, 2);
    }
    // kurz unoszący się powoli, z paralaksą
    ctx.fillStyle = '#b8a6f0';
    for (const d of bg.dust) {
      ctx.globalAlpha = 0.18 + 0.14 * Math.sin(now / 900 + d.p);
      const x = mod(d.x - Camera.x * 0.4 + Math.sin(now / 2400 + d.p) * 6, W + 8) - 4;
      const y = d.y + mod(now * 0.004 * d.s + d.p * 30, 40) - 20 - Camera.y * 0.1;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }

    // kropla spada z sufitu co kilka sekund, w stałym miejscu ekranu
    const cyc = now % 4200;
    if (cyc < 700) {
      const dx = 120 + Math.floor(now / 4200) % 5 * 38;
      const dy = Math.round(cyc * cyc / 700 / 700 * 150);
      ctx.globalAlpha = 0.8; ctx.fillStyle = '#bfe4ff';
      ctx.fillRect(dx, 14 + dy, 1, 2);
      if (cyc > 640) { ctx.globalAlpha = 0.5; ctx.fillRect(dx - 2, 14 + 150, 5, 1); }
    }

    ctx.globalAlpha = 0.55 + 0.1 * Math.sin(now / 1300);
    lay(bg.fog, 0.2, H - 62, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#30245b'; ctx.fillRect(0, H - 20, W, 20);
    ctx.globalAlpha = 0.2 + 0.08 * Math.sin(now / 900);
    ctx.fillStyle = '#aa90e8'; ctx.fillRect(0, H - 42, W, 22);
    ctx.globalAlpha = 1;
  },
};
