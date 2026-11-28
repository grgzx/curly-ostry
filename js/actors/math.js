const MathGates = (() => {
  const gates = game => game.level.things.filter(t => t.type === 'mathgate');
  const rolls = () => Array.from({ length: 4 }, () => Engine.rand());

  function bubbles(game, t) {
    return game.players.flatMap((p, n) => t.task.choices.map((value, i) => ({
      owner: p, value, x: t.x - 82 + i * 30, y: t.y - 6 - i * 8 - n * 16, w: 24, h: 14,
    })));
  }

  function init(game, t) {
    if (!game.level.math) {
      game.level.math = { opened: 0, errors: 0, streak: 0, active: null, done: false, cancelled: false, first: false };
    }
    t.open = false; t.cooldown = 0;
    t.task = MathGateData.make(t.order, rolls(), t.a, t.b);
  }

  function escape(game) {
    const m = game.level && game.level.math;
    if (!m || !m.active || m.done || game.paused) return false;
    m.cancelled = true; m.done = true; m.active = null;
    for (const t of gates(game)) t.open = true;
    return true;
  }

  function update(game, t) {
    const m = game.level.math;
    if (t.order === 0) m.active = null;
    if (m.done) return;
    const near = game.players.some(p => !p.dead && Math.abs(p.cx - t.x) < 112 && Math.abs(p.cy - t.y - 16) < 72);
    if (near && !t.open) m.active = t;
    if (t.cooldown > 0) { t.cooldown--; return; }
    if (t.open || !near) return;
    for (const b of game.boomerangs) {
      if (b.dead || b.back || b.mathHit) continue;
      const hit = bubbles(game, t).find(q => q.owner === b.owner && aabb(b, q));
      if (!hit) continue;
      b.mathHit = true; b.back = true;
      if (hit.value === t.task.answer) {
        t.open = true; m.opened++; m.streak = 0;
        Audio_.play('checkpoint'); game.spawnFx('conf', t.x, t.y);
        if (m.opened === gates(game).length) {
          m.done = true; m.active = null;
          m.first = game.awardMini('math', Math.max(0, 1000 - m.errors * 100), m.errors <= 3);
        }
      } else {
        m.errors++; m.streak++; t.cooldown = 35;
        Audio_.play('catch'); game.spawnFx('pop', hit.x, hit.y);
        const before = t.task.choices.join();
        for (let i = 0; i < 8; i++) {
          t.task = MathGateData.make(t.order, rolls(), t.task.a, t.task.b);
          if (t.task.choices.join() !== before) break;
        }
      }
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
      drawText(ctx, t.task.a + ' × ' + t.task.b + ' = ?', x + 8, y - 58, 9, '#fff4b8', 'center');
      for (const q of bubbles(game, t)) {
        ctx.fillStyle = q.owner.id === 'p1' ? '#ffd23f' : '#7fd6ff';
        const bx = Math.round(q.x - Camera.x), by = Math.round(q.y - Camera.y);
        ctx.fillRect(bx, by, q.w, q.h); ctx.fillStyle = '#20182e'; ctx.fillRect(bx + 1, by + 1, q.w - 2, q.h - 2);
        drawText(ctx, String(q.value), bx + 12, by + 2, 9, q.owner.id === 'p1' ? '#ffd23f' : '#7fd6ff', 'center');
      }
    }
  }

  function drawHUD(ctx, game) {
    const m = game.level.math;
    if (!m || (!m.active && !m.done)) return;
    if (m.done && !gates(game).some(t => game.players.some(p => !p.dead && Math.abs(p.cx - t.x) < 112 && Math.abs(p.cy - t.y - 16) < 72))) return;
    ctx.fillStyle = '#171326'; ctx.fillRect(18, 29, W - 36, m.active && m.streak >= 2 ? 47 : 32);
    const total = gates(game).length;
    let text = 'Bramy ' + m.opened + '/' + total + '  Pomyłki ' + m.errors + '/3' + (m.active && !m.done ? '   Esc - pomiń' : '');
    if (m.done) text = m.cancelled ? 'Bramy pominięte. Bez kary!' : m.errors <= 3 ? (m.first ? 'Brawo! +3 prezenty dla Ostrego!' : 'Brawo! Nagroda już jest w zapisie.') : 'Trasa otwarta! Po nagrodę spróbuj od nowa.';
    drawText(ctx, text, W / 2, 31, 8, '#fff4b8', 'center');
    ctx.fillStyle = '#4b435f'; ctx.fillRect(28, 43, W - 56, 3);
    ctx.fillStyle = '#7fff9a'; ctx.fillRect(28, 43, (W - 56) * m.opened / total, 3);
    if (m.active && !m.done) drawText(ctx, m.active.task.a + ' × ' + m.active.task.b + ' = ?', W / 2, 49, 9, '#ffd23f', 'center');
    else drawText(ctx, m.done ? '↓ / S przy bramie - nowa próba' : 'Traf liczbę bananem! Esc - pomiń bez nagrody', W / 2, 49, 7, '#fff', 'center');
    if (m.active && m.streak >= 2) drawText(ctx, m.active.task.hint, W / 2, 63, 8, '#7fff9a', 'center');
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
    box: t => ({ x: t.x - 90, y: t.y - 34, w: 110, h: 66 }),
    onTouch(game, p) {
      if (!game.level.math.done || !Engine.hit(p.id, 'down')) return;
      for (const t of gates(game)) { t.open = false; t.cooldown = 0; t.task = MathGateData.make(t.order, rolls(), t.a, t.b); }
      game.level.math = { opened: 0, errors: 0, streak: 0, active: null, done: false, cancelled: false, first: false };
    },
  };
  return { escape, drawHUD, bubbles };
})();
