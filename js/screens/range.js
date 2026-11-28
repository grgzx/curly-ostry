const Range = (() => {
  // Podgra bez wyjścia w środku: kończy się czasem albo końcem bananów. Przegrana to tylko brak prezentów (plansza „Spróbuj jeszcze raz!”).
  let ducks = [], shots = [], cursors = [], balloon = null, pops = [], t = 0, ready = 0, end = 0, retry = 0, lock = 0, score = 0, firstPrize = false;
  let mistakes = 0, hint = 0;

  function makeDuck(row, n) {
    const r = Engine.rand();
    const kind = r < 0.12 ? 'gold' : r < 0.27 ? 'hat' : 'silver';
    return { row, x: 28 + Engine.rand() * 320, n, kind, down: 0, flash: 0, dir: RANGE_DATA.rows[row].dir };
  }

  function start(game) {
    t = 0; ready = RANGE_DATA.ready; end = 0; retry = 0; lock = 0; score = 0; firstPrize = false; shots = []; pops = []; balloon = null;
    mistakes = 0; hint = 0;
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
    shots.push({ x: c.x, y: c.y, tx: c.x, ty: c.y, life: RANGE_DATA.shotDelay, max: RANGE_DATA.shotDelay, owner: c });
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
    if (!best) { miss(); return; }
    best.down = 75; best.flash = 10;
    score += RANGE_DATA.points[best.kind];
    pops.push({ x: best.x, y: RANGE_DATA.rows[best.row].y - 14, text: (RANGE_DATA.points[best.kind] > 0 ? '+' : '') + RANGE_DATA.points[best.kind], life: 35, color: best.kind === 'hat' ? '#ff6ba8' : '#ffd23f' });
    if (best.kind === 'hat') {
      miss();
    } else mistakes = 0;
    Audio_.play('ding');
  }

  function miss() { if (++mistakes >= 2) hint = 240; }

  const target = () => cursors.length > 1 ? RANGE_DATA.target.duo : RANGE_DATA.target.solo;

  function finish(game) {
    const won = score >= target();
    firstPrize = game.awardMini('range', score, won);
    shots = [];
    if (won) { end = RANGE_DATA.winFrames; Audio_.play('cheer'); } else { end = -1; retry = RANGE_DATA.retryFrames; lock = RANGE_DATA.retryLock; }
  }

  function update(game) {
    if (ready > 0) { ready--; return; }
    if (end) {
      if (end > 0) {
        const age = RANGE_DATA.winFrames - end;
        if (age === 24 || age === 48) Audio_.play('ding');
        if (--end === 0) leave(game);
        return;
      }
      if (lock > 0) lock--;
      else if (cursors.some(c => Engine.hit(c.id, 'action'))) { start(game); return; }
      if (--retry <= 0) leave(game);
      return;
    }
    t++;
    if (hint) hint--;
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
    for (const p of pops) p.life--;
    pops = pops.filter(p => p.life > 0);
    if (!balloon && Engine.rand() < 0.002) balloon = { x: -8, y: 55 + Engine.rand() * 90 };
    if (balloon) { balloon.x += 1.4; if (balloon.x > W + 10) balloon = null; }
    for (const s of shots) if (--s.life <= 0) { hitAt(s.tx, s.ty); s.dead = true; }
    shots = shots.filter(s => !s.dead);
    if (score >= target() || t >= RANGE_DATA.duration || (!shots.length && cursors.every(c => c.bananas <= 0))) finish(game);
  }

  function duck(ctx, d) {
    const r = RANGE_DATA.rows[d.row], s = r.scale, x = Math.round(d.x), y = Math.round(r.y);
    const shade = d.row === 0 ? 1 : d.row === 1 ? 0.78 : 0.55;
    const col = d.kind === 'gold' ? '#ffd23f' : '#b8c7d1';
    const hop = end > 0 && !d.down ? -Math.round(Math.abs(Math.sin((RANGE_DATA.winFrames - end) / 5 + d.n + d.row)) * 5) : 0;
    ctx.save(); ctx.translate(x, y + 5 + hop); ctx.scale(s, s); ctx.rotate(d.down ? Math.min(1.35, (76 - d.down) / 22) : 0);
    ctx.globalAlpha = shade;
    ctx.fillStyle = '#31425b'; ctx.fillRect(-14, 5, 28, 4); ctx.fillStyle = '#667787'; ctx.fillRect(-10, 3, 20, 3);
    ctx.fillStyle = d.flash ? '#fff' : col; ctx.fillRect(-11, -7, 15, 10); ctx.fillRect(2, -13, 7, 10); ctx.fillRect(7, -15, 5, 5);
    ctx.fillStyle = d.kind === 'gold' ? '#fff4b8' : '#fff'; ctx.fillRect(-8, -5, 7, 2); ctx.fillRect(4, -12, 2, 3);
    ctx.fillStyle = '#ff9f1c'; ctx.fillRect(11, -13, 6, 3); ctx.fillStyle = '#130d22'; ctx.fillRect(9, -14, 2, 2);
    ctx.fillStyle = '#596675'; ctx.fillRect(-13, 1, 16, 2);
    if (d.kind === 'hat') { ctx.fillStyle = '#ff4f9a'; ctx.fillRect(4, -23, 7, 8); ctx.fillStyle = '#7fd6ff'; ctx.fillRect(5, -21, 2, 2); ctx.fillRect(9, -18, 2, 2); ctx.fillStyle = '#fff4b8'; ctx.fillRect(7, -25, 3, 2); }
    ctx.restore();
  }

  function banana(ctx, s) {
    const p = 1 - s.life / s.max, x = s.x + (s.tx - s.x) * p, y = s.y + (s.ty - s.y) * p - Math.sin(p * Math.PI) * 16;
    ctx.save(); ctx.translate(x, y); ctx.rotate(p * 8); ctx.strokeStyle = '#8d5c18'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 6, 0.35, 2.4); ctx.stroke(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(Math.round(x - 3), 172, 7, 1);
  }

  function cursor(ctx, c) {
    const shrink = c.recoil ? 0.7 : 1, x = Math.round(c.x), y = Math.round(c.y);
    ctx.save(); ctx.translate(x, y); ctx.scale(shrink, shrink); ctx.strokeStyle = '#130d22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.moveTo(0, -10); ctx.lineTo(0, 10); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.moveTo(0, -10); ctx.lineTo(0, 10); ctx.stroke(); ctx.fillStyle = c.color; ctx.fillRect(-1, -1, 3, 3); if (c.recoil) { ctx.strokeStyle = '#fff4b8'; ctx.strokeRect(-10, -10, 20, 20); } ctx.restore();
  }

  const CONFETTI = ['#ff4f9a', '#ffd23f', '#32c8d0', '#7fff9a', '#fff4d6', '#7fd6ff'];
  const BURSTS = [[0, 92, 70, '#ffd23f'], [20, 292, 82, '#ff4f9a'], [42, 192, 52, '#32c8d0'], [66, 76, 112, '#7fff9a'], [86, 312, 108, '#ffd23f']];

  // Konfetti i błyski liczone z wieku rundy (bez stanu i losowości), więc wyglądają tak samo przy każdym powtórzeniu.
  function celebrate(ctx, age) {
    for (let i = 0; i < 70; i++) {
      const delay = (i * 7) % 40, a = age - delay;
      if (a < 0) continue;
      const x = (i * 53 + 17) % W + Math.sin(a / 9 + i) * 8, y = -6 + a * (1.6 + (i % 4) * 0.35);
      if (y > H) continue;
      ctx.fillStyle = CONFETTI[i % CONFETTI.length];
      if (i % 3) ctx.fillRect(Math.round(x), Math.round(y), 3, 2); else ctx.fillRect(Math.round(x), Math.round(y), 2, 4);
    }
    for (const [start, bx, by, color] of BURSTS) {
      const a = age - start;
      if (a < 0 || a > 18) continue;
      const r = 4 + a * 1.6;
      ctx.fillStyle = a < 4 ? '#fff' : color;
      for (let k = 0; k < 8; k++) {
        const ang = k * Math.PI / 4, len = k % 2 ? 3 : 5;
        for (let d = 0; d < len; d++) ctx.fillRect(Math.round(bx + Math.cos(ang) * (r + d * 2)), Math.round(by + Math.sin(ang) * (r + d * 2)), 2, 2);
      }
    }
    if (age < 6) { ctx.fillStyle = 'rgba(255,255,255,' + (0.6 - age * 0.1).toFixed(2) + ')'; ctx.fillRect(0, 0, W, H); }
  }

  function draw(ctx) {
    ctx.fillStyle = '#16112d'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#251a39'; ctx.fillRect(0, 28, W, 146);
    for (let i = 0; i < 34; i++) { const x = (i * 71 + 19) % W, y = 40 + (i * 43) % 125; ctx.fillStyle = i % 3 ? '#3b3158' : '#ffd23f'; ctx.fillRect(x, y, 2, 2); }
    for (let x = 0; x < W; x += 24) { ctx.fillStyle = (x / 24) % 2 ? '#fff4d6' : '#e94b89'; ctx.fillRect(x, 0, 24, 27); ctx.fillStyle = '#d53c78'; ctx.fillRect(x, 26, 24, 3); }
    for (let y = 28; y < 172; y += 20) { ctx.fillStyle = y % 40 ? '#e94b89' : '#fff4d6'; ctx.fillRect(0, y, 18, 20); ctx.fillRect(W - 18, y, 18, 20); }
    for (const row of RANGE_DATA.rows) { ctx.fillStyle = '#7fd6ff'; ctx.fillRect(18, row.y + 7, W - 36, 2); ctx.fillStyle = '#31425b'; ctx.fillRect(18, row.y + 10, W - 36, 2); }
    ducks.forEach(d => duck(ctx, d));
    pops.forEach(p => drawText(ctx, p.text, p.x, p.y - (35 - p.life) / 2, 8, p.color, 'center'));
    if (balloon) { ctx.fillStyle = '#ff6ba8'; ctx.beginPath(); ctx.arc(balloon.x, balloon.y, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(balloon.x - 2, balloon.y - 2, 4, 4); }
    shots.forEach(s => banana(ctx, s));
    ctx.fillStyle = '#6d3d28'; ctx.fillRect(0, 174, W, 42); ctx.fillStyle = '#f2c078'; ctx.fillRect(0, 174, W, 4); ctx.fillStyle = '#9a5b35'; ctx.fillRect(0, 181, W, 3);
    cursors.forEach(c => cursor(ctx, c));
    cursors.forEach((c, i) => { const x = cursors.length === 1 ? 174 : 110 + i * 164, hand = i ? '#e58b43' : '#c8532b'; ctx.fillStyle = hand; ctx.fillRect(x - 18, 194 - c.recoil, 16, 13); ctx.fillRect(x + 16, 194 - c.recoil, 16, 13); ctx.fillStyle = '#e5a16b'; ctx.fillRect(x - 8, 197 - c.recoil, 16, 9); ctx.strokeStyle = '#8d5c18'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x + 3, 194 - c.recoil, 12, .25, 2.4); ctx.stroke(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke(); });
    drawText(ctx, 'WYNIK: ' + score, 8, 5, 8, '#fff4d6');
    const goal = target();
    ctx.fillStyle = '#130d22'; ctx.fillRect(8, 16, 100, 7);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(10, 18, Math.round(96 * Math.max(0, Math.min(1, score / goal))), 3);
    drawText(ctx, score + '/' + goal, 114, 17, 7, '#fff4d6');
    ctx.fillStyle = '#130d22'; ctx.fillRect(126, 7, 132, 7); ctx.fillStyle = '#32c8d0'; ctx.fillRect(128, 9, Math.round(128 * Math.max(0, RANGE_DATA.duration - t) / RANGE_DATA.duration), 3);
    drawText(ctx, Math.ceil(Math.max(0, RANGE_DATA.duration - t) / 60) + ' s', W / 2, 7, 7, '#fff', 'center');
    cursors.forEach((c, i) => { const x = cursors.length === 1 ? 278 : 254 + i * 68; drawText(ctx, i ? 'P2' : 'P1', x, 5, 7, c.color); for (let n = 0; n < Math.min(15, c.bananas); n++) { ctx.fillStyle = c.color; ctx.fillRect(x + (n % 5) * 5, 15 + Math.floor(n / 5) * 3, 4, 2); } if (c.reload) drawText(ctx, '...', x + 27, 15, 7, '#fff4d6'); });
    if (hint && !ready && !end) {
      ctx.fillStyle = '#080d20'; ctx.fillRect(26, 177, 332, 12);
      drawText(ctx, 'Celuj przed kaczkę. Omijaj kapelusze!', W / 2, 179, 8, '#fff4d6', 'center');
    }
    if (ready) { ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(58, 78, 268, 55); drawText(ctx, 'GOTOWI?', W / 2, 88, 16, '#ffd23f', 'center'); drawText(ctx, 'Trafiaj kaczki bananami!', W / 2, 108, 8, '#fff', 'center'); drawText(ctx, goal + ' punktów = 3 prezenty', W / 2, 119, 8, '#7fff9a', 'center'); }
    if (end > 0) celebrate(ctx, RANGE_DATA.winFrames - end);
    if (end) { ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect(48, 64, 288, 88); const won = end > 0; drawText(ctx, won ? 'WYGRANA!' : 'SPRÓBUJ JESZCZE RAZ!', W / 2, 76 + (won ? Math.round(Math.sin((RANGE_DATA.winFrames - end) / 4) * 2) : 0), 16, won ? (Math.floor((RANGE_DATA.winFrames - end) / 8) % 2 ? '#7fff9a' : '#fff4b8') : '#ff9f9f', 'center'); drawText(ctx, 'Wynik: ' + score + (won ? '' : ' z ' + goal), W / 2, 100, 8, '#fff', 'center'); if (won) drawText(ctx, firstPrize ? '+3 PREZENTY!' : 'Prezenty już odebrane', W / 2, 114, 8, '#ffd23f', 'center'); if (!won) { drawText(ctx, 'Banan: jeszcze raz', W / 2, 122, 8, '#ffd23f', 'center'); drawText(ctx, 'Za ' + Math.ceil(retry / 60) + ' s wrócisz do miasta', W / 2, 136, 8, '#ccc', 'center'); } }
  }
  return { start, update, draw, get end() { return end; }, get retry() { return retry; }, get firstPrize() { return firstPrize; }, get ducks() { return ducks; }, get cursors() { return cursors; }, get score() { return score; }, hitAt };
})();
