const Camera = { x: 0, y: 0 };

function updateCamera(level, targets) {
  const alive = targets.filter(Boolean);
  if (!alive.length) return;
  const cx = alive.reduce((s, p) => s + p.x + p.w / 2, 0) / alive.length;
  const maxX = level.w * TS - W;
  const want = Math.max(0, Math.min(maxX, cx - W / 2));
  Camera.x += (want - Camera.x) * 0.12;
  const cy = alive.reduce((s, p) => s + p.y, 0) / alive.length;
  const maxY = level.h * TS - H;
  const wantY = Math.max(0, Math.min(maxY, cy - H * 0.6));
  Camera.y += (wantY - Camera.y) * 0.1;
}

function drawBackground(ctx, level) {
  if (level.boss) return drawTowerBackground(ctx);
  if (Game.bg) {
    const b = Backgrounds[Game.bgKey];
    return b ? b.draw(ctx, Game.bg) : drawJungleBackground(ctx, Game.bg);
  }
  const t = TILESETS[level.tileset];
  ctx.fillStyle = t.sky;
  ctx.fillRect(0, 0, W, H);
  const hills = level.tileset === 'jungle' ? '#1f5a3a' : t.scaleB;
  ctx.fillStyle = hills;
  const off = -(Camera.x * 0.3) % 64;
  for (let x = off - 64; x < W + 64; x += 64) {
    ctx.fillRect(x, H - 120, 40, 120);
    ctx.fillRect(x + 20, H - 140, 14, 20);
  }
}

function drawTiles(ctx, level) {
  const tiles = Sprites.tiles;
  const x0 = Math.floor(Camera.x / TS), x1 = x0 + Math.ceil(W / TS) + 1;
  const y0 = Math.floor(Camera.y / TS), y1 = y0 + Math.ceil(H / TS) + 1;
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const c = level.get(tx, ty);
      let img = null;
      if (c === '#') img = tiles.rock;
      else if (c === 'G') img = tiles.grass;
      else if (c === '=') img = tiles.plat;
      else if (c === 'B') img = tiles.block;
      else if (c === '~') img = tiles.water;
      else if (c === '^') img = tiles.spike || Sprites.spike;
      const px = Math.round(tx * TS - Camera.x);
      const py = Math.round(ty * TS - Camera.y) + (c === '^' ? TS - 9 : 0);
      if (c === 'L') { drawLogTile(ctx, px, py, level.get(tx - 1, ty) !== 'L', level.get(tx + 1, ty) !== 'L'); continue; }
      if (c === 'W') { drawWaterfallTile(ctx, px, py, (Math.floor(Date.now() / 90) + ty) % 4); continue; }
      if (!img) continue;
      ctx.drawImage(img, px, py);
    }
  }
}

function drawSprite(ctx, img, x, y) {
  ctx.drawImage(img, Math.round(x - Camera.x), Math.round(y - Camera.y));
}

const HUD_BAND_H = 25;

// Ciemny pas pod napisami HUD, żeby były czytelne na jasnych liściach i pniach w każdym świecie.
function drawHUDBand(ctx) {
  ctx.fillStyle = 'rgba(13,9,28,0.62)'; ctx.fillRect(0, 0, W, HUD_BAND_H);
  ctx.fillStyle = 'rgba(13,9,28,0.3)'; ctx.fillRect(0, HUD_BAND_H, W, 1);
}

function drawHUD(ctx, players, time) {
  drawHUDBand(ctx);
  players.forEach((p, i) => {
    const bx = i === 0 ? 4 : W - 4 - Game.maxHp * 12;
    for (let h = 0; h < Game.maxHp; h++) {
      ctx.globalAlpha = h < p.hp ? 1 : 0.25;
      ctx.drawImage(Sprites.slice, bx + h * 12, 4);
    }
    ctx.globalAlpha = 1;
  });
  drawText(ctx, Game.fmtTime(Math.round(time * 1000 / 60)), W / 2, 4, 8, '#fff', 'center');
}

// Coin icon and the number collected in this attempt, under the hearts next to the gift counter.
function drawCoinHUD(ctx, n, x, y) {
  ctx.fillStyle = '#1a0f1f'; ctx.fillRect(x + 1, y, 6, 8); ctx.fillRect(x, y + 1, 8, 6);
  ctx.fillStyle = '#c9951c'; ctx.fillRect(x + 1, y + 1, 6, 6);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 2, y + 1, 4, 5);
  ctx.fillStyle = '#fff6b0'; ctx.fillRect(x + 2, y + 2, 1, 2);
  drawText(ctx, String(n), x + 11, y, 8, '#ffd23f');
}

