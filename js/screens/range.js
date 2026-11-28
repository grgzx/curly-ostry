const Range = (() => {
  let ducks = [], shots = [], cursors = [], balloon = null, t = 0, ready = 0, end = 0, score = 0, firstPrize = false;

  function makeDuck(row, n) {
    const r = Engine.rand();
    const kind = r < 0.12 ? 'gold' : r < 0.27 ? 'hat' : 'silver';
    return { row, x: 28 + Engine.rand() * 320, n, kind, down: 0, flash: 0, dir: RANGE_DATA.rows[row].dir };
  }

  function start(game) {
    t = 0; ready = 60; end = 0; score = 0; firstPrize = false; shots = []; balloon = null;
    ducks = [];
    for (let row = 0; row < 3; row++) for (let n = 0; n < 5; n++) ducks.push(makeDuck(row, n));
    cursors = game.players.map((p, i) => ({ id: p.id, x: W / 2 + (i ? 24 : -24), y: 112, bananas: RANGE_DATA.bananas, used: 0, reload: 0, recoil: 0, color: i ? '#7fd6ff' : '#ffd23f' }));
  }

  function leave(game) {
    game.state = 'play';
    for (const p of game.players) { p.x = game.rangeExit.x; p.y = game.rangeExit.y; p.vx = 0; p.vy = 0; }
  }

  function fire(c) {
    if (c.reload || c.bananas <= 0) return;
    c.bananas--; c.used++; c.recoil = 8;
    shots.push({ x: c.x, y: c.y, tx: c.x, ty: c.y, life: RANGE_DATA.shotDelay, owner: c });
    Audio_.play('throw');
    if (c.used >= RANGE_DATA.reloadEvery) { c.used = 0; c.reload = RANGE_DATA.reloadFrames; }
  }

  function hitAt(x, y) {
    if (balloon && Math.abs(balloon.x - x) < 11 && Math.abs(balloon.y - y) < 11) {
      for (const c of cursors) c.bananas += 2;
      balloon = null; Audio_.play('heart'); return;
    }
    let best = null, dist = Infinity;
    for (const d of ducks) {
      if (d.down) continue;
      const row = RANGE_DATA.rows[d.row], w = 22 * row.scale, h = 15 * row.scale;
      const dd = Math.abs(d.x - x) + Math.abs(row.y - y) * 1.5;
      if (dd < w + h && dd < dist) { best = d; dist = dd; }
    }
    if (!best) return;
    best.down = 75; best.flash = 10;
    score += RANGE_DATA.points[best.kind];
    if (best.kind === 'hat') for (const c of cursors) c.bananas = Math.max(0, c.bananas - 1);
    Audio_.play('ding');
  }

  function finish(game) {
    const won = score >= (cursors.length > 1 ? 20 : 14);
    firstPrize = game.awardMini('range', score, won);
    end = won ? 150 : -1;
  }

  function update(game) {
    if (ready > 0) { ready--; if (Engine.keyHit('Escape')) leave(game); return; }
    if (end) {
      if (end > 0 && --end === 0) leave(game);
      if (end < 0 && (Engine.keyHit('Space') || Engine.keyHit('Enter'))) start(game);
      if (Engine.keyHit('Escape')) leave(game);
      return;
    }
    if (Engine.keyHit('Escape')) { leave(game); return; }
    t++;
    for (const c of cursors) {
      const speed = 2.1;
      const dx = (Engine.held(c.id, 'right') ? speed : 0) - (Engine.held(c.id, 'left') ? speed : 0);
      const dy = (Engine.held(c.id, 'down') ? speed : 0) - (Engine.held(c.id, 'jump') ? speed : 0);
      c.x = Math.max(12, Math.min(W - 12, c.x + dx)); c.y = Math.max(36, Math.min(H - 35, c.y + dy));
      if (c.recoil) c.recoil--; if (c.reload) c.reload--;
      if (Engine.hit(c.id, 'action')) fire(c);
    }
    for (const d of ducks) {
      const row = RANGE_DATA.rows[d.row]; d.x += row.speed * d.dir;
      if (d.x < 20 || d.x > W - 20) d.dir *= -1;
      if (d.down) d.down--; if (d.flash) d.flash--;
    }
    if (!balloon && Engine.rand() < 0.002) balloon = { x: -8, y: 55 + Engine.rand() * 90 };
    if (balloon) { balloon.x += 1.4; if (balloon.x > W + 10) balloon = null; }
    for (const s of shots) if (--s.life <= 0) { hitAt(s.tx, s.ty); s.dead = true; }
    shots = shots.filter(s => !s.dead);
    if (t >= RANGE_DATA.duration) finish(game);
  }

  function duck(ctx, d) {
    const r = RANGE_DATA.rows[d.row], s = r.scale, x = Math.round(d.x), y = Math.round(r.y + (d.down ? 5 : 0));
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = d.flash ? '#fff' : d.kind === 'gold' ? '#ffd23f' : '#b8c7d1'; ctx.fillRect(-11, -6, 17, 10);
    ctx.fillStyle = '#596675'; ctx.fillRect(-13, 0, 22, 4); ctx.fillRect(5, -10, 7, 6);
    ctx.fillStyle = '#ff9f1c'; ctx.fillRect(11, -5, 5, 3); ctx.fillStyle = '#222'; ctx.fillRect(7, -6, 2, 2);
    if (d.kind === 'hat') { ctx.fillStyle = '#ff4f9a'; ctx.fillRect(-4, -12, 8, 5); ctx.fillStyle = '#7fd6ff'; ctx.fillRect(-5, -13, 10, 2); }
    ctx.restore();
  }

  function draw(ctx) {
    ctx.fillStyle = '#16112d'; ctx.fillRect(0, 0, W, H);
    for (let x = -40; x < W + 40; x += 40) { ctx.fillStyle = ((x / 40) & 1) ? '#ee4f93' : '#32c8d0'; ctx.beginPath(); ctx.moveTo(W / 2, 20); ctx.lineTo(x, H - 40); ctx.lineTo(x + 25, H - 40); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#251a39'; ctx.fillRect(0, 32, W, 142);
    for (const row of RANGE_DATA.rows) { ctx.fillStyle = '#7fd6ff'; ctx.fillRect(18, row.y + 7, W - 36, 2); ctx.fillStyle = '#31425b'; ctx.fillRect(18, row.y + 10, W - 36, 2); }
    ducks.forEach(d => duck(ctx, d));
    if (balloon) { ctx.fillStyle = '#ff6ba8'; ctx.beginPath(); ctx.arc(balloon.x, balloon.y, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(balloon.x - 2, balloon.y - 2, 4, 4); }
    ctx.fillStyle = '#6d3d28'; ctx.fillRect(0, 174, W, 42); ctx.fillStyle = '#e8a563'; ctx.fillRect(0, 174, W, 4);
    for (const c of cursors) { ctx.strokeStyle = c.color; ctx.strokeRect(Math.round(c.x) - 5, Math.round(c.y) - 5, 10, 10); ctx.beginPath(); ctx.moveTo(c.x - 8, c.y); ctx.lineTo(c.x + 8, c.y); ctx.moveTo(c.x, c.y - 8); ctx.lineTo(c.x, c.y + 8); ctx.stroke(); }
    cursors.forEach((c, i) => { ctx.fillStyle = c.color; ctx.fillRect(128 + i * 110, 187 - c.recoil, 20, 12); ctx.fillStyle = '#5f321c'; ctx.fillRect(144 + i * 110, 190, 22, 6); });
    drawText(ctx, 'STRZELNICA  Wynik: ' + score + '  Czas: ' + Math.ceil(Math.max(0, RANGE_DATA.duration - t) / 60), W / 2, 5, 8, '#fff', 'center');
    cursors.forEach((c, i) => drawText(ctx, (i ? 'P2' : 'P1') + ': ' + c.bananas + (c.reload ? ' przeł.' : ''), 8 + i * 290, 18, 8, c.color));
    if (ready) { ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(58, 78, 268, 55); drawText(ctx, 'GOTOWI?', W / 2, 88, 16, '#ffd23f', 'center'); drawText(ctx, 'Trafiaj kaczki bananami!', W / 2, 112, 8, '#fff', 'center'); }
    if (end) { ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect(48, 64, 288, 88); const won = end > 0; drawText(ctx, won ? 'WYGRANA!' : 'SPRÓBUJ JESZCZE RAZ!', W / 2, 76, 16, won ? '#7fff9a' : '#ff9f9f', 'center'); drawText(ctx, 'Wynik: ' + score, W / 2, 105, 8, '#fff', 'center'); if (won && firstPrize) drawText(ctx, '+3 PREZENTY!', W / 2, 119, 8, '#ffd23f', 'center'); if (!won) drawText(ctx, 'Spacja / Enter - jeszcze raz', W / 2, 134, 8, '#ccc', 'center'); }
  }
  return { start, update, draw, get ducks() { return ducks; }, get cursors() { return cursors; }, get score() { return score; }, hitAt };
})();
