// Kocur Dachowy (poziom city-1): czeka na kominach, rzuca się z góry po łuku i drapie pazurami.
// Pudło = ślizg zawsze w stronę przeciwną do gracza (wykoziłkuje i ucieka), a okno podatności
// otwiera się po zatrzymaniu na ziemi. Kominy stawia poziom
// (js/levels/level_07_starry.js): trzy piony 1x2, środki w kolumnach lo+4, lo+9, lo+14 (TS=16).
// Iluzje: kocur ma dwie przezroczyste fioletowe kopie. Na kominach siedzą razem z nim (od pierwszej
// sekundy walki), a w oknie podatności stają w innych „kieszeniach” między kominami (jedna zawsze
// w kieszeni bliższego gracza). Banan w kopię ją rozwiewa i wraca; rani tylko prawdziwy kot
// (ma cień pod łapami i zielony kapelusz z gwiazdkami). Kopie nie bolą i nie mają hitboxu.
(() => {
  const SPEED = [0, 2.5, 2.9, 3.3];   // poziomo w locie, wg fazy
  const WINDOW = [0, 130, 115, 100];  // klatki okna podatności po pudle (czas na przejście do prawdziwego)
  const PAUSE = [0, 52, 40, 30];      // odpoczynek po oknie / trafieniu
  const TELE = [0, 30, 28, 26];       // zapowiedź ataku
  const SLIDE = 22;                   // ślizg po pudle
  const MAXB = [0, 1, 2, 2];          // odbicia od kominów w jednym ataku

  const perchX = (b, i) => b.lo + (4 + i * 5) * TS + 8;
  const perchTop = b => b.gy - 2 * TS;
  const perched = b => b.y + b.h < b.gy - 4;

  // kieszenie na ziemi: 0 = od ściany do komina 0, 1, 2 = między kominami, 3 = za ostatnim
  const pocketOf = (b, x) => [0, 1, 2].filter(i => x > perchX(b, i)).length;
  const pocketLo = (b, i) => i === 0 ? b.lo : perchX(b, i - 1) + 8;
  const pocketHi = (b, i) => i === 3 ? b.hi : perchX(b, i) - 8;

  function wantMode(b) {
    if ((b.state === 'idle' || b.state === 'tele') && perched(b) && b.onGround) return 'perch';
    if (b.state === 'stun' && b.window > 0) return 'floor';
    return null;
  }
  const live = b => (b.ghostMode === wantMode(b) ? b.ghosts : []);

  function puff(game, x, y) {
    for (let i = 0; i < 8; i++) game.fx.push({ x, y, vx: (Engine.rand() - 0.5) * 3, vy: -Engine.rand() * 2, life: 22, c: i % 2 ? '#c8bfff' : '#7a6ad8', g: 0.05 });
  }

  function syncGhosts(b, game) {
    const want = wantMode(b);
    if (want !== b.ghostMode) {
      for (const g of b.ghosts) puff(game, g.x + b.w / 2, g.y + b.h / 2);
      b.ghosts = []; b.ghostMode = want;
      if (want === 'perch') {
        const mine = [0, 1, 2].reduce((n, i) => Math.abs(perchX(b, i) - b.cx) < Math.abs(perchX(b, n) - b.cx) ? i : n, 0);
        for (let i = 0; i < 3; i++) if (i !== mine) b.ghosts.push({ x: perchX(b, i) - b.w / 2, y: perchTop(b) - b.h, a: 0, pose: 'idle' });
      } else if (want === 'floor') {
        const p = b.nearest(game);
        const real = pocketOf(b, b.cx), near = p ? pocketOf(b, p.cx) : real;
        const order = [0, 1, 2, 3].filter(i => i !== real).sort((a, c) => Math.abs(a - near) - Math.abs(c - near) || a - c);
        for (const i of order.slice(0, 2)) {
          const g = { x: (pocketLo(b, i) + pocketHi(b, i)) / 2 - b.w / 2, y: b.gy - b.h, a: 0.4, pose: 'stun' };
          b.ghosts.push(g);
          puff(game, g.x + b.w / 2, g.y + b.h / 2);
        }
        Audio_.play('shield');
      }
    }
    for (const g of b.ghosts) g.a = Math.min(1, g.a + 0.07);
  }

  function planJump(b, p) {
    // łuk z aktualnej wysokości w stronę gracza (z przewidywaniem ruchu)
    const dy = b.gy - (b.y + b.h);
    const vy0 = perched(b) ? -3.4 : -4.4;
    const air = (Math.sqrt(vy0 * vy0 + 0.5 * dy) - vy0) / 0.25;
    b.vy = vy0;
    const tx = p ? p.cx : b.cx + b.dir * 70;
    b.vx = Math.max(-SPEED[b.phase], Math.min(SPEED[b.phase], (tx - b.cx) / air));
    if (b.vx) b.dir = b.vx > 0 ? 1 : -1;
  }

  function touchCheck(b, game) {
    // kontakt nurkowania = surowe ciało (mniejsze niż rysunek); objcicie = proud bez okna
    for (const p of game.players) {
      if (p.dead || p.invuln > 0) continue;
      if (aabb({ x: b.x, y: b.y, w: b.w, h: b.h }, p)) b.contact = true;
    }
  }

  function land(b, game) {
    b.vx = 0;
    Audio_.play('stomp');
    game.shakeT = 8;
    game.spawnFx('pop', b.cx, b.y + b.h);
    if (b.contact) { b.go('proud'); b.window = 0; return; }
    b.go('slide');
    // ślizg w stronę przeciwną do gracza: pudło zwiększa dystans zamiast gonić w róg
    const p = b.nearest(game);
    b.slideDir = p ? (p.cx < b.cx ? 1 : -1) : (b.cx < b.mid ? 1 : -1);
    b.dir = b.slideDir;
    b.vx = b.slideDir * (1.4 + b.phase * 0.25);
    Audio_.play('banana');
  }

  function hopToPerch(b, p) {
    // z podłogi: najbliższy komin; z kominu: jeden przeskok w stronę gracza.
    // W poziomie przy ścianie komina vx jest wznowiony w locie (wspinka po krawędzi).
    let target = 0;
    for (let i = 1; i < 3; i++) if (Math.abs(perchX(b, i) - b.cx) < Math.abs(perchX(b, target) - b.cx)) target = i;
    if (perched(b)) {
      const want = p ? (p.cx < b.cx ? 0 : 2) : 1;
      target = Math.max(target - 1, Math.min(target + 1, want));
      b.vy = -4.6;
    } else {
      b.vy = -5.2;
    }
    const dx = perchX(b, target) - b.cx;
    const air = perched(b) ? 36 : 23;
    b.vx = Math.max(-2.6, Math.min(2.6, dx / air));
    b.hopVx = b.vx;
    b.dir = b.vx ? (b.vx > 0 ? 1 : -1) : b.dir;
    b.last = 'hop';
    b.go('hop');
    Audio_.play('jump');
  }

  function begin(b, name) {
    b.last = name; b.next = name;
    b.bounces = 0; b.contact = false;
    b.tele = TELE[b.phase];
    b.go('tele');
    b.warn({ pounce: 'SKOK!', scratch: 'PAZURY!', wall: 'OD ŚCIANY!', summon: 'MIAU!' }[name], b.tele);
    Audio_.play('checkpoint');
  }

  function choose(b, game, p) {
    const near = p && Math.abs(p.cx - b.cx) < 58 && Math.abs(p.cy - (b.y + b.h / 2)) < 30;
    if (b.phase === 3 && b.helpers(game) === 0 && (b.summonCd || 0) <= 0) return begin(b, 'summon');
    if (!perched(b)) {
      // po drapanie nie drapie z miejsca dwa razy — wraca na kominy (nie zapętla gracza w rogu)
      if (near && b.last !== 'scratch') return begin(b, 'scratch');
      return hopToPerch(b, p);
    }
    const wantPerch = p ? (p.cx < b.cx ? 0 : 2) : 1;
    const onPerch = Math.abs(b.cx - perchX(b, wantPerch)) < 70;
    const opts = [];
    if (!onPerch) opts.push(['hop', 5]);
    opts.push(['pounce', 4]);
    if (b.phase >= 2 && Math.abs(b.cx - perchX(b, wantPerch)) < 40) opts.push(['wall', 3]);
    const avail = opts.filter(o => o[0] !== b.last);
    const list = avail.length ? avail : opts;
    let r = Engine.rand() * list.reduce((n, o) => n + o[1], 0);
    const pick = list.find(o => (r -= o[1]) < 0) || list[0];
    if (pick[0] === 'hop') return hopToPerch(b, p);
    begin(b, pick[0]);
  }

  function launch(b, game, p) {
    if (b.next === 'pounce') {
      planJump(b, p);
      b.go('pounce');
      Audio_.play('dash');
    } else if (b.next === 'scratch') {
      b.go('swipe');
    } else if (b.next === 'wall') {
      b.dir = (p && p.cx < b.mid) || (!p && b.cx < b.mid) ? -1 : 1; // ściana po stronie gracza
      b.vy = -6.2;
      b.vx = b.dir * 2.7;
      b.go('wall');
      Audio_.play('dash');
    } else if (b.next === 'summon') {
      b.go('summon');
    }
  }

  // w locie po kominie: pazury łapią krawędź (pewne lądowanie na 1-kaflowym pionie)
  function rimCatch(b) {
    if (b.vy <= 0) return;
    const feet = b.y + b.h;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(b.cx - perchX(b, i)) > 26) continue;
      const top = perchTop(b);
      if (feet >= top - 10 && feet <= top + 8) {
        b.y = top - b.h; b.vy = 0; b.vx = 0;
        return;
      }
    }
  }

  function clawBox(b) {
    // pazur w obrysie rysunku (wnętrze wydłużonych łap), mniejszy niż sylwetka
    return { x: b.dir > 0 ? b.x + b.w - 6 : b.x - 18, y: b.y + 2, w: 24, h: 8 };
  }

  function swipe(b, game) {
    const box = clawBox(b);
    for (const p of game.players) {
      if (p.dead || p.invuln > 0) continue;
      if (aabb(box, p)) p.hurt(game, b.dir);
    }
  }

  function spawnHelpers(b, game) {
    const p = b.nearest(game);
    const px = p ? p.cx : b.mid;
    for (const off of [-56, 56]) {
      if (b.helpers(game) >= 2) break;
      let x = Math.max(b.lo + 4, Math.min(b.hi - 18, px + off - 7));
      for (let k = 0; k < 6 && game.level.solid(Math.floor(x / TS), Math.floor(b.gy / TS) - 1); k++) x += TS;
      const e = new Enemy('jrt', x, b.gy - TS);
      e.helper = true; e.dir = px > x ? 1 : -1;
      game.enemies.push(e);
      game.spawnFx('pop', e.x + 7, e.y);
    }
    Audio_.play('laugh');
  }

  MINIBOSSES.kocur = {
    name: 'Kocur Dachowy', hp: 5, w: 40, h: 18, harmless: ['stun', 'slide'],

    init(b) {
      b.x = perchX(b, 1) - b.w / 2; b.y = perchTop(b) - b.h; b.dir = -1;
      b.ghosts = []; b.ghostMode = null;
    },

    begin(b) { b.go('idle'); b.timer = 40; b.summonCd = 0; b.bounces = 0; b.contact = false; b.slideDir = 1; b.ghosts = []; b.ghostMode = null; },

    banana(b, game, boom) {
      for (const g of live(b)) {
        if (!aabb(boom, { x: g.x, y: g.y, w: b.w, h: b.h })) continue;
        b.ghosts.splice(b.ghosts.indexOf(g), 1);
        puff(game, g.x + b.w / 2, g.y + b.h / 2);
        game.spawnFx('pop', g.x + b.w / 2, g.y + b.h / 2);
        Audio_.play('puff');
        boom.back = true; boom.bossReflected = true;
        return true;
      }
      return false;
    },

    hint(b) {
      if (b.window > 0) return { text: 'Banan w PRAWDZIWEGO kota!', color: '#7fff9a' };
      return { text: 'Kocur ma kopie! Unikaj ataków', color: '#7fd6ff' };
    },

    pause: b => PAUSE[b.phase],

    update(b, game) {
      const ph = b.phase;
      const p = b.nearest(game);
      if (b.summonCd > 0) b.summonCd--;
      syncGhosts(b, game);
      if (b.state === 'idle') {
        b.vx = 0; b.body(game);
        if (p) b.dir = p.cx > b.cx ? 1 : -1;
        if (--b.timer <= 0 && b.onGround) choose(b, game, p);
      } else if (b.state === 'tele') {
        b.vx = 0; b.body(game);
        if (b.t >= b.tele) launch(b, game, p);
      } else if (b.state === 'hop') {
        if (b.vy < 0 && b.hopVx !== undefined) b.vx = b.hopVx; // wdrapywanie się po blokadzie
        b.body(game);
        rimCatch(b);
        if (b.t > 6 && b.onGround) { b.go('idle'); b.timer = 14; }
      } else if (b.state === 'pounce') {
        b.body(game);
        touchCheck(b, game);
        if (b.t > 6 && b.onGround) {
          if (perched(b) && b.bounces < MAXB[ph]) {
            // odbicie od komina: nowy łuk w stronę gracza
            b.bounces++;
            planJump(b, p);
            b.go('pounce');
            b.warn('HOP!', 10);
            Audio_.play('jump');
          } else land(b, game);
        }
      } else if (b.state === 'wall') {
        b.body(game);
        touchCheck(b, game);
        if (b.hitWall || b.x <= b.lo + 0.5 || b.x + b.w >= b.hi - 0.5) { b.vx = 0; b.go('cling'); Audio_.play('dash'); }
        else if (b.t > 80) land(b, game);
      } else if (b.state === 'cling') {
        b.vx = 0; b.vy = -GRAV; b.body(game);
        if (b.t === 8) b.warn('JUŻ!', 14);
        if (b.t >= 16) {
          // nurkowanie znad ściany w miejsce gracza
          const dy = b.gy - (b.y + b.h);
          const tt = Math.max(10, (Math.sqrt(1.9 * 1.9 + 0.5 * dy) - 1.9) / 0.25);
          const tx = p ? p.cx : b.mid;
          b.vy = 1.9;
          b.vx = Math.max(-(SPEED[ph] + 0.4), Math.min(SPEED[ph] + 0.4, (tx - b.cx) / tt));
          if (b.vx) b.dir = b.vx > 0 ? 1 : -1;
          b.go('pounce');
          Audio_.play('dash');
        }
      } else if (b.state === 'slide') {
        // ślizg po dachu: bez hamowania, aż spadnie z krawędzi; okno dopiero przy ogłuszeniu na ziemi
        if (perched(b)) b.vx = b.slideDir * (1.4 + ph * 0.25);
        else b.vx *= 0.88;
        b.body(game);
        if (b.t % 3 === 0) game.fx.push({ x: b.cx - b.dir * 14, y: b.y + b.h - 2, vx: -b.dir * (0.6 + Engine.rand()), vy: -Engine.rand() * 1.2, life: 16, c: '#8a92b0', g: 0.07 });
        if (b.t >= SLIDE && b.onGround && !perched(b)) { b.window = WINDOW[ph]; b.go('stun'); }
      } else if (b.state === 'stun') {
        b.vx = 0; b.body(game);
        if (b.window <= 0) { b.go('idle'); b.timer = PAUSE[ph]; }
      } else if (b.state === 'proud') {
        b.vx = 0; b.body(game);
        if (p) b.dir = p.cx > b.cx ? 1 : -1;
        if (b.t >= 30) { b.go('idle'); b.timer = PAUSE[ph]; }
      } else if (b.state === 'swipe') {
        b.vx = 0; b.body(game);
        if (b.t % 12 === 0) swipe(b, game);
        if (b.t === 0 || b.t === 24) Audio_.play('spin');
        if (b.t >= 40) { b.go('idle'); b.timer = PAUSE[ph]; }
      } else if (b.state === 'summon') {
        b.vx = 0; b.body(game);
        if (b.t === 30) spawnHelpers(b, game);
        if (b.t >= 56) { b.go('idle'); b.timer = PAUSE[ph]; b.summonCd = 420; }
      }
    },

    head: b => ({ x: b.cx + b.dir * 14, y: b.y - 4 }),

    draw(b, ctx) {
      const px = Math.round(b.x - Camera.x), py = Math.round(b.y - Camera.y);
      for (const g of live(b)) drawGhost(b, ctx, g);
      if (b.mode === 'fight' && b.state !== 'hurt') {
        // cień pod łapami zdradza prawdziwego kota (kopie go nie mają)
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(px + 4, py + b.h, b.w - 8, 2);
        ctx.fillRect(px + 8, py + b.h + 2, b.w - 16, 1);
      }
      drawCat(b, ctx, px, py);
      if (b.mode === 'sleep') {
        const o = Math.floor(Engine.frame / 30) % 2;
        drawText(ctx, 'z Z', Math.round(px + b.w / 2 + 10), Math.round(py - 16 - o), 8, '#fff', 'center');
      }
      if (b.mode === 'dying' && b.mt % 8 < 4) drawText(ctx, '* *', Math.round(px + b.w / 2), Math.round(py - 12), 8, '#ffd23f', 'center');
    },
  };

  // przezroczysta fioletowa kopia: rysunek kota do bufora, tint, potem półprzezroczyście na ekran
  let buf = null;
  function drawGhost(b, ctx, g) {
    if (!buf) { buf = document.createElement('canvas'); buf.width = 90; buf.height = 56; }
    const c = buf.getContext('2d');
    c.clearRect(0, 0, buf.width, buf.height);
    c.imageSmoothingEnabled = false;
    const keep = { state: b.state, t: b.t, mode: b.mode, timer: b.timer, window: b.window };
    b.state = g.pose; b.mode = 'fight'; b.timer = 0; b.t = Engine.frame % 40;
    drawCat(b, c, 25, 20);
    Object.assign(b, keep);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(150,120,255,0.5)';
    c.fillRect(0, 0, buf.width, buf.height);
    c.globalCompositeOperation = 'source-over';
    const flick = 0.5 + 0.12 * Math.sin(Engine.frame / 5 + g.x);
    ctx.save();
    ctx.globalAlpha = g.a * flick;
    ctx.drawImage(buf, Math.round(g.x - Camera.x) - 25, Math.round(g.y - Camera.y) - 20);
    ctx.restore();
  }

  function drawCat(b, ctx, px, py) {
    const FUR = '#3a4058', FUR2 = '#4a5a82', BELLY = '#c8cede', OUT = '#161a2c';
    const EYE = '#ffd23f', PINK = '#ff7fb0';
    const lying = b.mode === 'dying' || b.mode === 'done';
    const arch = b.state === 'tele' || b.state === 'summon';
    const stretch = b.state === 'pounce' || b.state === 'wall' || b.state === 'cling';
    const blink = b.state === 'idle' && b.timer > 24 && Engine.frame % 140 < 8;
    const cx = px + b.w / 2;

    const rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

    ctx.save();
    if (lying) {
      ctx.translate(0, py + b.h);
      ctx.scale(1, -1);
    }
    if (b.state === 'tele' && b.t % 4 < 2) ctx.translate(1, 0);
    if (b.state === 'stun' && b.t % 8 < 4) ctx.translate(1, 0);

    // ogon: zwisa z komina w spokoju, wyprostowany w locie
    const tailUp = stretch || arch;
    const sw = Math.sin(Engine.frame / 14) * 3;
    if (!tailUp) {
      rect(cx + b.dir * 20 + sw * 0.4, py - 2, 4, 14, FUR);
      rect(cx + b.dir * 20 + sw * 0.4 - b.dir * 2, py + 10, 5, 4, FUR2);
      rect(cx + b.dir * 21 + sw * 0.4, py + 12, 3, 3, PINK);
    } else {
      rect(cx + b.dir * 20, py - 6 + sw, 4, 12, FUR);
      rect(cx + b.dir * 22, py - 12 + sw, 4, 8, FUR2);
    }

    // ciało
    if (stretch) {
      rect(px + 2, py + 2, b.w - 4, 14, FUR);
      rect(px + 2, py + 6, b.w - 4, 8, FUR2);
      rect(px + 6, py + 8, 18, 8, BELLY);
      // łapy wyciągnięte do przodu, pazury
      rect(px + (b.dir > 0 ? b.w - 4 : -6), py + 4, 10, 4, FUR2);
      for (let i = 0; i < 3; i++) rect(px + (b.dir > 0 ? b.w + 5 : -9), py + 3 + i * 2, 3, 1, '#fff');
    } else if (arch) {
      rect(px + 4, py - 2, b.w - 8, 6, FUR);
      rect(px + 3, py + 2, b.w - 6, 14, FUR);
      rect(px + 8, py + 8, 20, 8, BELLY);
      for (let i = 0; i < 4; i++) rect(px + 6 + i * 8, py - 5, 2, 4, FUR2);
    } else if (b.state === 'slide') {
      rect(px + 2, py + 6, b.w - 4, 11, FUR);
      rect(px + 4, py + 10, b.w - 8, 6, FUR2);
      rect(px - 2, py + 12, 8, 5, FUR);
      rect(px + b.w - 6, py + 12, 8, 5, FUR);
    } else {
      rect(px + 4, py + 2, b.w - 8, 15, FUR);
      rect(px + 6, py + 9, b.w - 16, 8, BELLY);
      rect(px + 4, py + 13, b.w - 8, 4, FUR2);
      // przednie łapy
      if (b.state === 'proud') {
        rect(px + (b.dir > 0 ? b.w - 16 : 8), py + 2, 5, 8, FUR2);
      } else {
        rect(px + (b.dir > 0 ? b.w - 12 : 6), py + 12, 5, 5, FUR2);
        rect(px + (b.dir > 0 ? b.w - 15 : 10), py + 12, 5, 5, FUR2);
      }
    }

    // głowa
    const hx = cx + b.dir * 12 - 8, hy = stretch ? py - 2 : (arch ? py - 9 : py - 8);
    rect(hx, hy, 16, 12, FUR);
    rect(hx + 3, hy + 6, 10, 5, BELLY);
    // uszy (położone przy syku)
    if (arch) {
      rect(hx + 1, hy - 1, 4, 4, FUR);
      rect(hx + 11, hy - 1, 4, 4, FUR);
    } else {
      rect(hx + 1, hy - 5, 4, 6, FUR);
      rect(hx + 11, hy - 5, 4, 6, FUR);
      rect(hx + 2, hy - 3, 2, 3, PINK);
      rect(hx + 12, hy - 3, 2, 3, PINK);
    }
    // pyszczok
    rect(hx + 5, hy + 8, 6, 4, BELLY);
    rect(hx + 7, hy + 8, 2, 2, PINK);
    // oczy
    if (b.state === 'stun') {
      rect(hx + 3, hy + 4, 4, 1, OUT); rect(hx + 9, hy + 4, 4, 1, OUT);
    } else if (blink || b.state === 'proud') {
      rect(hx + 3, hy + 5, 3, 1, OUT); rect(hx + 10, hy + 5, 3, 1, OUT);
    } else {
      rect(hx + 3, hy + 3, 3, 4, EYE);
      rect(hx + 10, hy + 3, 3, 4, EYE);
      rect(hx + 3 + (b.dir > 0 ? 1 : 0), hy + 3, 1, 4, OUT);
      rect(hx + 10 + (b.dir > 0 ? 1 : 0), hy + 3, 1, 4, OUT);
    }
    // otwarty pysk przy syku i miauczeniu, wąsy
    if (arch) {
      rect(hx + 6, hy + 10, 4, 3, OUT);
      rect(hx + 6, hy + 10, 1, 2, '#fff'); rect(hx + 9, hy + 10, 1, 2, '#fff');
    }
    for (let i = 0; i < 2; i++) {
      rect(hx + (b.dir > 0 ? 14 : -3), hy + 7 + i * 3, 4, 1, '#aab2c0');
    }

    // pazury przy drapaniu
    if (b.state === 'swipe') {
      const k = Math.floor(b.t / 12) % 2;
      const bx = b.dir > 0 ? px + b.w + 2 : px - 20;
      for (let i = 0; i < 3; i++) {
        rect(bx + i * 6, py + 2 + k * 4, 4, 1, '#fff');
        rect(bx + i * 6 + 1, py + 5 + k * 4, 4, 1, PINK);
      }
    }
    ctx.restore();
  }
})();
