const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');

async function arena(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(17);
    Game.start(LEVELS.findIndex(l => l.id === 'city-2'), two);
    window.enterKlaun = () => {
      const m = Game.miniboss;
      Game.players.forEach((p, i) => { p.x = m.lo + 25 + i * 12; p.y = m.gy - p.h; p.vx = p.vy = 0; });
      Camera.x = m.lo - 100; Camera.y = m.gy - 176;
      Engine.step(1);
    };
    window.fightKlaun = () => { enterKlaun(); Engine.step(50); };
    window.noBalloons = () => { const m = Game.miniboss; m.bal.forEach(q => { q.alive = false; q.regrowT = 1e9; }); };
    window.shootAt = (x, y, id = 0) => {
      const p = Game.players[id];
      Game.boomerangs = [Object.assign(new Boomerang(p), { x: x - 4, y: y - 4 })];
      Game.miniboss.interact(Game);
      return Game.boomerangs[0];
    };
    window.shootKlaun = (id = 0) => {
      const m = Game.miniboss, p = Game.players[id];
      Game.boomerangs = [Object.assign(new Boomerang(p), { x: m.x + 5, y: m.y + 8 })];
      m.interact(Game);
    };
  }, two);
  return g;
}

test('Klaun: wejście zamyka bramę i blokuje świeczkę pod kopułą', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level, p = Game.players[0];
    const before = [m.mode, L.get(m.gateCol, 5)];
    p.invuln = 1e9; enterKlaun();
    const wake = m.mode;
    Engine.step(70);
    p.x = m.lo + 1; p.vx = -3; Engine.step(20);
    const inside = p.x >= m.lo;
    const candle = L.things.find(t => t.type === 'candle');
    p.x = candle.x; p.y = candle.y - 4; p.vy = 0; Engine.step(3);
    Game.paused = true;
    return { before, wake, mode: m.mode, gate: L.get(m.gateCol, 5), inside, locked: L.candleLocked, taken: candle.taken, state: Game.state, camera: Math.abs(Camera.x - m.ax) };
  });
  assert.deepEqual(r.before, ['sleep', '.']);
  assert.equal(r.wake, 'wake');
  assert.equal(r.mode, 'fight');
  assert.equal(r.gate, 'B');
  assert.ok(r.inside);
  assert.ok(r.locked);
  assert.equal(r.taken, false);
  assert.equal(r.state, 'play');
  assert.ok(r.camera < 6);
  await g.shot('klaun-1-kopula');
  assert.deepEqual(g.errors, []);
});

test('Klaun: odbicie banana, cztery trafienia, serce, otwarcie kopuły i koniec poziomu', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level;
    Game.players[0].invuln = 1e9; fightKlaun(); noBalloons();
    shootKlaun();
    const reflect = { hp: m.hp, back: Game.boomerangs[0].back, reflected: Game.boomerangs[0].bossReflected, timer: m.reflectT };
    const health = [], phases = [], hearts = [];
    for (let i = 0; i < 4; i++) {
      m.go('stun'); m.window = 100; m.inv = 0; shootKlaun();
      health.push(m.hp); phases.push(m.phase);
      hearts.push(L.things.filter(t => t.miniDrop).length);
    }
    Engine.step(52); Game.paused = true;
    return { reflect, health, phases, hearts, mode: m.mode, locked: L.candleLocked, gate: L.get(m.gateCol, 5), dome: L.domeBreak };
  });
  assert.equal(r.reflect.hp, 4);
  assert.ok(r.reflect.back && r.reflect.reflected && r.reflect.timer > 0);
  assert.deepEqual(r.health, [3, 2, 1, 0]);
  assert.deepEqual(r.phases, [1, 2, 3, 3]);
  assert.deepEqual(r.hearts, [0, 1, 1, 1]);
  assert.equal(r.mode, 'done');
  assert.equal(r.locked, false);
  assert.equal(r.gate, '.');
  assert.ok(r.dome > 0);
  await g.shot('klaun-4-pokonany');
  assert.equal(await g.page.evaluate(() => {
    Game.paused = false;
    const p = Game.players[0], candle = Game.level.things.find(t => t.type === 'candle');
    p.x = candle.x; p.y = candle.y - 4; p.vy = 0; Engine.step(2);
    return Game.state;
  }), 'done');
  assert.deepEqual(g.errors, []);
});