function drawText(ctx, text, x, y, size, color, align) {
  ctx.font = 'bold ' + (size || 8) + 'px monospace';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#000';
  ctx.fillText(text, x + 1, y + 1);
  ctx.fillStyle = color || '#fff';
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

function drawTowerBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0d0b2a'); g.addColorStop(1, '#3a1a6a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const tw = Math.floor(Date.now() / 350);
  for (let i = 0; i < 60; i++) {
    if ((i + tw) % 5 === 0) continue;
    ctx.fillStyle = i % 7 === 0 ? '#ffd23f' : '#fff';
    ctx.fillRect((i * 83 + 11) % W, (i * 41) % 130, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1);
  }
  ctx.fillStyle = '#ffeaa8'; ctx.beginPath(); ctx.arc(320, 40, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0d0b2a'; ctx.beginPath(); ctx.arc(328, 36, 16, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 6; i++) {
    const x = i * 70 - 10;
    ctx.fillStyle = i % 2 ? '#4a2a7a' : '#5a3a8a'; ctx.fillRect(x, 110 + (i % 3) * 8, 52, 80);
    ctx.fillStyle = '#ff9fc4'; ctx.fillRect(x, 110 + (i % 3) * 8, 52, 4);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 20, 96 + (i % 3) * 8, 4, 14);
    ctx.fillStyle = '#ffa43f'; ctx.fillRect(x + 21, 92 + (i % 3) * 8 - (tw + i) % 2, 2, 4);
  }
}

function drawTitleTrunk(ctx, x, w) {
  ctx.fillStyle = '#2a1a0a'; ctx.fillRect(x - 2, 0, w + 4, H);
  ctx.fillStyle = '#6a4420'; ctx.fillRect(x, 0, w, H);
  ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x + 4, 0, w - 14, H);
  ctx.fillStyle = '#b8843f'; ctx.fillRect(x + 8, 0, 4, H);
  ctx.fillStyle = '#4a2c12';
  for (let y = 6; y < H; y += 19) { ctx.fillRect(x + 3, y, 3, 8); ctx.fillRect(x + w - 10, y + 7, 3, 9); }
  ctx.fillStyle = '#2f9a3a';
  for (let i = 0; i < 5; i++) { ctx.fillRect(x + (i % 2 ? w - 4 : -6), 14 + i * 38, 14, 6); ctx.fillStyle = i % 2 ? '#2f9a3a' : '#1f7a2a'; }
}

function drawTitleWater(ctx, now) {
  const top = 112;
  ctx.fillStyle = '#1f6fd0'; ctx.fillRect(0, top, W, H - top);
  for (let y = top; y < H; y += 8) {
    ctx.fillStyle = y % 16 ? '#2f86e8' : '#1a5cb8'; ctx.fillRect(0, y, W, 4);
    ctx.fillStyle = '#9fd4ff';
    for (let x = ((y * 7) + Math.floor(now / 90)) % 32 - 32; x < W; x += 32) ctx.fillRect(x, y + 1, 10, 1);
  }
  ctx.fillStyle = '#c8f0ff'; ctx.fillRect(0, top, W, 2);
}

function drawTitleLogo(ctx, now) {
  ctx.font = 'bold 40px monospace'; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
  const word = 'CURLY', cw = 27, x0 = Math.round(W / 2 - word.length * cw / 2);
  const g = ctx.createLinearGradient(0, 4, 0, 46);
  g.addColorStop(0, '#fff6b0'); g.addColorStop(0.5, '#ffd23f'); g.addColorStop(1, '#d9890f');
  [...word].forEach((ch, i) => {
    const x = x0 + i * cw, y = 6 + Math.round(Math.sin(now / 400 + i) * 1.5);
    ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = '#2a1a0a'; ctx.strokeText(ch, x, y);
    ctx.lineWidth = 3; ctx.strokeStyle = '#7a4a10'; ctx.strokeText(ch, x, y);
    ctx.fillStyle = g; ctx.fillText(ch, x, y);
  });
  ctx.font = 'bold 22px monospace';
  const cols = ['#ff5a5a', '#ff9f43', '#ffd23f', '#7fff9a', '#4fc3ff', '#c77dff'], m = 'Monkey', mw = 16;
  const mx = Math.round(W / 2 - m.length * mw / 2);
  [...m].forEach((ch, i) => {
    const y = 50 + Math.round(Math.sin(now / 300 + i * 0.9) * 2);
    ctx.lineWidth = 5; ctx.strokeStyle = '#102a60'; ctx.strokeText(ch, mx + i * mw, y);
    ctx.fillStyle = cols[i]; ctx.fillText(ch, mx + i * mw, y);
  });
  drawText(ctx, 'Akcja u Ostrego', W / 2, 90, 16, '#fff', 'center');
}
