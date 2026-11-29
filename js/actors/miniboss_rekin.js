// Rekin z Płaszczyzn: pływ. W przypływie woda jest wysoko, rekin ukryty pod nią krąży płetwą i robi
// zapowiedziane wyskoki oraz łuki wody (banan odbija się od wody). Po ataku następuje odpływ: woda opada,
// rekin zostaje na płyciźnie (okno podatności), a przed końcem okna woda znów się podnosi.
(() => {
  const PAUSE = [0, 190, 170, 150];
  const WINDOW = [0, 130, 115, 100];
  const EBB = 36;
  const RISE = 32;
  const SINK = 34;

  function waterH(b) { return 3 + 16 * b.tide; }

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

  function ebb(b) {
    b.drops = [];
    b.go('ebb'); b.warn('ODPŁYW!', 40);
    Audio_.play('puff');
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
    harmless: ['idle', 'tele', 'spitTele', 'water', 'ebb', 'beach', 'dive'],

    init(b) {
      b.x = b.hi - b.w - 12; b.y = b.gy - b.h; b.dir = -1;
      b.drops = []; b.targetX = b.cx; b.tide = 1;
    },

    begin(b) { b.go('idle'); b.timer = PAUSE[1]; },
    pause: b => PAUSE[b.phase] + Math.floor(Engine.rand() * 45),

    banana(b, game, boom) {
      if (b.state !== 'idle' && b.state !== 'tele') return false;
      if (boom.bossReflected || !aabb(boom, b)) return false;
      boom.back = true; boom.bossReflected = true; b.reflectT = 12;
      Audio_.play('puff');
      for (let i = 0; i < 8; i++) game.fx.push({ x: boom.x + 4, y: b.gy - waterH(b), vx: (i - 3.5) * 0.5, vy: -1.2 - (i % 3) * 0.5, life: 22, c: i % 2 ? '#71e2ef' : '#ffffff', g: 0.12 });
      return true;
    },

    hint(b) {
      if (b.state === 'beach' && b.window > 0) return b.window <= RISE ? { text: 'Woda wraca!', color: '#ffd23f' } : { text: 'Odpływ! Rzuć banan w rekina!', color: '#7fff9a' };
      if (b.state === 'ebb') return { text: 'Odpływ... szykuj banan!', color: '#ffd23f' };
      return { text: 'Przypływ! Unikaj, banan odbija się od wody', color: '#7fd6ff' };
    },

    overlay(b, ctx) {
      const x = 8, y = 46, w = 9, h = 36, fill = Math.round((h - 2) * b.tide);
      const goal = b.state === 'ebb' || (b.state === 'beach' && b.window > RISE) ? 0 : 1;
      ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
      ctx.fillStyle = '#17273c'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = b.state === 'beach' && b.window > 0 ? '#7fff9a' : '#71e2ef';
      ctx.fillRect(x + 1, y + h - 1 - fill, w - 2, fill);
      ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y + h - 1 - 3, 3, 1); ctx.fillRect(x - 3, y + 1, 3, 1);
      const moving = Math.abs(goal - b.tide) > 0.02;
      if (moving) {
        const ay = y + h + 4, up = goal === 1;
        ctx.fillStyle = '#ffd23f'; ctx.beginPath();
        if (up) { ctx.moveTo(x + 1, ay + 5); ctx.lineTo(x + w - 1, ay + 5); ctx.lineTo(x + w / 2, ay); }
        else { ctx.moveTo(x + 1, ay); ctx.lineTo(x + w - 1, ay); ctx.lineTo(x + w / 2, ay + 5); }
        ctx.closePath(); ctx.fill();
      }
    },

    update(b, game) {
      b.vx = 0;
      const goal = b.state === 'ebb' || (b.state === 'beach' && b.window > RISE) ? 0 : 1;
      b.tide += Math.max(-0.03, Math.min(0.03, goal - b.tide));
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
          } else ebb(b);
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
        if (b.t >= 48 && !b.drops.length) ebb(b);
      } else if (b.state === 'ebb') {
        if (b.t >= EBB) { b.go('beach'); b.window = WINDOW[b.phase]; Audio_.play('banana'); }
      } else if (b.state === 'beach') {
        if (b.window <= 0) b.go('dive');
      } else if (b.state === 'dive') {
        if (b.t >= SINK) { b.go('idle'); b.timer = PAUSE[b.phase] + Math.floor(Engine.rand() * 45); }
      }
      b.body(game);
    },

    head: b => ({ x: b.cx + b.dir * 12, y: b.state === 'idle' || b.state === 'tele' ? b.gy - 22 : b.y - 12 }),

    draw(b, ctx) {
      const buried = b.mode === 'sleep' || (b.mode === 'fight' && (b.state === 'idle' || b.state === 'tele'));
      const flop = b.mode === 'fight' && b.state === 'beach' ? Math.sin(b.t * 0.35) : 0;
      const sink = b.mode === 'fight' && b.state === 'dive' ? Math.min(SINK, b.t) * 0.5 : 0;
      const x = Math.round(b.cx - Camera.x), y = Math.round((buried ? b.gy + 10 : b.y + 8 + sink) - Camera.y);
      ctx.save(); ctx.translate(x, y); ctx.scale(b.dir, b.over ? -1 : 1); ctx.rotate(flop * 0.06);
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
      const gy = Math.round(b.gy - Camera.y), wh = Math.round(waterH(b));
      const x0 = Math.round(b.lo - Camera.x), x1 = Math.round(b.hi - Camera.x);
      ctx.fillStyle = 'rgba(70,160,210,0.45)'; ctx.fillRect(x0, gy - wh, x1 - x0, wh);
      ctx.fillStyle = 'rgba(30,90,150,0.35)'; ctx.fillRect(x0, gy - Math.min(wh, 3), x1 - x0, Math.min(wh, 3));
      for (let wx = x0; wx < x1; wx += 4) {
        const o = Math.round(Math.sin(Engine.frame * 0.08 + wx * 0.25));
        ctx.fillStyle = 'rgba(215,245,255,0.8)'; ctx.fillRect(wx, gy - wh + o, 3, 1);
      }
      if (b.mode === 'fight' && b.state === 'beach' && b.window > 0) {
        for (let i = 0; i < 3; i++) {
          const k = (Engine.frame * 0.6 + i * 9) % 18;
          ctx.fillStyle = '#71e2ef'; ctx.fillRect(Math.round(b.cx - Camera.x - 14 + i * 14), Math.round(b.y - 2 - k - Camera.y), 2, 3);
        }
      }
      if (b.state === 'tele' || b.state === 'spitTele') {
        const tx = Math.round(b.targetX - Camera.x);
        ctx.fillStyle = b.t % 10 < 5 ? '#ffd23f' : '#dd7355';
        ctx.fillRect(tx - 28, gy - 3, 56, 3);
        ctx.fillStyle = '#242b45'; ctx.fillRect(tx - 24, gy - 2, 48, 2);
      }
      for (const d of b.drops) {
        const dx = Math.round(d.x - Camera.x), dy = Math.round(d.y - Camera.y);
        ctx.fillStyle = '#27475e'; ctx.fillRect(dx - 1, dy - 1, 8, 8);
        ctx.fillStyle = '#71e2ef'; ctx.fillRect(dx, dy, 6, 6);
        ctx.fillStyle = '#fff2ce'; ctx.fillRect(dx + 1, dy + 1, 2, 2);
      }
    },
  };
})();
