const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');

async function arena(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(17);
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-3'), two);
    Game.paused = true;
    window.enterPapuga = () => {
      const b = Game.miniboss;
      Camera.x = b.lo - 100; Camera.y = b.gy - 176;
      Game.players.forEach((p, i) => { p.x = b.lo + 30 + i * 14; p.y = b.gy - p.h; p.vx = p.vy = 0; });
      Game.paused = false; Engine.step(51);
    };
    window.fly = () => {
      const b = Game.miniboss;
      b.go('pass'); b.window = 2; b.inv = 0; b.x = b.mid - b.w / 2; b.y = b.gy - 46; b.vx = b.vy = 0;
    };
    window.shootPapuga = (player = 0) => {
      const b = Game.miniboss;
      Game.boomerangs = [Object.assign(new Boomerang(Game.players[player]), { x: b.x + 12, y: b.y + 6 })];
      b.interact(Game);
    };
  }, two);
  return g;
}

test('Papuga: wejście zamyka bramę i blokuje świeczkę', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    const b = Game.miniboss, L = Game.level;
    const before = { mode: b.mode, gate: L.get(b.gateCol, 5), hp: b.hp };
    enterPapuga();
    const p = Game.players[0], c = L.things.find(t => t.type === 'candle');
    p.invuln = 9999; p.x = c.x; p.y = c.y - 4; Engine.step(3);
    Camera.x = b.ax; Camera.y = b.gy - 176; Game.paused = true;
    return { before, gate: L.get(b.gateCol, 5), locked: L.candleLocked, state: Game.state, taken: c.taken };
  });
  assert.deepEqual(r.before, { mode: 'sleep', gate: '.', hp: 3 });
  assert.equal(r.gate, 'B');
  assert.equal(r.locked, true);
  assert.equal(r.state, 'play');
  assert.equal(r.taken, false);
  await g.shot('papuga-1-arena-kopula');
  assert.deepEqual(g.errors, []);
});

test('Papuga: banan z ziemi i w inne stany odbija się, w przelocie rani (jedno trafienie na banan)', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    enterPapuga(); Game.paused = true;
    const b = Game.miniboss;
    const out = {};
    for (const st of ['idle', 'rain', 'dive', 'rest', 'climb', 'flyTele']) {
      b.go(st); b.inv = 0; shootPapuga();
      out[st] = { hp: b.hp, back: Game.boomerangs[0].back, refl: Game.boomerangs[0].bossReflected };
    }
    // pass, ale banan leci po ziemi pod brzuchem
    fly();
    Game.boomerangs = [Object.assign(new Boomerang(Game.players[0]), { x: b.x + 12, y: b.gy - 14 })];
    b.interact(Game);
    out.ground = { hp: b.hp, state: b.state };
    fly(); shootPapuga();
    out.air = { hp: b.hp, back: Game.boomerangs[0].back, state: b.state, hurt: b.hurtT };
    b.interact(Game);
    out.again = b.hp;
    return out;
  });
  for (const st of ['idle', 'rain', 'dive', 'rest', 'climb', 'flyTele']) {
    assert.equal(r[st].hp, 3, st); assert.ok(r[st].back && r[st].refl, st);
  }
  assert.equal(r.ground.hp, 3);
  assert.equal(r.ground.state, 'pass');
  assert.equal(r.air.hp, 2);
  assert.ok(r.air.back);
  assert.equal(r.air.state, 'hurt');
  assert.equal(r.again, 2);
  assert.deepEqual(g.errors, []);
});

test('Papuga: trzy trafienia w przelocie, serce po drugim, pokonanie', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    enterPapuga(); Game.paused = true;
    const b = Game.miniboss, hp = [], phases = [];
    for (let i = 0; i < 3; i++) { fly(); shootPapuga(); hp.push(b.hp); phases.push(b.phase); }
    return { hp, phases, mode: b.mode, hearts: Game.level.things.filter(t => t.miniDrop && t.type === 'heart').length };
  });
  assert.deepEqual(r.hp, [2, 1, 0]);
  assert.deepEqual(r.phases, [2, 3, 3]);
  assert.equal(r.mode, 'dying');
  assert.equal(r.hearts, 1);
  assert.deepEqual(g.errors, []);
});

