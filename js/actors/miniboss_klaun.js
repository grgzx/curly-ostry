// Klaun (city-2): żonglerka, przejazd na piłce i potknięcie odsłaniające kapelusz.
(() => {
  const SPEED = [0, 2.4, 2.8, 3.2];
  const COLORS = ['#ff57b6', '#57dfec', '#ffd23f'];

  function volley(b, game) {
    const p = b.nearest(game);
    b.aim = Math.max(b.lo + 12, Math.min(b.hi - 12, p ? p.cx : b.mid));
    b.dir = b.aim < b.cx ? -1 : 1;
    b.go('teleBall'); b.warn(b.phase === 3 ? 'BALONY!' : 'PIŁKI!', 32);
    Audio_.play('checkpoint');
  }

  function toss(b) {
    const count = b.phase >= 2 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const target = Math.max(b.lo + 8, Math.min(b.hi - 8, b.aim + (count === 2 ? (i ? 22 : -22) : 0)));
      b.balls.push({ x: b.cx - 4, y: b.gy - 50, w: 8, h: 8, vx: (target - b.cx) / 60, vy: -4.6, target, balloon: b.phase === 3, life: 0, color: COLORS[(b.round + i) % 3] });
    }
    Audio_.play('throw');
  }

  function balls(b, game) {
    for (const q of b.balls) {
      if (q.life) { q.life--; }
      else {
        q.vy += 0.18; q.x += q.vx; q.y += q.vy;
        if (q.y + q.h >= b.gy) {
          q.y = b.gy - 6; q.vx = 0; q.vy = 0;
          if (q.balloon) { q.x = q.target - 12; q.w = 24; q.h = 6; q.life = 18; }
          else q.dead = true;
          game.spawnFx('pop', q.x + q.w / 2, b.gy - 6); Audio_.play('banana');
        }
      }
      if (!q.dead) for (const p of game.players) if (!p.dead && aabb(p, q)) p.hurt(game, p.cx < q.x + q.w / 2 ? -1 : 1);
      if (q.life === 1) q.dead = true;
    }
    b.balls = b.balls.filter(q => !q.dead);
  }

  MINIBOSSES.klaun = {
    name: 'Klaun z Wesołego Miasteczka', hp: 4, w: 26, h: 26, harmless: ['stun'],
    init(b) { b.x = b.hi - b.w - 12; b.y = b.gy - b.h; b.balls = []; b.round = 0; },
    begin(b) { b.go('idle'); b.timer = 90; },
    pause: () => 90,
    update(b, game) {
      b.vx = 0;
      if (b.state === 'idle') {
        b.balls = [];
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
      } else if (b.state === 'stun' && b.window <= 0) { b.go('idle'); b.timer = 90; }
      balls(b, game);
      b.body(game);
      if (b.state === 'ride' && b.t > 2 && ((b.dir < 0 && (b.hitWall || b.x <= b.lo + 1)) || (b.dir > 0 && (b.hitWall || b.x + b.w >= b.hi - 1)))) {
        b.vx = 0; b.balls = []; b.go('stun'); b.window = 110;
        game.spawnFx('pop', b.cx, b.y); game.shakeT = 8; Audio_.play('banana');
      }
    },
    head: b => ({ x: b.cx, y: b.y - (b.state === 'stun' ? 7 : 19) }),
    draw(b, ctx) {
      const active = b.mode === 'fight' && b.state !== 'hurt';
      if (active) for (const q of b.balls) {
        const x = Math.round(q.x - Camera.x), y = Math.round(q.y - Camera.y);
        ctx.fillStyle = q.color;
        ctx.fillRect(x, y, q.w, q.h);
        ctx.fillStyle = '#fff'; ctx.fillRect(x + 2, y + 1, 2, 2);
        if (!q.life) {
          if (q.balloon) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 3, y + 8, 1, 7); }
          ctx.fillStyle = '#ffd23f'; ctx.fillRect(Math.round(q.target - Camera.x) - (q.balloon ? 12 : 4), Math.round(b.gy - Camera.y) - 2, q.balloon ? 24 : 8, 2);
        }
      }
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
      if (active && b.state === 'teleBall') for (let i = 0; i < 3; i++) {
        ctx.fillStyle = COLORS[i]; ctx.fillRect(x - 22 + i * 19, y - 33 - Math.round(Math.sin(b.t * 0.2 + i * 2) * 8), 6, 6);
      }
      if (fallen) drawText(ctx, '* * *', x, y - 32, 8, '#ffd23f', 'center');
    },
  };
})();