test('Klaun: trzy zapowiedziane salwy i przejazd; potknięcie samo nie otwiera okna', async t => {
  const g = await arena(t);
  const tele = await g.page.evaluate(() => {
    const p = Game.players[0], m = Game.miniboss;
    p.invuln = 1e9; fightKlaun();
    while (m.state === 'idle') Engine.step(1);
    Game.paused = true;
    return { state: m.state, warning: m.warnT, balls: m.balls.length };
  });
  assert.equal(tele.state, 'teleBall');
  assert.equal(tele.warning, 32);
  assert.equal(tele.balls, 0);
  await g.shot('klaun-2-zonglerka');
  const r = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss;
    let salvos = 0, rideWarning = 0, maxBalls = 0, old = m.state;
    for (let i = 0; i < 850 && m.state !== 'stun'; i++) {
      Engine.step(1);
      if (old === 'teleBall' && m.state === 'juggle') salvos++;
      if (m.state === 'teleRide') rideWarning = Math.max(rideWarning, m.warnT);
      maxBalls = Math.max(maxBalls, m.balls.length); old = m.state;
    }
    Game.paused = true;
    return { salvos, rideWarning, maxBalls, state: m.state, window: m.window, w: m.w, h: m.h };
  });
  assert.equal(r.salvos, 3);
  assert.equal(r.maxBalls, 1);
  assert.equal(r.rideWarning, 36);
  assert.equal(r.state, 'stun');
  assert.equal(r.window, 0, 'samo potknięcie nie daje okna: trzeba pęknąć balony');
  assert.ok(r.w <= 30 && r.h <= 30, 'hitbox do przeskoczenia');
  await g.shot('klaun-3-potkniecie');
  assert.deepEqual(g.errors, []);
});

test('Klaun: faza 2 to dwie piłki i szybsza jazda, balonów 2 → 3 → 3', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    p.invuln = 1e9; fightKlaun();
    const data = [];
    for (const hits of [0, 2, 3]) {
      m.hits = hits; m.hp = 4 - hits; m.go('idle'); m.timer = 1; m.balls = [];
      Engine.step(1);
      const balloons = m.bal.filter(q => q.alive).length;
      Engine.step(33);
      const count = m.balls.length;
      m.dir = -1; m.x = m.mid; m.go('ride'); Engine.step(1);
      data.push({ count, balloons, speed: Math.abs(m.vx) });
      m.regrowAll && m.regrowAll();
    }
    return data;
  });
  assert.deepEqual(r.map(x => x.count), [1, 2, 2]);
  assert.ok(r[0].speed < r[1].speed && r[1].speed < r[2].speed);
  assert.equal(r[0].balloons, 2);
  assert.ok(r[2].balloons >= 2);
  assert.deepEqual(g.errors, []);
});

