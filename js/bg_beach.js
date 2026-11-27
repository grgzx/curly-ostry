// Tło plaży (poziomy 4 i 5): niekończące się niebo, morze z animowaną pianą,
// wydmy i palmy w paralaksie. Warstwy poziome są bezszwowe co 256 px.

Backgrounds.beach = {
  build() {
    const r = seeded(21);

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
    // słońce
    pixEllipse(sg, 320, 28, 11, 11, '#fff6c8', '#ffe89a');
    sg.fillStyle = '#fffbe0'; sg.fillRect(315, 23, 6, 6);
    sg.fillStyle = '#ffe89a';
    for (let a = 0; a < 12; a++) {
      const x = Math.round(320 + Math.cos(a * Math.PI / 6) * 14), y = Math.round(28 + Math.sin(a * Math.PI / 6) * 14);
      sg.fillRect(x, y, 1, 1);
    }
    // chmurki
    const cloud = (cx, cy, s) => {
      for (const [dx, dy, rw] of [[-10, 1, 7], [-3, -2, 9], [5, 0, 8], [11, 2, 5]]) {
        pixEllipse(sg, cx + dx * s, cy + dy * s, Math.round(rw * s), Math.round(rw * s * 0.55), '#ffffff', '#dceffc');
      }
    };
    cloud(58, 24, 1); cloud(150, 42, 0.7); cloud(236, 18, 0.9); cloud(300, 52, 0.6); cloud(30, 60, 0.5); cloud(196, 68, 0.5);

    // morze (bezszewne co 256)
    const sea = mkCanvas(256, 60);
    const eg = sea.getContext('2d');
    eg.fillStyle = '#2a6ab8'; eg.fillRect(0, 0, 256, 60);
    for (let y = 0; y < 60; y++) {
      const f = y / 60;
      eg.fillStyle = f < 0.25 ? '#3a8fd0' : f < 0.6 ? '#3384c8' : '#2a6ab8';
      eg.fillRect(0, y, 256, 1);
    }
    eg.fillStyle = '#bfe8f8'; eg.fillRect(0, 0, 256, 2);
    eg.fillStyle = '#7fd0f0'; eg.fillRect(0, 2, 256, 1);
    for (let y = 6; y < 60; y += 7) {
      for (let x = 0; x < 256; x += 32) {
        const xx = (x + Math.round(Math.sin(y * 1.7) * 9)) % 256;
        eg.fillStyle = y % 14 ? '#4fa0dc' : '#8fd0ec';
        eg.fillRect(xx, y, 14, 1);
      }
    }

    // wydmy
    const dunes = mkCanvas(256, 48);
    const dg = dunes.getContext('2d');
    for (let x = 0; x < 256; x++) {
      const a = 2 * Math.PI * x / 256;
      const h1 = Math.round(20 + 9 * Math.sin(a * 2 + 1) + 4 * Math.sin(a * 5 + 2));
      const h2 = Math.round(10 + 6 * Math.sin(a * 3 + 0.5) + 3 * Math.sin(a * 7));
      dg.fillStyle = '#d8c48c'; dg.fillRect(x, 48 - h1, 1, h1);
      dg.fillStyle = '#f0e2ac'; dg.fillRect(x, 48 - h1, 1, 2);
      dg.fillStyle = '#c2a870'; dg.fillRect(x, 48 - h2, 1, h2);
      dg.fillStyle = '#e0cc90'; dg.fillRect(x, 48 - h2, 1, 1);
    }
    // kępki suchej trawy na wydmach
    for (let i = 0; i < 14; i++) {
      const x = Math.floor(r() * 256), a = 2 * Math.PI * x / 256;
      const y = 48 - Math.round(20 + 9 * Math.sin(a * 2 + 1) + 4 * Math.sin(a * 5 + 2)) + 2;
      for (const off of [0, -256, 256]) {
        dg.fillStyle = '#b0a060';
        dg.fillRect(x + off - 1, y, 1, 3); dg.fillRect(x + off + 1, y - 1, 1, 4); dg.fillRect(x + off + 3, y, 1, 3);
      }
    }

    // palmy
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

    return { sky, sea, dunes, palms };
  },

  draw(ctx, bg) {
    ctx.drawImage(bg.sky, 0, 0);
    const lay = (img, par, y) => {
      const off = -(Math.floor(Camera.x * par) % 256);
      for (let x = off; x < W; x += 256) ctx.drawImage(img, x, y);
    };
    lay(bg.sea, 0.12, 114);
    // animowana piana na falach
    const t = Date.now();
    for (let i = 0; i < 3; i++) {
      const y = 124 + i * 13;
      const off = Math.floor((t / (46 - i * 8) + i * 40) % 64);
      ctx.fillStyle = i === 0 ? '#eaf8ff' : '#bfe8f8';
      for (let x = -64; x < W + 64; x += 64) ctx.fillRect(x + off, y, 20, 2);
    }
    lay(bg.dunes, 0.25, 168);
    lay(bg.palms, 0.5, 92);
  },
};
