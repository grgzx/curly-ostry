// Goryl Kaskader (poziom jungle-2): wisi na lianach i rzuca kokosy, potem skacze na gracza i potyka się (okno);
// w fazie 3 ląduje ciężko i puszcza po ziemi fale uderzeniowe.
(() => {
  const WINDOW = [0, 75, 62, 52];
  const PAUSE = [0, 110, 90, 75];
  const TELE = [0, 30, 28, 26];
  const ROUNDS = [0, 3, 3, 2];
  const CGRAV = 0.15;

  const hangPos = (b, t) => ({ x: t.x + 4 - b.w / 2, y: t.y + 4 + t.len });
  const clampX = (b, x) => Math.max(b.lo + 8, Math.min(b.hi - 8, x));
  const sway = t => Math.sin(Date.now() / 400 + t.x) * 2;

  function dust(b, game, x, n) {
    for (let i = 0; i < n; i++) game.fx.push({ x, y: b.gy - 2, vx: (Engine.rand() - 0.5) * 2, vy: -Engine.rand() * 1.4, life: 18, c: '#c8a96a', g: 0.08 });
  }

  function startJump(b, vine, arc) {
    b.from = { x: b.x, y: b.y }; b.to = hangPos(b, vine); b.vine = vine; b.arc = arc;
    b.jumpT = b.phase === 1 ? 34 : 26;
    b.dir = b.to.x > b.x ? 1 : -1;
    b.go('jump');
    Audio_.play('dash');
  }

  function otherVine(b) {
    const opts = b.vines.filter(v => v !== b.vine);
    return opts[Math.floor(Engine.rand() * opts.length)];
  }

  function face(b, game) {
    const p = b.nearest(game);
    if (p) b.dir = p.cx > b.cx ? 1 : -1;
  }

  function toss(b, game) {
    const p = b.nearest(game);
    const px = p ? p.cx : b.mid;
    const hx = b.cx + b.dir * 10, hy = b.y + 2;
    const aims = [px];
    if (b.phase >= 2) aims.push(px + (px < b.mid ? 1 : -1) * 54);
    const T = Math.sqrt(2 * (b.gy - 8 - hy) / CGRAV);
    for (const a of aims) {
      const vx = Math.max(-3.2, Math.min(3.2, (clampX(b, a) - hx) / T));
      b.coco.push({ x: hx - 4, y: hy, vx, vy: 0, bounces: 0 });
    }
    Audio_.play('throw');
  }

  function projectiles(b, game) {
    for (const c of b.coco) {
      c.vy += CGRAV; c.x += c.vx; c.y += c.vy;
      if (c.x < b.lo || c.x + 8 > b.hi) { c.x = Math.max(b.lo, Math.min(b.hi - 8, c.x)); c.vx = -c.vx * 0.5; }
      if (c.y + 8 >= b.gy) {
        c.y = b.gy - 8;
        c.dead = true; dust(b, game, c.x + 4, 4); Audio_.play('slotstop');
      }
      for (const p of game.players) {
        if (c.dead || p.dead || !aabb(p, { x: c.x, y: c.y, w: 8, h: 8 })) continue;
        if (p.hurt(game, c.vx >= 0 ? 1 : -1)) { c.dead = true; game.spawnFx('pop', c.x + 4, c.y); }
      }
    }
    b.coco = b.coco.filter(c => !c.dead);
    for (const w of b.waves) {
      w.x += w.dir * w.v;
      if (w.x < b.lo || w.x > b.hi) w.dead = true;
      const box = { x: w.x - 5, y: b.gy - 8, w: 10, h: 8 };
      for (const p of game.players) if (!w.dead && !p.dead && aabb(p, box)) p.hurt(game, w.dir);
      if (b.t % 4 === 0 && !w.dead) dust(b, game, w.x, 1);
    }
    b.waves = b.waves.filter(w => !w.dead);
  }

  function land(b, game) {
    b.x = b.to.x; b.y = b.to.y; b.vine = null; b.vy = 0; b.vx = 0;
    Audio_.play('stomp');
    game.shakeT = b.phase === 3 ? 16 : 10;
    game.spawnFx('pop', b.cx, b.y + b.h);
    dust(b, game, b.cx, 5);
    if (b.phase === 3) for (const d of [-1, 1]) b.waves.push({ x: b.cx + d * 16, dir: d, v: 1.8 });
    b.window = WINDOW[b.phase];
    b.go('stumble');
    Audio_.play('banana');
  }

  MINIBOSSES.goryl = {
    name: 'Goryl Kaskader', hp: 3, w: 26, h: 28, harmless: ['jump', 'hang', 'beat', 'dropTele', 'stumble'],

    init(b) {
      b.x = b.hi - b.w - 30; b.y = b.gy - b.h; b.dir = -1;
      b.vine = null; b.vines = []; b.coco = []; b.waves = []; b.seen = 0; b.target = b.mid; b.rounds = 0;
    },

    begin(b, game) {
      b.vines = game.level.things.filter(t => t.type === 'vine' && t.x >= b.lo && t.x <= b.hi);
      b.go('idle'); b.timer = 50;
    },

    pause: b => PAUSE[b.phase],

    update(b, game) {
      const ph = b.phase, s = b.state;
      if (b.seen !== b.hits) { b.seen = b.hits; b.coco = []; b.waves = []; }
      projectiles(b, game);
      if (s === 'idle') {
        b.vx = 0; b.body(game);
        if (--b.timer <= 0 && b.onGround) { b.rounds = ROUNDS[ph]; startJump(b, otherVine(b), 36); }
      } else if (s === 'jump') {
        b.vy = 0; b.onGround = false;
        const f = Math.min(1, b.t / b.jumpT);
        b.x = b.from.x + (b.to.x - b.from.x) * f;
        b.y = b.from.y + (b.to.y - b.from.y) * f - b.arc * Math.sin(Math.PI * f);
        if (f >= 1) { b.go('hang'); b.hangT = 34; }
      } else if (s === 'hang') {
        b.vy = 0; face(b, game);
        const v = b.vine; b.x = hangPos(b, v).x + sway(v); b.y = hangPos(b, v).y;
        if (--b.hangT <= 0) {
          if (b.rounds > 0) { b.go('beat'); b.warn('KOKOS!', TELE[ph]); Audio_.play('checkpoint'); }
          else {
            const p = b.nearest(game);
            b.target = clampX(b, p ? p.cx : b.mid);
            b.go('dropTele'); b.warn('ZESKOK!', TELE[ph]); Audio_.play('checkpoint');
          }
        }
      } else if (s === 'beat') {
        if (b.t % 10 === 5) Audio_.play('slotstop');
        if (b.t >= TELE[ph]) {
          toss(b, game); b.rounds--;
          if (b.rounds > 0 && ph >= 2 && b.vines.length > 1) startJump(b, otherVine(b), 18);
          else { b.go('hang'); b.hangT = 30; }
        }
      } else if (s === 'dropTele') {
        if (b.t >= TELE[ph]) {
          b.from = { x: b.x, y: b.y };
          b.to = { x: Math.max(b.lo, Math.min(b.hi - b.w, b.target - b.w / 2)), y: b.gy - b.h };
          b.jumpT = ph === 3 ? 20 : 22;
          b.go('fall'); Audio_.play('dash');
        }
      } else if (s === 'fall') {
        const f = Math.min(1, b.t / b.jumpT);
        b.x = b.from.x + (b.to.x - b.from.x) * f;
        b.y = b.from.y + (b.to.y - b.from.y) * f * f;
        if (f >= 1) land(b, game);
      } else if (s === 'stumble') {
        b.vx = 0; b.body(game);
        if (b.window <= 0) { b.go('idle'); b.timer = PAUSE[ph]; }
      }
    },

    head: b => ({ x: b.cx + b.dir * 3, y: b.y - 2 }),

    draw(b, ctx) {
      const fight = b.mode === 'fight' && b.state !== 'hurt';
      if (fight || b.mode === 'wake') {
        for (const c of b.coco) {
          const x = Math.round(c.x - Camera.x), y = Math.round(c.y - Camera.y);
          ctx.fillStyle = '#4a2a12'; ctx.fillRect(x + 1, y, 6, 8); ctx.fillRect(x, y + 1, 8, 6);
          ctx.fillStyle = '#7a4a22'; ctx.fillRect(x + 1, y + 1, 6, 6);
          ctx.fillStyle = '#b07a3e'; ctx.fillRect(x + 2, y + 1, 2, 2);
          ctx.fillStyle = '#1e1008'; ctx.fillRect(x + 3, y + 4, 1, 1); ctx.fillRect(x + 5, y + 4, 1, 1); ctx.fillRect(x + 4, y + 5, 1, 1);
        }
        for (const w of b.waves) {
          const x = Math.round(w.x - Camera.x), y = Math.round(b.gy - Camera.y);
          ctx.fillStyle = '#c8a96a'; ctx.fillRect(x - 5, y - 6, 10, 6);
          ctx.fillStyle = '#f0e0b0'; ctx.fillRect(x - 4, y - 8, 8, 3); ctx.fillRect(x - 2, y - 9, 4, 1);
          ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x - 5, y - 2, 10, 2);
        }
        if (b.state === 'dropTele' || b.state === 'fall') {
          const tx = Math.round(b.target - Camera.x), ty = Math.round(b.gy - Camera.y);
          const on = Math.floor(Engine.frame / 4) % 2;
          ctx.fillStyle = on ? 'rgba(224,57,43,0.75)' : 'rgba(0,0,0,0.4)';
          ctx.fillRect(tx - 15, ty - 1, 30, 1); ctx.fillRect(tx - 11, ty - 2, 22, 1); ctx.fillRect(tx - 7, ty - 3, 14, 1);
        }
      }
      const lying = b.mode === 'dying' || b.mode === 'done';
      const st = b.state;
      const kind = lying ? 'stand' : st === 'hang' || st === 'dropTele' ? 'hang' : st === 'beat' ? 'beat' : st === 'jump' || st === 'fall' ? 'air' : 'stand';
      const dizzy = lying || st === 'stumble';
      let ox = Math.round(b.cx - Camera.x), oy = Math.round(b.y + b.h - Camera.y);
      if (st === 'dropTele' || (b.mode === 'wake')) ox += b.t % 4 < 2 ? 1 : -1;
      if (st === 'hurt') ox += b.t % 4 < 2 ? 2 : -2;
      if (st === 'stumble' && b.t % 14 < 7) ox += 1;
      ctx.save();
      ctx.translate(ox, oy);
      if (lying) ctx.rotate(b.dir * Math.min(1, b.mode === 'done' ? 1 : b.mt / 16) * Math.PI / 2);
      const d = b.dir, f = Engine.frame;
      const r = (lx, ly, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(d > 0 ? lx : -lx - w, ly - b.h, w, h); };
      const fur = '#2d2d38', fur2 = '#4b4b5c', skin = '#c99a6b', skin2 = '#a8764a', red = '#d61f2c';
      // ogon-szalik
      r(-12, 1 + (f >> 3) % 2, 5, 3, red); r(-15, 3 + (f >> 3) % 2, 4, 2, red);
      // nogi
      if (kind === 'air') { r(-15, 22, 8, 6, fur); r(7, 22, 8, 6, fur); r(-16, 26, 9, 2, fur2); r(7, 26, 9, 2, fur2); }
      else { r(-11, 21, 9, 7, fur); r(3, 21, 9, 7, fur); r(-12, 26, 10, 2, fur2); r(3, 26, 11, 2, fur2); }
      // tułów
      r(-13, 8, 26, 15, fur); r(-9, 10, 18, 11, fur2); r(-5, 12, 10, 7, '#6a6a80');
      r(-7, 8, 14, 2, '#ffd23f');
      // ręce
      if (kind === 'hang') {
        r(6, -6, 5, 16, fur); r(5, -9, 7, 4, fur2);
        r(-17, 9, 6, 13, fur); r(-18, 20, 8, 5, fur2);
      } else if (kind === 'beat') {
        const k = (f >> 2) % 2;
        r(-16, 8, 5, 7, fur); r(-10, 11 + k * 3, 7, 6, fur2);
        r(11, 8, 5, 7, fur); r(3, 14 - k * 3, 7, 6, fur2);
      } else if (kind === 'air') {
        r(-17, -4, 5, 14, fur); r(12, -4, 5, 14, fur);
        r(-18, -7, 7, 4, fur2); r(11, -7, 7, 4, fur2);
      } else {
        r(-17, 9, 6, 15, fur); r(-18, 22, 8, 5, fur2);
        r(12, 9, 6, 15, fur); r(11, 22, 8, 5, fur2);
      }
      // głowa
      r(-7, -1, 17, 11, fur); r(-1, 2, 10, 7, skin); r(4, 5, 5, 4, skin2); r(7, 6, 1, 1, '#2d1a10');
      r(-7, 0, 17, 2, red);
      r(0, 2, 5, 1, fur);
      r(1, 3, 3, 3, '#fff');
      if (dizzy) { r(1, 3, 1, 1, '#000'); r(3, 3, 1, 1, '#000'); r(2, 4, 1, 1, '#000'); r(1, 5, 1, 1, '#000'); r(3, 5, 1, 1, '#000'); }
      else r(3, 4, 1, 2, '#000');
      if (st === 'beat' || b.mode === 'wake') r(5, 8, 4, 1, '#3a1a1f');
      ctx.restore();
      if (b.mode === 'sleep') {
        const o = Math.floor(Engine.frame / 30) % 2;
        drawText(ctx, 'z Z', Math.round(b.cx - Camera.x), Math.round(b.y - 14 - o - Camera.y), 8, '#fff', 'center');
      }
      if (b.mode === 'dying' && b.mt % 8 < 4) drawText(ctx, '* *', Math.round(b.cx - Camera.x), Math.round(b.y - 12 - Camera.y), 8, '#ffd23f', 'center');
    },
  };
})();
