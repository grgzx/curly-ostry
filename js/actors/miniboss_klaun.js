// Klaun (city-2): żongluje piłkami i jeździ na piłce, a kapelusz chronią krążące balony;
// banan pęka jeden balon, a gdy zniknie ostatni, klaun jest ogłuszony i podatny.
(() => {
  const SPEED = [0, 2.4, 2.8, 3.2];
  const OMEGA = [0, 0.028, 0.034, 0.04];
  const REGROW = [0, 600, 540, 480];
  const OPEN = 150, RX = 30;
  const COLORS = ['#ff57b6', '#57dfec', '#ffd23f'];

  const left = b => b.bal.filter(q => q.alive).length;

  function regrow(b) {
    const n = b.phase === 1 ? 2 : 3;
    b.bal = Array.from({ length: n }, () => ({ alive: true, regrowT: 0, growT: 24, x: 0, y: 0, depth: 0 }));
    b.open = false;
  }

  function place(b) {
    b.bal.forEach((q, i) => {
      const a = b.ang + i * Math.PI * 2 / b.bal.length;
      q.x = b.cx + Math.cos(a) * RX; q.depth = Math.sin(a); q.y = b.y + 10 + q.depth * 5;
    });
  }

  function volley(b, game) {
    const p = b.nearest(game);
    b.aim = Math.max(b.lo + 12, Math.min(b.hi - 12, p ? p.cx : b.mid));
    b.dir = b.aim < b.cx ? -1 : 1;
    b.go('teleBall'); b.warn('PIŁKI!', 32);
    Audio_.play('checkpoint');
  }

  function toss(b) {
    const count = b.phase >= 2 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const target = Math.max(b.lo + 8, Math.min(b.hi - 8, b.aim + (count === 2 ? (i ? 22 : -22) : 0)));
      b.balls.push({ x: b.cx - 4, y: b.gy - 50, w: 8, h: 8, vx: (target - b.cx) / 60, vy: -4.6, target, color: COLORS[(b.round + i) % 3] });
    }
    Audio_.play('throw');
  }

  function balls(b, game) {
    for (const q of b.balls) {
      q.vy += 0.18; q.x += q.vx; q.y += q.vy;
      if (q.y + q.h >= b.gy) {
        q.dead = true;
        game.spawnFx('pop', q.x + q.w / 2, b.gy - 6); Audio_.play('banana');
      } else for (const p of game.players) if (!p.dead && aabb(p, q)) p.hurt(game, p.cx < q.x + q.w / 2 ? -1 : 1);
    }
    b.balls = b.balls.filter(q => !q.dead);
  }

  function pop(b, game, q, boom) {
    q.alive = false; q.regrowT = REGROW[b.phase];
    boom.back = true; boom.bossReflected = true;
    game.spawnFx('pop', q.x, q.y); game.spawnFx('conf', q.x, q.y);
    Audio_.play('banana'); Audio_.play('puff');
    if (left(b)) return;
    b.open = true; b.balls = []; b.warnT = 0;
    b.go('stun'); b.stunT = 0; b.window = OPEN;
    game.shakeT = 6; Audio_.play('laugh');
  }

  function drawBalloon(ctx, q, i, b) {
    const x = Math.round(q.x - Camera.x), y = Math.round(q.y - Camera.y);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 0.5, y + 6); ctx.lineTo(Math.round(b.cx - Camera.x) + 0.5, Math.round(b.gy - Camera.y) - 13); ctx.stroke();
    const s = 1 - Math.max(0, q.growT) / 24 * 0.55, w = Math.round(10 * s), h = Math.round(13 * s);
    ctx.fillStyle = '#342058'; ctx.fillRect(x - w / 2 - 1, y - 7, w + 2, h + 2);
    ctx.fillStyle = COLORS[i % 3]; ctx.fillRect(x - w / 2, y - 6, w, h);
    ctx.fillStyle = '#fff'; ctx.fillRect(x - w / 2 + 1, y - 5, 2, 2);
    ctx.fillStyle = '#342058'; ctx.fillRect(x - 1, y - 6 + h, 3, 2);
  }

  function drawBalloons(b, ctx, front) {
    b.bal.forEach((q, i) => { if (q.alive && (q.depth >= 0) === front) drawBalloon(ctx, q, i, b); });
  }

  MINIBOSSES.klaun = {
    name: 'Klaun z Wesołego Miasteczka', hp: 4, w: 26, h: 26, harmless: ['stun'],
    init(b) {
      b.x = b.hi - b.w - 12; b.y = b.gy - b.h; b.balls = []; b.round = 0; b.ang = 0; b.stunT = 0;
      regrow(b); place(b);
    },
    begin(b) { b.go('idle'); b.timer = 90; },
    pause: () => 90,

    banana(b, game, boom) {
      if (boom.back || boom.bossReflected || b.state === 'hurt' || b.window > 0) return false;
      for (const q of b.bal) {
        if (!q.alive || q.growT > 0) continue;
        const near = Math.abs(q.x - b.cx) < 17;
        if (q.depth < 0 && near) continue;
        const hw = q.depth > 0 && near ? 14 : 6;
        if (!aabb(boom, { x: q.x - hw, y: q.y - 8, w: hw * 2, h: 16 })) continue;
        pop(b, game, q, boom);
        return true;
      }
      return false;
    },

    hint(b) {
      if (b.window > 0) return { text: 'TERAZ KLAUNA! BANAN!', color: '#7fff9a' };
      const n = left(b);
      return n ? { text: 'Pękaj balony bananem! (' + n + ')', color: '#ff9ad6' } : { text: 'Balony odrastają...', color: '#7fd6ff' };
    },

    update(b, game) {
      b.vx = 0;
      b.ang += OMEGA[b.phase];
      for (const q of b.bal) {
        if (q.growT > 0) q.growT--;
        if (!q.alive && !b.open && --q.regrowT <= 0) { q.alive = true; q.growT = 24; }
      }
      if (b.state === 'idle') {
        b.balls = [];
        if (b.open) regrow(b);
        if (--b.timer <= 0) { b.round = 0; volley(b, game); }
      } else if (b.state === 'teleBall') {
        if (b.t >= 32) { toss(b); b.go('juggle'); }
      } else if (b.state === 'juggle') {
        if (b.t >= 85) {
          if (++b.round < 3) volley(b, game);
          else { b.dir = b.cx < b.mid ? 1 : -1; b.go('teleRide'); b.warn('JAZDA!', 36); Audio_.play('checkpoint'); }
        }
      } else if (b.state === 'teleRide') {
        if (b.t >= 36) { b.go('ride'); Audio_.play('dash'); }
      } else if (b.state === 'ride') {
        b.vx = b.dir * SPEED[b.phase];
      } else if (b.state === 'stun' && b.window <= 0 && --b.stunT <= 0) { b.go('idle'); b.timer = 60; }
      balls(b, game);
      b.body(game);
      if (b.state === 'ride' && b.t > 2 && ((b.dir < 0 && (b.hitWall || b.x <= b.lo + 1)) || (b.dir > 0 && (b.hitWall || b.x + b.w >= b.hi - 1)))) {
        b.vx = 0; b.balls = []; b.go('stun'); b.stunT = 70;
        game.spawnFx('pop', b.cx, b.y); game.shakeT = 8; Audio_.play('banana');
      }
      place(b);
    },

    head: b => ({ x: b.cx, y: b.y - (b.state === 'stun' ? 7 : 19) }),

    draw(b, ctx) {
      const active = b.mode === 'fight' && b.state !== 'hurt';
      if (active) for (const q of b.balls) {
        const x = Math.round(q.x - Camera.x), y = Math.round(q.y - Camera.y);
        ctx.fillStyle = q.color;
        ctx.fillRect(x, y, q.w, q.h);
        ctx.fillStyle = '#fff'; ctx.fillRect(x + 2, y + 1, 2, 2);
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(Math.round(q.target - Camera.x) - 4, Math.round(b.gy - Camera.y) - 2, 8, 2);
      }
      if (active) drawBalloons(b, ctx, false);
      const fallen = b.over || b.state === 'stun';
      const x = Math.round(b.cx - Camera.x), foot = Math.round(b.gy - Camera.y);
      const y = Math.round(b.y - Camera.y) + (fallen ? 12 : 0);
      ctx.fillStyle = '#342058'; ctx.fillRect(x - 13, foot - 24, 26, 24);
      ctx.fillStyle = '#57dfec'; ctx.fillRect(x - 11, foot - 22, 22, 20);
      ctx.fillStyle = '#ff57b6'; ctx.fillRect(x - 4, foot - 22, 8, 20);
      ctx.fillStyle = '#ffd23f';
      const stripe = (Math.floor(Engine.frame / 4) * (b.state === 'ride' ? b.dir : 0)) % 12;
      ctx.fillRect(x - 10, foot - 13 + Math.round(stripe / 4), 20, 3);
      ctx.fillStyle = '#742aaf'; ctx.fillRect(x - 15, y - 7, 30, 19);
      ctx.fillStyle = '#ff57b6'; ctx.fillRect(x - 15, y - 7, 13, 19);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 22, y + 7, 18, 5); ctx.fillRect(x + 4, y + 7, 18, 5);
      ctx.fillStyle = '#ff773e'; ctx.fillRect(x - 17, y - 17, 34, 10);
      ctx.fillStyle = '#fff2d5'; ctx.fillRect(x - 10, y - 20, 20, 15);
      ctx.fillStyle = '#342058'; ctx.fillRect(x - 6, y - 17, 3, 3); ctx.fillRect(x + 4, y - 17, 3, 3);
      ctx.fillStyle = '#e03963'; ctx.fillRect(x - 3, y - 14, 6, 5); ctx.fillRect(x - 5, y - 7, 10, 2);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 2, y - 2, 4, 4);
      if (active) drawBalloons(b, ctx, true);
      if (active && b.state === 'teleBall') for (let i = 0; i < 3; i++) {
        ctx.fillStyle = COLORS[i]; ctx.fillRect(x - 22 + i * 19, y - 33 - Math.round(Math.sin(b.t * 0.2 + i * 2) * 8), 6, 6);
      }
      if (fallen) drawText(ctx, '* * *', x, y - 32, 8, '#ffd23f', 'center');
    },
  };
})();
