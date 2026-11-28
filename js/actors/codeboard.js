THINGS.codeboard = {
  box: t => ({ x: t.x - 8, y: t.y, w: 48, h: 32 }),
  onTouch(game, p, t) {
    if (game.state !== 'play') return;
    t.near = 2;
    if (Engine.hit(p.id, 'down')) Coder.start(game);
  },
  draw(ctx, t) {
    const x = Math.round(t.x - Camera.x), y = Math.round(t.y - Camera.y);
    ctx.fillStyle = '#8a5b30'; ctx.fillRect(x + 2, y + 20, 4, 12); ctx.fillRect(x + 26, y + 20, 4, 12);
    ctx.fillRect(x - 2, y - 3, 36, 28); ctx.fillStyle = '#173a2b'; ctx.fillRect(x, y, 32, 22);
    drawText(ctx, '↑ ← →', x + 16, y + 2, 9, '#fff4d6', 'center');
    drawText(ctx, 'KOD', x + 16, y + 13, 8, '#ffd23f', 'center');
    if (t.near > 0) { t.near--; drawText(ctx, '↓ / S - programowanie', x + 16, y - 15, 8, '#ffd23f', 'center'); }
  },
};
