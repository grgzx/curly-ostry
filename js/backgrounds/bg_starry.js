// Tło „Gwiaździsta noc” (poziom 6): nocne niebo z wirami, gwiazdami z aureolami
// i półksiężycem, za nimi wzgórza, wioska z wieżą kościoła i cyprysy.
// Warstwy poziome są bezszewne co 256 px; aureole gwiazd migoczą w draw().

Backgrounds.starry = {
  build() {
    const r = seeded(33);

    // --- niebo ---
    const sky = mkCanvas(W, H);
    const sg = sky.getContext('2d');
    const grad = ['#0d1a4a', '#152262', '#1b2a6b', '#24378a', '#2f4aa0'];
    const gh = 44;
    grad.forEach((c, i) => { sg.fillStyle = c; sg.fillRect(0, i * gh, W, i === grad.length - 1 ? H : gh); });
    for (let i = 1; i < grad.length; i++) {
      for (let y = i * gh - 6; y < i * gh + 6; y += 2) for (let x = 0; x < W; x += 2) {
        sg.fillStyle = ((x >> 1) + (y >> 1)) % 2 ? grad[i] : grad[i - 1];
        sg.fillRect(x, y, 2, 2);
      }
    }
    // falujące pasma nieba
    const band = (y0, amp, th, col, f, ph) => {
      sg.fillStyle = col;
      for (let x = 0; x < W; x++) {
        const yy = Math.round(y0 + Math.sin(x * f + ph) * amp + Math.sin(x * f * 2.7 + ph * 2) * amp * 0.4);
        sg.fillRect(x, yy, 1, th);
      }
    };
    band(26, 5, 3, '#1b2a6b', 0.02, 0);
    band(44, 6, 3, '#24378a', 0.016, 2);
    band(64, 7, 4, '#2f4aa0', 0.013, 4);
    band(92, 8, 4, '#24378a', 0.011, 1);
    band(118, 6, 3, '#2f4aa0', 0.014, 3);
    band(146, 5, 3, '#24378a', 0.018, 5);
    band(170, 4, 3, '#1b2a6b', 0.012, 2);
    band(52, 4, 1, '#9fc4f0', 0.021, 1);
    band(84, 5, 1, '#9fc4f0', 0.017, 3);
    band(106, 4, 1, '#e8f2ff', 0.024, 0);
    band(140, 4, 1, '#9fc4f0', 0.019, 4);

    // dwa spiralne wiry
    const vortex = (cx, cy, R) => {
      for (let arm = 0; arm < 2; arm++) {
        for (let a = 0; a < 12; a += 0.06) {
          const rr = 3 + a * R / 11;
          const x = Math.round(cx + Math.cos(a + arm * Math.PI) * rr);
          const y = Math.round(cy + Math.sin(a + arm * Math.PI) * rr * 0.72);
          sg.fillStyle = a % 1.1 < 0.4 ? '#9fc4f0' : a % 2.2 < 0.7 ? '#4f7fd0' : '#2f4aa0';
          sg.fillRect(x, y, 2, 2);
          if (a % 0.6 < 0.06) { sg.fillStyle = '#e8f2ff'; sg.fillRect(x, y - 1, 1, 1); }
        }
      }
      sg.fillStyle = '#fff3b0'; sg.fillRect(cx - 1, cy - 1, 3, 3);
      sg.fillStyle = '#ffffff'; sg.fillRect(cx, cy, 1, 1);
    };
    vortex(148, 76, 34);
    vortex(258, 48, 26);

    // gwiazdy z aureolami
    const twinkle = [];
    const starPts = [
      [36, 22], [78, 44], [116, 16], [180, 34], [218, 20], [268, 82], [302, 14],
      [350, 54], [44, 84], [128, 58], [206, 96], [66, 116], [238, 112], [102, 100],
      [316, 88], [160, 122], [286, 128], [24, 140],
    ];
    starPts.forEach(([x, y], i) => {
      sg.fillStyle = '#f6e05a'; sg.fillRect(x - 1, y - 1, 3, 3);
      sg.fillStyle = '#fff3b0'; sg.fillRect(x, y, 2, 2);
      sg.fillStyle = '#ffffff'; sg.fillRect(x, y, 1, 1);
      for (let k = 0; k < 10; k++) {
        const a = k * Math.PI / 5 + i;
        sg.fillStyle = '#f6e05a';
        sg.fillRect(Math.round(x + Math.cos(a) * 4), Math.round(y + Math.sin(a) * 4), 1, 1);
        sg.fillStyle = '#f6a23a';
        sg.fillRect(Math.round(x + Math.cos(a) * 6), Math.round(y + Math.sin(a) * 6), 1, 1);
      }
      if (i % 2 === 0) twinkle.push({ x, y, p: i * 1.3 });
    });

    // półksiężyc w prawym górnym rogu
    pixEllipse(sg, 324, 24, 10, 10, '#ffe98a', '#ffd23a');
    sg.fillStyle = '#fff6c8'; sg.fillRect(319, 19, 5, 5);
    sg.fillStyle = '#0d1a4a';
    pixEllipse(sg, 329, 21, 8, 8, '#0d1a4a', '#0d1a4a');
    for (let k = 0; k < 14; k++) {
      const a = k * Math.PI / 7;
      sg.fillStyle = k % 2 ? '#f6e05a' : '#f6a23a';
      sg.fillRect(Math.round(324 + Math.cos(a) * 13), Math.round(24 + Math.sin(a) * 13), 1, 1);
      sg.fillStyle = '#f6a23a';
      sg.fillRect(Math.round(324 + Math.cos(a) * 16), Math.round(24 + Math.sin(a) * 16), 1, 1);
    }

    // --- dalekie wzgórza ---
    const hills = mkCanvas(256, 68);
    const hg = hills.getContext('2d');
    for (let x = 0; x < 256; x++) {
      const a = 2 * Math.PI * x / 256;
      const h1 = Math.round(30 + 12 * Math.sin(a * 2 + 1) + 5 * Math.sin(a * 5 + 2));
      hg.fillStyle = '#16224f'; hg.fillRect(x, 68 - h1, 1, h1);
      hg.fillStyle = '#24378a'; hg.fillRect(x, 68 - h1, 1, 2);
    }
    for (let i = 0; i < 40; i++) {
      const x = Math.floor(r() * 256), y = 34 + Math.floor(r() * 30);
      for (const off of [0, -256, 256]) {
        hg.fillStyle = i % 2 ? '#1b2a6b' : '#101c40';
        hg.fillRect(x + off, y, 3, 1); hg.fillRect(x + off + 1, y + 1, 3, 1);
      }
    }

    // --- wioska ---
    const village = mkCanvas(256, 96);
    const vg = village.getContext('2d');
    const house = (x, w, h, roofC) => {
      for (const off of [0, -256, 256]) {
        vg.fillStyle = '#161b2c'; vg.fillRect(x + off, 96 - h, w, h);
        vg.fillStyle = '#20263c'; vg.fillRect(x + off + 1, 96 - h + 1, w - 2, h - 2);
        vg.fillStyle = roofC;
        vg.fillRect(x + off - 1, 96 - h - 3, w + 2, 3);
        vg.fillRect(x + off, 96 - h - 5, w, 2);
        vg.fillRect(x + off + 2, 96 - h - 6, w - 4, 1);
        for (let wx = 3; wx < w - 3; wx += 5) {
          for (let wy = 4; wy < h - 4; wy += 6) {
            vg.fillStyle = (wx + wy + x) % 3 ? '#ffd23a' : '#ff9f43';
            vg.fillRect(x + off + wx, 96 - h + wy, 2, 3);
          }
        }
      }
    };
    house(6, 22, 16, '#33241c');
    house(34, 18, 12, '#2a2438');
    house(56, 26, 20, '#33241c');
    house(88, 16, 11, '#2a2438');
    house(146, 24, 14, '#33241c');
    house(176, 20, 18, '#33241c');
    house(202, 26, 13, '#33241c');
    house(232, 20, 16, '#33241c');
    // wieża kościoła pośrodku
    for (const off of [0, -256, 256]) {
      vg.fillStyle = '#161b2c'; vg.fillRect(116 + off, 40, 14, 56);
      vg.fillStyle = '#20263c'; vg.fillRect(117 + off, 41, 12, 54);
      vg.fillStyle = '#33241c';
      vg.fillRect(114 + off, 36, 18, 5);
      vg.fillRect(116 + off, 30, 14, 6);
      vg.fillRect(118 + off, 24, 10, 6);
      vg.fillRect(120 + off, 16, 6, 8);
      vg.fillRect(122 + off, 10, 2, 6);
      vg.fillStyle = '#ffd23a'; vg.fillRect(121 + off, 44, 4, 5);
      vg.fillStyle = '#ff9f43'; vg.fillRect(122 + off, 45, 2, 3);
    }

    // --- cyprysy na pierwszym planie ---
    const cypress = mkCanvas(256, 132);
    const cg = cypress.getContext('2d');
    const tree = (x, h, ph) => {
      const w0 = 9 + Math.floor(r() * 4);
      for (let i = 0; i < h; i++) {
        const yy = 132 - i;
        const t = i / h;
        const w = Math.max(1, Math.round(w0 * Math.pow(1 - t, 0.8) + Math.sin(i * 0.16 + ph) * 1.5));
        const xx = x + Math.round(Math.sin(i * 0.05 + ph) * 6 * t);
        cg.fillStyle = '#0d1a14'; cg.fillRect(xx - w, yy, w * 2, 1);
        if (i % 3 === 0) {
          cg.fillStyle = '#14301e';
          cg.fillRect(xx - w + 1 + ((i / 3) % 2), yy, Math.max(1, w - 1), 1);
        }
        if (i % 7 === 3) { cg.fillStyle = '#1a3a24'; cg.fillRect(xx + ((i % 2) ? 1 : -2), yy, 2, 1); }
      }
    };
    tree(26, 108, 0); tree(128, 122, 2); tree(212, 96, 4);

    return { sky, hills, village, cypress, twinkle };
  },

  draw(ctx, bg) {
    ctx.drawImage(bg.sky, 0, 0);
    // migotanie aureol gwiazd
    const now = Date.now();
    for (const s of bg.twinkle) {
      const a = 0.35 + 0.35 * Math.sin(now / 480 + s.p);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(s.x, s.y, 2, 2);
      for (let k = 0; k < 8; k++) {
        const ang = k * Math.PI / 4;
        ctx.fillStyle = '#f6e05a';
        ctx.fillRect(Math.round(s.x + Math.cos(ang) * 4), Math.round(s.y + Math.sin(ang) * 4), 1, 1);
      }
      ctx.globalAlpha = 1;
    }
    const lay = (img, par, y) => {
      const off = -(Math.floor(Camera.x * par) % 256);
      for (let x = off; x < W; x += 256) ctx.drawImage(img, x, y);
    };
    lay(bg.hills, 0.15, 148);
    lay(bg.village, 0.3, 112);
    lay(bg.cypress, 0.5, 84);
  },
};
