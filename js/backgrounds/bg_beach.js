// Tło plaży (poziomy 4 i 5): niebo z dwiema warstwami chmur, daleka wyspa z latarnią,
// żaglówka na horyzoncie, morze z trzema falami o różnej paralaksie, brzeg z pianą,
// dalsze i bliższe palmy, wydmy z parasolem oraz mewy. Wszystko poza mewami,
// połyskiem słońca i łódką jest rysowane raz do buforów; warstwy poziome są
// bezszwowe co 256 px (wyspy co 512 px).

Backgrounds.beach = {
  build() {
    const r = seeded(21);
    const wrap3 = fn => { for (const off of [0, -256, 256]) fn(off); };

    const sky = mkCanvas(W, H);
    const sg = sky.getContext('2d');
    const bands = ['#4fa0e8', '#6cb4f0', '#8cc8f5', '#aedcf8', '#cfeafc'];
    const bh = 34;
    bands.forEach((c, i) => { sg.fillStyle = c; sg.fillRect(0, i * bh, W, i === bands.length - 1 ? H : bh); });
    for (let i = 1; i < bands.length; i++) {
      for (let y = i * bh - 6; y < i * bh + 6; y += 2) for (let x = 0; x < W; x += 2) {
        sg.fillStyle = ((x >> 1) + (y >> 1)) % 2 ? bands[i] : bands[i - 1];
        sg.fillRect(x, y, 2, 2);
      }
    }
    // jasna smuga nad horyzontem
    for (let y = 98; y < 114; y += 2) for (let x = 0; x < W; x += 2) {
      if (((x >> 1) + (y >> 1)) % 2 === 0 || y > 106) { sg.fillStyle = y > 106 ? '#e4f4fd' : '#d8eefc'; sg.fillRect(x, y, 2, 2); }
    }
    // słońce
    pixEllipse(sg, 320, 28, 11, 11, '#fff6c8', '#ffe89a');
    sg.fillStyle = '#fffbe0'; sg.fillRect(315, 23, 6, 6);
    sg.fillStyle = '#ffe89a';
    for (let a = 0; a < 12; a++) {
      const x = Math.round(320 + Math.cos(a * Math.PI / 6) * 14), y = Math.round(28 + Math.sin(a * Math.PI / 6) * 14);
      sg.fillRect(x, y, 1, 1);
    }

    // chmury: daleka cienka i bliska puchata warstwa
    const cloud = (g, cx, cy, s, fill, edge) => {
      for (const [dx, dy, rw] of [[-10, 1, 7], [-3, -2, 9], [5, 0, 8], [11, 2, 5]]) {
        pixEllipse(g, Math.round(cx + dx * s), Math.round(cy + dy * s), Math.max(2, Math.round(rw * s)), Math.max(1, Math.round(rw * s * 0.55)), fill, edge);
      }
      g.fillStyle = edge; g.fillRect(Math.round(cx - 14 * s), Math.round(cy + 5 * s), Math.round(28 * s), 1);
    };
    const cloudsFar = mkCanvas(256, 80);
    const cfg = cloudsFar.getContext('2d');
    for (const [x, y, s] of [[34, 22, 0.55], [92, 44, 0.45], [150, 14, 0.5], [206, 36, 0.6], [120, 66, 0.4]]) cloud(cfg, x, y, s, '#f2faff', '#d4eaf9');
    const cloudsNear = mkCanvas(256, 90);
    const cng = cloudsNear.getContext('2d');
    for (const [x, y, s] of [[52, 26, 1.1], [168, 54, 0.8], [230, 20, 0.9], [110, 74, 0.6]]) cloud(cng, x, y, s, '#ffffff', '#dceffc');

    // dalekie wyspy: duża z latarnią i małe skalisko
    const isles = mkCanvas(512, 34);
    const ig = isles.getContext('2d');
    const hill = (cx, half, peak, fill, top) => {
      for (let x = -half; x <= half; x++) {
        const t = x / half;
        const h = Math.round(peak * Math.pow(Math.max(0, 1 - t * t), 0.8) + 1.5 * Math.sin(x * 0.45));
        if (h <= 0) continue;
        ig.fillStyle = fill; ig.fillRect(cx + x, 34 - h, 1, h);
        ig.fillStyle = top; ig.fillRect(cx + x, 34 - h, 1, 1);
      }
      return x => Math.round(peak * Math.pow(Math.max(0, 1 - (x / half) * (x / half)), 0.8));
    };
    const h1 = hill(150, 54, 21, '#6f9ab8', '#8db6cf');
    hill(116, 28, 12, '#5f8caa', '#7aa6c2');
    ig.fillStyle = '#d6c796'; ig.fillRect(150 - 56, 32, 112, 2);
    for (const [px, ph] of [[132, 6], [168, 7], [178, 5]]) {
      const by = 34 - h1(px - 150) - 1;
      ig.fillStyle = '#4a7688'; ig.fillRect(px, by - ph, 1, ph);
      for (const [dx, dy] of [[-3, -1], [-2, -2], [2, -2], [3, -1], [-1, -3], [1, -3], [0, -3]]) ig.fillRect(px + dx, by - ph + dy, 1, 1);
    }
    const lx = 150 + 18, lb = 34 - h1(18);
    ig.fillStyle = '#eef2f4'; ig.fillRect(lx, lb - 11, 3, 11);
    ig.fillStyle = '#cf4a4a'; ig.fillRect(lx, lb - 9, 3, 2); ig.fillRect(lx, lb - 4, 3, 2);
    ig.fillStyle = '#4a4650'; ig.fillRect(lx - 1, lb - 13, 5, 2);
    ig.fillStyle = '#ffe27a'; ig.fillRect(lx + 1, lb - 12, 1, 1);
    hill(400, 14, 22, '#68849f', '#8aa4bb');
    ig.fillStyle = '#58738c'; ig.fillRect(398, 12, 2, 12); ig.fillRect(404, 18, 2, 6);

    // żaglówka (rysowana w pętli, buja się)
    const boat = mkCanvas(20, 22);
    const bg = boat.getContext('2d');
    bg.fillStyle = '#5a4428'; bg.fillRect(9, 2, 1, 15);
    for (let y = 0; y < 13; y++) { bg.fillStyle = '#ffffff'; bg.fillRect(8 - Math.round(y * 0.55), 3 + y, Math.round(y * 0.55) + 1, 1); }
    for (let y = 0; y < 9; y++) { bg.fillStyle = '#f4d99a'; bg.fillRect(11, 6 + y, Math.round(y * 0.45) + 1, 1); }
    bg.fillStyle = '#c8433b'; bg.fillRect(3, 17, 14, 2);
    bg.fillStyle = '#8c2f2a'; bg.fillRect(5, 19, 10, 1);
    bg.fillStyle = '#e9564c'; bg.fillRect(9, 1, 3, 1);

    // morze do dołu ekranu, bezszwowe
    const sea = mkCanvas(256, H - 114);
    const eg = sea.getContext('2d');
    const seaCols = ['#58b0e6', '#4aa2de', '#3c94d4', '#3386c8', '#2a78bc', '#2468ae', '#1e5aa0', '#1a4e92'];
    for (let y = 0; y < H - 114; y++) {
      eg.fillStyle = seaCols[Math.min(7, Math.floor(y / 13))];
      eg.fillRect(0, y, 256, 1);
    }
    eg.fillStyle = '#bfe8f8'; eg.fillRect(0, 0, 256, 2);
    eg.fillStyle = '#7fd0f0'; eg.fillRect(0, 2, 256, 1);

    // trzy warstwy fal: dalsze krótkie i ciemne, bliższe dłuższe i białe
    const waves = (n, minL, maxL, crest, under) => {
      const c = mkCanvas(256, 12);
      const g = c.getContext('2d');
      for (let i = 0; i < n; i++) {
        const x = Math.floor(r() * 256), y = 1 + Math.floor(r() * 9), len = minL + Math.floor(r() * (maxL - minL));
        wrap3(off => {
          g.fillStyle = under; g.fillRect(x + off + 1, y + 1, len, 1);
          g.fillStyle = crest; g.fillRect(x + off, y, len, 1);
        });
      }
      return c;
    };
    const wave1 = waves(9, 6, 12, '#78c4ee', '#2f80c6');
    const wave2 = waves(8, 10, 18, '#a4dcf6', '#2a70b4');
    const wave3 = waves(7, 14, 26, '#ecfaff', '#2766ae');

    // brzeg: mokry piasek z linią piany
    const shore = mkCanvas(256, 44);
    const hg = shore.getContext('2d');
    for (let x = 0; x < 256; x++) {
      const a = 2 * Math.PI * x / 256;
      const top = 44 - Math.round(15 + 5 * Math.sin(a * 3 + 1) + 2 * Math.sin(a * 8));
      hg.fillStyle = '#f4fcff'; hg.fillRect(x, top - 2, 1, 1);
      hg.fillStyle = '#bfe8f8'; hg.fillRect(x, top - 1, 1, 1);
      hg.fillStyle = '#c9b27a'; hg.fillRect(x, top, 1, 44 - top);
      hg.fillStyle = '#b39c68'; hg.fillRect(x, top + 3, 1, 44 - top - 3);
    }

    // dalsze palmy w chłodnych barwach
    const farPalms = mkCanvas(256, 64);
    const fg = farPalms.getContext('2d');
    const farPalm = (x, h, lean) => {
      const fr = { hi: '#2e8a80', mid: '#1f6a68', edge: '#14505a' };
      for (let i = 0; i < h; i++) {
        const xx = x + Math.round(lean * (i * i) / (h * h) * 8);
        fg.fillStyle = '#3d5654'; fg.fillRect(xx, 63 - i, 2, 1);
      }
      const tx = x + Math.round(lean * 8), ty = 63 - h;
      for (let k = 0; k < 7; k++) for (const off of [0, -256, 256]) leafShape(fg, tx + off, ty + 1, 9, 3, fr, -2.8 + k * 0.47);
    };
    farPalm(30, 30, 0.6); farPalm(78, 38, -0.5); farPalm(138, 28, 0.4); farPalm(186, 40, -0.6); farPalm(236, 32, 0.5);

    // wydmy z kępkami trawy, parasolem i rozgwiazdą
    const dunes = mkCanvas(256, 48);
    const dg = dunes.getContext('2d');
    const dh1 = x => Math.round(20 + 9 * Math.sin(2 * Math.PI * x / 256 * 2 + 1) + 4 * Math.sin(2 * Math.PI * x / 256 * 5 + 2));
    for (let x = 0; x < 256; x++) {
      const a = 2 * Math.PI * x / 256;
      const h1d = dh1(x);
      const h2 = Math.round(10 + 6 * Math.sin(a * 3 + 0.5) + 3 * Math.sin(a * 7));
      dg.fillStyle = '#d8c48c'; dg.fillRect(x, 48 - h1d, 1, h1d);
      dg.fillStyle = '#f0e2ac'; dg.fillRect(x, 48 - h1d, 1, 2);
      dg.fillStyle = '#c2a870'; dg.fillRect(x, 48 - h2, 1, h2);
      dg.fillStyle = '#e0cc90'; dg.fillRect(x, 48 - h2, 1, 1);
    }
    for (let i = 0; i < 14; i++) {
      const x = Math.floor(r() * 256);
      const y = 48 - dh1(x) + 2;
      for (const off of [0, -256, 256]) {
        dg.fillStyle = '#b0a060';
        dg.fillRect(x + off - 1, y, 1, 3); dg.fillRect(x + off + 1, y - 1, 1, 4); dg.fillRect(x + off + 3, y, 1, 3);
      }
    }
    const ux = 200, uy = 48 - dh1(ux);
    dg.fillStyle = '#8a6a40'; dg.fillRect(ux, uy - 14, 1, 17);
    for (let i = -7; i <= 7; i++) {
      const hh = Math.round(4 * Math.sqrt(Math.max(0, 1 - (i * i) / 56)));
      dg.fillStyle = Math.floor((i + 7) / 3) % 2 ? '#ffffff' : '#e04a4a';
      dg.fillRect(ux + i, uy - 14 - hh, 1, hh + 1);
    }
    const sx = 96, sy = 48 - dh1(sx) + 4;
    dg.fillStyle = '#e8884a';
    dg.fillRect(sx, sy - 1, 3, 1); dg.fillRect(sx + 1, sy - 2, 1, 3);

    // bliskie palmy
    const palms = mkCanvas(256, 124);
    const pg = palms.getContext('2d');
    const palm = (x, h, lean) => {
      const fr = { hi: '#3aa45e', mid: '#1f7a44', edge: '#145030' };
      for (let i = 0; i < h; i++) {
        const yy = 124 - i;
        const xx = x + Math.round(lean * (i * i) / (h * h) * 14);
        const w = i > h - 6 ? 3 : 2;
        pg.fillStyle = '#5a4428'; pg.fillRect(xx - w, yy, w * 2, 1);
        pg.fillStyle = '#8a6a40'; pg.fillRect(xx - w, yy, w, 1);
      }
      const tx = x + Math.round(lean * 14), ty = 124 - h;
      for (let k = 0; k < 7; k++) {
        const ang = -2.8 + k * 0.47;
        for (const off of [0, -256, 256]) leafShape(pg, tx + off, ty + 2, 15, 4, fr, ang);
      }
      pg.fillStyle = '#5a4428';
      pg.fillRect(tx - 2, ty + 4, 2, 2); pg.fillRect(tx + 1, ty + 5, 2, 2);
    };
    palm(24, 62, 0.7); palm(96, 48, -0.5); palm(178, 70, 0.4); palm(232, 40, -0.8);

    return { sky, cloudsFar, cloudsNear, isles, boat, sea, wave1, wave2, wave3, shore, farPalms, dunes, palms };
  },

  draw(ctx, bg) {
    const t = Date.now();
    const mod = (v, m) => ((v % m) + m) % m;
    ctx.drawImage(bg.sky, 0, 0);
    const lay = (img, par, y, drift) => {
      const w = img.width;
      const off = -mod(Math.floor(Camera.x * par + (drift || 0)), w);
      for (let x = off; x < W; x += w) ctx.drawImage(img, x, y);
    };
    lay(bg.cloudsFar, 0.03, 0, t * 0.004);
    lay(bg.cloudsNear, 0.07, 8, t * 0.009);
    lay(bg.isles, 0.04, 81, 0);

    // żaglówka na horyzoncie
    const span = W + 80;
    const bx = mod(-Camera.x * 0.06 - t / 230 + 150, span) - 40;
    ctx.drawImage(bg.boat, Math.round(bx), 93 + Math.round(Math.sin(t / 620)));

    lay(bg.sea, 0.1, 114, 0);
    // połysk słońca na wodzie
    for (let i = 0; i < 10; i++) {
      if ((Math.floor(t / 170) + i) % 3 === 0) continue;
      const x = 320 + Math.round(Math.sin(t / 340 + i * 1.7) * (2 + i * 0.8));
      ctx.fillStyle = i % 2 ? '#fff6c8' : '#ffffff';
      ctx.fillRect(x - 2 - (i >> 2), 116 + i * 5, 4 + (i >> 1), 1);
    }
    lay(bg.wave1, 0.1, 118 + Math.round(Math.sin(t / 900)), t * 0.006);
    lay(bg.wave2, 0.17, 134 + Math.round(Math.sin(t / 760 + 1)), -t * 0.011);
    lay(bg.wave3, 0.26, 152 + Math.round(Math.sin(t / 640 + 2)), t * 0.018);
    lay(bg.shore, 0.16, 172, 0);
    lay(bg.farPalms, 0.2, 140, 0);
    lay(bg.dunes, 0.25, 168, 0);

    // mewy
    for (let i = 0; i < 4; i++) {
      const gx = mod(i * 113 + t / (26 + i * 7) - Camera.x * 0.12, W + 60) - 30;
      const gy = 22 + i * 15 + Math.round(Math.sin(t / 700 + i * 2) * 3);
      const up = Math.floor(t / (170 + i * 20) + i) % 2 === 0;
      const x = Math.round(gx);
      ctx.fillStyle = '#ffffff';
      if (up) {
        ctx.fillRect(x - 4, gy - 1, 3, 1); ctx.fillRect(x - 1, gy, 3, 1); ctx.fillRect(x + 2, gy - 1, 3, 1);
        ctx.fillStyle = '#8fa6bc'; ctx.fillRect(x - 5, gy - 2, 1, 1); ctx.fillRect(x + 5, gy - 2, 1, 1);
      } else {
        ctx.fillRect(x - 4, gy + 1, 3, 1); ctx.fillRect(x - 1, gy, 3, 1); ctx.fillRect(x + 2, gy + 1, 3, 1);
        ctx.fillStyle = '#8fa6bc'; ctx.fillRect(x - 5, gy + 2, 1, 1); ctx.fillRect(x + 5, gy + 2, 1, 1);
      }
    }
    lay(bg.palms, 0.5, 92, 0);
  },
};
