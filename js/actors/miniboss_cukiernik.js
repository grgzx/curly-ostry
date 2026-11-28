// Cukiernik (poziom tower-1): miotacz ciastek i bitej śmietany, wałek toczony
// po ziemi, deszcz cukierków i tortowe pułapki na kaflach podłogi. Depcze za
// graczem do bliskiego dystansu rzutu. Okno podatności otwiera się, gdy
// poślizgnie się na własnej śmietanie (świeża ląduje tuż za graczem —
// cofnięcie po jej upadku wabia go prosto na plamę) albo gdy odbity od ściany
// wałek podetnie mu nogi. W fazie 3 dorzuca tort-bombę z opóźnionym wybuchem.
// Bita śmietana na podłodze jest zdradliwa tylko dla niego samego — gracz
// chodzi po niej swobodnie.
(() => {
  const WINDOW = [0, 78, 66, 54];        // długość okna podatności w fazie
  const PAUSE = [0, 72, 56, 44];         // kroczenie między atakami
  const TELE = [0, 34, 30, 26];          // zapowiedź ataku (wałek: ok. pół sekundy)
  const SHUFFLE = [0, 1.0, 1.1, 1.2];    // kroczenie za graczem (linia zatrzymania 110 px)
  const CREAM = 420;                     // żywotność plamy śmietany (klatek)
  const PINSPD = [0, 2.0, 2.3, 2.6];     // prędkość wałka w drodze do ściany
  const G = 0.12;                        // grawitacja pocisków cukiernika

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function choose(b) {
    const opts = [['throw', 3], ['pin', 2]];
    if (b.phase >= 2) opts.push(['rain', 2], ['traps', 2]);
    if (b.phase === 3) opts.push(['bomb', 3]);
    const avail = opts.filter(o => o[0] !== b.last);
    const list = avail.length ? avail : opts;
    let r = Engine.rand() * list.reduce((n, o) => n + o[1], 0);
    const pick = list.find(o => (r -= o[1]) < 0) || list[0];
    begin(b, pick[0]);
  }

  function begin(b, name) {
    b.last = name; b.next = name;
    b.tele = TELE[b.phase];
    b.go('tele');
    b.warn(({ throw: 'CIASTKA!', pin: 'WAŁEK!', rain: 'CUKIERKI!', traps: 'TORT!', bomb: 'BOMBA!' })[name], b.tele);
    Audio_.play(name === 'bomb' ? 'laugh' : 'spin');
  }

  function openWindow(b, game) {
    b.window = WINDOW[b.phase];
    b.go('stun');
    Audio_.play('banana');
    game.spawnFx('pop', b.cx, b.y + b.h);
  }

  function slip(b, game, patch) {
    b.cream.splice(b.cream.indexOf(patch), 1);
    b.vx = b.dir * 1.7;
    b.go('slip');
    Audio_.play('spin');
    game.spawnFx('pop', b.cx, b.y);
  }

  function dropPin(b, game) {
    const p = b.nearest(game);
    const dir = p ? (p.cx > b.cx ? 1 : -1) : (b.cx < b.mid ? 1 : -1);
    b.dir = dir;
    b.pin = { x: b.cx - 11, y: b.gy - 10, w: 22, h: 10, vx: dir * PINSPD[b.phase], spin: 0, t: 0, bounced: false, dead: false };
    Audio_.play('dash');
  }

  function throwCookie(b, game, p) {
    const dx = p ? p.cx - b.cx : b.dir * 60;
    b.proj.push({ kind: 'cookie', x: b.cx - 3 + b.dir * 12, y: b.y + 2, vx: clamp(dx / 46, -2.9, 2.9), vy: -3.1 - Engine.rand() * 0.4, w: 7, h: 7, life: 240 });
    Audio_.play('throw');
  }

  function throwCream(b, game, p) {
    const dx = p ? p.cx - b.cx : b.dir * 80;
    // /78 = rzeczywisty czas lotu kłębu (78 klatek): plama spada u stóp gracza,
    // a nie kilkadziesiąt pikseli za nim — świeża śmietana zawsze leży tam, gdzie
    // cukiernik dojdzie w pościgu za cofającym się graczem
    b.proj.push({ kind: 'cream', x: b.cx - 4 + b.dir * 10, y: b.y - 2, vx: clamp(dx / 78, -2.1, 2.1), vy: -4.4, w: 8, h: 8, life: 300 });
    Audio_.play('puff');
  }

  function lobBomb(b, game) {
    const p = b.nearest(game);
    const dx = p ? p.cx - b.cx : b.dir * 90;
    b.bomb = { x: b.cx - 7, y: b.y + 2, vx: clamp(dx / 56, -2.4, 2.4), vy: -4.2, fuse: 0, landed: false, dead: false };
    Audio_.play('throw');
  }

  function planRain(b, game) {
    b.rainMarks = [];
    const n = 3 + b.phase;
    const p = b.nearest(game);
    // znaczniki trzymają od siebie co najmniej 40 px: dwie kolumny cukierków
    // wypadające na sąsiednych kaflach (np. 14 px od siebie) nie do minięcia
    // dla gracza szerokiego na 12 px. Po wyczerpaniu prób bierzemy pozycję
    // najbardziej odosobnioną od już wylosowanych
    const pick = () => {
      let best = null, bestGap = -1;
      for (let i = 0; i < 12; i++) {
        const x = b.lo + 14 + Engine.rand() * (b.hi - b.lo - 28);
        let gap = 1e9;
        for (const mk of b.rainMarks) gap = Math.min(gap, Math.abs(mk.x - x));
        if (gap >= 40) return x;
        if (gap > bestGap) { bestGap = gap; best = x; }
      }
      return best;
    };
    for (let i = 0; i < n; i++) {
      const x = i === 0 && p ? p.cx : pick();
      b.rainMarks.push({ x: clamp(x, b.lo + 12, b.hi - 12), at: 26 + Math.floor(Engine.rand() * 34) });
    }
  }

  function crumbs(b, game, pr, c1, c2) {
    for (let i = 0; i < 5; i++) game.fx.push({ x: pr.x + 3, y: b.gy - 3, vx: (Engine.rand() - 0.5) * 2, vy: -Engine.rand() * 1.8, life: 16, c: i % 2 ? c1 : c2, g: 0.1 });
  }

  function stepProj(b, game) {
    for (const pr of b.proj) {
      pr.life--;
      pr.vy = Math.min(3.4, pr.vy + G);
      pr.x += pr.vx; pr.y += pr.vy;
      if (pr.kind === 'cream' && pr.y >= b.gy - 5) {
        b.cream.push({ x: clamp(pr.x, b.lo + 10, b.hi - 10), life: CREAM });
        if (b.cream.length > 6) b.cream.shift();
        pr.life = 0;
        Audio_.play('puff');
        for (let i = 0; i < 4; i++) game.fx.push({ x: pr.x, y: b.gy - 4, vx: (Engine.rand() - 0.5) * 1.6, vy: -Engine.rand() * 1.4, life: 16, c: '#ffffff', g: 0.1 });
      } else if (pr.kind !== 'cream' && pr.y >= b.gy - pr.h) {
        pr.life = 0;
        if (pr.kind === 'cookie') crumbs(b, game, pr, '#8b5a2b', '#5a3a1a');
        else crumbs(b, game, pr, ['#e0392b', '#3fa34d', '#3b6fe0'][pr.hue], '#ffffff');
      }
      if (pr.x < b.lo - 24 || pr.x > b.hi + 24) pr.life = 0;
      if (pr.life > 0) for (const p of game.players) {
        if (!p.dead && aabb(p, pr) && p.hurt(game, p.cx < pr.x + pr.w / 2 ? -1 : 1)) pr.life = 0;
      }
    }
    b.proj = b.proj.filter(pr => pr.life > 0);
  }

  function bounceFx(b, game, x) {
    Audio_.play('stomp');
    game.shakeT = 6;
    for (let i = 0; i < 6; i++) game.fx.push({ x, y: b.gy - 6, vx: (Engine.rand() - 0.5) * 2.4, vy: -Engine.rand() * 2.2, life: 18, c: '#d9c9a0', g: 0.12 });
  }

  function stepPin(b, game) {
    const pin = b.pin;
    if (!pin || pin.dead) return;
    pin.t++;
    pin.x += pin.vx;
    pin.spin += pin.vx * 0.35;
    if (pin.x <= b.lo) { pin.x = b.lo; pin.vx = Math.abs(pin.vx) * 0.62; pin.bounced = true; bounceFx(b, game, b.lo + 4); }
    if (pin.x + pin.w >= b.hi) { pin.x = b.hi - pin.w; pin.vx = -Math.abs(pin.vx) * 0.62; pin.bounced = true; bounceFx(b, game, b.hi - 4); }
    if (pin.t > 480 || Math.abs(pin.vx) < 0.4) { pin.dead = true; return; }
    for (const p of game.players) {
      if (!p.dead && aabb(p, pin)) p.hurt(game, p.cx < pin.x + pin.w / 2 ? -1 : 1);
    }
    // odbity od ściany wałek wraca i podcina cukiernikowi nogi → okno podatności
    if (pin.bounced && b.state === 'pin' && pin.x + pin.w > b.x + 6 && pin.x < b.x + b.w - 6) {
      pin.dead = true;
      game.shakeT = 8;
      Audio_.play('stomp');
      openWindow(b, game);
    }
  }

  function trapsStep(b, game) {
    const n = b.phase === 3 ? 3 : 2;
    for (let i = 0; i < n; i++) if (b.t === 12 + i * 18) {
      const p = b.nearest(game);
      const tx = p ? p.cx + (Engine.rand() - 0.5) * 80 : b.mid + (Engine.rand() - 0.5) * 120;
      const col = clamp(Math.round(tx / TS), Math.ceil(b.lo / TS), Math.floor(b.hi / TS) - 1);
      if (b.traps.some(tr => tr.col === col)) continue;
      b.traps.push({ col, x: col * TS, t: 0, arm: 68, dead: false });
      Audio_.play('throw');
    }
  }

  function stepTraps(b, game) {
    for (const tr of b.traps) {
      tr.t++;
      if (tr.t >= tr.arm) {
        tr.dead = true;
        Audio_.play('puff');
        game.shakeT = 4;
        for (const p of game.players) {
          if (p.dead) continue;
          if (p.x + p.w > tr.x - 2 && p.x < tr.x + TS + 2 && p.y + p.h > b.gy - 20) p.hurt(game, p.cx < tr.x + TS / 2 ? -1 : 1);
        }
        for (let i = 0; i < 8; i++) game.fx.push({ x: tr.x + 8, y: b.gy - 5, vx: (Engine.rand() - 0.5) * 3, vy: -Engine.rand() * 2.4, life: 24, c: i % 2 ? '#ff7fb0' : '#d9c9a0', g: 0.12 });
      }
    }
    b.traps = b.traps.filter(tr => !tr.dead);
  }

  function stepBomb(b, game) {
    const bo = b.bomb;
    if (!bo || bo.dead) return;
    if (!bo.landed) {
      bo.vy = Math.min(4, bo.vy + G);
      bo.x += bo.vx; bo.y += bo.vy;
      if (bo.x < b.lo + 6) { bo.x = b.lo + 6; bo.vx = Math.abs(bo.vx) * 0.5; }
      if (bo.x + 14 > b.hi - 6) { bo.x = b.hi - 20; bo.vx = -Math.abs(bo.vx) * 0.5; }
      if (bo.y >= b.gy - 12) { bo.y = b.gy - 12; bo.landed = true; Audio_.play('stomp'); }
    } else {
      bo.fuse++;
      if (bo.fuse % 24 === 0) Audio_.play('slotstop');
      if (bo.fuse >= 96) {
        bo.dead = true;
        Audio_.play('boom');
        game.shakeT = 14;
        game.spawnFx('conf', bo.x + 7, b.gy - 10);
        const cx = bo.x + 7;
        for (const p of game.players) {
          if (!p.dead && Math.hypot(p.cx - cx, p.cy - (b.gy - 10)) < 44) p.hurt(game, p.cx < cx ? -1 : 1);
        }
        for (const t of [-26, 26]) b.cream.push({ x: clamp(cx + t, b.lo + 10, b.hi - 10), life: CREAM });
        if (b.cream.length > 6) b.cream.splice(0, b.cream.length - 6);
      }
    }
  }

  function drawProj(b, ctx, pr, px, py) {
    const x = px(pr.x), y = py(pr.y);
    if (pr.kind === 'cookie') {
      ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x, y + 1, 7, 5); ctx.fillRect(x + 1, y, 5, 7);
      ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x + 1, y + 2, 2, 2); ctx.fillRect(x + 4, y + 4, 2, 2); ctx.fillRect(x + 4, y + 1, 1, 1);
    } else if (pr.kind === 'cream') {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y + 2, 8, 5); ctx.fillRect(x + 1, y, 6, 8);
      ctx.fillStyle = '#f6e9a8'; ctx.fillRect(x + 2, y + 5, 4, 2);
    } else {
      ctx.fillStyle = ['#e0392b', '#3fa34d', '#3b6fe0'][pr.hue];
      ctx.fillRect(x, y + 1, 6, 4); ctx.fillRect(x + 1, y, 4, 6);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 1, y + 1, 2, 2);
    }
  }

  function drawPin(b, ctx, px, py) {
    const pin = b.pin, x = px(pin.x), y = py(pin.y);
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(x, y, 4, 10); ctx.fillRect(x + 18, y, 4, 10);
    ctx.fillStyle = '#d9c9a0';
    ctx.fillRect(x + 3, y + 2, 16, 6);
    ctx.fillStyle = '#8b5a2b';
    const off = ((Math.floor(pin.spin) % 6) + 6) % 6;
    for (let i = 0; i < 3; i++) ctx.fillRect(x + 4 + ((off + i * 6) % 18), y + 2, 2, 6);
  }

  function drawBomb(b, ctx, px, py) {
    const bo = b.bomb, x = px(bo.x), y = py(bo.y);
    const hot = bo.landed && bo.fuse > 60 && Math.floor(bo.fuse / 4) % 2;
    ctx.fillStyle = hot ? '#e0392b' : '#5a3a1a';
    ctx.fillRect(x + 1, y + 4, 12, 8);
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(x, y + 6, 14, 4);
    ctx.fillStyle = '#ff7fb0';
    ctx.fillRect(x + 2, y + 4, 3, 2); ctx.fillRect(x + 8, y + 3, 3, 2);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(x + 6, y, 2, 4);
    if (bo.landed && Engine.frame % 2) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 6, y - 2, 2, 2); }
  }

  function drawTrap(b, ctx, tr, px, py) {
    const x = px(tr.x), y = py(b.gy);
    const left = tr.arm - tr.t;
    const blink = left < 20 && Math.floor(tr.t / 3) % 2;
    ctx.fillStyle = blink ? '#e0392b' : '#ff7fb0';
    ctx.fillRect(x + 1, y - 2, 14, 2);
    ctx.fillRect(x + 1, y - 5, 2, 3); ctx.fillRect(x + 13, y - 5, 2, 3);
    const h = Math.max(4, Math.round(7 * (1 + Math.sin(tr.t * 0.25) * 0.15)));
    ctx.fillStyle = '#d9c9a0';
    ctx.fillRect(x + 4, y - 3 - h, 8, h);
    ctx.fillStyle = '#ff7fb0';
    ctx.fillRect(x + 4, y - 3 - h, 8, 2);
    ctx.fillStyle = '#e0392b';
    ctx.fillRect(x + 7, y - 5 - h, 2, 2);
  }

  function drawCream(ctx, c, px, py, gy) {
    const x = px(c.x - 9), y = py(gy);
    ctx.globalAlpha = c.life < 60 ? c.life / 60 : 1;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 2, y - 4, 14, 4); ctx.fillRect(x, y - 3, 18, 3);
    ctx.fillStyle = '#f6e9a8';
    ctx.fillRect(x + 3, y - 2, 12, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 5, y - 6, 4, 3);
    ctx.globalAlpha = 1;
  }

  MINIBOSSES.cukiernik = {
    name: 'Cukiernik', hp: 6, w: 44, h: 24, harmless: ['slip', 'stun'],

    init(b) {
      b.x = b.hi - b.w - 12; b.y = b.gy - b.h; b.dir = -1; b.last = null;
      b.proj = []; b.cream = []; b.traps = []; b.rainMarks = [];
      b.pin = null; b.bomb = null;
    },

    begin(b) { b.go('idle'); b.timer = 40; },

    pause: b => PAUSE[b.phase],

    update(b, game) {
      const ph = b.phase;
      stepProj(b, game);
      stepPin(b, game);
      stepTraps(b, game);
      stepBomb(b, game);
      for (const c of b.cream) c.life--;
      b.cream = b.cream.filter(c => c.life > 0);

      if (b.state === 'idle') {
        const p = b.nearest(game);
        if (p) {
          const dx = p.cx - b.cx;
          b.dir = dx > 0 ? 1 : -1;
          // cukiernik depcze za graczem i zatrzymuje się na dystansie rzutu — do ciała
          // nigdy nie dochodzi (linia zatrzymania jest poza zasięgiem kontaktu), a
          // gracza nie da się zepchnąć w narożnik: kto cofa się pod ścianę, sam się
          // tam zapędza. Śmietana ląduje u stóp gracza, więc cofnięcie po jej
          // upadku wabia cukiernika na własną plamę — poślizg otwiera okno.
          const ad = Math.abs(dx);
          b.vx = ad > 110 ? b.dir * SHUFFLE[ph] : 0;
        } else b.vx = 0;
        b.body(game);
        const patch = b.cream.find(c => b.x + b.w > c.x - 9 && b.x < c.x + 9);
        if (patch && b.onGround) { slip(b, game, patch); return; }
        if (--b.timer <= 0 && b.onGround) choose(b);
      } else if (b.state === 'tele') {
        b.vx = 0; b.body(game);
        if (b.t >= b.tele) {
          if (b.next === 'throw') b.go('throw');
          else if (b.next === 'pin') { dropPin(b, game); b.go('pin'); }
          else if (b.next === 'rain') { planRain(b, game); b.go('rain'); Audio_.play('spin'); }
          else if (b.next === 'traps') b.go('traps');
          else b.go('bomb');
        }
      } else if (b.state === 'throw') {
        b.vx = 0; b.body(game);
        const p = b.nearest(game);
        const times = ph === 1 ? [10, 32] : ph === 2 ? [8, 24, 40] : [8, 20, 32];
        for (const tt of times) if (b.t === tt) throwCookie(b, game, p);
        if (b.t === (ph === 1 ? 48 : 52)) throwCream(b, game, p);
        if (ph === 3 && b.t === 64) throwCream(b, game, p);
        if (b.t >= (ph === 3 ? 74 : 62)) { b.go('idle'); b.timer = PAUSE[ph]; }
      } else if (b.state === 'pin') {
        b.vx = 0; b.body(game);
        if (((!b.pin || b.pin.dead) && b.t > 30) || b.t >= 480) { b.go('idle'); b.timer = PAUSE[ph]; }
      } else if (b.state === 'rain') {
        b.vx = 0; b.body(game);
        for (const mk of b.rainMarks) if (b.t === mk.at) {
          b.proj.push({ kind: 'candy', x: mk.x - 3, y: b.gy - 158, vx: 0, vy: 1.2, w: 6, h: 6, life: 220, hue: Math.floor(Engine.rand() * 3) });
          Audio_.play('throw');
        }
        if (b.t >= 120) { b.go('idle'); b.timer = PAUSE[ph]; }
      } else if (b.state === 'traps') {
        b.vx = 0; b.body(game);
        trapsStep(b, game);
        if (b.t >= 76) { b.go('idle'); b.timer = PAUSE[ph]; }
      } else if (b.state === 'bomb') {
        b.vx = 0; b.body(game);
        if (b.t === 10) lobBomb(b, game);
        if (b.t >= 60) { b.go('idle'); b.timer = PAUSE[ph]; }
      } else if (b.state === 'slip') {
        b.vx *= 0.94;
        b.body(game);
        if (b.t % 6 === 0) game.fx.push({ x: b.cx + (Engine.rand() - 0.5) * 30, y: b.y + 4, vx: (Engine.rand() - 0.5), vy: -0.8, life: 20, c: '#ffd23f', g: 0.04 });
        if (b.t >= 30) openWindow(b, game);
      } else if (b.state === 'stun') {
        b.vx = 0; b.body(game);
        if (b.window <= 0) { b.go('idle'); b.timer = PAUSE[ph]; }
      }
    },

    head: b => ({ x: b.cx + b.dir * 2, y: b.y - 17 }),

    draw(b, ctx) {
      if (b.mode === 'dying') {
        b.proj.length = 0; b.traps.length = 0; b.cream.length = 0;
        b.pin = null; b.bomb = null; b.rainMarks = [];
      }
      const px = v => Math.round(v - Camera.x), py = v => Math.round(v - Camera.y);
      for (const c of b.cream) drawCream(ctx, c, px, py, b.gy);
      for (const tr of b.traps) drawTrap(b, ctx, tr, px, py);
      if (b.state === 'rain') for (const mk of b.rainMarks) {
        if (b.t >= mk.at) continue;
        const x = px(mk.x - 3), y = py(b.gy);
        ctx.fillStyle = Math.floor(Engine.frame / 4) % 2 ? '#ffd23f' : '#ff7fb0';
        ctx.fillRect(x, y - 3, 6, 2);
        ctx.fillRect(x + 1, y - 6, 4, 2);
        ctx.fillRect(x + 2, y - 8, 2, 2);
      }
      if (b.pin && !b.pin.dead) drawPin(b, ctx, px, py);
      if (b.bomb && !b.bomb.dead) drawBomb(b, ctx, px, py);
      for (const pr of b.proj) drawProj(b, ctx, pr, px, py);

      let sx = px(b.x);
      const sy = py(b.y);
      if (b.mode === 'fight' && b.state === 'tele') sx += b.t % 4 < 2 ? 1 : -1;
      if (b.state === 'hurt') sx += b.t % 4 < 2 ? 2 : -2;
      const bob = b.state === 'idle' ? Math.round(Math.sin(Engine.frame * 0.15)) : 0;
      ctx.save();
      const lying = b.mode === 'dying' || b.mode === 'done';
      if (b.state === 'slip') {
        ctx.translate(px(b.cx), py(b.gy));
        ctx.rotate(Math.sin(b.t * 0.5) * 0.5);
        ctx.translate(-px(b.cx), -py(b.gy));
      } else if (b.state === 'stun') {
        ctx.translate(px(b.cx), py(b.gy));
        ctx.rotate(0.12 * b.dir);
        ctx.translate(-px(b.cx), -py(b.gy));
      } else if (lying) {
        ctx.translate(px(b.cx), py(b.gy));
        ctx.rotate(b.dir * Math.min(1, b.mt / 14) * Math.PI / 2);
        ctx.translate(-px(b.cx), -py(b.gy));
      }
      const cx = sx + 22, hy = sy + bob;
      // buty
      ctx.fillStyle = '#5a3a1a';
      ctx.fillRect(sx + 10, hy + 20, 8, 4);
      ctx.fillRect(sx + 26, hy + 20, 8, 4);
      // fartuch
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx + 8, hy + 6, 28, 15);
      ctx.fillStyle = '#f6e9a8';
      ctx.fillRect(sx + 8, hy + 19, 28, 2);
      ctx.fillStyle = '#ff7fb0';
      ctx.fillRect(cx - 1, hy + 10, 2, 2); ctx.fillRect(cx - 1, hy + 14, 2, 2);
      // rękaw z przodu
      const frontX = b.dir > 0 ? sx + 34 : sx + 4;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(frontX, hy + 8, 6, 6);
      ctx.fillStyle = '#f2b27a';
      ctx.fillRect(b.dir > 0 ? frontX + 6 : frontX - 2, hy + 9, 2, 4);
      // głowa
      ctx.fillStyle = '#f2b27a';
      ctx.fillRect(cx - 8, hy - 7, 16, 13);
      ctx.fillStyle = '#ff7fb0';
      ctx.fillRect(cx - 7, hy - 2, 2, 2); ctx.fillRect(cx + 5, hy - 2, 2, 2);
      ctx.fillStyle = '#1a0f1f';
      if (b.state === 'stun') {
        ctx.fillRect(cx - 6, hy - 4, 4, 1); ctx.fillRect(cx + 2, hy - 4, 4, 1);
      } else {
        ctx.fillRect(cx - 5, hy - 5, 2, 3); ctx.fillRect(cx + 3, hy - 5, 2, 3);
      }
      ctx.fillStyle = '#5a3a1a';
      ctx.fillRect(cx - 6, hy + 1, 12, 2);
      ctx.fillRect(b.dir > 0 ? cx + 6 : cx - 8, hy, 2, 4);
      // czapeczka cukiernika
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 9, hy - 13, 18, 7);
      ctx.fillRect(cx - 7, hy - 16, 4, 3);
      ctx.fillRect(cx - 2, hy - 17, 4, 4);
      ctx.fillRect(cx + 3, hy - 16, 4, 3);
      ctx.fillStyle = '#d9c9a0';
      ctx.fillRect(cx - 9, hy - 7, 18, 1);
      ctx.restore();
      if (b.mode === 'sleep') {
        const o = Math.floor(Engine.frame / 30) % 2;
        drawText(ctx, 'z Z', Math.round(b.x + b.w - 8 - Camera.x), Math.round(b.y - 14 - o - Camera.y), 8, '#fff', 'center');
      }
      if (b.mode === 'dying' && b.mt % 8 < 4) drawText(ctx, '* *', Math.round(b.cx - Camera.x), Math.round(b.y - 12 - Camera.y), 8, '#ffd23f', 'center');
    },
  };
})();
