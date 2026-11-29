// Wielka Papuga (lotnik): na ziemi chroni ją tarcza z piór. Rani ją tylko banan rzucony ze skoku,
// gdy leci nisko nad areną (przelot), a pióra, które zrzuca, zostają na ziemi jako kolczaste kupki.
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

  const LOW = 52, FLY = 110, ARM = 30;
  const edge = (b, from) => from < 0 ? b.lo + b.w / 2 + 4 : b.hi - b.w / 2 - 4;

  function land(b, x) {
    b.piles.push({ x: Math.max(b.lo + 2, Math.min(b.hi - 14, x - 6)), y: b.gy - 7, w: 12, h: 7, life: 270, t: 0 });
    if (b.piles.length > 8) b.piles.shift();
  }

  function pass(b) {
    b.dir = b.from < 0 ? 1 : -1;
    b.go('flyTele'); b.warn('PRZELOT! SKACZ I RZUCAJ!', 40);
    Audio_.play('checkpoint');
  }

  MINIBOSSES.papuga = {
    name: 'Wielka Papuga', hp: 3, w: 40, h: 18, harmless: ['rest', 'climb', 'flyTele', 'pass'],

    init(b) {
      b.x = b.hi - b.w - 36; b.y = b.gy - b.h; b.dir = -1;
      b.feathers = []; b.columns = []; b.piles = [];
    },
    begin(b) { b.go('idle'); b.timer = 70; },
    pause(b) { b.feathers = []; b.columns = []; b.piles = []; return 120; },

    banana(b, game, boom) {
      if (b.state !== 'pass' || b.inv > 0 || boom.bossReflected) return false;
      if (!aabb(boom, b)) return false;
      boom.back = true; boom.bossReflected = true;
      b.hit(game);
      return true;
    },

    hint(b) {
      if (b.state === 'pass') return { text: 'TERAZ! Skocz i rzuć banana!', color: '#7fff9a' };
      if (b.state === 'flyTele' || b.state === 'climb') return { text: 'Zaraz przelot! Przygotuj banana', color: '#ffd23f' };
      return { text: 'Tarcza z piór! Czekaj na przelot', color: '#7fd6ff' };
    },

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
        if (b.t >= 70) { b.runs = b.phase >= 2 ? 2 : 1; b.go('approach'); }
      } else if (b.state === 'approach') {
        const side = b.runs === 1 && b.phase >= 2 ? b.hi - 56 : b.lo + 56;
        fly(b, side, b.gy - 132);
        if (b.t >= 80) dive(b, game);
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
          land(b, b.cx - 34); land(b, b.cx + 34);
          if (b.runs > 0) { b.go('approach'); b.warn('JESZCZE RAZ!', 36); }
          else { b.go('rest'); Audio_.play('shield'); }
        }
      } else if (b.state === 'rest') {
        b.vx = 0;
        if (b.t >= 45) {
          const p = b.nearest(game);
          b.from = (p ? p.cx : b.mid) < b.mid ? 1 : -1;
          b.passes = b.phase >= 3 ? 2 : 1;
          b.go('climb');
        }
      } else if (b.state === 'climb') {
        const x = edge(b, b.from);
        fly(b, x, b.gy - FLY, 3);
        if ((Math.abs(x - b.cx) < 3 && Math.abs(b.gy - FLY - b.y) < 3) || b.t >= 120) pass(b);
      } else if (b.state === 'flyTele') {
        fly(b, edge(b, b.from), b.gy - LOW, 2);
        if (b.t >= 40) { b.go('pass'); Audio_.play('dash'); }
      } else if (b.state === 'pass') {
        b.window = 2;
        b.vx = b.dir * (b.phase === 3 ? 2.2 : 1.8);
        b.vy = Math.max(-2, Math.min(2, b.gy - LOW - b.y)) - GRAV;
        if (b.dir > 0 ? b.x + b.w >= b.hi - 1 : b.x <= b.lo + 1) {
          b.window = 0; b.vx = 0; b.passes--;
          if (b.passes > 0) { b.from = -b.from; pass(b); }
          else { b.go('idle'); b.timer = 80; }
        }
      }
      b.body(game);
      for (const f of b.feathers) {
        f.y += 2.5;
        for (const p of game.players) if (!p.dead && aabb(p, f)) p.hurt(game, p.cx < f.x ? -1 : 1);
        if (f.y + f.h >= b.gy) land(b, f.x + 3);
      }
      b.feathers = b.feathers.filter(f => f.y + f.h < b.gy);
      for (const q of b.piles) {
        q.t++; q.life--;
        if (q.t > ARM) for (const p of game.players) if (!p.dead && aabb(p, q)) p.hurt(game, p.cx < q.x + q.w / 2 ? -1 : 1);
      }
      b.piles = b.piles.filter(q => q.life > 0);
    },

    head: b => ({ x: b.cx + b.dir * 13, y: b.y - 8 }),

    draw(b, ctx) {
      const live = b.mode === 'fight' && b.state !== 'hurt';
      const sx = x => Math.round(x - Camera.x), sy = y => Math.round(y - Camera.y);
      if (live) {
        const marks = b.state === 'tele' || b.state === 'dive' ? [b.targetX] : b.columns;
        for (const x of marks) {
          ctx.fillStyle = b.state === 'rainTele' ? '#ffd23f' : '#6b4856';
          ctx.fillRect(sx(x - 20), sy(b.gy - 3), 40, 3);
          ctx.fillStyle = '#fff';
          ctx.fillRect(sx(x - 1), sy(b.gy - 7), 2, 4);
        }
        for (const f of b.feathers) {
          ctx.fillStyle = '#42cda2'; ctx.fillRect(sx(f.x) - 2, sy(f.y), 10, 8);
          ctx.fillStyle = '#ffe477'; ctx.fillRect(sx(f.x) + 2, sy(f.y), 2, 12);
        }
      }
      if (b.mode === 'fight') for (const q of b.piles) {
        const armed = q.t > ARM, blink = !armed && Math.floor(q.t / 4) % 2;
        const x = sx(q.x), y = sy(q.y);
        ctx.fillStyle = blink ? '#fff' : armed ? '#167c61' : '#42cda2';
        ctx.fillRect(x, y + 3, q.w, 4);
        ctx.fillStyle = armed ? '#e44548' : '#ffe477';
        ctx.fillRect(x + 1, y + 1, 2, 4); ctx.fillRect(x + 5, y, 2, 5); ctx.fillRect(x + 9, y + 1, 2, 4);
        if (q.life < 60 && q.life % 8 < 4) { ctx.fillStyle = '#16414a'; ctx.fillRect(x, y, q.w, 7); }
      }
      const lying = b.over;
      const x = Math.round(b.cx - Camera.x), y = Math.round(b.y - Camera.y);
      ctx.save(); ctx.translate(x, y + (lying ? 18 : 0)); ctx.scale(b.dir, lying ? -1 : 1);
      const flap = live && !['rest', 'dive'].includes(b.state) ? Math.floor(Engine.frame / 8) % 2 * 8 : 6;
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
      if (live && b.state !== 'pass' && b.state !== 'flyTele') {
        const lift = b.state === 'rest' ? 0 : Math.floor(Engine.frame / 10) % 2;
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = i % 2 ? '#ffe477' : '#42cda2';
          ctx.fillRect(25 + (i % 2) * 2, -4 + i * 6 - lift, 6, 5);
        }
      }
      ctx.restore();
    },
  };
})();
