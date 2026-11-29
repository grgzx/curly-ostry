// Żabi Król (poziom beach-2): skacze po arenie, a po lądowaniu rozchodzą się fale. Banan rani go tylko w powietrzu,
// w szczycie skoku (wtedy kapelusz robi się zielony, a brzuch miga); na ziemi tarcza odbija banana.
(() => {
  const TELE = [0, 32, 30, 26];
  const PAUSE = [0, 60, 45, 36];
  const TONGUE = [0, 90, 110, 130];
  const WAVE = [0, 1.4, 1.6, 1.8];
  const WAVE_RANGE = 110;
  const HOP = -4.4;
  const REACH = 120;
  const REACH_DOWN = 30;
  const SIDE = 50;
  const WAVE_W = 12, WAVE_H = 8;
  const OUT = 7, HOLD = 12, BACK = 10;
  const MOUTH_Y = 14, MOUTH_H = 6;
  const SKY = '#1a0f1f';

  const airtime = v0 => {
    let vy = v0, y = 0, n = 0;
    do { vy = Math.min(MAXFALL, vy + GRAV); y += vy; n++; } while (y < 0 && n < 200);
    return n;
  };

  const face = (b, game) => { const p = b.nearest(game); if (p) b.dir = p.cx > b.cx ? 1 : -1; };

  const peak = v0 => {
    let vy = v0, y = 0, top = 0;
    do { vy = Math.min(MAXFALL, vy + GRAV); y += vy; top = Math.min(top, y); } while (y < 0);
    return -top;
  };
  const LIFT = peak(HOP);
  const lift = b => b.gy - (b.y + b.h);
  const apex = b => b.mode === 'fight' && b.state === 'jump' && lift(b) >= LIFT * 0.5;

  function target(b, kind, game) {
    const lo = b.lo + 24, hi = b.hi - 24;
    let x;
    if (kind === 'far') x = b.cx < b.mid ? b.cx + REACH : b.cx - REACH;
    else {
      const p = b.nearest(game);
      x = p ? Math.max(b.cx - REACH, Math.min(b.cx + REACH, p.cx + (b.cx > p.cx ? SIDE : -SIDE))) : b.mid;
    }
    return Math.max(lo, Math.min(hi, x));
  }

  function choose(b, game) {
    const ph = b.phase;
    const opts = ph === 1 ? [['aim', 2], ['far', 1], ['tongue', 1]]
      : ph === 2 ? [['aim', 2], ['far', 1], ['tongue', 2]]
        : [['triple', 2], ['aim', 1], ['tongue', 1]];
    if (ph >= 2 && b.helpers(game) < 2) opts.push(['summon', 1]);
    const avail = opts.filter(o => o[0] !== b.last);
    const list = avail.length ? avail : opts;
    let r = Engine.rand() * list.reduce((n, o) => n + o[1], 0);
    const pick = list.find(o => (r -= o[1]) < 0) || list[0];
    begin(b, pick[0], game);
  }

  function begin(b, name, game) {
    b.last = name; b.next = name;
    b.seq = name === 'triple' ? ['aim', 'far', 'aim'] : name === 'far' || name === 'aim' ? [name] : [];
    if (b.seq.length) b.tx = target(b, b.seq[0], game);
    face(b, game);
    b.tele = TELE[b.phase];
    b.go('tele');
    b.warn({ far: 'SKOK!', aim: 'SKOK!', triple: 'TRZY SKOKI!', tongue: 'JĘZYK!', summon: 'ŻABKI!' }[name], b.tele);
    Audio_.play('puff');
  }

  function hop(b) {
    b.seq.shift();
    const v0 = HOP, T = airtime(v0);
    b.vy = v0; b.jvx = (b.tx - b.cx) / T; b.vx = b.jvx;
    if (Math.abs(b.jvx) > 0.3) b.dir = b.jvx > 0 ? 1 : -1;
    b.go('jump');
    Audio_.play('jump');
  }

  function dust(b, game, n) {
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      game.fx.push({ x: b.cx + side * 14, y: b.y + b.h - 2, vx: side * (0.6 + Engine.rand() * 1.4), vy: -Engine.rand() * 1.2, life: 20, c: '#e8d9a0', g: 0.08 });
    }
  }

  function waves(b, game) {
    for (const d of [-1, 1]) b.waves.push({ x: b.cx + d * (b.w / 2 + 2), d, x0: b.cx + d * (b.w / 2 + 2) });
  }

  function land(b, game) {
    b.vx = 0;
    Audio_.play('stomp');
    game.shakeT = 12;
    dust(b, game, 8);
    waves(b, game);
    if (b.seq.length) {
      b.tx = target(b, b.seq[0], game);
      b.go('squat'); b.warn('JESZCZE RAZ!', 22);
    } else {
      b.go('idle'); b.timer = PAUSE[b.phase];
    }
  }

  function moveWaves(b, game) {
    const sp = WAVE[b.phase];
    for (const w of b.waves) {
      w.x += w.d * sp;
      const box = { x: w.x - WAVE_W / 2, y: b.gy - WAVE_H, w: WAVE_W, h: WAVE_H };
      for (const p of game.players) if (!p.dead && aabb(p, box)) p.hurt(game, w.d);
    }
    b.waves = b.waves.filter(w => w.x > b.lo - 12 && w.x < b.hi + 12 && Math.abs(w.x - w.x0) < WAVE_RANGE);
  }

  function spit(b, game) {
    const e = new Enemy('frog', 0, 0);
    e.helper = true; e.dir = b.dir;
    e.x = Math.max(b.lo + 2, Math.min(b.hi - e.w - 2, b.cx + b.dir * 20 - e.w / 2));
    e.y = b.y + b.h - 22;
    e.vx = b.dir * 1.3; e.vy = -3;
    game.enemies.push(e);
    game.spawnFx('pop', e.x + 6, e.y);
    Audio_.play('laugh');
  }

  function tongue(b, game) {
    const t = b.t, L = TONGUE[b.phase];
    const len = t <= OUT ? L * t / OUT : t <= OUT + HOLD ? L : L * (1 - (t - OUT - HOLD) / BACK);
    b.tl = Math.max(0, len);
    const box = { x: b.dir > 0 ? b.cx + 14 : b.cx - 14 - b.tl, y: b.gy - MOUTH_Y, w: b.tl, h: MOUTH_H };
    for (const p of game.players) if (!p.dead && b.tl > 0 && aabb(p, box)) p.hurt(game, b.dir);
  }

  const bodyK = b => {
    if (b.mode !== 'fight') return 1;
    if (b.state === 'tele' && (b.next === 'far' || b.next === 'aim' || b.next === 'triple')) return 1 - 0.2 * Math.min(1, b.t / 14);
    if (b.state === 'squat') return 0.8;
    if (b.state === 'jump') return 1.06;
    return 1;
  };

  function ell(ctx, x, y, rx, ry, c) {
    ctx.fillStyle = c;
    for (let dy = -ry; dy <= ry; dy++) {
      const hw = Math.round(rx * Math.sqrt(1 - (dy * dy) / ((ry + 0.5) * (ry + 0.5))));
      ctx.fillRect(x - hw, y + dy, hw * 2, 1);
    }
  }
  const blob = (ctx, x, y, rx, ry, c) => { ell(ctx, x, y, rx + 1, ry + 1, SKY); ell(ctx, x, y, rx, ry, c); };

  function crown(ctx) {
    ctx.fillStyle = SKY;
    ctx.fillRect(-10, -37, 20, 8);
    for (const x of [-9, -4, 1, 6]) ctx.fillRect(x - 1, x === -4 || x === 1 ? -43 : -42, 5, 7);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(-9, -36, 18, 6);
    for (const x of [-9, -4, 1, 6]) ctx.fillRect(x, x === -4 || x === 1 ? -42 : -41, 3, 6);
    ctx.fillStyle = '#c9951c'; ctx.fillRect(-9, -32, 18, 2);
    ctx.fillStyle = '#fff2a8'; ctx.fillRect(-9, -36, 18, 1);
    ctx.fillStyle = '#e0392b'; ctx.fillRect(-5, -35, 3, 3);
    ctx.fillStyle = '#3b6fe0'; ctx.fillRect(2, -35, 3, 3);
  }

  function eye(ctx, x, b, shut, dizzy) {
    blob(ctx, x, -31, 8, 6, '#3fa34d');
    if (shut) { ctx.fillStyle = SKY; ctx.fillRect(x - 5, -31, 10, 1); return; }
    ell(ctx, x, -32, 5, 5, '#ffffff');
    ctx.fillStyle = '#111';
    if (dizzy) {
      for (let i = 0; i < 6; i++) { ctx.fillRect(x - 3 + i, -35 + i, 1, 1); ctx.fillRect(x + 2 - i, -35 + i, 1, 1); }
    } else {
      ctx.fillRect(x - 1 + b.dir * 2, -34, 3, 4);
    }
  }

  function frog(b, ctx, lying) {
    const open = b.mode === 'fight' && (b.state === 'tongue' || b.state === 'summon' || (b.state === 'tele' && (b.next === 'tongue' || b.next === 'summon')));
    const infl = b.mode === 'fight' && b.state === 'tele' && b.next !== 'tongue' && b.next !== 'summon' ? Math.min(3, Math.floor(b.t / 8)) : 0;
    const shut = b.mode === 'sleep';
    const glow = apex(b) && Engine.frame % 8 < 4;
    const dizzy = b.state === 'hurt' || b.mode === 'dying' || b.mode === 'done';
    const L = '#7fd66a', G = '#3fa34d', D = '#1f6b3a';
    blob(ctx, -23, -5, 9, 4, G); blob(ctx, 23, -5, 9, 4, G);
    ctx.fillStyle = D;
    for (const x of [-30, -25, -20, 18, 23, 28]) ctx.fillRect(x, -2, 3, 2);
    blob(ctx, 0, -17, 27 + infl, 14 + (infl > 1 ? 1 : 0), G);
    ell(ctx, 0, -12, 17 + infl, 9, glow ? '#fff08a' : '#e8f0b0');
    ctx.fillStyle = '#cbd890'; ctx.fillRect(-12, -8, 24, 1); ctx.fillRect(-9, -5, 18, 1);
    ctx.fillStyle = L; ctx.fillRect(-18, -27, 5, 2); ctx.fillRect(13, -27, 5, 2);
    ctx.fillStyle = D; ctx.fillRect(-24, -17, 3, 3); ctx.fillRect(21, -17, 3, 3); ctx.fillRect(-21, -10, 2, 2); ctx.fillRect(19, -10, 2, 2);
    eye(ctx, -16, b, shut, dizzy); eye(ctx, 16, b, shut, dizzy);
    ctx.fillStyle = D; ctx.fillRect(-3, -26, 2, 1); ctx.fillRect(2, -26, 2, 1);
    if (!lying) crown(ctx);
    if (open) {
      ell(ctx, 0, -12, 15, 6, SKY);
      ell(ctx, 0, -12, 14, 5, '#7a1030');
      ell(ctx, 0, -10, 9, 3, '#ff7fb0');
    } else {
      ctx.fillStyle = SKY;
      ctx.fillRect(-19, -15, 38, 2);
      ctx.fillRect(-21, -17, 2, 3); ctx.fillRect(19, -17, 2, 3);
      if (dizzy && b.mode !== 'sleep') { ctx.fillStyle = '#ff7fb0'; ctx.fillRect(2, -13, 5, 3); }
    }
    if (b.state === 'tongue' && b.tl > 0) {
      const x0 = b.dir > 0 ? 6 : -6 - (14 + b.tl - 6), w = 14 + b.tl - 6;
      ctx.fillStyle = '#ff7fb0'; ctx.fillRect(x0, -MOUTH_Y, w, MOUTH_H);
      ctx.fillStyle = '#d6477f'; ctx.fillRect(x0, -MOUTH_Y + MOUTH_H - 2, w, 2);
      const tipX = b.dir > 0 ? 14 + b.tl : -14 - b.tl;
      ell(ctx, tipX, -MOUTH_Y + 3, 4, 4, '#ff7fb0');
      ctx.fillStyle = '#ffd0e0'; ctx.fillRect(tipX - 1, -MOUTH_Y + 1, 2, 2);
    }
  }

  function drawWaves(b, ctx) {
    for (const w of b.waves) {
      const x = Math.round(w.x - Camera.x), y = Math.round(b.gy - Camera.y), r = Engine.frame % 8 < 4;
      ctx.fillStyle = '#1a0f1f'; ctx.fillRect(x - 8, y - WAVE_H - 1, 16, WAVE_H + 1);
      ctx.fillStyle = '#bfe8ff'; ctx.fillRect(x - 7, y - WAVE_H, 14, WAVE_H);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 5 + w.d * 2, y - WAVE_H, 8, 2);
      ctx.fillStyle = '#5aa8e8'; ctx.fillRect(x - 7, y - (r ? 3 : 2), 14, 2);
      ctx.fillRect(x - 3 + w.d * 3, y - 6, 3, 2);
    }
  }

  function marker(b, ctx) {
    if (b.mode !== 'fight' || b.tx === undefined) return;
    const live = (b.state === 'tele' && b.next !== 'tongue' && b.next !== 'summon') || b.state === 'squat' || b.state === 'jump';
    if (!live) return;
    const x = Math.round(b.tx - Camera.x), y = Math.round(b.gy - Camera.y);
    ell(ctx, x, y - 1, 21, 3, b.t % 10 < 5 ? '#ffd23f' : '#ff7fb0');
    ell(ctx, x, y - 1, 19, 2, '#3a2a1a');
  }

  MINIBOSSES.zabi = {
    name: 'Żabi Król', hp: 4, w: 40, h: 22,

    init(b) {
      b.x = b.hi - b.w - 10; b.y = b.gy - b.h; b.dir = -1; b.last = null; b.tl = 0; b.waves = [];
    },

    begin(b) { b.go('idle'); b.timer = 45; b.waves = []; },

    pause: b => PAUSE[b.phase],

    update(b, game) {
      const ph = b.phase;
      moveWaves(b, game);
      if (b.state === 'idle') {
        b.vx = 0; b.body(game);
        if (--b.timer <= 0 && b.onGround) choose(b, game);
      } else if (b.state === 'tele') {
        b.vx = 0; b.body(game);
        const k = b.next;
        if (k === 'tongue' || k === 'summon') {
          if (b.t < b.tele - 12) face(b, game);
        } else if (b.t < b.tele - 10) b.tx = target(b, b.seq[0], game);
        if (b.t >= b.tele) {
          if (k === 'tongue') { b.tl = 0; b.go('tongue'); Audio_.play('dash'); }
          else if (k === 'summon') { b.go('summon'); spit(b, game); }
          else hop(b);
        }
      } else if (b.state === 'jump') {
        b.vx = b.jvx; b.body(game);
        b.window = apex(b) ? 2 : 0;
        if (b.t > 6 && b.onGround) { b.window = 0; land(b, game); }
      } else if (b.state === 'squat') {
        b.vx = 0; b.body(game);
        if (b.t < 10) b.tx = target(b, b.seq[0], game);
        if (b.t >= 22) hop(b);
      } else if (b.state === 'tongue') {
        b.vx = 0; b.body(game);
        tongue(b, game);
        if (b.t > OUT + HOLD + BACK) { b.tl = 0; b.go('idle'); b.timer = PAUSE[ph]; }
      } else if (b.state === 'summon') {
        b.vx = 0; b.body(game);
        if (b.t >= 40) { b.go('idle'); b.timer = PAUSE[ph]; }
      }
    },

    banana(b, game, boom) {
      if (!apex(b) || b.inv > 0) return false;
      const box = { x: b.x, y: b.y, w: b.w, h: b.h + REACH_DOWN };
      if (!aabb(boom, box)) return false;
      boom.back = true;
      b.waves = [];
      b.hit(game);
      return true;
    },

    hint(b) {
      if (apex(b)) return { text: 'TERAZ! BANAN!', color: '#7fff9a' };
      return { text: b.state === 'jump' ? 'Czekaj na szczyt skoku!' : 'Banan w szczyt skoku!', color: '#7fd6ff' };
    },

    head: b => ({ x: b.cx, y: b.y + b.h - 42 * bodyK(b) }),

    draw(b, ctx) {
      const lying = b.mode === 'dying' || b.mode === 'done';
      let ox = Math.round(b.cx - Camera.x);
      const oy = Math.round(b.y + b.h - Camera.y);
      if (b.mode === 'fight' && b.state === 'tele') ox += b.t % 4 < 2 ? 1 : -1;
      if (b.state === 'hurt') ox += b.t % 4 < 2 ? 2 : -2;
      marker(b, ctx);
      drawWaves(b, ctx);
      ctx.save();
      ctx.translate(ox, oy);
      if (lying) { ctx.translate(0, -30); ctx.scale(1, -1); }
      else { const k = bodyK(b); if (k !== 1) ctx.scale(1, k); }
      frog(b, ctx, lying);
      ctx.restore();
      if (lying) { ctx.save(); ctx.translate(ox + 36, oy + 29); crown(ctx); ctx.restore(); }
      if (b.mode === 'sleep') {
        const o = Math.floor(Engine.frame / 30) % 2;
        drawText(ctx, 'z Z', Math.round(b.cx + 20 - Camera.x), Math.round(b.y - 22 - o - Camera.y), 8, '#fff', 'center');
      }
      if (b.mode === 'dying' && b.mt % 8 < 4) drawText(ctx, '* *', Math.round(b.cx - Camera.x), Math.round(b.y - 14 - Camera.y), 8, '#ffd23f', 'center');
    },
  };
})();
