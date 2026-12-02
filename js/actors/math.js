// Podgra „Tabliczka mnożenia” (poziom cave-1, docs/podgry.md „Podgra 2”): kilka bram z działaniem i liczby do ustrzelenia bananem.
// Krótka: 5 bram na trasie. Pomyłki nie kończą podgry: po 2 pomyłkach przy bramie pokazujemy wynik i brama się otwiera.
// Każde zadanie ma limit czasu (przy bramie, gdy ktoś stoi blisko): po jego upływie liczy się jak pomyłka.
// Wygrana: wszystkie bramy otwarte bez więcej niż 3 pomyłek ogółem. Przegrana to tylko brak prezentów:
// bramy i tak są otwarte, plansza „Spróbuj jeszcze raz!” czeka na banan (po ok. 4 s znika). Esc to zwykła pauza poziomu.
const MathGates = (() => {
  const MAX_ERRORS = 3, GATE_TRIES = 2, TASK_T = 600, MISS_T = 35, REVEAL_T = 100, WON_T = 220, RETRY_T = 240, RETRY_LOCK = 30;
  // Bąble jednego gracza dzieli 24 px przerwy; w 2P bąble drugiego gracza leżą pośrodku tych przerw.
  const BUBBLE_STEP = 48;
  const gates = game => game.level.things.filter(t => t.type === 'mathgate');
  const rolls = () => Array.from({ length: 4 }, () => Engine.rand());
  const fresh = () => ({ opened: 0, errors: 0, active: null, done: false, lost: false, first: false, endT: 0, t: 0 });

  function bubbles(game, t) {
    return game.players.flatMap((p, n) => t.task.choices.map((value, i) => ({
      owner: p, value, x: t.x - 134 + i * BUBBLE_STEP + n * 24, y: t.y - 6 - i * 10 - n * 14, w: 24, h: 14,
    })));
  }

  function setup(t) {
    t.open = false; t.cooldown = 0; t.misses = 0; t.reveal = 0; t.timer = TASK_T;
    t.task = MathGateData.make(t.order, rolls(), t.a, t.b);
  }

  function init(game, t) {
    if (!game.level.math) game.level.math = fresh();
    setup(t);
  }

  function restart(game, home) {
    const list = gates(game);
    for (const t of list) { setup(t); t.cooldown = MISS_T; }
    game.level.math = fresh();
    game.boomerangs = [];
    if (!home) return;
    game.players.forEach((p, i) => {
      p.boom = null; p.hook = null; p.vx = p.vy = 0; p.dead = false; p.hp = Math.max(p.hp, 1);
      p.x = list[0].x - 70 - i * 14; p.y = list[0].y + 32 - p.h; p.invuln = 60;
    });
    Camera.x = Math.max(0, list[0].x - 160); Camera.y = Math.max(0, list[0].y - 100);
  }

  // Esc po 8 s przy bramie: bramy się otwierają, bez nagrody i bez kary
  function skip(game) {
    const m = game.level && game.level.math;
    if (!m || game.paused || m.done || !m.active || m.t < game.SKIP_T) return false;
    for (const t of gates(game)) t.open = true;
    m.opened = gates(game).length; m.done = true; m.active = null; m.lost = false; m.endT = 0;
    Audio_.play('catch');
    return true;
  }

  function nearGate(game, t) {
    return game.players.some(p => !p.dead && Math.abs(p.cx - t.x) < 160 && Math.abs(p.cy - t.y - 16) < 72);
  }

  function open(game, t, m) {
    t.open = true; m.opened++;
    Audio_.play('checkpoint'); game.spawnFx('conf', t.x, t.y);
    if (m.opened < gates(game).length) return;
    m.done = true; m.active = null;
    m.lost = m.errors > MAX_ERRORS;
    m.first = game.awardMini('math', Math.max(0, 1000 - m.errors * 100), !m.lost);
    m.endT = m.lost ? RETRY_T : WON_T;
  }

  function miss(game, t, m, x, y) {
    m.errors++; t.misses++; t.cooldown = MISS_T; t.timer = TASK_T;
    Audio_.play('catch'); game.spawnFx('pop', x, y);
    if (t.misses >= GATE_TRIES) { t.reveal = REVEAL_T; return; }
    const before = t.task.choices.join();
    for (let i = 0; i < 8; i++) {
      t.task = MathGateData.make(t.order, rolls(), t.task.a, t.task.b);
      if (t.task.choices.join() !== before) break;
    }
  }

  function update(game, t) {
    const m = game.level.math;
    if (t.order === 0) {
      m.active = null;
      if (m.endT > 0) {
        m.endT--;
        if (m.lost && m.endT < RETRY_T - RETRY_LOCK && game.players.some(p => Engine.hit(p.id, 'action'))) { restart(game, true); return; }
      }
    }
    if (m.done) return;
    const near = nearGate(game, t);
    if (near && !t.open) { m.active = t; m.t++; }
    if (t.reveal > 0) { if (--t.reveal === 0) open(game, t, m); return; }
    if (t.cooldown > 0) { t.cooldown--; return; }
    if (t.open) return;
    if (!near) { t.timer = TASK_T; return; }
    if (--t.timer <= 0) { miss(game, t, m, t.x - 20, t.y - 10); return; }
    for (const b of game.boomerangs) {
      if (b.dead || b.back || b.mathHit) continue;
      const hit = bubbles(game, t).find(q => q.owner === b.owner && aabb(b, q));
      if (!hit) continue;
      b.mathHit = true; b.back = true;
      if (hit.value === t.task.answer) open(game, t, m);
      else miss(game, t, m, hit.x, hit.y);
      break;
    }
  }

  function draw(ctx, t, game) {
    const x = Math.round(t.x - Camera.x), y = Math.round(t.y - Camera.y);
    ctx.fillStyle = '#4b435f'; ctx.fillRect(x - 2, y - 4, 20, 36);
    ctx.fillStyle = t.open ? '#171326' : '#9585a6'; ctx.fillRect(x + 2, y, 12, 32);
    if (!t.open) {
      ctx.fillStyle = '#4b435f'; ctx.fillRect(x + 2, y + 14, 12, 2);
      ctx.fillStyle = '#171326'; ctx.fillRect(x - 30, y - 60, 76, 13);
      drawText(ctx, t.task.a + ' × ' + t.task.b + ' = ?', x + 8, y - 58, 9, '#fff4d6', 'center');
      for (const q of bubbles(game, t)) {
        const show = t.reveal > 0 ? q.value === t.task.answer : true;
        if (!show) continue;
        const col = t.reveal > 0 ? '#7fff9a' : q.owner.id === 'p1' ? '#ffd23f' : '#7fd6ff';
        ctx.fillStyle = col;
        const bx = Math.round(q.x - Camera.x), by = Math.round(q.y - Camera.y);
        ctx.fillRect(bx, by, q.w, q.h); ctx.fillStyle = '#20182e'; ctx.fillRect(bx + 1, by + 1, q.w - 2, q.h - 2);
        drawText(ctx, String(q.value), bx + 12, by + 2, 9, col, 'center');
      }
    }
  }

  function endCard(ctx, m, total) {
    ctx.fillStyle = 'rgba(0,0,0,0.78)'; ctx.fillRect(48, 60, W - 96, m.lost ? 80 : 56);
    if (m.lost) {
      drawText(ctx, 'Spróbuj jeszcze raz!', W / 2, 68, 14, '#ff9f9f', 'center');
      drawText(ctx, 'Pomyłki: ' + m.errors + ' (najwyżej ' + MAX_ERRORS + ')', W / 2, 92, 8, '#fff', 'center');
      drawText(ctx, 'Rzuć bananem - nowa próba', W / 2, 106, 8, '#ffd23f', 'center');
      drawText(ctx, 'Albo idź dalej: brama jest już otwarta', W / 2, 118, 8, '#ccc', 'center');
      if (m.endT < RETRY_T - RETRY_LOCK) drawText(ctx, String(Math.ceil(m.endT / 60)), W / 2, 130, 8, '#8a8aa0', 'center');
    } else {
      drawText(ctx, 'WYGRANA!', W / 2, 68, 14, '#7fff9a', 'center');
      drawText(ctx, m.first ? '+5 PREZENTÓW dla Ostrego!' : 'Nagroda już jest w zapisie', W / 2, 92, 8, '#ffd23f', 'center');
      drawText(ctx, 'Bramy ' + total + '/' + total + ', pomyłki ' + m.errors, W / 2, 104, 8, '#fff', 'center');
    }
  }

  function drawHUD(ctx, game) {
    const m = game.level.math;
    if (!m) return;
    const total = gates(game).length;
    if (m.done) {
      if (m.endT > 0) endCard(ctx, m, total);
      else if (m.lost && gates(game).some(t => nearGate(game, t))) drawText(ctx, '↓ / S przy bramie - zagraj jeszcze raz', W / 2, 31, 7, '#fff', 'center');
      return;
    }
    if (!m.active) return;
    const t = m.active, reveal = t.reveal > 0;
    ctx.fillStyle = '#171326'; ctx.fillRect(18, 29, W - 36, 47);
    drawText(ctx, 'Bramy ' + m.opened + '/' + total + '  Pomyłki ' + m.errors + '/' + MAX_ERRORS, W / 2, 31, 8, '#fff4b8', 'center');
    ctx.fillStyle = '#4b435f'; ctx.fillRect(28, 43, W - 56, 3);
    ctx.fillStyle = '#7fff9a'; ctx.fillRect(28, 43, (W - 56) * m.opened / total, 3);
    drawText(ctx, t.task.a + ' × ' + t.task.b + ' = ?', W / 2, 49, 9, '#ffd23f', 'center');
    if (reveal) drawText(ctx, 'Zobacz: ' + t.task.hint, W / 2, 63, 8, '#7fff9a', 'center');
    else drawText(ctx, m.t >= game.SKIP_T ? 'Traf liczbę bananem!   Esc - pomiń bramy' : 'Traf liczbę bananem!', W / 2, 63, 7, '#fff', 'center');
  }

  THINGS.mathgate = {
    init, update, draw,
    collide(game, p, t) {
      if (t.open || !aabb(p, { x: t.x, y: t.y, w: 16, h: 32 })) return;
      if (p.prevFeet <= t.y + 2 && p.vy >= 0) {
        p.y = t.y - p.h; p.vy = 0; p.onGround = true;
      } else {
        p.x = p.cx < t.x + 8 ? t.x - p.w : t.x + 16; p.vx = 0;
      }
    },
    box: t => ({ x: t.x - 150, y: t.y - 34, w: 170, h: 66 }),
    onTouch(game, p) {
      if (!game.level.math.lost || !Engine.hit(p.id, 'down')) return;
      restart(game, true);
    },
  };
  return { skip, drawHUD, bubbles, MAX_ERRORS, TASK_T };
})();
