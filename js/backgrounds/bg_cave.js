Backgrounds.cave = {
  build() {
    const r = seeded(81);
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
    const rocks = mkCanvas(256, 150);
    const rg = rocks.getContext('2d');
    for (let x = 0; x < 256; x += 18) {
      const h = 48 + Math.floor(r() * 45), w = 9 + Math.floor(r() * 8);
      rg.fillStyle = '#30265e'; rg.fillRect(x, 150 - h, w, h);
      rg.fillStyle = '#45357b'; rg.fillRect(x + 2, 150 - h + 3, 2, h - 5);
      rg.fillStyle = '#19143b'; rg.fillRect(x + w - 2, 150 - h + 8, 2, h - 8);
    }
    const crystals = mkCanvas(256, 142);
    const cg = crystals.getContext('2d');
    for (let i = 0; i < 18; i++) {
      const x = 4 + Math.floor(r() * 248), y = 44 + Math.floor(r() * 88), h = 5 + Math.floor(r() * 9);
      cg.fillStyle = '#513890'; cg.fillRect(x, y, 3, h);
      cg.fillStyle = '#9e7cff'; cg.fillRect(x + 1, y - 2, 1, h - 1);
      cg.fillStyle = '#d6c8ff'; cg.fillRect(x + 1, y - 2, 1, 2);
      if (i % 2 === 0) { cg.fillStyle = '#714fd0'; cg.fillRect(x - 2, y + 3, 7, 2); }
    }
    const points = [];
    for (let i = 0; i < 20; i++) points.push({ x: Math.floor(r() * W), y: 18 + Math.floor(r() * 140), p: i });
    return { sky, far, rocks, crystals, points };
  },

  draw(ctx, bg) {
    ctx.drawImage(bg.sky, 0, 0);
    const lay = (img, par, y) => {
      const off = -(Math.floor(Camera.x * par) % 256);
      for (let x = off; x < W; x += 256) ctx.drawImage(img, x, y - Camera.y * 0.08);
    };
    lay(bg.far, 0.12, 94);
    lay(bg.rocks, 0.27, 66);
    lay(bg.crystals, 0.48, 74);
    const now = Date.now();
    for (const p of bg.points) {
      ctx.globalAlpha = 0.25 + 0.35 * Math.sin(now / 430 + p.p);
      ctx.fillStyle = '#cab7ff'; ctx.fillRect(p.x, p.y, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#30245b'; ctx.fillRect(0, H - 20, W, 20);
    ctx.globalAlpha = 0.2 + 0.08 * Math.sin(now / 900);
    ctx.fillStyle = '#aa90e8'; ctx.fillRect(0, H - 42, W, 22);
    ctx.globalAlpha = 1;
  },
};