test('Klaun: zasada trafienia: balony pękają kolejno, dopiero po ostatnim jest okno, a kapelusz sam nie przyjmuje banana', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    p.invuln = 1e9; fightKlaun();
    m.go('idle'); m.timer = 1e9;
    const out = { n0: m.bal.length, hint0: MINIBOSSES.klaun.hint(m).text };
    const boom = shootAt(m.cx + 1, m.y + 8);
    out.hat = { hp: m.hp, back: boom.back, window: m.window, alive: m.bal.filter(q => q.alive).length };
    const steps = [];
    for (let i = 0; i < 4 && m.bal.some(q => q.alive); i++) {
      m.bal.forEach(q => q.growT = 0);
      const q = m.bal.filter(q => q.alive && q.depth >= 0 && Math.abs(q.x - m.cx) > 18)[0] || m.bal.find(q => q.alive);
      m.ang += 0.0;
      const bb = shootAt(q.x, q.y);
      steps.push({ alive: m.bal.filter(q => q.alive).length, window: m.window, back: bb.back, hp: m.hp, state: m.state });
    }
    out.steps = steps;
    out.hintOpen = MINIBOSSES.klaun.hint(m).text;
    const before = m.hp;
    m.inv = 0; shootKlaun();
    out.after = { before, hp: m.hp, state: m.state };
    return out;
  });
  assert.equal(r.n0, 2);
  assert.equal(r.hat.hp, 4);
  assert.ok(r.hat.back, 'banan w kapelusz odbija się');
  assert.equal(r.hat.window, 0);
  assert.equal(r.hat.alive, 2);
  assert.equal(r.steps[0].alive, 1);
  assert.equal(r.steps[0].window, 0);
  assert.equal(r.steps[0].hp, 4);
  assert.ok(r.steps.every(s => s.back));
  assert.equal(r.steps[1].alive, 0);
  assert.ok(r.steps[1].window > 0);
  assert.equal(r.steps[1].state, 'stun');
  assert.equal(r.steps[1].hp, 4);
  assert.equal(r.after.hp, 3);
  assert.match(r.hint0, /balon/i);
  assert.deepEqual(g.errors, []);
});

test('Klaun: balony odrastają, a nietrafione okno się zamyka i też je odnawia', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    p.invuln = 1e9; fightKlaun();
    m.go('idle'); m.timer = 1e9;
    m.bal[0].alive = false; m.bal[0].regrowT = 40;
    Engine.step(10);
    const early = m.bal[0].alive;
    Engine.step(45);
    const regrown = m.bal[0].alive;
    m.bal.forEach(q => { q.alive = false; q.regrowT = 1e9; });
    m.bal[0].alive = true; m.bal[0].growT = 0;
    m.bal.forEach(q => q.growT = 0);
    const q = m.bal[0]; q.depth = 1; q.x = m.cx + 30;
    const boom = shootAt(q.x, q.y);
    const open = m.window;
    Engine.step(200);
    return { early, regrown, open, window: m.window, state: m.state, alive: m.bal.filter(q => q.alive).length, hp: m.hp };
  });
  assert.equal(r.early, false);
  assert.equal(r.regrown, true);
  assert.ok(r.open > 0);
  assert.equal(r.window, 0);
  assert.equal(r.state, 'idle');
  assert.equal(r.alive, 2);
  assert.equal(r.hp, 4);
  assert.deepEqual(g.errors, []);
});

test('Klaun: piłka i wskok kosztują jeden kawałek; boss nie traci życia od wskoku', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0]; fightKlaun();
    m.go('juggle');
    p.hp = 3; p.invuln = 0;
    m.balls = [{ x: p.x, y: p.y, w: 8, h: 8, vx: 0, vy: 0, life: 5 }];
    Engine.step(1);
    const ball = p.hp;
    m.balls = []; m.go('stun'); m.window = 70;
    p.hp = 3; p.invuln = 0; p.x = m.x + 8; p.y = m.y - 14; p.prevFeet = m.y - 2; p.vy = 2;
    m.interact(Game);
    return { ball, stomp: p.hp, bounce: p.vy, boss: m.hp };
  });
  assert.equal(r.ball, 2);
  assert.equal(r.stomp, 2);
  assert.ok(r.bounce < 0);
  assert.equal(r.boss, 4);
  assert.deepEqual(g.errors, []);
});

