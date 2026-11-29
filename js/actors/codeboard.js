THINGS.codeboard = {
  box: t => ({ x: t.x - 8, y: t.y, w: 48, h: 32 }),
  onTouch(game, p, t) {
    if (game.state !== 'play') return;
    t.near = 2;
    if (wantsIn(p, t)) { t.seen = true; Coder.start(game); }
  },
  draw(ctx, t) {
    const x = Math.round(t.x - Camera.x), y = Math.round(t.y - Camera.y);
    ctx.fillStyle = '#8a5b30'; ctx.fillRect(x + 2, y + 20, 4, 12); ctx.fillRect(x + 26, y + 20, 4, 12);
    ctx.fillRect(x - 2, y - 3, 36, 28); ctx.fillStyle = '#173a2b'; ctx.fillRect(x, y, 32, 22);
    ctx.fillStyle = '#0d2a1e'; ctx.fillRect(x + 2, y + 2, 28, 9);
    drawText(ctx, 'KOD', x + 16, y + 3, 8, '#ffd23f', 'center');
    ctx.fillStyle = '#fff4d6';
    [[7, 0, -1], [16, 1, 0], [25, 2, 1]].forEach(([cx, kind, dir]) => {
      ctx.beginPath();
      if (kind === 1) { ctx.moveTo(x + cx, y + 13); ctx.lineTo(x + cx - 3, y + 19); ctx.lineTo(x + cx + 3, y + 19); }
      else { ctx.moveTo(x + cx + dir * 3, y + 16); ctx.lineTo(x + cx - dir * 2, y + 13); ctx.lineTo(x + cx - dir * 2, y + 19); }
      ctx.closePath(); ctx.fill();
    });
    if (t.near > 0) { t.near--; drawText(ctx, '↓ / S - programowanie', x + 16, y - 15, 8, '#ffd23f', 'center'); }
  },
};
