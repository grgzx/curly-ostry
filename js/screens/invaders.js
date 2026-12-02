const Invaders = (() => {
  // Podgra 5 (docs/podgry.md): kokosowa inwazja na automacie arkadowym (styl Space Invaders), wektorowo w kodzie.
  // Czysta logika (siatka wrogów, osłony, punktacja, warunek wygranej) jest w osobnych funkcjach,
  // żeby dało się ją testować bez przeglądarki. Podgra nie ma wyjścia w środku: kończy się sama.
  const ROWS = 3, COLS = 6, SX = 26, SY = 17, FOE_HW = 8, FOE_HH = 6;
  const GRID_Y0 = 52, DROP = 6, LOSE_Y = 168, EDGE = 12;
  const V0 = 0.38, V1 = 1.3;
  const POINTS = [30, 20, 10], UFO_POINTS = 100, WIN_SCORE = 240;
  const LIVES = 3, SHIP_Y = 190, SHIP_V = 1.8, SHIP_HW = 8, SHIP_HH = 6;
  const SHOT_V = 4, SHOT_CD = 18, SHOT_TOP = 22;
  const FOE_SHOT_V = 1.2, FIRE_EVERY = [140, 230], MAX_FOE_SHOTS = 2;
  const SHIELD_Y = 150, BRICK = 4, BRICK_HP = 2, SHIELDS = 4;
  const SHIELD_MAP = ['.XXXXXX.', 'XXXXXXXX', 'XXX..XXX'];
  const UFO_Y = 32, UFO_V = 0.9, UFO_FIRST = [600, 900], UFO_NEXT = [900, 1300];
  const RESPAWN_T = 70, INVULN = 100;
  const READY = 120, WIN_END = 200, RETRY_T = 240, RETRY_LOCK = 40;
  const ROW_COL = ['#ff9f43', '#7fd6ff', '#e8b06a'];

  let ships = [], foes = [], shields = [], shots = [], foeShots = [], debris = [], pops = [], stars = [], confetti = [];
  let grid = { x: 0, y: GRID_Y0, dir: 1 }, ufo = null, ufoT = 0, fireT = 0;
  let t = 0, ready = 0, end = 0, endWhy = '', retry = 0, lock = 0, finished = false, score = 0, firstPrize = false;
  let hitStreak = 0, missStreak = 0, hintT = 0, hintKind = '', killed = 0;

  const randIn = r => r[0] + Engine.rand() * (r[1] - r[0]);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // --- czysta logika ---

  function overlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;
  }

  function makeFoes() {
    const list = [];
    for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) list.push({ row, col, alive: true });
    return list;
  }

  function foePos(g, f) { return { x: g.x + f.col * SX, y: g.y + f.row * SY }; }

  function gridExtent(list) {
    let lo = Infinity, hi = -Infinity, bottom = -Infinity, alive = 0;
    for (const f of list) {
      if (!f.alive) continue;
      alive++;
      if (f.col < lo) lo = f.col;
      if (f.col > hi) hi = f.col;
      if (f.row > bottom) bottom = f.row;
    }
    return { lo, hi, bottom, alive };
  }

  // Im mniej wrogów, tym szybciej (ale łagodnie).
  function speedFor(alive, total) {
    if (total <= 0) return V0;
    const gone = clamp(1 - alive / total, 0, 1);
    return V0 + (V1 - V0) * gone * gone;
  }

  // Przesuwa siatkę; przy krawędzi zawraca i schodzi o DROP. Zwraca true, gdy zeszła.
  function advanceGrid(g, ext, speed, minX, maxX) {
    g.x += g.dir * speed;
    const left = g.x + ext.lo * SX - FOE_HW, right = g.x + ext.hi * SX + FOE_HW;
    if (g.dir > 0 && right >= maxX) { g.x -= right - maxX; g.dir = -1; g.y += DROP; return true; }
    if (g.dir < 0 && left <= minX) { g.x += minX - left; g.dir = 1; g.y += DROP; return true; }
    return false;
  }

  function gridBottom(g, ext) { return g.y + ext.bottom * SY + FOE_HH; }

  function isInvaded(g, ext) { return ext.alive > 0 && gridBottom(g, ext) >= LOSE_Y; }

  function isWon(points, alive) { return alive === 0 || points >= WIN_SCORE; }

  function makeShields(width) {
    const list = [], w = SHIELD_MAP[0].length * BRICK;
    const gap = (width - 2 * EDGE - SHIELDS * w) / (SHIELDS + 1);
    for (let i = 0; i < SHIELDS; i++) {
      const x0 = Math.round(EDGE + gap * (i + 1) + w * i);
      SHIELD_MAP.forEach((line, r) => {
        for (let c = 0; c < line.length; c++) if (line[c] === 'X') list.push({ x: x0 + c * BRICK, y: SHIELD_Y + r * BRICK, hp: BRICK_HP });
      });
    }
    return list;
  }

  // Wrogi strzał zbija jedną cegiełkę (hp - 1); zwraca true, jeśli w coś trafił.
  function shootBricks(bricks, x, y, w, h) {
    for (const b of bricks) {
      if (b.hp > 0 && overlap(x, y, w, h, b.x, b.y, BRICK, BRICK)) { b.hp--; return true; }
    }
    return false;
  }

  // Wróg, który wlazł w osłonę, rozgniata cegiełki od razu.
  function eatBricks(bricks, x, y, w, h) {
    let n = 0;
    for (const b of bricks) {
      if (b.hp > 0 && overlap(x, y, w, h, b.x, b.y, BRICK, BRICK)) { b.hp = 0; n++; }
    }
    return n;
  }

  // Strzela dolny wróg wybranej kolumny; częściej z kolumn nad graczami, ale rzadko i wolno.
  function pickShooter(list, g, xs) {
    const bottoms = {};
    for (const f of list) if (f.alive && (!bottoms[f.col] || f.row > bottoms[f.col].row)) bottoms[f.col] = f;
    const cands = Object.keys(bottoms).map(k => bottoms[k]);
    if (!cands.length) return null;
    if (xs.length && Engine.rand() < 0.6) {
      const tx = xs[Math.floor(Engine.rand() * xs.length)];
      let best = cands[0], bd = Infinity;
      for (const f of cands) { const d = Math.abs(foePos(g, f).x - tx); if (d < bd) { bd = d; best = f; } }
      return best;
    }
    return cands[Math.floor(Engine.rand() * cands.length)];
  }

  // --- rozgrywka ---

  function start(game) {
    t = 0; ready = READY; end = 0; endWhy = ''; retry = 0; lock = 0; finished = false; score = 0; firstPrize = false;
    hitStreak = 0; missStreak = 0; hintT = 0; hintKind = ''; killed = 0;
    shots = []; foeShots = []; debris = []; pops = []; confetti = [];
    foes = makeFoes();
    grid = { x: Math.round((W - (COLS - 1) * SX) / 2), y: GRID_Y0, dir: 1 };
    shields = makeShields(W);
    ufo = null; ufoT = Math.round(randIn(UFO_FIRST)); fireT = 150;
    stars = [];
    for (let i = 0; i < 60; i++) stars.push({ x: Math.floor(Engine.rand() * W), y: Math.floor(Engine.rand() * H), b: 0.3 + Engine.rand() * 0.7 });
    const two = game.players.length > 1;
    ships = game.players.map((p, i) => ({ id: p.id, kind: p.kind, x: two ? W / 2 + (i ? 40 : -40) : W / 2, y: SHIP_Y, lives: LIVES, dead: false, gone: false, respawnT: 0, invuln: 0, cd: 0, lean: 0 }));
  }

  function leave(game) { game.exitMini(); }

  function finish(game, won, why) {
    finished = true;
    endWhy = why;
    firstPrize = game.awardMini('invaders', score, won);
    if (won) { end = WIN_END; spawnConfetti(); } else { end = -1; retry = RETRY_T; lock = RETRY_LOCK; }
  }

  function spawnConfetti() {
    const cols = ['#ff7fb0', '#ffd23f', '#7fd6ff', '#7fff9a', '#fff'];
    for (let i = 0; i < 80; i++) confetti.push({ x: Engine.rand() * W, y: -Engine.rand() * 90, vx: (Engine.rand() - 0.5) * 0.8, vy: 0.7 + Engine.rand() * 1.4, c: cols[i % cols.length], r: Engine.rand() * 6 });
  }

  function boom(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      const a = Engine.rand() * Math.PI * 2, v = 0.5 + Engine.rand() * 1.8;
      debris.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, life: 22 + Math.floor(Engine.rand() * 18), max: 40, c: color });
    }
  }

  function killFoe(f) {
    if (!f.alive) return;
    f.alive = false;
    killed++;
    const p = foePos(grid, f), pts = POINTS[f.row];
    score += pts;
    hitStreak = 0; missStreak = 0;
    pops.push({ x: p.x, y: p.y, text: '+' + pts, life: 40, color: '#ffd23f' });
    boom(p.x, p.y, 9, ROW_COL[f.row]);
    Audio_.play(f.row === 0 ? 'banana' : 'stomp');
  }

  function killUfo() {
    if (!ufo) return;
    score += UFO_POINTS;
    pops.push({ x: ufo.x, y: ufo.y, text: '+' + UFO_POINTS, life: 50, color: '#ff6ba8' });
    boom(ufo.x, ufo.y, 14, '#ff6ba8');
    ufo = null;
    ufoT = Math.round(randIn(UFO_NEXT));
    Audio_.play('boom');
  }

  function hitShip(s) {
    if (s.dead || s.gone || s.invuln > 0) return;
    s.lives--;
    s.dead = true;
    boom(s.x, s.y, 14, s.kind === 'curly' ? '#ffd23f' : '#7fd6ff');
    Audio_.play('hurt');
    if (++hitStreak >= 2 && hintT <= 0) { hintT = 300; hintKind = 'hit'; hitStreak = 0; }
    if (s.lives <= 0) s.gone = true;
    else s.respawnT = RESPAWN_T;
  }

  function fire(s) {
    shots.push({ x: s.x, y: s.y - 10, owner: s.id });
    s.cd = SHOT_CD;
    Audio_.play('throw');
  }

  function updateShips() {
    for (const s of ships) {
      if (s.gone) continue;
      if (s.dead) {
        if (--s.respawnT <= 0) { s.dead = false; s.invuln = INVULN; Audio_.play('respawn'); }
        continue;
      }
      if (s.invuln > 0) s.invuln--;
      if (s.cd > 0 && !shots.some(b => b.owner === s.id)) s.cd--;
      const dx = (Engine.held(s.id, 'right') ? 1 : 0) - (Engine.held(s.id, 'left') ? 1 : 0);
      s.x = clamp(s.x + dx * SHIP_V, 16, W - 16);
      s.lean = dx;
      if (Engine.held(s.id, 'action') && s.cd === 0 && !shots.some(b => b.owner === s.id)) fire(s);
    }
  }

  function updateGrid() {
    const ext = gridExtent(foes);
    if (!ext.alive) return;
    if (advanceGrid(grid, ext, speedFor(ext.alive, foes.length), EDGE, W - EDGE)) Audio_.play('slotstop');
  }

  function updateUfo() {
    if (!ufo) {
      if (--ufoT <= 0) {
        const left = Engine.rand() < 0.5;
        ufo = { x: left ? -14 : W + 14, y: UFO_Y, vx: left ? UFO_V : -UFO_V };
        Audio_.play('spin');
      }
      return;
    }
    ufo.x += ufo.vx;
    if (ufo.x < -16 || ufo.x > W + 16) { ufo = null; ufoT = Math.round(randIn(UFO_NEXT)); }
  }

  function updateFoeFire() {
    if (--fireT > 0 || foeShots.length >= MAX_FOE_SHOTS) { if (fireT <= 0) fireT = 20; return; }
    fireT = Math.round(randIn(FIRE_EVERY));
    const f = pickShooter(foes, grid, ships.filter(s => !s.dead && !s.gone).map(s => s.x));
    if (!f) return;
    const p = foePos(grid, f);
    foeShots.push({ x: p.x, y: p.y + FOE_HH });
    Audio_.play('puff');
  }

  function updateShots() {
    for (const b of shots) {
      b.y -= SHOT_V;
      if (b.y < SHOT_TOP) {
        b.dead = true;
        if (++missStreak >= 3 && hintT <= 0) { hintT = 300; hintKind = 'miss'; missStreak = 0; }
        continue;
      }
      const f = foes.find(q => { if (!q.alive) return false; const p = foePos(grid, q); return overlap(b.x - 1, b.y - 3, 2, 6, p.x - FOE_HW, p.y - FOE_HH, 2 * FOE_HW, 2 * FOE_HH); });
      if (f) { b.dead = true; killFoe(f); continue; }
      if (ufo && Math.abs(b.x - ufo.x) < 13 && Math.abs(b.y - ufo.y) < 7) { b.dead = true; killUfo(); }
    }
    shots = shots.filter(b => !b.dead);

    for (const b of foeShots) {
      b.y += FOE_SHOT_V;
      if (b.y > H) { b.dead = true; continue; }
      if (shootBricks(shields, b.x - 1, b.y - 3, 2, 6)) { b.dead = true; Audio_.play('puff'); continue; }
      for (const s of ships) {
        if (s.dead || s.gone || s.invuln > 0) continue;
        if (overlap(b.x - 1, b.y - 3, 2, 6, s.x - SHIP_HW, s.y - SHIP_HH, 2 * SHIP_HW, 2 * SHIP_HH)) { b.dead = true; hitShip(s); break; }
      }
    }
    foeShots = foeShots.filter(b => !b.dead);

    if (grid.y + (ROWS - 1) * SY + FOE_HH >= SHIELD_Y) {
      for (const f of foes) {
        if (!f.alive) continue;
        const p = foePos(grid, f);
        eatBricks(shields, p.x - FOE_HW, p.y - FOE_HH, 2 * FOE_HW, 2 * FOE_HH);
      }
    }
    shields = shields.filter(b => b.hp > 0);
  }

  function tickFx() {
    for (const d of debris) { d.x += d.vx; d.y += d.vy; d.life--; }
    debris = debris.filter(d => d.life > 0);
    for (const p of pops) { p.y -= 0.3; p.life--; }
    pops = pops.filter(p => p.life > 0);
    for (const c of confetti) { c.x += c.vx; c.y += c.vy; c.r += 0.12; if (c.y > H + 6) c.y = -6; }
  }

  function judge(game) {
    if (finished) return;
    const ext = gridExtent(foes);
    if (isWon(score, ext.alive)) return finish(game, true, ext.alive === 0 ? 'clear' : 'score');
    if (isInvaded(grid, ext)) return finish(game, false, 'invaded');
    if (ships.every(s => s.gone)) finish(game, false, 'lives');
  }

  function update(game) {
    if (Engine.keyHit('Escape') && game.canSkip()) { leave(game); return; }
    if (ready > 0) { ready--; return; }
    if (end) {
      tickFx();
      if (end > 0) { if (--end === 0) leave(game); return; }
      if (lock > 0) lock--;
      else if (ships.some(s => Engine.hit(s.id, 'action'))) { start(game); return; }
      if (--retry <= 0) leave(game);
      return;
    }
    t++;
    if (hintT > 0) hintT--;
    updateShips();
    updateGrid();
    updateUfo();
    updateFoeFire();
    updateShots();
    tickFx();
    judge(game);
  }

  // --- rysowanie (wektorowe, świecące linie + scanlines) ---

  function strokeGlow(ctx, color) {
    ctx.strokeStyle = color; ctx.globalAlpha = 0.3; ctx.lineWidth = 4; ctx.stroke();
    ctx.globalAlpha = 1; ctx.lineWidth = 1.5; ctx.stroke();
  }

  function drawFoe(ctx, f) {
    const p = foePos(grid, f), fr = Math.floor((grid.x + grid.y) / 7) % 2, col = ROW_COL[f.row];
    const s = fr ? 2 : -2;
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));
    if (f.row === 0) {
      // jamnik w kosmosie: długi tułów, uszy, hełm
      ctx.beginPath(); ctx.moveTo(-9, -1); ctx.lineTo(3, -1); ctx.lineTo(3, 3); ctx.lineTo(-9, 3); ctx.closePath(); strokeGlow(ctx, col);
      ctx.beginPath(); ctx.arc(5, -3, 4.5, Math.PI * 0.9, Math.PI * 2.1); strokeGlow(ctx, '#bfe9ff');
      ctx.beginPath(); ctx.moveTo(3, -2); ctx.lineTo(9, 0); ctx.lineTo(8, 2); ctx.lineTo(3, 2); strokeGlow(ctx, col);
      ctx.beginPath(); ctx.moveTo(-9, -1); ctx.lineTo(-11, -4 - (fr ? 1 : 0)); strokeGlow(ctx, col);
      ctx.beginPath(); ctx.moveTo(-6, 3); ctx.lineTo(-6 + s / 2, 6); ctx.moveTo(1, 3); ctx.lineTo(1 - s / 2, 6); strokeGlow(ctx, col);
      ctx.fillStyle = '#fff'; ctx.fillRect(5, -3, 2, 2);
    } else if (f.row === 1) {
      // ufo-kokos: spodek z kokosową kopułą
      ctx.beginPath(); ctx.moveTo(-9, 2); ctx.lineTo(-5, -1); ctx.lineTo(5, -1); ctx.lineTo(9, 2); ctx.lineTo(6, 5); ctx.lineTo(-6, 5); ctx.closePath(); strokeGlow(ctx, col);
      ctx.beginPath(); ctx.arc(0, -1, 4.5, Math.PI, 0); strokeGlow(ctx, '#e8b06a');
      ctx.fillStyle = '#8d5c18'; ctx.fillRect(-2, -4, 1, 1); ctx.fillRect(1, -4, 1, 1); ctx.fillRect(-1, -2, 2, 1);
      for (let i = 0; i < 3; i++) { ctx.fillStyle = (i + fr) % 2 ? '#fff' : '#ffd23f'; ctx.fillRect(-5 + i * 5, 1, 2, 2); }
    } else {
      // kokos z nóżkami
      ctx.beginPath(); ctx.arc(0, -1, 6, 0, Math.PI * 2); strokeGlow(ctx, col);
      ctx.fillStyle = '#fff'; ctx.fillRect(-3, -3, 2, 2); ctx.fillRect(1, -3, 2, 2);
      ctx.fillStyle = '#8d5c18'; ctx.fillRect(-1, 1, 2, 2);
      ctx.beginPath(); ctx.moveTo(-3, 5); ctx.lineTo(-3 + s, 8); ctx.moveTo(3, 5); ctx.lineTo(3 - s, 8); strokeGlow(ctx, col);
    }
    ctx.restore();
  }

  function drawUfo(ctx) {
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

  function drawShip(ctx, s) {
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

  function drawHUDBar(ctx) {
    drawText(ctx, 'WYNIK: ' + score, 8, 4, 8, '#fff');
    ctx.fillStyle = '#130d22'; ctx.fillRect(W / 2 - 50, 4, 100, 10);
    ctx.fillStyle = score >= WIN_SCORE ? '#7fff9a' : '#32c8d0';
    ctx.fillRect(W / 2 - 48, 6, Math.round(96 * Math.min(1, score / WIN_SCORE)), 6);
    drawText(ctx, Math.min(score, WIN_SCORE) + '/' + WIN_SCORE, W / 2, 5, 7, '#fff', 'center');
    drawText(ctx, 'Kokosy: ' + gridExtent(foes).alive, W - 8, 4, 8, '#fff4d6', 'right');
    ships.forEach((s, i) => {
      const col = s.kind === 'curly' ? '#ffd23f' : '#7fd6ff';
      const x0 = i ? W - 8 - 30 - 4 : 8;
      drawText(ctx, i ? 'P2' : 'P1', i ? W - 8 : x0, 14, 7, col, i ? 'right' : 'left');
      for (let l = 0; l < s.lives; l++) drawLife(ctx, (i ? W - 46 - l * 11 : 30 + l * 11), 18, col);
    });
    if (t < 600 && !end) {
      drawText(ctx, ships.length > 1 ? 'P1: A D ruch, C banan    P2: strzałki, . banan' : 'A D lub strzałki: ruch, C: banan', W / 2, 201, 7, '#9a9ab0', 'center');
    }
    if (hintT > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(32, 112, W - 64, 34);
      if (hintKind === 'hit') {
        drawText(ctx, 'Podpowiedź: chowaj się za kokosową osłoną!', W / 2, 118, 8, '#ffd23f', 'center');
        drawText(ctx, 'Twój banan przeleci przez nią, wrogi strzał nie.', W / 2, 132, 8, '#fff', 'center');
      } else {
        drawText(ctx, 'Podpowiedź: banan leci prosto w górę.', W / 2, 118, 8, '#ffd23f', 'center');
        drawText(ctx, 'Strzelaj, gdy wróg jest dokładnie nad Tobą!', W / 2, 132, 8, '#fff', 'center');
      }
    }
  }

  function readyCard(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.78)'; ctx.fillRect(40, 40, W - 80, 128);
    drawText(ctx, 'KOKOSOWA INWAZJA', W / 2, 48, 16, '#ffd23f', 'center');
    drawText(ctx, 'Gotowi?', W / 2, 72, 12, '#7fff9a', 'center');
    drawText(ctx, 'Zestrzel kokosy bananami!', W / 2, 92, 8, '#fff', 'center');
    drawText(ctx, WIN_SCORE + ' punktów albo wszystkie = 5 prezentów', W / 2, 104, 8, '#7fff9a', 'center');
    drawText(ctx, 'P1: A D ruch, C banan', W / 2, 122, 8, '#ffd23f', 'center');
    const two = ships.length > 1;
    if (two) drawText(ctx, 'P2: strzałki ruch, . banan', W / 2, 134, 8, '#7fd6ff', 'center');
    drawText(ctx, 'Nie dopuść kokosów nisko!', W / 2, two ? 148 : 138, 8, '#ff6ba8', 'center');
  }

  function endCard(ctx) {
    const won = end > 0;
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(48, 60, W - 96, 98);
    if (won) {
      drawText(ctx, 'WYGRANA!', W / 2, 70, 16, '#7fff9a', 'center');
      drawText(ctx, 'Wynik: ' + score, W / 2, 98, 8, '#fff', 'center');
      drawText(ctx, firstPrize ? '+5 PREZENTÓW!' : 'Prezenty już odebrane', W / 2, 112, 8, '#ffd23f', 'center');
      if (end < 120) drawText(ctx, 'Za chwilę wrócisz do dżungli...', W / 2, 136, 8, '#ccc', 'center');
    } else {
      drawText(ctx, 'SPRÓBUJ JESZCZE RAZ!', W / 2, 70, 12, '#ff9f9f', 'center');
      drawText(ctx, endWhy === 'invaded' ? 'Kokosy dotarły za nisko.' : 'Skończyły się życia.', W / 2, 92, 8, '#fff', 'center');
      drawText(ctx, 'Wynik: ' + score + ' z ' + WIN_SCORE, W / 2, 106, 8, '#fff', 'center');
      drawText(ctx, 'Banan: jeszcze raz', W / 2, 126, 8, '#ffd23f', 'center');
      drawText(ctx, 'Za ' + Math.ceil(retry / 60) + ' s wrócisz do dżungli', W / 2, 140, 8, '#ccc', 'center');
    }
  }

  function draw(ctx) {
    ctx.fillStyle = '#04040d'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i], tw = 0.55 + 0.45 * Math.sin(t / 22 + i * 2.1);
      ctx.fillStyle = 'rgba(255,255,255,' + (s.b * tw).toFixed(3) + ')';
      ctx.fillRect(s.x, s.y, s.b > 0.75 ? 2 : 1, s.b > 0.75 ? 2 : 1);
    }
    ctx.fillStyle = 'rgba(127,255,154,0.45)'; ctx.fillRect(EDGE, 200, W - 2 * EDGE, 1);
    shields.forEach(b => drawBrick(ctx, b));
    foes.forEach(f => { if (f.alive) drawFoe(ctx, f); });
    drawUfo(ctx);
    shots.forEach(b => drawShot(ctx, b));
    foeShots.forEach(b => drawFoeShot(ctx, b));
    ships.forEach(s => drawShip(ctx, s));
    debris.forEach(d => drawDebris(ctx, d));
    pops.forEach(p => drawText(ctx, p.text, Math.round(p.x), Math.round(p.y - (40 - p.life) / 2), 8, p.color, 'center'));
    drawHUDBar(ctx);
    if (ready) readyCard(ctx);
    if (end) endCard(ctx);
    confetti.forEach(c => { ctx.fillStyle = c.c; ctx.fillRect(Math.round(c.x), Math.round(c.y), 3, 2 + Math.abs(Math.sin(c.r)) * 2); });
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    ctx.strokeStyle = '#1c1030'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, W - 4, H - 4);
    ctx.fillStyle = '#3a2a55';
    ctx.fillRect(4, 4, 2, 2); ctx.fillRect(W - 6, 4, 2, 2); ctx.fillRect(4, H - 6, 2, 2); ctx.fillRect(W - 6, H - 6, 2, 2);
  }

  return {
    start, update, draw, killFoe, killUfo, hitShip, overlap, makeFoes, foePos, gridExtent, speedFor, advanceGrid, gridBottom,
    isInvaded, isWon, makeShields, shootBricks, eatBricks, pickShooter,
    WIN_SCORE, LOSE_Y, POINTS, UFO_POINTS, SHOT_V, RETRY_T,
    get foes() { return foes; }, get ships() { return ships; }, get shots() { return shots; }, get foeShots() { return foeShots; },
    get shields() { return shields; }, get grid() { return grid; }, get ufo() { return ufo; }, get ufoT() { return ufoT; },
    get score() { return score; }, get t() { return t; }, get ready() { return ready; }, get killed() { return killed; },
    get end() { return end; }, get endWhy() { return endWhy; }, get retry() { return retry; }, get firstPrize() { return firstPrize; },
    get hintT() { return hintT; }, get hintKind() { return hintKind; },
  };
})();
