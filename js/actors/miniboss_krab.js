// Krab Gigant (poziom beach-1): chodzi bokiem po arenie, z jednej strony ma pancerz (b.face = strona
// pancerza, krab odwraca się dopiero do ataku). Banan od strony pancerza odbija się, rani tylko
// od tyłu. Szarżuje kleszczami przez pozycję gracza (kto go przeskoczy, jest za jego plecami),
// utknięty (stuck/land) jest nieszkodliwy i można go obejść. Strzela bąbelkami łukiem,
// a w fazie 3 podskakuje i ląduje z falą piasku.
(() => {
  const SPEED = [0, 2.6, 3.0, 3.4];  // szarża kleszczami w fazie
  const STUCK = [0, 96, 84, 72];     // klatki z kleszczami w ścianie (nie może się odwrócić)
  const LAND_T = 60;                 // klatki z kleszczami w piasku po skoku
  const REACH = 110;                 // plecy „świecą”, gdy gracz jest w tym zasięgu rzutu
  const TURN = [0, 55, 48, 42];      // klatki, po których krab w spokoju obraca pancerz do gracza
  const PAUSE = [0, 50, 42, 34];     // odpoczynek bossa po trafieniu
  const TELE = [0, 30, 28, 26];      // zapowiedź ataku
  const IDLE = [0, 72, 62, 54];      // przerwa między atakami
  const G = 0.08;                    // grawitacja bąbelka

  function behind(b, p) { return (p.cx >= b.cx ? 1 : -1) !== b.face; }

  function choose(b, game) {
    const opts = [['pinch', 3], ['spit', 2]];
    if (b.phase === 3) opts.push(['slam', 3]);
    const avail = opts.filter(o => o[0] !== b.last);
    const list = avail.length ? avail : opts;
    let r = Engine.rand() * list.reduce((n, o) => n + o[1], 0);
    const pick = list.find(o => (r -= o[1]) < 0) || list[0];
    begin(b, pick[0], game);
  }

  function begin(b, name, game) {
    b.last = name; b.next = name;
    if (name === 'pinch') {
      // szarża mierzy ok. 50 px za gracza: chybi, gdy gracz ucieknie, a kleszcz wbije się w piasek
      const p = b.nearest(game);
      b.dir = p ? (p.cx >= b.cx ? 1 : -1) : b.dir;
      b.dashTo = Math.max(b.lo, Math.min(b.hi - b.w, (p ? p.cx : b.cx) + b.dir * 50));
    } else { const p = b.nearest(game); if (p) b.dir = p.cx >= b.cx ? 1 : -1; }
    b.face = b.dir;
    b.tele = TELE[b.phase];
    b.go('tele');
    b.warn({ pinch: 'SZCZYPCE!', spit: 'BĄBELKI!', slam: 'PODSKOK!' }[name], b.tele);
    Audio_.play('checkpoint');
  }

  function dust(b, game, n) {
    for (let i = 0; i < n; i++) game.fx.push({
      x: b.cx + (Engine.rand() - 0.5) * b.w, y: b.y + b.h - 2,
      vx: (Engine.rand() - 0.5) * 1.6, vy: -Engine.rand() * 1.6, life: 20, c: '#e8cf9a', g: 0.08,
    });
  }

  function stuck(b, game) {
    b.vx = 0;
    Audio_.play('stomp');
    game.shakeT = 10;
    game.spawnFx('pop', b.cx + b.dir * 30, b.y + 6);
    dust(b, game, 8);
    b.stuckT = STUCK[b.phase];
    b.go('stuck');
    Audio_.play('banana');
  }

  function spitBubbles(b, game) {
    const p = b.nearest(game);
    const sx = b.cx, sy = b.y - 2;
    for (const off of (b.phase >= 2 ? [-34, 0, 34] : [0])) {
      const tx = p ? p.cx + off : sx + b.dir * 80;   // bez wyprzedzenia: bąbel spada tam, gdzie gracz stał
      const dx = tx - sx, dy = (p ? p.cy : b.gy - 12) - sy;
      const T = Math.max(26, Math.min(65, Math.abs(dx) / 1.9));
      b.bubbles.push({ x: sx - 5, y: sy - 5, w: 10, h: 10, vx: Math.max(-3.4, Math.min(3.4, dx / T)), vy: (dy - 0.5 * G * T * T) / T, life: 160 });
    }
    Audio_.play('puff');
  }

  function stepBubbles(b, game) {
    for (const u of b.bubbles) {
      u.vy = Math.min(2, u.vy + G);
      u.x += u.vx; u.y += u.vy;
      if (u.y + u.h >= b.gy || u.x < b.lo - 12 || u.x > b.hi + 2 || --u.life <= 0) {
        u.dead = true;
        game.fx.push({ x: u.x + 5, y: u.y + 8, vx: 0, vy: -0.5, life: 12, c: '#bfe8ff', g: 0 });
        continue;
      }
      for (const m of game.boomerangs) {
        if (m.dead || !aabb(m, u)) continue;
        u.dead = true;
        for (let i = 0; i < 4; i++) game.fx.push({ x: u.x + 5, y: u.y + 5, vx: (i - 1.5) * 0.7, vy: -1, life: 14, c: '#bfe8ff', g: 0.05 });
        break;
      }
      if (u.dead) continue;
      for (const p of game.players) {
        if (p.dead || !aabb(p, u)) continue;
        if (p.hurt(game, Math.sign(u.vx) || 1)) u.dead = true;
      }
    }
    b.bubbles = b.bubbles.filter(u => !u.dead);
  }

  function stepWaves(b, game) {
    for (const w of b.waves) {
      w.x += w.vx; w.life--;
      if (w.x < b.lo - 4 || w.x + w.w > b.hi + 4) w.life = 0;
      for (const p of game.players) if (!p.dead && aabb(p, w)) p.hurt(game, Math.sign(w.vx) || 1);
    }
    b.waves = b.waves.filter(w => w.life > 0);
  }

  function slamLand(b, game) {
    b.vx = 0;
    Audio_.play('stomp');
    game.shakeT = 12;
    game.spawnFx('pop', b.cx, b.y + b.h);
    dust(b, game, 10);
    for (const d of [-1, 1]) b.waves.push({ x: b.cx - 7 + d * 14, y: b.gy - 8, w: 14, h: 8, vx: d * 2.3, life: 200 });
    b.stuckT = LAND_T;
    b.go('land');
    Audio_.play('banana');
  }

  // pazur z górną szczypcą (V wycięte od góry), x to lewy brzeg
  function claw(ctx, x, y) {
    ctx.fillStyle = '#e0532f';
    ctx.fillRect(x, y + 3, 14, 7);
    ctx.fillRect(x, y, 5, 4); ctx.fillRect(x + 9, y, 5, 4);
    ctx.fillRect(x - 1, y + 4, 5, 4); ctx.fillRect(x + 10, y + 4, 5, 4);
    ctx.fillStyle = '#f5825e';
    ctx.fillRect(x, y, 2, 4); ctx.fillRect(x + 12, y, 2, 4);
    ctx.fillStyle = '#9c2f1c';
    ctx.fillRect(x, y + 8, 14, 2);
  }

  // pancerz od frontu: x to lewy brzeg (14 px), y górny (24 px)
  function shield(ctx, x, y) {
    ctx.fillStyle = '#3d4f78';
    ctx.fillRect(x + 2, y, 10, 24); ctx.fillRect(x, y + 3, 14, 18);
    ctx.fillStyle = '#8fa6cc';
    ctx.fillRect(x + 3, y + 1, 8, 22); ctx.fillRect(x + 1, y + 4, 12, 16);
    ctx.fillStyle = '#c9d8f0';
    ctx.fillRect(x + 3, y + 3, 3, 15);
    ctx.fillStyle = '#3d4f78';
    ctx.fillRect(x + 4, y + 5, 2, 2); ctx.fillRect(x + 9, y + 5, 2, 2);
    ctx.fillRect(x + 4, y + 17, 2, 2); ctx.fillRect(x + 9, y + 17, 2, 2);
    ctx.fillRect(x + 6, y + 11, 3, 2);
  }

  // miękki tył: pulsująca jasna plamka (słaby punkt), jaśniejsza gdy plecy są w zasięgu banana
  function weakSpot(b, ctx, x, y) {
    const k = Math.floor(Engine.frame / 8) % 2;
    ctx.fillStyle = '#7a1f12'; ctx.fillRect(x - 1, y - 1, 10, 10);
    ctx.fillStyle = b.window > 0 ? '#7fff9a' : '#ffe27a'; ctx.fillRect(x, y, 8, 8);
    ctx.fillStyle = '#fff'; ctx.fillRect(x + 2, y + 2, 4, 4);
    ctx.fillStyle = b.window > 0 ? '#7fff9a' : '#ffd23f';
    if (k) { ctx.fillRect(x + 3, y - 3, 2, 2); ctx.fillRect(x + 3, y + 9, 2, 2); ctx.fillRect(x - 3, y + 3, 2, 2); ctx.fillRect(x + 9, y + 3, 2, 2); }
  }

  function drawCrab(b, ctx, sx, oy, dead) {
    const st = b.state, t = b.t, f = b.face;
    let lcy = oy + 2, rcy = oy + 2, ldx = 0, rdx = 0;   // pozycje kleszczy wg stanu
    if (st === 'tele') { lcy = rcy = oy - 7 + (t % 4 < 2 ? 1 : 0); ldx = -2; rdx = 2; }
    else if (st === 'dash') {
      if (f > 0) { rcy = oy + 3; rdx = 5; lcy = oy + 5; ldx = -3; }
      else { lcy = oy + 3; ldx = -5; rcy = oy + 5; rdx = 3; }
    } else if (st === 'spit') { lcy = rcy = oy - 3; ldx = 4; rdx = -4; }
    else if (st === 'stuck') {
      if (f > 0) { rcy = oy + 6; rdx = 7; lcy = oy + 3; }
      else { lcy = oy + 6; ldx = -7; rcy = oy + 3; }
    } else if (st === 'land') { lcy = rcy = oy + 7; ldx = -3; rdx = 3; }
    else if (st === 'jump') { lcy = rcy = oy - 4; }
    else { const bo = Math.round(Math.sin(Engine.frame * 0.06 + b.anim) * 1); lcy += bo; rcy -= bo; }

    // odnóża (przy skoku podkulone)
    ctx.fillStyle = '#c4432a';
    const legY = st === 'jump' ? oy + 12 : oy + 14;
    for (let i = 0; i < 3; i++) {
      const dy = st === 'jump' ? 0 : ((Math.floor(b.anim) + i) % 2 ? 0 : 2);
      ctx.fillRect(sx - 2 + i * 8, legY - dy, 2, 4 + dy);
      ctx.fillRect(sx + 46 - i * 8, legY - dy, 2, 4 + dy);
    }

    claw(ctx, sx - 16 + ldx, lcy);
    claw(ctx, sx + 48 + rdx, rcy);

    // pancerz
    const bx = sx - 9, bw = 64, by = oy + 1;
    ctx.fillStyle = '#e0532f';
    ctx.fillRect(bx + 6, by, bw - 12, 4);
    ctx.fillRect(bx + 2, by + 4, bw - 4, 4);
    ctx.fillRect(bx, by + 8, bw, 5);
    ctx.fillStyle = '#f5825e';
    ctx.fillRect(bx + 10, by + 1, 16, 2);
    ctx.fillRect(bx + 6, by + 4, 8, 2);
    ctx.fillStyle = '#9c2f1c';
    ctx.fillRect(bx, by + 12, bw, 2);
    ctx.fillStyle = '#c4432a';
    ctx.fillRect(bx + 22, by + 6, 4, 2); ctx.fillRect(bx + 34, by + 5, 4, 2); ctx.fillRect(bx + 44, by + 8, 4, 2);
    ctx.fillStyle = '#ffe0b3';
    ctx.fillRect(bx + 4, by + 13, bw - 8, 2);
    if (b.phase >= 3) {
      ctx.fillStyle = '#9c2f1c';
      for (const ox of [14, 29, 44]) {
        ctx.beginPath(); ctx.moveTo(bx + ox, by); ctx.lineTo(bx + ox + 3, by - 5); ctx.lineTo(bx + ox + 6, by); ctx.closePath(); ctx.fill();
      }
    }

    if (!dead) {
      shield(ctx, f > 0 ? sx + 34 : sx - 2, oy - 9);
      weakSpot(b, ctx, f > 0 ? sx - 5 : sx + 43, oy + 4);
    }

    // oczy na słupkach (u pokonanego złożone)
    const cx = sx + 23;
    if (dead) {
      ctx.fillStyle = '#c4432a';
      ctx.fillRect(cx - 12, oy + 2, 5, 2); ctx.fillRect(cx + 7, oy + 2, 5, 2);
    } else {
      ctx.fillStyle = '#c4432a';
      ctx.fillRect(cx - 10, oy - 7, 2, 8); ctx.fillRect(cx + 8, oy - 7, 2, 8);
      ctx.fillStyle = '#fff';
      ctx.fillRect(cx - 13, oy - 12, 6, 6); ctx.fillRect(cx + 7, oy - 12, 6, 6);
      if (b.mode === 'sleep') {
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(cx - 12, oy - 10, 4, 2); ctx.fillRect(cx + 8, oy - 10, 4, 2);
      } else {
        ctx.fillStyle = '#1a1a1a';
        const look = f > 0 ? 2 : 0;
        ctx.fillRect(cx - 12 + look, oy - 10, 2, 3); ctx.fillRect(cx + 8 + look, oy - 10, 2, 3);
      }
    }
  }

  MINIBOSSES.krab = {
    name: 'Krab Gigant', hp: 4, w: 46, h: 16, harmless: ['stuck', 'land'],

    init(b) {
      b.x = b.hi - b.w - 56; b.y = b.gy - b.h; b.dir = -1; b.face = -1; b.stuckT = 0; b.turn = 0;
      b.bubbles = []; b.waves = []; b.last = null; b.anim = 0;
    },

    begin(b) { b.go('idle'); b.timer = 40; },

    pause: b => PAUSE[b.phase],

    banana(b, game, boom) {
      if (!aabb(boom, { x: b.x, y: b.y, w: b.w, h: b.h }) || boom.bossReflected) return false;
      boom.back = true; boom.bossReflected = true;
      const right = boom.x + 4 >= b.cx;
      if ((right ? b.face < 0 : b.face > 0) && b.inv <= 0 && b.state !== 'hurt') {
        b.hit(game);
        if (boom.owner) b.face = boom.owner.cx >= b.cx ? 1 : -1;   // po trafieniu odwraca pancerz do gracza
        return true;
      }
      b.reflectT = 12;
      Audio_.play('shield');
      for (let i = 0; i < 6; i++) game.fx.push({ x: boom.x + 4, y: boom.y + 4, vx: (i - 2.5) * 0.6, vy: -1.5 + i % 2, life: 16, c: '#c9d8f0' });
      return true;
    },

    hint(b) {
      if (b.window > 0) return { text: 'TERAZ! Banan w plecy!', color: '#7fff9a' };
      if (b.state === 'stuck' || b.state === 'land') return { text: 'Utknął! Obejdź go z tyłu', color: '#ffd23f' };
      return { text: 'Pancerz! Zajdź go z tyłu', color: '#7fd6ff' };
    },

    update(b, game) {
      const ph = b.phase;
      b.window = game.players.some(p => !p.dead && behind(b, p) && Math.abs(p.cx - b.cx) < REACH) ? 2 : 0;   // wskaźnik (zielony kapelusz): ktoś jest za plecami kraba
      b.anim += Math.abs(b.vx) * 0.2;
      stepBubbles(b, game);
      stepWaves(b, game);
      if (b.state === 'idle') {
        const p = b.nearest(game);
        b.vx = p ? (p.cx < b.cx ? 0.45 : -0.45) : 0;   // cofa się bokiem od gracza
        if (p && (p.cx >= b.cx ? 1 : -1) !== b.face) { if (++b.turn >= TURN[ph]) { b.face = -b.face; b.turn = 0; } } else b.turn = 0;
        b.body(game);
        if (--b.timer <= 0 && b.onGround) choose(b, game);
      } else if (b.state === 'tele') {
        b.vx = 0; b.body(game);
        if (b.t % 4 === 0) dust(b, game, 1);
        if (b.t >= b.tele) {
          if (b.next === 'slam') {
            const p = b.nearest(game);
            b.vy = -6.4;
            b.vx = p ? Math.max(-3.2, Math.min(3.2, (p.cx - b.cx) / 51)) : 0;
            if (b.vx) b.dir = b.face = b.vx > 0 ? 1 : -1;
            b.go('jump'); Audio_.play('dash');
          } else if (b.next === 'spit') {
            b.go('spit');
          } else {
            b.go('dash'); Audio_.play('dash');
          }
        }
      } else if (b.state === 'dash') {
        b.vx = b.dir * SPEED[ph];
        b.body(game);
        if (b.t % 3 === 0) dust(b, game, 1);
        const front = b.dir > 0 ? b.x + b.w : b.x;
        const passed = b.dir > 0 ? front >= b.dashTo : front <= b.dashTo;
        if (b.hitWall || b.x <= b.lo + 0.5 || b.x + b.w >= b.hi - 0.5 || (passed && b.t > 14)) stuck(b, game);
      } else if (b.state === 'spit') {
        b.vx = 0; b.body(game);
        if (b.t === 6) spitBubbles(b, game);
        if (b.t >= 34) { b.go('idle'); b.timer = IDLE[ph]; }
      } else if (b.state === 'stuck') {
        b.vx = 0; b.body(game);
        if (b.t % 14 === 0 && b.t < 42) dust(b, game, 1);
        if (b.t >= b.stuckT) { b.go('idle'); b.timer = IDLE[ph]; }
      } else if (b.state === 'land') {
        b.vx = 0; b.body(game);
        if (b.t >= b.stuckT) { b.go('idle'); b.timer = IDLE[ph]; }
      } else if (b.state === 'jump') {
        b.body(game);
        if (b.t > 6 && b.onGround) slamLand(b, game);
      }
    },

    head: b => ({ x: b.cx, y: b.y + 1 }),

    draw(b, ctx) {
      const dead = b.mode === 'dying' || b.mode === 'done';
      let sx = Math.round(b.x - Camera.x), sy = Math.round(b.y - Camera.y);
      if (b.mode === 'fight' && b.state === 'tele') sx += b.t % 4 < 2 ? 1 : -1;
      if (b.state === 'hurt') sx += b.t % 4 < 2 ? 2 : -2;
      if (b.state === 'stuck') sx += b.dir * (b.t % 8 < 4 ? 1 : 0);
      ctx.save();
      if (dead) {
        ctx.translate(0, Math.round(b.y + b.h - Camera.y));
        ctx.scale(1, -1);
        sy = 0;
      }
      drawCrab(b, ctx, sx, sy, dead);
      ctx.restore();
      if (b.mode === 'sleep') {
        const o = Math.floor(Engine.frame / 30) % 2;
        drawText(ctx, 'z Z', Math.round(b.x + b.w - 8 - Camera.x), Math.round(b.y - 16 - o - Camera.y), 8, '#fff', 'center');
      }
      if (b.mode === 'dying' && b.mt % 8 < 4) drawText(ctx, '* *', sx + 23, Math.round(b.y - 12 - Camera.y), 8, '#ffd23f', 'center');
      if (b.mode === 'fight') {
        for (const w of b.waves) {
          const x = Math.round(w.x - Camera.x), y = Math.round(w.y - Camera.y);
          ctx.fillStyle = '#d9b36c'; ctx.fillRect(x, y + 3, 14, 5);
          ctx.fillStyle = '#f2d9a0'; ctx.fillRect(x + 2, y + 1, 10, 3); ctx.fillRect(x + 4, y, 6, 2);
          ctx.fillStyle = '#b58e4f'; ctx.fillRect(x, y + 7, 14, 1);
        }
        for (const u of b.bubbles) {
          const x = Math.round(u.x + 5 - Camera.x + Math.sin(Engine.frame * 0.15 + u.y * 0.05));
          const y = Math.round(u.y + 5 - Camera.y);
          ctx.fillStyle = 'rgba(190,232,255,0.75)';
          ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y - 3, 2, 2);
        }
      }
    },
  };
})();
