// Wielka Papuga: pióra znaczą ziemię, a chybione nurkowanie odsłania kapelusz.
(() => {
  const clamp = (b, x) => Math.max(b.lo + 22, Math.min(b.hi - 22, x));
  const fly = (b, x, y, speed = 3) => {
    b.vx = Math.max(-speed, Math.min(speed, x - b.cx));
    b.vy = Math.max(-speed, Math.min(speed, y - b.y)) - GRAV;
  };

  function dive(b, game) {
    const p = b.nearest(game);
    b.targetX = clamp(b, p ? p.cx : b.mid);
    b.dir = b.targetX >= b.cx ? 1 : -1;
    b.go('tele'); b.warn('KRA! NURKUJĘ!', 36);
    Audio_.play('grapple');
  }

  MINIBOSSES.papuga = {
    name: 'Wielka Papuga', hp: 3, w: 40, h: 18, harmless: ['stun'],

    init(b) {
      b.x = b.hi - b.w - 36; b.y = b.gy - b.h; b.dir = -1;
      b.feathers = []; b.columns = [];
    },
    begin(b) { b.go('idle'); b.timer = 150; },
    pause(b) { b.feathers = []; b.columns = []; return 150; },

    update(b, game) {
      if (b.state === 'idle') {
        fly(b, b.cx < b.mid ? b.lo + 64 : b.hi - 64, b.gy - 132);
        if (--b.timer <= 0) {
          const p = b.nearest(game), x = clamp(b, p ? p.cx : b.mid);
          b.columns = (b.phase === 3 ? [-128, -80, 0, 80, 128] : [-80, 0, 80]).map(dx => clamp(b, x + dx));
          b.go('rainTele'); b.warn('DESZCZ PIÓR!', 36); Audio_.play('checkpoint');
        }
      } else if (b.state === 'rainTele') {
        fly(b, b.cx, b.gy - 132);
        if (b.t >= 36) {
          b.feathers = b.columns.map((x, i) => ({ x: x - 3, y: b.gy - 150 - (i % 2) * 16, w: 6, h: 12 }));
          b.columns = []; b.go('rain'); Audio_.play('puff');
        }
      } else if (b.state === 'rain') {
        fly(b, b.mid, b.gy - 132, 1.5);
        if (b.t >= 110) { b.runs = b.phase >= 2 ? 2 : 1; b.go('approach'); }
      } else if (b.state === 'approach') {
        const side = b.runs === 1 && b.phase >= 2 ? b.hi - 56 : b.lo + 56;
        fly(b, side, b.gy - 132);
        if (b.t >= 90) dive(b, game);
      } else if (b.state === 'tele') {
        fly(b, clamp(b, b.cx - b.dir * 1.2), b.gy - 140, 1.2);
        if (b.t >= 36) {
          b.fromX = b.cx; b.fromY = b.y; b.go('dive'); Audio_.play('dash');
        }
      } else if (b.state === 'dive') {
        const k = Math.min(1, b.t / 40);
        const x = b.fromX + (b.targetX - b.fromX) * k;
        const y = b.fromY + (b.gy - b.h - b.fromY) * k * k;
        b.vx = x - b.cx; b.vy = y - b.y - GRAV;
        if (k === 1) {
          b.x = b.targetX - b.w / 2; b.y = b.gy - b.h;
          b.vx = 0; b.vy = 0; b.runs--;
          game.spawnFx('pop', b.cx, b.gy); game.shakeT = 8; Audio_.play('stomp');
          if (b.runs > 0) { b.go('approach'); b.warn('JESZCZE RAZ!', 36); }
          else { b.go('stun'); b.window = 110; Audio_.play('banana'); }
        }
      } else if (b.state === 'stun') {
        b.vx = 0;
        if (b.window <= 0) { b.go('idle'); b.timer = 150; }
      }
      b.body(game);
      for (const f of b.feathers) {
        f.y += 2.5;
        for (const p of game.players) if (!p.dead && aabb(p, f)) p.hurt(game, p.cx < f.x ? -1 : 1);
      }
      b.feathers = b.feathers.filter(f => f.y + f.h < b.gy);
    },

    head: b => ({ x: b.cx + b.dir * 13, y: b.y - 8 }),

    draw(b, ctx) {
      const live = b.mode === 'fight' && b.state !== 'hurt';
      if (live) {
        const marks = b.state === 'tele' || b.state === 'dive' ? [b.targetX] : b.columns;
        for (const x of marks) {
          ctx.fillStyle = b.state === 'rainTele' ? '#ffd23f' : '#6b4856';
          ctx.fillRect(Math.round(x - Camera.x - 20), Math.round(b.gy - Camera.y - 3), 40, 3);
          ctx.fillStyle = '#fff';
          ctx.fillRect(Math.round(x - Camera.x - 1), Math.round(b.gy - Camera.y - 7), 2, 4);
        }
        for (const f of b.feathers) {
          const x = Math.round(f.x - Camera.x), y = Math.round(f.y - Camera.y);
          ctx.fillStyle = '#42cda2'; ctx.fillRect(x - 2, y, 10, 8);
          ctx.fillStyle = '#ffe477'; ctx.fillRect(x + 2, y, 2, 12);
        }
      }
      const lying = b.over;
      const x = Math.round(b.cx - Camera.x), y = Math.round(b.y - Camera.y);
      ctx.save(); ctx.translate(x, y + (lying ? 18 : 0)); ctx.scale(b.dir, lying ? -1 : 1);
      const flap = live && !['stun', 'dive'].includes(b.state) ? Math.floor(Engine.frame / 8) % 2 * 8 : 6;
      ctx.fillStyle = '#16414a'; ctx.fillRect(-29, 6 - flap, 58, 20);
      ctx.fillStyle = '#167c61'; ctx.fillRect(-27, 4 - flap, 20, 14); ctx.fillRect(9, 4 - flap, 22, 14);
      ctx.fillStyle = '#42cda2'; ctx.fillRect(-12, -4, 27, 25);
      ctx.fillStyle = '#e44548'; ctx.fillRect(-5, -10, 24, 18);
      ctx.fillStyle = '#ff8262'; ctx.fillRect(1, -10, 16, 4);
      ctx.fillStyle = '#ffe477'; ctx.fillRect(15, -2, 12, 8); ctx.fillRect(21, 5, 6, 7);
      ctx.fillStyle = '#fff5d7'; ctx.fillRect(7, -7, 9, 8);
      ctx.fillStyle = '#17283f'; ctx.fillRect(12, -5, 3, 4);
      ctx.fillStyle = '#286cca'; ctx.fillRect(-18, 16, 9, 15); ctx.fillRect(-11, 19, 8, 13);
      ctx.fillStyle = '#ffe477'; ctx.fillRect(1, 20, 5, 3); ctx.fillRect(10, 20, 5, 3);
      ctx.restore();
    },
  };
})();