test('Papuga: kolejność ataków z zapowiedziami, pióra zostawiają kupki, po nurkowaniu przelot', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    enterPapuga();
    const b = Game.miniboss, p = Game.players[0]; p.invuln = 99999;
    let rain = 0, tele = 0, flyTele = 0, shadow = null, fixed = true, piles = 0, order = [], prev = '', passAt = 0;
    for (let i = 0; i < 1200; i++) {
      if (b.state === 'rainTele') rain++;
      if (b.state === 'tele') { tele++; if (shadow === null) shadow = b.targetX; else fixed = fixed && b.targetX === shadow; }
      if (b.state === 'flyTele') flyTele++;
      piles = Math.max(piles, b.piles.length);
      if (b.state !== prev) order.push(b.state);
      prev = b.state;
      if (b.state === 'pass') { passAt = b.y; break; }
      Engine.step(1);
    }
    Camera.x = b.ax; Camera.y = b.gy - 176; Game.paused = true;
    return { rain, tele, flyTele, fixed, piles, order, low: b.gy - passAt, hitbox: [b.w, b.h], hint: b.def.hint(b).text, hp: p.hp };
  });
  assert.equal(r.rain, 36);
  assert.equal(r.tele, 36);
  assert.equal(r.flyTele, 40);
  assert.ok(r.fixed);
  assert.ok(r.piles >= 3, 'pióra zostają na ziemi');
  assert.deepEqual(r.order.filter(s => ['rainTele', 'tele', 'dive', 'rest', 'climb', 'flyTele', 'pass'].includes(s)), ['rainTele', 'tele', 'dive', 'rest', 'climb', 'flyTele', 'pass']);
  assert.ok(r.low > 30 && r.low < 60, 'przelot nisko, w zasięgu skoku: ' + r.low);
  assert.deepEqual(r.hitbox, [40, 18]);
  assert.match(r.hint, /banana/);
  await g.shot('papuga-2-przelot');
  assert.deepEqual(g.errors, []);
});

test('Papuga: kupka z pióra ma chwilę zwłoki, potem rani; skok ją omija', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    enterPapuga(); Game.paused = true;
    const b = Game.miniboss, p = Game.players[0];
    b.go('idle'); b.timer = 9999;
    b.feathers = [{ x: b.mid, y: b.gy - 14, w: 6, h: 12 }];
    b.def.update(b, Game);
    const pile = b.piles[0];
    p.x = pile.x; p.y = b.gy - p.h; p.invuln = 0; p.hp = 3; p.vy = 0;
    const fresh = { n: b.piles.length, armed: pile.t > 40 };
    b.def.update(b, Game);
    const early = p.hp;
    for (let i = 0; i < 45; i++) b.def.update(b, Game);
    const late = p.hp;
    p.hp = 3; p.invuln = 0; p.y = b.gy - p.h - 24;
    b.def.update(b, Game);
    return { fresh, early, late, jump: p.hp, life: pile.life };
  });
  assert.deepEqual(r.fresh, { n: 1, armed: false });
  assert.equal(r.early, 3);
  assert.equal(r.late, 2);
  assert.equal(r.jump, 3);
  assert.ok(r.life > 0);
  assert.deepEqual(g.errors, []);
});

test('Papuga: faza 3 robi dwa przeloty z przeciwnych stron i szersze deszcze piór', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    enterPapuga();
    const b = Game.miniboss, p = Game.players[0]; p.invuln = 99999;
    b.hits = 2; b.hp = 1; b.timer = 1;
    let prev = '', cols = 0; const dirs = [];
    for (let i = 0; i < 1600; i++) {
      Engine.step(1);
      if (b.state === 'rainTele') cols = Math.max(cols, b.columns.length);
      if (b.state === 'pass' && prev !== 'pass') dirs.push(b.dir);
      prev = b.state;
      if (dirs.length === 2) break;
    }
    Game.paused = true;
    return { cols, dirs };
  });
  assert.equal(r.cols, 5);
  assert.deepEqual(r.dirs.map(d => d * -r.dirs[0]), [-1, 1]);
  assert.deepEqual(g.errors, []);
});

test('Papuga: wskok nie zabija, kontakt w przelocie nie boli; pióro to kawałek tortu', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    enterPapuga(); Game.paused = true;
    const b = Game.miniboss, p = Game.players[0];
    b.go('idle'); b.timer = 9999; b.x = b.mid - 20; b.y = b.gy - b.h;
    p.hp = 3; p.invuln = 0; p.x = b.x + 10; p.y = b.y - 14; p.prevFeet = b.y - 2; p.vy = 2;
    b.interact(Game);
    const stomp = { hp: p.hp, vy: p.vy, boss: b.hp };
    fly(); p.hp = 3; p.invuln = 0; p.x = b.x + 10; p.y = b.y; p.vy = 0; p.prevFeet = undefined;
    b.interact(Game);
    const pass = p.hp;
    b.go('rain'); b.feathers = [{ x: p.x, y: p.y, w: 6, h: 12 }]; p.invuln = 0;
    b.def.update(b, Game);
    return { stomp, pass, hp: p.hp };
  });
  assert.equal(r.stomp.hp, 2);
  assert.equal(r.stomp.boss, 3);
  assert.ok(r.stomp.vy < 0);
  assert.equal(r.pass, 3);
  assert.equal(r.hp, 2);
  assert.deepEqual(g.errors, []);
});