test('Klaun: porażka wraca do rzeczywistego checkpointu 7, boss ma pełne zdrowie i otwartą bramę', async t => {
  const g = await arena(t);
  const cp = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0], cp = Game.level.things.find(t => t.type === 'checkpoint' && t.n === 7);
    p.x = cp.x; p.y = m.gy - p.h; p.vx = p.vy = 0; Engine.step(2);
    const saved = Game.checkpointX;
    fightKlaun(); m.hp = 1; m.hits = 3;
    p.hp = 1; p.invuln = 0; p.hurt(Game, 1);
    return saved;
  });
  assert.ok(cp > 0);
  await g.step(180);
  assert.equal((await g.state()).state, 'gameover');
  await g.hold('Space'); await g.step(2); await g.release('Space');
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    return { mode: m.mode, hp: m.hp, gate: Game.level.get(m.gateCol, 5), locked: Game.level.candleLocked, px: p.x, zx: m.zx, checkpoint: Game.checkpointX, balls: m.balls.length };
  });
  assert.equal(r.hp, 4);
  assert.equal(r.mode, 'sleep');
  assert.equal(r.gate, '.');
  assert.equal(r.locked, true);
  assert.equal(r.checkpoint, cp);
  assert.ok(r.px < r.zx);
  assert.equal(r.balls, 0);
  assert.deepEqual(g.errors, []);
});

test('Klaun 2P: brama przenosi partnera, salwa celuje w bliższego, banan drugiego trafia', async t => {
  const g = await arena(t, true);
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, [a, b] = Game.players;
    a.x = m.lo + 20; b.x = m.zx - 100;
    Camera.x = m.ax; Camera.y = m.gy - 176;
    a.y = b.y = m.gy - 20; a.invuln = b.invuln = 1e9;
    Engine.step(1);
    const partnerInside = b.x >= m.lo;
    Engine.step(50);
    a.x = m.lo + 20; b.x = m.hi - 70;
    m.timer = 1; Engine.step(1);
    const aimB = Math.abs(m.aim - b.cx) < 3;
    a.x = m.hi - 65; b.x = m.lo + 20;
    m.go('idle'); m.timer = 1; Engine.step(1);
    const aimA = Math.abs(m.aim - a.cx) < 3;
    a.dead = true;
    const liveTarget = m.nearest(Game) === b;
    m.go('idle'); m.timer = 1e9; m.bal.forEach(q => { q.growT = 0; q.alive = false; q.regrowT = 1e9; });
    const q = m.bal[0]; q.alive = true; q.depth = 1; q.x = m.cx + 30; q.y = m.y;
    shootAt(q.x, q.y, 1);
    const popped = !q.alive, openAfter = m.window > 0;
    m.inv = 0; shootKlaun(1);
    return { partnerInside, aimB, aimA, liveTarget, popped, openAfter, hp: m.hp, state: Game.state };
  });
  assert.ok(r.partnerInside && r.aimA && r.aimB && r.liveTarget, JSON.stringify(r));
  assert.ok(r.popped && r.openAfter, JSON.stringify(r));
  assert.equal(r.hp, 3);
  assert.equal(r.state, 'play');
  assert.deepEqual(g.errors, []);
});

test('city-2: końcówka trasy i płaska arena są osiągalne, wejście bez przeszkód', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => {
    const cp = Game.level.things.find(t => t.type === 'checkpoint' && t.n === 6);
    Game.level.start = { x: cp.x / TS, y: cp.y / TS };
  });
  const r = await g.page.evaluate(ANALYZE);
  assert.deepEqual(r.errors, []);
  assert.ok(r.reach.checkpoint7 && r.reach.arena && r.reach.candle);
  const layout = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level;
    const a = m.zx / TS, c = L.things.find(t => t.type === 'candle').x / TS;
    return { a, c, rows: [12, 13, 14, 15].map(y => ({ y, tiles: Array.from({ length: 32 }, (_, i) => L.get(268 + i, y)).join('') })), flat: Array.from({ length: 25 }, (_, i) => 273 + i).every(x => L.get(x, 15) === 'G' && L.get(x, 14) === '.'), wall: L.get(a + 23, 4), cp: L.things.find(t => t.type === 'checkpoint' && t.n === 7).x / TS };
  });
  assert.equal(layout.c - layout.a, 21);
  assert.equal(layout.cp, layout.a - 1);
  assert.ok(layout.flat);
  assert.equal(layout.wall, '#');
  t.diagnostic(JSON.stringify(layout));
  assert.deepEqual(g.errors, []);
});
