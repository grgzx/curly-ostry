// Rysowanie podgry „Kokosowa inwazja” (poziom 1): wektorowo, świecące linie + scanlines.
const InvadersDraw = (() => {
  const ROW_COL = ['#ff9f43', '#7fd6ff', '#e8b06a'];
  const BRICK = 4, EDGE = 12;

  function strokeGlow(ctx, color) {
    ctx.strokeStyle = color; ctx.globalAlpha = 0.3; ctx.lineWidth = 4; ctx.stroke();
    ctx.globalAlpha = 1; ctx.lineWidth = 1.5; ctx.stroke();
  }

  function drawFoe(ctx, f, grid, foePos) {
    const p = foePos(grid, f), fr = Math.floor((grid.x + grid.y) / 7) % 2, col = ROW_COL[f.row];
    const s = fr ? 2 : -2;
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));
    if (f.row === 0) {
      ctx.beginPath(); ctx.moveTo(-9, -1); ctx.lineTo(3, -1); ctx.lineTo(3, 3); ctx.lineTo(-9, 3); ctx.closePath(); strokeGlow(ctx, col);
      ctx.beginPath(); ctx.arc(5, -3, 4.5, Math.PI * 0.9, Math.PI * 2.1); strokeGlow(ctx, '#bfe9ff');
      ctx.beginPath(); ctx.moveTo(3, -2); ctx.lineTo(9, 0); ctx.lineTo(8, 2); ctx.lineTo(3, 2); strokeGlow(ctx, col);
      ctx.beginPath(); ctx.moveTo(-9, -1); ctx.lineTo(-11, -4 - (fr ? 1 : 0)); strokeGlow(ctx, col);
      ctx.beginPath(); ctx.moveTo(-6, 3); ctx.lineTo(-6 + s / 2, 6); ctx.moveTo(1, 3); ctx.lineTo(1 - s / 2, 6); strokeGlow(ctx, col);
      ctx.fillStyle = '#fff'; ctx.fillRect(5, -3, 2, 2);
    } else if (f.row === 1) {
      ctx.beginPath(); ctx.moveTo(-9, 2); ctx.lineTo(-5, -1); ctx.lineTo(5, -1); ctx.lineTo(9, 2); ctx.lineTo(6, 5); ctx.lineTo(-6, 5); ctx.closePath(); strokeGlow(ctx, col);
      ctx.beginPath(); ctx.arc(0, -1, 4.5, Math.PI, 0); strokeGlow(ctx, '#e8b06a');
      ctx.fillStyle = '#8d5c18'; ctx.fillRect(-2, -4, 1, 1); ctx.fillRect(1, -4, 1, 1); ctx.fillRect(-1, -2, 2, 1);
      for (let i = 0; i < 3; i++) { ctx.fillStyle = (i + fr) % 2 ? '#fff' : '#ffd23f'; ctx.fillRect(-5 + i * 5, 1, 2, 2); }
    } else {
      ctx.beginPath(); ctx.arc(0, -1, 6, 0, Math.PI * 2); strokeGlow(ctx, col);
      ctx.fillStyle = '#fff'; ctx.fillRect(-3, -3, 2, 2); ctx.fillRect(1, -3, 2, 2);
      ctx.fillStyle = '#8d5c18'; ctx.fillRect(-1, 1, 2, 2);
      ctx.beginPath(); ctx.moveTo(-3, 5); ctx.lineTo(-3 + s, 8); ctx.moveTo(3, 5); ctx.lineTo(3 - s, 8); strokeGlow(ctx, col);
    }
    ctx.restore();
  }

  function drawUfo(ctx, ufo, t) {
    if (!ufo) return;
    ctx.save();
    ctx.translate(Math.round(ufo.x), Math.round(ufo.y));
    ctx.beginPath();
    ctx.moveTo(-13, 2); ctx.lineTo(-6, -3); ctx.lineTo(6, -3); ctx.lineTo(13, 2); ctx.lineTo(8, 6); ctx.lineTo(-8, 6);
    ctx.closePath();
    strokeGlow(ctx, '#ff6ba8');
    ctx.beginPath(); ctx.arc(0, -3, 5, Math.PI, 0); strokeGlow(ctx, '#7fd6ff');
    const lamp = Math.floor(t / 6) % 3;
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i === lamp ? '#fff' : '#ffd23f'; ctx.fillRect(-6 + i * 6, 1, 2, 2); }
    ctx.restore();
  }

  function drawShip(ctx, s, t) {
    if (s.gone || s.dead) return;
    if (s.invuln > 0 && Math.floor(t / 3) % 2) return;
    const col = s.kind === 'curly' ? '#ffd23f' : '#7fd6ff';
    ctx.save();
    ctx.translate(Math.round(s.x), Math.round(s.y));
    ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(10, 6); ctx.lineTo(7, 1); ctx.lineTo(-7, 1); ctx.closePath(); strokeGlow(ctx, col);
    ctx.beginPath(); ctx.arc(0, -3, 4, 0, Math.PI * 2); strokeGlow(ctx, col);
    ctx.beginPath(); ctx.arc(-5, -4, 2, 0, Math.PI * 2); ctx.arc(5, -4, 2, 0, Math.PI * 2); strokeGlow(ctx, col);
    ctx.fillStyle = '#fff'; ctx.fillRect(-2, -4, 1, 2); ctx.fillRect(1, -4, 1, 2);
    ctx.beginPath(); ctx.arc(2 * s.lean, -10, 3.5, Math.PI * 1.15, Math.PI * 1.85); strokeGlow(ctx, '#ffd23f');
    ctx.restore();
  }

  function drawBrick(ctx, b) {
    ctx.fillStyle = b.hp > 1 ? '#8d5c18' : '#5a3a10';
    ctx.fillRect(b.x, b.y, BRICK, BRICK);
    ctx.fillStyle = b.hp > 1 ? '#e8b06a' : '#a47a3c';
    ctx.fillRect(b.x, b.y, BRICK - 1, 1);
    if (b.hp > 1) ctx.fillRect(b.x, b.y, 1, BRICK - 1);
  }

  function drawShot(ctx, b) {
    ctx.strokeStyle = 'rgba(255,210,63,0.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(b.x - 3, b.y, 4, -0.9, 0.9); ctx.stroke();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(b.x - 3, b.y, 4, -0.9, 0.9); ctx.stroke();
  }

  function drawFoeShot(ctx, b) {
    const w = Math.floor(b.y / 4) % 2 ? 1.5 : -1.5;
    ctx.beginPath(); ctx.moveTo(b.x + w, b.y - 4); ctx.lineTo(b.x - w, b.y - 1); ctx.lineTo(b.x + w, b.y + 2); ctx.lineTo(b.x - w, b.y + 5);
    strokeGlow(ctx, '#ff6ba8');
  }

  function drawDebris(ctx, d) {
    ctx.globalAlpha = Math.max(0, d.life / d.max);
    ctx.strokeStyle = d.c; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - Math.cos(d.a) * 4, d.y - Math.sin(d.a) * 4); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawLife(ctx, x, y, col) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 5, y - 2, 2, 3); ctx.fillRect(x + 3, y - 2, 2, 3);
  }

  function drawHUDBar(ctx, v) {
    drawText(ctx, 'WYNIK: ' + v.score, 8, 4, 8, '#fff');
    ctx.fillStyle = '#130d22'; ctx.fillRect(W / 2 - 50, 4, 100, 10);
    ctx.fillStyle = v.score >= v.WIN_SCORE ? '#7fff9a' : '#32c8d0';
    ctx.fillRect(W / 2 - 48, 6, Math.round(96 * Math.min(1, v.score / v.WIN_SCORE)), 6);
    drawText(ctx, Math.min(v.score, v.WIN_SCORE) + '/' + v.WIN_SCORE, W / 2, 5, 7, '#fff', 'center');
    drawText(ctx, 'Kokosy: ' + v.gridExtent(v.foes).alive, W - 8, 4, 8, '#fff4d6', 'right');
    v.ships.forEach((s, i) => {
      const col = s.kind === 'curly' ? '#ffd23f' : '#7fd6ff';
      const x0 = i ? W - 8 - 30 - 4 : 8;
      drawText(ctx, i ? 'P2' : 'P1', i ? W - 8 : x0, 14, 7, col, i ? 'right' : 'left');
      for (let l = 0; l < s.lives; l++) drawLife(ctx, (i ? W - 46 - l * 11 : 30 + l * 11), 18, col);
    });
    if (v.t < 600 && !v.end) {
      drawText(ctx, v.ships.length > 1 ? 'P1: A D ruch, C banan    P2: strzałki, . banan' : 'A D lub strzałki: ruch, C: banan', W / 2, 201, 7, '#9a9ab0', 'center');
    }
    if (v.hintT > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(32, 112, W - 64, 34);
      if (v.hintKind === 'hit') {
        drawText(ctx, 'Podpowiedź: chowaj się za kokosową osłoną!', W / 2, 118, 8, '#ffd23f', 'center');
        drawText(ctx, 'Twój banan przeleci przez nią, wrogi strzał nie.', W / 2, 132, 8, '#fff', 'center');
      } else {
        drawText(ctx, 'Podpowiedź: banan leci prosto w górę.', W / 2, 118, 8, '#ffd23f', 'center');
        drawText(ctx, 'Strzelaj, gdy wróg jest dokładnie nad Tobą!', W / 2, 132, 8, '#fff', 'center');
      }
    }
  }

  function readyCard(ctx, v) {
    ctx.fillStyle = 'rgba(0,0,0,0.78)'; ctx.fillRect(40, 40, W - 80, 128);
    drawText(ctx, 'KOKOSOWA INWAZJA', W / 2, 48, 16, '#ffd23f', 'center');
    drawText(ctx, 'Gotowi?', W / 2, 72, 12, '#7fff9a', 'center');
    drawText(ctx, 'Zestrzel kokosy bananami!', W / 2, 92, 8, '#fff', 'center');
    drawText(ctx, v.WIN_SCORE + ' punktów albo wszystkie = 5 prezentów', W / 2, 104, 8, '#7fff9a', 'center');
    drawText(ctx, 'P1: A D ruch, C banan', W / 2, 122, 8, '#ffd23f', 'center');
    const two = v.ships.length > 1;
    if (two) drawText(ctx, 'P2: strzałki ruch, . banan', W / 2, 134, 8, '#7fd6ff', 'center');
    drawText(ctx, 'Nie dopuść kokosów nisko!', W / 2, two ? 148 : 138, 8, '#ff6ba8', 'center');
  }

  function endCard(ctx, v) {
    const won = v.end > 0;
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(48, 60, W - 96, 98);
    if (won) {
      drawText(ctx, 'WYGRANA!', W / 2, 70, 16, '#7fff9a', 'center');
      drawText(ctx, 'Wynik: ' + v.score, W / 2, 98, 8, '#fff', 'center');
      drawText(ctx, v.firstPrize ? '+5 PREZENTÓW!' : 'Prezenty już odebrane', W / 2, 112, 8, '#ffd23f', 'center');
      if (v.end < 120) drawText(ctx, 'Za chwilę wrócisz do dżungli...', W / 2, 136, 8, '#ccc', 'center');
    } else {
      drawText(ctx, 'SPRÓBUJ JESZCZE RAZ!', W / 2, 70, 12, '#ff9f9f', 'center');
      drawText(ctx, v.endWhy === 'invaded' ? 'Kokosy dotarły za nisko.' : 'Skończyły się życia.', W / 2, 92, 8, '#fff', 'center');
      drawText(ctx, 'Wynik: ' + v.score + ' z ' + v.WIN_SCORE, W / 2, 106, 8, '#fff', 'center');
      drawText(ctx, 'Banan: jeszcze raz', W / 2, 126, 8, '#ffd23f', 'center');
      drawText(ctx, 'Za ' + Math.ceil(v.retry / 60) + ' s wrócisz do dżungli', W / 2, 140, 8, '#ccc', 'center');
    }
  }

  function draw(ctx, v) {
    ctx.fillStyle = '#04040d'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < v.stars.length; i++) {
      const s = v.stars[i], tw = 0.55 + 0.45 * Math.sin(v.t / 22 + i * 2.1);
      ctx.fillStyle = 'rgba(255,255,255,' + (s.b * tw).toFixed(3) + ')';
      ctx.fillRect(s.x, s.y, s.b > 0.75 ? 2 : 1, s.b > 0.75 ? 2 : 1);
    }
    ctx.fillStyle = 'rgba(127,255,154,0.45)'; ctx.fillRect(EDGE, 200, W - 2 * EDGE, 1);
    v.shields.forEach(b => drawBrick(ctx, b));
    v.foes.forEach(f => { if (f.alive) drawFoe(ctx, f, v.grid, v.foePos); });
    drawUfo(ctx, v.ufo, v.t);
    v.shots.forEach(b => drawShot(ctx, b));
    v.foeShots.forEach(b => drawFoeShot(ctx, b));
    v.ships.forEach(s => drawShip(ctx, s, v.t));
    v.debris.forEach(d => drawDebris(ctx, d));
    v.pops.forEach(p => drawText(ctx, p.text, Math.round(p.x), Math.round(p.y - (40 - p.life) / 2), 8, p.color, 'center'));
    drawHUDBar(ctx, v);
    if (v.ready) readyCard(ctx, v);
    if (v.end) endCard(ctx, v);
    v.confetti.forEach(c => { ctx.fillStyle = c.c; ctx.fillRect(Math.round(c.x), Math.round(c.y), 3, 2 + Math.abs(Math.sin(c.r)) * 2); });
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    ctx.strokeStyle = '#1c1030'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, W - 4, H - 4);
    ctx.fillStyle = '#3a2a55';
    ctx.fillRect(4, 4, 2, 2); ctx.fillRect(W - 6, 4, 2, 2); ctx.fillRect(4, H - 6, 2, 2); ctx.fillRect(W - 6, H - 6, 2, 2);
  }

  return { draw, ROW_COL };
})();
