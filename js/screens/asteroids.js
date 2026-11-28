const Asteroids = (() => {
  // Podgra 5 (SPEC): Asteroids na automacie arkadowym, wektorowo w kodzie.
  // Czysta logika (ruch, rozbijanie, celowanie) jest w osobnych funkcjach,
  // żeby dało się ją testować bez przeglądarki.
  const DURATION = 60 * 60;   // 60 sekund rundy
  const WIN_SCORE = 1500;     // próg wygranej (3 prezenty za pierwszą)
  const LIVES = 3;
  const POINTS = { big: 20, mid: 50, small: 100, ufo: 200 };
  const ROCK_R = { big: 14, mid: 9, small: 5 };
  const ROCK_V = { big: [0.3, 0.7], mid: [0.45, 1.0], small: [0.6, 1.4] };
  const START_ROCKS = 5, MIN_ROCKS = 5, SPAWN_EVERY = 40;
  const ROT = 0.1, THRUST = 0.07, DRAG = 0.992, MAX_V = 3.2, SHIP_R = 7;
  const SHOT_V = 4.4, SHOT_LIFE = 50, SHOT_PAD = 3, SHOT_CD = 10;
  const RESPAWN_T = 90, INVULN = 130;
  const UFO_FROM = [20 * 60, 30 * 60], UFO_SHOT_EVERY = 80, UFO_SHOT_V = 2.2;

  let ships = [], rocks = [], shots = [], ufoShots = [], debris = [], pops = [], stars = [];
  let ufo = null, ufoDone = false, ufoAt = 0;
  let t = 0, ready = 0, end = 0, endWhy = '', finished = false, score = 0, firstPrize = false;
  let hitStreak = 0, hintT = 0;

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const randIn = r => r[0] + Engine.rand() * (r[1] - r[0]);

  // --- czysta logika ---

  function wrapPos(o, w, h) {
    const m = (o.r || 4) + 2;
    if (o.x < -m) o.x += w + 2 * m; else if (o.x > w + m) o.x -= w + 2 * m;
    if (o.y < -m) o.y += h + 2 * m; else if (o.y > h + m) o.y -= h + 2 * m;
  }

  function makeRock(kind, x, y, dir, sp) {
    const n = kind === 'big' ? 9 : kind === 'mid' ? 8 : 7;
    const shape = [];
    for (let i = 0; i < n; i++) shape.push(0.78 + Engine.rand() * 0.44);
    return { kind, x, y, r: ROCK_R[kind], vx: Math.cos(dir) * sp, vy: Math.sin(dir) * sp, dir, rot: Engine.rand() * Math.PI * 2, spin: (Engine.rand() - 0.5) * 0.08, shape };
  }

  function splitRock(r) {
    if (r.kind === 'small') return [];
    const kind = r.kind === 'big' ? 'mid' : 'small';
    const kids = [];
    for (let i = 0; i < 2; i++) {
      const a = r.dir + (i ? 0.8 : -0.8) + (Engine.rand() - 0.5) * 0.7;
      kids.push(makeRock(kind, r.x + Math.cos(a) * r.r * 0.5, r.y + Math.sin(a) * r.r * 0.5, a, randIn(ROCK_V[kind])));
    }
    return kids;
  }

  function aimAt(from, target, v) {
    const dx = target.x - from.x, dy = target.y - from.y;
    const tt = Math.hypot(dx, dy) / v;
    return Math.atan2(dy + (target.vy || 0) * tt, dx + (target.vx || 0) * tt);
  }

  // --- rozgrywka ---

  function spawnRock(kind) {
    for (let tries = 0; tries < 24; tries++) {
      const edge = Math.floor(Engine.rand() * 4);
      const x = edge === 2 ? -12 : edge === 3 ? W + 12 : Engine.rand() * W;
      const y = edge === 0 ? -12 : edge === 1 ? H + 12 : Engine.rand() * H;
      const dir = Math.atan2(H / 2 - y + (Engine.rand() - 0.5) * 140, W / 2 - x + (Engine.rand() - 0.5) * 140);
      const rock = makeRock(kind, x, y, dir, randIn(ROCK_V[kind]));
      if (ships.every(s => s.gone || s.dead || dist(rock, s) > 80)) return rock;
    }
    return makeRock(kind, W / 2, -12, Math.PI / 2, randIn(ROCK_V[kind]));
  }

  function spawnUfo() {
    const left = Engine.rand() < 0.5;
    const y = 32 + Engine.rand() * 60;
    ufo = { x: left ? -16 : W + 16, y, baseY: y, r: 11, vx: (left ? 1 : -1) * (0.7 + Engine.rand() * 0.4), fireT: 60 };
    Audio_.play('spin');
  }

  function start(game) {
    t = 0; ready = 120; end = 0; endWhy = ''; finished = false; score = 0; firstPrize = false;
    hitStreak = 0; hintT = 0;
    rocks = []; shots = []; ufoShots = []; debris = []; pops = [];
    ufo = null; ufoDone = false;
    ufoAt = Math.round(randIn(UFO_FROM));
    stars = [];
    for (let i = 0; i < 70; i++) stars.push({ x: Math.floor(Engine.rand() * W), y: Math.floor(Engine.rand() * H), b: 0.3 + Engine.rand() * 0.7 });
    ships = game.players.map(p => ({ id: p.id, kind: p.kind, x: W / 2 + (p.id === 'p1' ? -40 : 40), y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, lives: LIVES, dead: false, gone: false, respawnT: 0, invuln: INVULN, cd: 0, thrust: false }));
    for (let i = 0; i < START_ROCKS; i++) rocks.push(spawnRock('big'));
  }

  function leave(game) { game.state = 'play'; }

  function finish(game, won, why) {
    finished = true;
    endWhy = why;
    firstPrize = game.awardMini('asteroids', score, won);
    end = won ? 150 : -1;
  }

  function fire(s) {
    shots.push({ x: s.x + Math.cos(s.a) * 12, y: s.y + Math.sin(s.a) * 12, vx: Math.cos(s.a) * SHOT_V, vy: Math.sin(s.a) * SHOT_V, life: SHOT_LIFE, owner: s.id });
    s.cd = SHOT_CD;
    Audio_.play('throw');
  }

  function respawn(s) {
    let x = W / 2, y = H / 2;
    for (let tries = 0; tries < 30; tries++) {
      const cx = W / 2 + (Engine.rand() - 0.5) * 160, cy = H / 2 + (Engine.rand() - 0.5) * 90;
      if (rocks.every(r => Math.hypot(r.x - cx, r.y - cy) > 46) && (!ufo || Math.hypot(ufo.x - cx, ufo.y - cy) > 60)) { x = cx; y = cy; break; }
    }
    s.x = x; s.y = y; s.vx = 0; s.vy = 0; s.a = -Math.PI / 2;
    s.dead = false; s.invuln = INVULN; s.cd = 0;
    Audio_.play('respawn');
  }

  function boom(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      const a = Engine.rand() * Math.PI * 2, v = 0.6 + Engine.rand() * 2.2;
      debris.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, life: 26 + Math.floor(Engine.rand() * 22), max: 48, c: color });
    }
  }

  function smashRock(r) {
    if (r.dead) return;
    r.dead = true;
    score += POINTS[r.kind];
    hitStreak = 0;
    pops.push({ x: r.x, y: r.y, text: '+' + POINTS[r.kind], life: 42, color: '#ffd23f' });
    boom(r.x, r.y, r.kind === 'big' ? 10 : 7, '#e8b06a');
    Audio_.play(r.kind === 'small' ? 'banana' : 'stomp');
    for (const k of splitRock(r)) rocks.push(k);
  }

  function smashUfo() {
    if (!ufo) return;
    score += POINTS.ufo;
    pops.push({ x: ufo.x, y: ufo.y, text: '+200', life: 50, color: '#ff6ba8' });
    boom(ufo.x, ufo.y, 14, '#ff6ba8');
    ufo = null; ufoDone = true;
    Audio_.play('boom');
  }

  function hitShip(s) {
    if (s.dead || s.gone || s.invuln > 0) return;
    s.lives--;
    s.dead = true;
    boom(s.x, s.y, 14, s.kind === 'curly' ? '#ffd23f' : '#7fd6ff');
    Audio_.play('hurt');
    if (++hitStreak >= 2) { hintT = 260; hitStreak = 0; }
    if (s.lives <= 0) s.gone = true;
    else s.respawnT = RESPAWN_T;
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
    if (hintT > 0) hintT--;

    for (const s of ships) {
      if (s.gone) continue;
      if (s.dead) { if (--s.respawnT <= 0) respawn(s); continue; }
      if (s.invuln > 0) s.invuln--;
      if (s.cd > 0) s.cd--;
      if (Engine.held(s.id, 'left')) s.a -= ROT;
      if (Engine.held(s.id, 'right')) s.a += ROT;
      s.thrust = Engine.held(s.id, 'jump');
      if (s.thrust) { s.vx += Math.cos(s.a) * THRUST; s.vy += Math.sin(s.a) * THRUST; }
      s.vx *= DRAG; s.vy *= DRAG;
      const v = Math.hypot(s.vx, s.vy);
      if (v > MAX_V) { s.vx *= MAX_V / v; s.vy *= MAX_V / v; }
      s.x += s.vx; s.y += s.vy;
      wrapPos(s, W, H);
      if (Engine.hit(s.id, 'action') && s.cd === 0) fire(s);
    }

    for (const r of rocks) { r.x += r.vx; r.y += r.vy; r.rot += r.spin; wrapPos(r, W, H); }
    if (rocks.length < MIN_ROCKS && t % SPAWN_EVERY === 0) rocks.push(spawnRock('big'));

    if (!ufo && !ufoDone && t >= ufoAt) spawnUfo();
    if (ufo) {
      ufo.x += ufo.vx;
      ufo.y = ufo.baseY + Math.sin(t / 38) * 7;
      if (--ufo.fireT <= 0) {
        ufo.fireT = UFO_SHOT_EVERY;
        const target = ships.filter(s => !s.dead && !s.gone);
        if (target.length) {
          const a = aimAt(ufo, target[0], UFO_SHOT_V);
          ufoShots.push({ x: ufo.x, y: ufo.y, vx: Math.cos(a) * UFO_SHOT_V, vy: Math.sin(a) * UFO_SHOT_V, life: 260 });
          Audio_.play('puff');
        }
      }
      if (ufo.x < -18 || ufo.x > W + 18) { ufo = null; ufoDone = true; }
    }

    for (const b of shots) { b.x += b.vx; b.y += b.vy; wrapPos(b, W, H); if (--b.life <= 0) b.dead = true; }
    for (const b of ufoShots) { b.x += b.vx; b.y += b.vy; wrapPos(b, W, H); if (--b.life <= 0) b.dead = true; }

    for (const b of shots) {
      if (b.dead) continue;
      for (const r of rocks) {
        if (r.dead) continue;
        if (dist(b, r) < r.r + SHOT_PAD) { b.dead = true; smashRock(r); break; }
      }
      if (!b.dead && ufo && dist(b, ufo) < 13) { b.dead = true; smashUfo(); }
    }
    shots = shots.filter(b => !b.dead);
    rocks = rocks.filter(r => !r.dead);

    for (const r of rocks) for (const s of ships) {
      if (s.dead || s.gone || s.invuln > 0) continue;
      if (dist(r, s) < r.r + SHIP_R - 1) hitShip(s);
    }
    for (const b of ufoShots) {
      if (b.dead) continue;
      for (const s of ships) {
        if (s.dead || s.gone || s.invuln > 0) continue;
        if (dist(b, s) < SHIP_R + 3) { hitShip(s); b.dead = true; break; }
      }
    }
    ufoShots = ufoShots.filter(b => !b.dead);

    for (const d of debris) { d.x += d.vx; d.y += d.vy; d.life--; }
    debris = debris.filter(d => d.life > 0);
    for (const p of pops) { p.y -= 0.3; p.life--; }
    pops = pops.filter(p => p.life > 0);

    if (!finished && ships.every(s => s.gone)) finish(game, false, 'lives');
    if (!finished && t >= DURATION) finish(game, score >= WIN_SCORE, 'time');
  }

  // --- rysowanie (wektorowe, świecące linie + scanlines) ---

  function strokeGlow(ctx, color) {
    ctx.strokeStyle = color; ctx.globalAlpha = 0.3; ctx.lineWidth = 4; ctx.stroke();
    ctx.globalAlpha = 1; ctx.lineWidth = 1.5; ctx.stroke();
  }

  function drawRock(ctx, r) {
    ctx.save();
    ctx.translate(Math.round(r.x), Math.round(r.y));
    ctx.rotate(r.rot);
    ctx.beginPath();
    for (let i = 0; i < r.shape.length; i++) {
      const a = i / r.shape.length * Math.PI * 2, rad = r.r * r.shape[i];
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    strokeGlow(ctx, '#e8b06a');
    if (r.kind !== 'small') {
      ctx.fillStyle = 'rgba(141,92,24,0.85)';
      ctx.fillRect(-r.r * 0.35, -r.r * 0.1, 2, 2);
      ctx.fillRect(r.r * 0.15, -r.r * 0.35, 2, 2);
      ctx.fillRect(r.r * 0.05, r.r * 0.3, 2, 2);
    }
    ctx.restore();
  }

  function drawShip(ctx, s) {
    if (s.gone || s.dead) return;
    if (s.invuln > 0 && Math.floor(t / 3) % 2) return;
    const col = s.kind === 'curly' ? '#ffd23f' : '#7fd6ff';
    ctx.save();
    ctx.translate(Math.round(s.x), Math.round(s.y));
    ctx.rotate(s.a);
    if (s.thrust) {
      const f = 9 + Math.sin(t / 2) * 3;
      ctx.beginPath();
      ctx.moveTo(-8, -3); ctx.lineTo(-8 - f, 0); ctx.lineTo(-8, 3);
      strokeGlow(ctx, '#ff9f1c');
    }
    ctx.beginPath();
    ctx.moveTo(11, 0); ctx.lineTo(-8, -8); ctx.lineTo(-4, 0); ctx.lineTo(-8, 8);
    ctx.closePath();
    strokeGlow(ctx, col);
    ctx.beginPath(); ctx.arc(-3, -9, 3.4, 0, Math.PI * 2); strokeGlow(ctx, col);
    ctx.beginPath(); ctx.arc(-3, 9, 3.4, 0, Math.PI * 2); strokeGlow(ctx, col);
    ctx.fillStyle = col;
    ctx.fillRect(3, -3.5, 2, 2); ctx.fillRect(3, 1.5, 2, 2);
    ctx.restore();
  }

  function drawUfo(ctx) {
    if (!ufo) return;
    ctx.save();
    ctx.translate(Math.round(ufo.x), Math.round(ufo.y));
    ctx.beginPath();
    ctx.moveTo(-14, 2); ctx.lineTo(-6, -4); ctx.lineTo(6, -4); ctx.lineTo(14, 2); ctx.lineTo(9, 6); ctx.lineTo(-9, 6);
    ctx.closePath();
    strokeGlow(ctx, '#ff6ba8');
    ctx.beginPath(); ctx.arc(0, -4, 5.5, Math.PI, 0);
    strokeGlow(ctx, '#7fd6ff');
    const lamp = Math.floor(t / 6) % 3;
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i === lamp ? '#fff' : '#ffd23f'; ctx.fillRect(-6 + i * 6, 1, 2, 2); }
    ctx.restore();
  }

  function drawShot(ctx, b) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.strokeStyle = 'rgba(255,210,63,0.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 3.4, -1.15, 1.15); ctx.stroke();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, 0, 3.4, -1.15, 1.15); ctx.stroke();
    ctx.restore();
  }

  function drawUfoShot(ctx, b) {
    ctx.fillStyle = 'rgba(255,107,168,0.35)'; ctx.fillRect(b.x - 3, b.y - 3, 6, 6);
    ctx.fillStyle = '#ff6ba8'; ctx.fillRect(b.x - 1.5, b.y - 1.5, 3, 3);
  }

  function drawDebris(ctx, d) {
    ctx.globalAlpha = Math.max(0, d.life / d.max);
    ctx.strokeStyle = d.c; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - Math.cos(d.a) * 5, d.y - Math.sin(d.a) * 5); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawHUDBar(ctx) {
    drawText(ctx, 'WYNIK: ' + score, 8, 4, 8, '#fff');
    ships.forEach((s, i) => {
      const col = s.kind === 'curly' ? '#ffd23f' : '#7fd6ff';
      drawText(ctx, i ? 'P2' : 'P1', 8 + i * 70, 15, 7, col);
      for (let l = 0; l < s.lives; l++) {
        const x = 24 + i * 70 + l * 11;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(x + 4, 19); ctx.lineTo(x - 3, 16); ctx.lineTo(x - 3, 22); ctx.closePath(); ctx.fill();
      }
    });
    ctx.fillStyle = '#130d22'; ctx.fillRect(W / 2 - 66, 4, 132, 10);
    ctx.fillStyle = score >= WIN_SCORE ? '#7fff9a' : '#32c8d0';
    ctx.fillRect(W / 2 - 64, 6, Math.round(128 * Math.min(1, score / WIN_SCORE)), 6);
    drawText(ctx, Math.min(score, WIN_SCORE) + '/' + WIN_SCORE, W / 2, 5, 7, '#fff', 'center');
    drawText(ctx, Math.ceil(Math.max(0, DURATION - t) / 60) + ' s', W - 8, 4, 8, '#fff4d6', 'right');
    if (t < 600 && !end) {
      drawText(ctx, ships.length > 1 ? 'P1: A D obrót, W ciąg, C banan   P2: strzałki, ↑ ciąg, . banan' : 'A D obrót, W ciąg, C banan', W / 2, H - 22, 7, '#9a9ab0', 'center');
      drawText(ctx, 'Esc - powrót do dżungli', W / 2, H - 11, 7, '#6a6a80', 'center');
    }
    if (hintT > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(32, 164, W - 64, 34);
      drawText(ctx, 'Podpowiedź: kokos pęka na dwa mniejsze!', W / 2, 170, 8, '#ffd23f', 'center');
      drawText(ctx, 'Strzelaj z daleka i trzymaj W, żeby uciec.', W / 2, 184, 8, '#fff', 'center');
    }
  }

  function readyCard(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(44, 48, W - 88, 116);
    drawText(ctx, 'ASTEROIDY', W / 2, 58, 16, '#ffd23f', 'center');
    drawText(ctx, 'Rozbijaj kokosy bananami!', W / 2, 82, 8, '#fff', 'center');
    drawText(ctx, '60 s na ' + WIN_SCORE + ' punktów = 3 prezenty', W / 2, 96, 8, '#7fff9a', 'center');
    drawText(ctx, 'P1: A D obrót, W ciąg, C banan', W / 2, 114, 8, '#ffd23f', 'center');
    const two = ships.length > 1;
    if (two) drawText(ctx, 'P2: strzałki obrót, ↑ ciąg, . banan', W / 2, 126, 8, '#7fd6ff', 'center');
    drawText(ctx, 'Uważaj na spodek!', W / 2, two ? 140 : 128, 8, '#ff6ba8', 'center');
    drawText(ctx, 'Esc - powrót do dżungli', W / 2, 154, 8, '#ccc', 'center');
  }

  function endCard(ctx) {
    const won = end > 0;
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(48, 60, W - 96, 98);
    if (won) {
      drawText(ctx, 'WYGRANA!', W / 2, 70, 16, '#7fff9a', 'center');
      drawText(ctx, 'Wynik: ' + score, W / 2, 98, 8, '#fff', 'center');
      drawText(ctx, firstPrize ? '+3 PREZENTY!' : 'Prezenty już odebrane', W / 2, 112, 8, '#ffd23f', 'center');
      if (end < 90) drawText(ctx, 'Za chwilę wrócisz do dżungli...', W / 2, 136, 8, '#ccc', 'center');
    } else {
      drawText(ctx, endWhy === 'lives' ? 'KONIEC GRY' : 'KONIEC CZASU', W / 2, 70, 16, '#ff9f9f', 'center');
      drawText(ctx, 'Wynik: ' + score + (endWhy === 'time' ? ' (brakuje ' + (WIN_SCORE - score) + ')' : ''), W / 2, 98, 8, '#fff', 'center');
      drawText(ctx, 'Spacja / Enter - jeszcze raz', W / 2, 120, 8, '#ffd23f', 'center');
      drawText(ctx, 'Esc - powrót do dżungli', W / 2, 136, 8, '#ccc', 'center');
    }
  }

  function draw(ctx) {
    ctx.fillStyle = '#04040d'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i], tw = 0.55 + 0.45 * Math.sin(t / 22 + i * 2.1);
      ctx.fillStyle = 'rgba(255,255,255,' + (s.b * tw).toFixed(3) + ')';
      ctx.fillRect(s.x, s.y, s.b > 0.75 ? 2 : 1, s.b > 0.75 ? 2 : 1);
    }
    rocks.forEach(r => drawRock(ctx, r));
    drawUfo(ctx);
    shots.forEach(b => drawShot(ctx, b));
    ufoShots.forEach(b => drawUfoShot(ctx, b));
    ships.forEach(s => drawShip(ctx, s));
    debris.forEach(d => drawDebris(ctx, d));
    pops.forEach(p => drawText(ctx, p.text, Math.round(p.x), Math.round(p.y - (42 - p.life) / 2), 8, p.color, 'center'));
    drawHUDBar(ctx);
    if (ready) readyCard(ctx);
    if (end) endCard(ctx);
    // scanlines i ramka automatu
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    ctx.strokeStyle = '#1c1030'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, W - 4, H - 4);
    ctx.fillStyle = '#3a2a55';
    ctx.fillRect(4, 4, 2, 2); ctx.fillRect(W - 6, 4, 2, 2); ctx.fillRect(4, H - 6, 2, 2); ctx.fillRect(W - 6, H - 6, 2, 2);
  }

  return {
    start, update, draw, smashRock, smashUfo, hitShip, splitRock, wrapPos, aimAt,
    get rocks() { return rocks; }, get ships() { return ships; }, get shots() { return shots; },
    get ufo() { return ufo; }, get ufoAt() { return ufoAt; }, get ufoDone() { return ufoDone; },
    get score() { return score; }, get t() { return t; }, get ready() { return ready; },
    get end() { return end; }, get endWhy() { return endWhy; }, get firstPrize() { return firstPrize; }, get hintT() { return hintT; },
  };
})();
