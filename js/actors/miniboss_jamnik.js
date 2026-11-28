// Wielki Jamnik (poziom jungle-1): szarża od ściany do ściany, okno po uderzeniu w ścianę.
(() => {
  const SPEED = [0, 3.0, 3.4, 3.8];
  const WINDOW = [0, 70, 55, 45];
  const PAUSE = [0, 55, 40, 30];
  const SC = 2.5;

    const faceFar = b => { b.dir = b.cx < b.mid ? 1 : -1; };

  function choose(b, game) {
    const opts = [['charge', b.phase === 1 ? 1 : 2]];
    if (b.phase >= 2) opts.push(['double', 3], ['leap', 2]);
    if (b.phase === 3 && b.helpers(game) < 1) opts.push(['summon', 3]);
    const avail = opts.filter(o => o[0] !== b.last);
    const list = avail.length ? avail : opts;
    let r = Engine.rand() * list.reduce((n, o) => n + o[1], 0);
    const pick = list.find(o => (r -= o[1]) < 0) || list[0];
    begin(b, pick[0], game);
  }

  function begin(b, name, game) {
    b.last = name; b.next = name; b.runs = name === 'double' ? 2 : 1;
    if (name === 'leap') { const p = b.nearest(game); if (p) b.dir = p.cx > b.cx ? 1 : -1; }
    else if (name !== 'summon') faceFar(b);
    b.tele = b.phase === 3 ? 26 : 30;
    b.go('tele');
    b.warn({ charge: 'SZARŻA!', double: 'DWIE SZARŻE!', leap: 'SKOK!', summon: 'JAMNIK!' }[name], b.tele);
    Audio_.play('checkpoint');
  }

  function dust(b, game, n) {
    const fx = b.dir > 0 ? b.x + b.w - 8 : b.x + 8;
    for (let i = 0; i < n; i++) game.fx.push({ x: fx, y: b.y + b.h - 2, vx: (Engine.rand() - 0.5) * 1.6 - b.dir * 0.6, vy: -Engine.rand() * 1.4, life: 18, c: '#c8a96a', g: 0.08 });
  }

  function wall(b, game) {
    b.vx = 0;
    Audio_.play('stomp');
    game.spawnFx('pop', b.cx + b.dir * 30, b.y + 8);
    game.shakeT = 12;
    if (b.next === 'double' && b.runs > 1) {
      b.runs--; b.go('bounce'); b.warn('JESZCZE RAZ!', 26);
    } else {
      b.window = WINDOW[b.phase];
      b.go('stun');
      Audio_.play('banana');
    }
  }

  function summon(b, game) {
    const p = b.nearest(game);
    const left = !p || p.cx > b.mid;
    const e = new Enemy('dachshund', left ? b.lo + 4 : b.hi - 32, b.gy - TS);
    e.helper = true; e.dir = left ? 1 : -1;
    game.enemies.push(e);
    game.spawnFx('pop', e.x + 14, e.y);
    Audio_.play('laugh');
  }

  MINIBOSSES.jamnik = {
    name: 'Wielki Jamnik', hp: 3, w: 52, h: 18, harmless: ['stun', 'bounce'],

    init(b) {
      b.x = b.hi - b.w - 8; b.y = b.gy - b.h; b.dir = -1; b.last = null;
    },

    begin(b) { b.go('idle'); b.timer = 45; },

    pause: b => PAUSE[b.phase],

    update(b, game) {
      const ph = b.phase;
      if (b.state === 'idle') {
        b.vx = 0; b.body(game);
        if (--b.timer <= 0 && b.onGround) choose(b, game);
      } else if (b.state === 'tele') {
        b.vx = 0; b.body(game);
        if (b.t % 3 === 0) dust(b, game, 1);
        if (b.t >= b.tele) {
          if (b.next === 'leap') {
            const p = b.nearest(game);
            b.vy = -5.2;
            b.vx = p ? Math.max(-3, Math.min(3, (p.cx - b.cx) / 42)) : 0;
            if (b.vx) b.dir = b.vx > 0 ? 1 : -1;
            b.go('leap'); Audio_.play('dash');
          } else if (b.next === 'summon') { b.go('summon'); summon(b, game); }
          else b.go('run');
        }
      } else if (b.state === 'run') {
        b.vx = b.dir * SPEED[ph];
        b.body(game);
        if (b.t % 4 === 0) dust(b, game, 1);
        if (b.hitWall || b.x <= b.lo + 0.5 || b.x + b.w >= b.hi - 0.5) wall(b, game);
      } else if (b.state === 'bounce') {
        b.vx = 0; b.body(game);
        if (b.t >= 26) { b.dir = -b.dir; b.go('run'); }
      } else if (b.state === 'stun') {
        b.vx = 0; b.body(game);
        if (b.window <= 0) { b.go('idle'); b.timer = PAUSE[ph]; }
      } else if (b.state === 'leap') {
        b.body(game);
        if (b.t > 6 && b.onGround) {
          b.vx = 0; Audio_.play('stomp'); game.shakeT = 10;
          game.spawnFx('pop', b.cx, b.y + b.h);
          b.go('idle'); b.timer = PAUSE[ph];
        }
      } else if (b.state === 'summon') {
        b.vx = 0; b.body(game);
        if (b.t >= 50) { b.go('idle'); b.timer = PAUSE[ph]; }
      }
    },

    head: b => ({ x: b.cx + b.dir * 26, y: b.y - 4 }),

    draw(b, ctx) {
      const lying = b.mode === 'dying' || b.mode === 'done';
      let img = Sprites.dachshund;
      if (b.dir < 0) img = flipped(img);
      const sw = 32 * SC, sh = 16 * SC;
      let sx = Math.round(b.x - 14 - Camera.x), sy = Math.round(b.y - 10 - Camera.y);
      let k = 1;
      if (b.mode === 'fight' && b.state === 'tele') {
        sx += b.t % 4 < 2 ? 1 : -1;
        if (b.next === 'leap') k = 0.85;
      }
      if (b.state === 'hurt') sx += b.t % 4 < 2 ? 2 : -2;
      if (b.state === 'stun' && b.t % 8 < 4) sx += 1;
      ctx.save();
      if (lying) {
        ctx.translate(0, Math.round(b.y + b.h - Camera.y));
        ctx.scale(1, -1);
        sy = -10;
      }
      const dh = sh * k;
      if (!lying && k < 1) sy += Math.round(sh - dh);
      ctx.drawImage(img, sx, sy, sw, dh);
      const flip = b.dir < 0;
      const fx = (x, w) => flip ? sx + sw - x - w : sx + x;
      ctx.fillStyle = '#d61f2c';
      ctx.fillRect(fx(51, 7), sy + Math.round(11 * k), 7, Math.round(11 * k));
      ctx.fillStyle = '#ff5a5a'; ctx.fillRect(fx(51, 2), sy + Math.round(11 * k), 2, Math.round(10 * k));
      ctx.fillStyle = '#d61f2c';
      ctx.fillRect(fx(45, 6), sy + Math.round(21 * k), 6, 5);
      ctx.fillRect(fx(58, 6), sy + Math.round(21 * k), 6, 5);
      ctx.fillStyle = '#7a0f18'; ctx.fillRect(fx(53, 4), sy + Math.round(21 * k), 4, 4);
      ctx.restore();
      if (b.mode === 'sleep') {
        const o = Math.floor(Engine.frame / 30) % 2;
        drawText(ctx, 'z Z', Math.round(b.x + b.w - 8 - Camera.x), Math.round(b.y - 14 - o - Camera.y), 8, '#fff', 'center');
      }
      if (b.mode === 'dying' && b.mt % 8 < 4) drawText(ctx, '* *', Math.round(b.cx - Camera.x), Math.round(b.y - 12 - Camera.y), 8, '#ffd23f', 'center');
    },
  };
})();