test('Papuga: porażka wraca do prawdziwego checkpointu z pełnym bossem i otwartą bramą', async t => {
  const g = await arena(t);
  const cp = await g.page.evaluate(() => {
    const c = Game.level.things.find(t => t.type === 'checkpoint' && t.n === 7), p = Game.players[0];
    p.x = c.x; p.y = c.y; Game.paused = false; Engine.step(3);
    const cp = Game.checkpointX;
    enterPapuga(); Game.miniboss.hp = 1; Game.miniboss.hits = 2;
    p.hp = 1; p.invuln = 0; p.hurt(Game, 1);
    Engine.step(180);
    return cp;
  });
  assert.equal((await g.state()).state, 'gameover');
  await g.hold('Space'); await g.step(2); await g.release('Space');
  const r = await g.page.evaluate(() => {
    const b = Game.miniboss, p = Game.players[0];
    Game.paused = true;
    return { state: Game.state, hp: b.hp, mode: b.mode, gate: b.gateClosed, locked: Game.level.candleLocked, x: p.x, zx: b.zx };
  });
  assert.equal(r.state, 'play'); assert.equal(r.hp, 3); assert.equal(r.mode, 'sleep');
  assert.equal(r.gate, false); assert.equal(r.locked, true);
  assert.ok(r.x < r.zx && Math.abs(r.x - cp) < 20);
  assert.deepEqual(g.errors, []);
});

test('Papuga 2P: bliższy gracz jest celem, drugi zostaje w arenie i może trafić', async t => {
  const g = await arena(t, true);
  const r = await g.page.evaluate(() => {
    const b = Game.miniboss, [a, p] = Game.players;
    Camera.x = b.ax; Camera.y = b.gy - 176;
    a.x = b.lo + 10; a.y = b.gy - 20;
    p.x = b.zx - 60; p.y = b.gy - 20;
    Game.paused = false; Engine.step(1);
    const inside = p.x >= b.lo;
    a.invuln = p.invuln = 99999; Engine.step(50);
    b.x = b.lo + 40; b.y = b.gy - 132;
    a.x = b.lo + 150; p.x = b.lo + 45; a.y = p.y = b.gy - 20;
    b.go('approach'); b.t = 90; b.runs = 1; b.def.update(b, Game);
    const target = b.targetX, nearest = b.nearest(Game) === p;
    fly(); shootPapuga(1);
    p.dead = true;
    const survivor = b.nearest(Game) === a;
    Game.paused = true;
    return { inside, target, px: p.cx, nearest, hp: b.hp, survivor };
  });
  assert.ok(r.inside && r.nearest && r.survivor, JSON.stringify(r));
  assert.equal(r.target, r.px);
  assert.equal(r.hp, 2);
  assert.deepEqual(g.errors, []);
});

test('Papuga: pokonana otwiera bramę, rozbija kopułę i pozwala skończyć poziom', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    enterPapuga(); Game.players[0].invuln = 99999;
    const b = Game.miniboss;
    for (let i = 0; i < 3; i++) { fly(); shootPapuga(); }
    Engine.step(52); Game.paused = true;
    return { mode: b.mode, gate: b.gateClosed, locked: Game.level.candleLocked, dome: Game.level.domeBreak };
  });
  assert.equal(r.mode, 'done'); assert.equal(r.gate, false); assert.equal(r.locked, false); assert.ok(r.dome > 0);
  await g.shot('papuga-4-pokonana');
  const state = await g.page.evaluate(() => {
    const p = Game.players[0], c = Game.level.things.find(t => t.type === 'candle');
    p.x = c.x; p.y = c.y - 4; p.vx = p.vy = 0; Game.paused = false; Engine.step(2);
    return Game.state;
  });
  assert.equal(state, 'done');
  assert.deepEqual(g.errors, []);
});

test('Papuga: końcówka trasy od checkpointu 6 prowadzi przez płaską arenę do świeczki', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => {
    const cp = Game.level.things.find(t => t.type === 'checkpoint' && t.n === 6);
    Game.level.start = { x: cp.x / TS + 1, y: cp.y / TS + 1 };
  });
  const r = await g.page.evaluate(ANALYZE);
  assert.deepEqual(r.errors, []);
  assert.ok(r.reach.arena && r.reach.candle && r.reach.checkpoint7);
  const layout = await g.page.evaluate(() => {
    const L = Game.level, b = Game.miniboss;
    let flat = true, free = true;
    for (let x = 248; x < 273; x++) {
      flat = flat && L.get(x, 28) === 'G';
      for (let y = 0; y < 28; y++) free = free && L.get(x, y) === '.';
    }
    return { flat, free, wall: L.get(273, 27), gap: L.things.find(t => t.type === 'candle').x / TS - b.zx / TS, w: L.w };
  });
  assert.deepEqual(layout, { flat: true, free: true, wall: '#', gap: 21, w: 276 });
  assert.deepEqual(g.errors, []);
});
