// Tło wnętrza Wieży Torciakowej (poziom 10): różowo-fioletowa komnata z tortu,
// za nią kolumny z bitej śmietany, witraże i wiszące świece. Wszystko
// przesuwa się z paralaksą od Camera.x i Camera.y; warstwy są bezszewne co 64 px.

Backgrounds.tower = {
  build() {
    const r = seeded(101);
    const TW = 64, TH = 128;

    // --- mur: cegiełki z różowego ciasta, bezszewny w obu osiach ---
    const wall = mkCanvas(TW, TH);
    const wg = wall.getContext('2d');
    wg.fillStyle = '#2a1a5a'; wg.fillRect(0, 0, TW, TH);
    for (let row = 0; row < TH / 16; row++) {
      for (let col = 0; col < TW / 32 + 1; col++) {
        const x = col * 32 - (row % 2 ? 16 : 0), y = row * 16;
        const c = (row + col) % 3 === 0 ? '#3a2478' : (row + col) % 3 === 1 ? '#33206c' : '#2e1c62';
        for (const off of [0, TW]) {
          wg.fillStyle = c; wg.fillRect(x + off, y + 1, 31, 14);
          wg.fillStyle = '#4a2f8a'; wg.fillRect(x + off, y + 1, 31, 1);
          wg.fillStyle = '#1f1248'; wg.fillRect(x + off, y + 14, 31, 1);
        }
      }
    }
    for (let i = 0; i < 40; i++) {
      wg.fillStyle = i % 2 ? '#5a3a9a' : '#241552';
      wg.fillRect(Math.floor(r() * TW), Math.floor(r() * TH), 2, 1);
    }

    // --- kolumny z bitej śmietany (w całości, 48 px szerokości, pętla 128 px) ---
    const pillar = mkCanvas(48, TH);
    const pg = pillar.getContext('2d');
    for (let y = 0; y < TH; y++) {
      const bulge = Math.round(Math.sin(y / TH * Math.PI * 8) * 2);
      const x0 = 8 - bulge, x1 = 40 + bulge;
      pg.fillStyle = '#7a3a5a'; pg.fillRect(x0 - 1, y, x1 - x0 + 2, 1);
      pg.fillStyle = '#f6c9d9'; pg.fillRect(x0, y, x1 - x0, 1);
      pg.fillStyle = '#ffe8f0'; pg.fillRect(x0 + 3, y, 5, 1);
      pg.fillStyle = '#d9a0b8'; pg.fillRect(x1 - 8, y, 7, 1);
    }
    for (let y = 0; y < TH; y += 32) {
      pg.fillStyle = '#ff9fc4'; pg.fillRect(4, y, 40, 4);
      pg.fillStyle = '#d9648f'; pg.fillRect(4, y + 3, 40, 1);
    }

    // --- witraż: okno łukowe z kolorowymi szybkami ---
    const win = mkCanvas(40, 72);
    const ig = win.getContext('2d');
    for (let y = 0; y < 72; y++) {
      const hw = y < 20 ? Math.round(Math.sqrt(Math.max(0, 400 - (20 - y) * (20 - y)))) : 20;
      ig.fillStyle = '#7a3a5a'; ig.fillRect(20 - hw - 1, y, hw * 2 + 2, 1);
      if (hw > 1) {
        const cols = ['#ff9fc4', '#c77dff', '#ffd23f', '#7fe0ff'];
        for (let x = 20 - hw; x < 20 + hw; x++) {
          const k = (Math.floor(x / 8) + Math.floor(y / 8)) % 4;
          ig.fillStyle = cols[k]; ig.fillRect(x, y, 1, 1);
        }
      }
    }
    ig.fillStyle = '#7a3a5a';
    ig.fillRect(19, 0, 2, 72);
    for (let y = 8; y < 72; y += 8) ig.fillRect(0, y, 40, 1);

    return { wall, pillar, win, TW, TH };
  },

  draw(ctx, bg) {
    const { wall, pillar, win, TW, TH } = bg;
    const cx = Math.floor(Camera.x), cy = Math.floor(Camera.y);
    const tile = (img, iw, ih, px, py, ox, oy) => {
      const sx = ((Math.floor(px) % iw) + iw) % iw, sy = ((Math.floor(py) % ih) + ih) % ih;
      for (let y = oy - sy; y < H; y += ih) for (let x = ox - sx; x < W; x += iw) ctx.drawImage(img, x, y);
    };
    tile(wall, TW, TH, cx * 0.1, cy * 0.15, 0, 0);

    // witraże, pętla pionowa 144 px
    const wy = ((Math.floor(cy * 0.3) % 144) + 144) % 144;
    for (let k = -1; k < 3; k++) {
      const y = k * 144 + 20 - wy;
      for (const x0 of [40, 200, 330]) {
        const x = Math.round(x0 - ((cx * 0.25) % 384 + 384) % 384 + 384) % 384 - 20;
        ctx.drawImage(win, x, y);
      }
    }
    // kolumny, pętla pozioma 192 px
    const px = ((Math.floor(cx * 0.4) % 192) + 192) % 192;
    const py = ((Math.floor(cy * 0.5) % TH) + TH) % TH;
    for (let x = -px - 48; x < W; x += 192) {
      for (let y = -py; y < H; y += TH) ctx.drawImage(pillar, x + 40, y);
    }
    // wiszące świece migoczą
    const now = Date.now();
    const sy = ((Math.floor(cy * 0.7) % 96) + 96) % 96;
    for (let k = -1; k < 3; k++) {
      for (let i = 0; i < 4; i++) {
        const x = ((i * 101 + 30 - Math.floor(cx * 0.6)) % 384 + 384) % 384 - 4;
        const y = k * 96 + (i % 2) * 40 + 12 - sy;
        ctx.fillStyle = '#ffeaa8'; ctx.fillRect(x, y, 3, 8);
        ctx.fillStyle = '#ff9fc4'; ctx.fillRect(x, y + 3, 3, 1);
        const fl = Math.floor(now / 140 + i + k) % 3;
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(x, y - 3 - (fl === 0 ? 1 : 0), 3, 3);
        ctx.fillStyle = '#ffa43f'; ctx.fillRect(x + 1, y - 2, 1, 2);
      }
    }
  },
};
