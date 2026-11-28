// Rekin z Płaszczyzn: płetwa pod ziemią, zapowiedziane wyskoki i łuki wody.
(() => {
  const PAUSE = [0, 215, 190, 170];
  const WINDOW = [0, 110, 100, 90];

  function aim(b, game) {
    const p = b.nearest(game);
    b.targetX = Math.max(b.lo + b.w / 2 + 8, Math.min(b.hi - b.w / 2 - 8, p ? p.cx : b.mid));
    b.dir = b.targetX > b.cx ? 1 : -1;
  }

  function tele(b, game) {
    aim(b, game);
    b.go('tele'); b.warn('WYSKOK!', 42);
    Audio_.play('checkpoint');
  }

  function stun(b) {
    b.drops = [];
    b.go('stun'); b.window = WINDOW[b.phase];
    Audio_.play('banana');
  }

  function water(b, game) {
    for (const d of b.drops) {
      d.x += d.vx; d.vy += 0.24; d.y += d.vy;
      for (const p of game.players) if (!p.dead && aabb(p, d)) p.hurt(game, p.cx < d.x ? -1 : 1);
    }
    b.drops = b.drops.filter(d => d.y + d.h < b.gy && d.x > b.lo && d.x < b.hi);
  }

  function plane(ctx, color, points) {
    ctx.fillStyle = color; ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath(); ctx.fill();
  }

  MINIBOSSES.rekin = {
    name: 'Rekin z Płaszczyzn', hp: 6, w: 44, h: 18,
    harmless: ['idle', 'tele', 'spitTele', 'water', 'stun'],

    init(b) {
      b.x = b.hi - b.w - 12; b.y = b.gy - b.h; b.dir = -1;
      b.drops = []; b.targetX = b.cx;
    },

    begin(b) { b.go('idle'); b.timer = PAUSE[1]; },
    pause: b => PAUSE[b.phase] + Math.floor(Engine.rand() * 45),

    update(b, game) {
      b.vx = 0;
      if (b.state === 'idle') {
        b.drops = [];
        b.vx = b.dir * (0.7 + b.phase * 0.15);
        if (b.x <= b.lo + 2 || b.x + b.w >= b.hi - 2) b.dir *= -1;
        if (--b.timer <= 0) { b.runs = b.phase; tele(b, game); }
      } else if (b.state === 'tele') {
        b.x += (b.targetX - b.cx) * 0.18;
        if (b.t >= 42) {
          b.x = b.targetX - b.w / 2;
          b.vy = -5.4; b.go('leap'); Audio_.play('dash');
        }
      } else if (b.state === 'leap') {
        if (b.t > 6 && b.onGround) {
          Audio_.play('stomp'); game.shakeT = 8; game.spawnFx('pop', b.cx, b.gy - 2);
          if (--b.runs > 0) tele(b, game);
          else if (b.phase >= 2) {
            aim(b, game); b.go('spitTele'); b.warn('ŁUK WODY!', 42); Audio_.play('checkpoint');
          } else stun(b);
        }
      } else if (b.state === 'spitTele') {
        if (b.t >= 42) {
          const vx = (b.targetX - b.cx) / 38;
          for (const spread of (b.phase === 3 ? [-0.45, 0, 0.45] : [-0.3, 0.3])) {
            b.drops.push({ x: b.cx - 3, y: b.gy - 24, w: 6, h: 6, vx: vx + spread, vy: -4.2 });
          }
          b.go('water'); Audio_.play('throw');
        }
      } else if (b.state === 'water') {
        water(b, game);
        if (b.t >= 48 && !b.drops.length) stun(b);
      } else if (b.state === 'stun' && b.window <= 0) {
        b.go('idle'); b.timer = PAUSE[b.phase] + Math.floor(Engine.rand() * 45);
      }
      b.body(game);
    },

    head: b => ({ x: b.cx + b.dir * 12, y: b.state === 'idle' || b.state === 'tele' ? b.gy - 22 : b.y - 12 }),

    draw(b, ctx) {
      const buried = b.mode === 'sleep' || (b.mode === 'fight' && (b.state === 'idle' || b.state === 'tele'));
      const x = Math.round(b.cx - Camera.x), y = Math.round((buried ? b.gy + 10 : b.y + 8) - Camera.y);
      if (b.state === 'tele' || b.state === 'spitTele') {
        const tx = Math.round(b.targetX - Camera.x), gy = Math.round(b.gy - Camera.y);
        ctx.fillStyle = b.t % 10 < 5 ? '#ffd23f' : '#dd7355';
        ctx.fillRect(tx - 28, gy - 3, 56, 3);
        ctx.fillStyle = '#242b45'; ctx.fillRect(tx - 24, gy - 2, 48, 2);
      }
      ctx.save(); ctx.translate(x, y); ctx.scale(b.dir, b.over ? -1 : 1);
      if (!buried) {
        plane(ctx, '#294861', [[-36, 0], [-47, -14], [-44, 16], [-28, 8]]);
        plane(ctx, '#6b9fa2', [[-35, -8], [12, -16], [40, 0], [20, 15], [-26, 14]]);
        plane(ctx, '#d2ad64', [[-35, -8], [-4, -5], [-18, 13]]);
        plane(ctx, '#49728c', [[-4, -5], [12, -16], [40, 0], [8, 5]]);
        plane(ctx, '#c8d5bb', [[-18, 13], [8, 5], [40, 0], [20, 15]]);
        plane(ctx, '#dd7355', [[-8, 2], [6, 4], [-8, 23]]);
        ctx.fillStyle = '#fff2ce'; ctx.fillRect(20, -9, 7, 6);
        ctx.fillStyle = '#17273c'; ctx.fillRect(24, -8, 3, 4); ctx.fillRect(22, 5, 13, 2);
        for (let i = 0; i < 3; i++) { ctx.fillStyle = '#fff2ce'; ctx.fillRect(23 + i * 4, 6, 2, 3); }
      }
      const sway = buried ? Math.floor(Math.sin(b.t * (b.state === 'tele' ? 0.7 : 0.15)) * 3) : 0;
      plane(ctx, '#243f5b', [[-16, -8], [2 + sway, -35], [12, -9]]);
      plane(ctx, '#68b6b2', [[-16, -8], [2 + sway, -35], [-3, -10]]);
      ctx.restore();
      for (const d of b.drops) {
        const dx = Math.round(d.x - Camera.x), dy = Math.round(d.y - Camera.y);
        ctx.fillStyle = '#27475e'; ctx.fillRect(dx - 1, dy - 1, 8, 8);
        ctx.fillStyle = '#71e2ef'; ctx.fillRect(dx, dy, 6, 6);
        ctx.fillStyle = '#fff2ce'; ctx.fillRect(dx + 1, dy + 1, 2, 2);
      }
    },
  };
})();
