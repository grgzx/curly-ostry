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
  if (Game.bg) return drawJungleBackground(ctx, Game.bg);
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
      else if (c === '^') img = Sprites.spike;
      const px = Math.round(tx * TS - Camera.x);
      const py = Math.round(ty * TS - Camera.y) + (c === '^' ? TS - 4 : 0);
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

function drawHUD(ctx, players, time) {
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
