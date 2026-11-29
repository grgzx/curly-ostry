const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');

async function arena(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(11);
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), two);
    window.toArena = () => {
      const m = Game.miniboss;
      Game.players.forEach((p, i) => { p.x = m.zx - 40 + i * 12; p.y = m.gy - 60; p.vx = 0; p.vy = 0; p.hp = Game.maxHp; });
      Camera.x = m.zx - 200; Camera.y = m.gy - 176;
    };
    window.enter = () => {
      const m = Game.miniboss;
      Game.players.forEach((p, i) => { p.x = m.lo + 30 + i * 12; p.y = m.gy - 20; p.vx = 0; p.vy = 0; }); Camera.x = m.lo - 100; Camera.y = m.gy - 176;
      Engine.step(1);
    };
    window.fight = () => { enter(); Engine.step(60); };
    window.shoot = () => {
      const m = Game.miniboss, p = Game.players[0];
      Game.boomerangs = [Object.assign(new Boomerang(p), { x: m.x + 8, y: m.y + 8 })];
      m.interact(Game);
    };
    window.open = () => { const m = Game.miniboss; m.state = 'stumble'; m.t = 0; m.window = 50; m.inv = 0; m.hurtT = 0; };
  }, two);
  return g;
}

test('goryl: wejście zamyka bramę, świeczka zablokowana, kamera na arenie', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level;
    toArena(); Game.paused = false; Engine.step(2);
    const before = { mode: m.mode, gate: L.get(m.gateCol, 5), locked: L.candleLocked };
    Game.players[0].invuln = 1e9;
    enter();
    const gate = L.get(m.gateCol, 5), mode = m.mode;
    Engine.step(70);
    const p = Game.players[0];
    p.x = m.gateCol * TS + TS + 2; p.vx = -3; Engine.step(20);
    const candle = L.things.find(x => x.type === 'candle');
    p.x = candle.x; p.y = candle.y - 4; p.vy = 0; Engine.step(2);
    return { before, gate, mode, after: m.mode, px: p.x, lo: m.lo, state: Game.state, taken: candle.taken, cam: Camera.x, ax: m.ax };
  });
  assert.equal(r.before.mode, 'sleep');
  assert.equal(r.before.gate, '.');
  assert.equal(r.before.locked, true);
  assert.equal(r.gate, 'B');
  assert.equal(r.mode, 'wake');
  assert.equal(r.after, 'fight');
  assert.ok(r.px >= r.lo - 1, 'nie da się wyjść za bramę');
  assert.equal(r.state, 'play');
  assert.equal(r.taken, false);
  assert.ok(Math.abs(r.cam - r.ax) < 6);
  assert.deepEqual(g.errors, []);
});

test('goryl: poza oknem banan odbija się, w oknie zdejmuje 1, po 3 trafieniach pada, kopuła pęka', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); Game.paused = true; });
  const a = await g.page.evaluate(() => {
    const m = Game.miniboss;
    m.state = 'idle'; m.timer = 999; m.window = 0; m.inv = 0;
    shoot();
    return { hp: m.hp, reflect: m.reflectT };
  });
  assert.equal(a.hp, 3);
  assert.ok(a.reflect > 0);
  await g.shot('goryl-1-odbicie-banana');
  const hits = await g.page.evaluate(() => {
    const m = Game.miniboss, out = [];
    for (let i = 0; i < 3; i++) { open(); shoot(); out.push({ hp: m.hp, phase: m.phase, mode: m.mode }); }
    return out;
  });
  assert.deepEqual(hits.map(h => h.hp), [2, 1, 0]);
  assert.deepEqual(hits.map(h => h.phase), [2, 3, 3]);
  assert.equal(hits[2].mode, 'dying');
  assert.ok(await g.page.evaluate(() => Game.level.things.some(x => x.type === 'heart' && x.miniDrop)), 'serce po 2. trafieniu');
  const r = await g.page.evaluate(() => {
    Game.paused = false; Engine.step(52);
    const m = Game.miniboss, L = Game.level;
    return { mode: m.mode, gate: L.get(m.gateCol, 5), locked: L.candleLocked, dome: L.domeBreak };
  });
  assert.equal(r.mode, 'done');
  assert.equal(r.gate, '.');
  assert.equal(r.locked, false);
  assert.ok(r.dome > 0);
  await g.shot('goryl-2-pokonany');
  const d = await g.page.evaluate(() => {
    const candle = Game.level.things.find(x => x.type === 'candle'), p = Game.players[0];
    p.x = candle.x; p.y = candle.y - 4; p.vy = 0; Engine.step(2);
    return Game.state;
  });
  assert.equal(d, 'done');
  assert.deepEqual(g.errors, []);
});

test('goryl: huśta się na lianach, zapowiada kokos i zeskok, okno po lądowaniu, wskok boli', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); Game.boomerangs = []; Game.miniboss.timer = 1; });
  const seen = await g.page.evaluate(() => {
    const m = Game.miniboss, s = new Set(), warns = new Set();
    let maxCoco = 0, maxWindow = 0;
    for (let i = 0; i < 900 && m.hp === 3; i++) {
      const p = Game.players[0]; p.x = m.mid; p.y = m.gy - 20; p.vy = 0; p.vx = 0;
      Engine.step(1);
      s.add(m.state); if (m.warnT > 0) warns.add(m.warnText);
      maxCoco = Math.max(maxCoco, m.coco.length);
      maxWindow = Math.max(maxWindow, m.window);
      if (m.state === 'hang' && !m.vine) throw new Error('bez liany');
    }
    return { states: [...s], warns: [...warns], maxCoco, maxWindow, vines: m.vines.length };
  });
  for (const st of ['jump', 'hang', 'beat', 'dropTele', 'fall', 'stumble']) assert.ok(seen.states.includes(st), st);
  assert.ok(seen.warns.includes('KOKOS!') && seen.warns.includes('ZESKOK!'));
  assert.ok(seen.maxCoco >= 1);
  assert.ok(seen.maxWindow >= 70 && seen.maxWindow <= 75);
  assert.equal(seen.vines, 3);
  await g.page.evaluate(() => { Game.paused = true; });
  await g.shot('goryl-3-walka');
  const s = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss, p = Game.players[0];
    m.coco = []; m.waves = [];
    m.state = 'idle'; m.timer = 999; m.window = 60; m.inv = 0; m.x = m.mid; m.y = m.gy - m.h; m.vy = 0;
    p.invuln = 0; p.hp = 3; p.x = m.x + 5; p.y = m.y - 14; p.prevFeet = m.y - 2; p.vy = 2;
    m.interact(Game);
    return { hp: p.hp, vy: p.vy, boss: m.hp };
  });
  assert.equal(s.hp, 2);
  assert.ok(s.vy < 0);
  assert.equal(s.boss, 3);
  assert.deepEqual(g.errors, []);
});

test('goryl: kokos kosztuje kawałek tortu, w fazie 3 lądowanie puszcza fale, w fazie 2 lecą dwa kokosy', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { fight(); Game.players[0].invuln = 1e9; });
  const c = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    m.state = 'idle'; m.timer = 999;
    p.invuln = 0; p.hp = 3; p.x = m.mid; p.y = m.gy - 20; p.vy = 0;
    m.coco = [{ x: p.x + 1, y: p.y + 2, vx: 0, vy: 0, bounces: 0 }];
    Engine.step(1);
    return p.hp;
  });
  assert.equal(c, 2);
  const two = await g.page.evaluate(() => {
    const m = Game.miniboss;
    m.hits = 1; m.hp = 2; m.seen = 1; m.coco = [];
    m.go('hang'); m.hangT = 0; m.rounds = 1; m.vine = m.vines[0];
    let max = 0;
    for (let i = 0; i < 120; i++) {
      const p = Game.players[0]; p.invuln = 1e9; p.x = m.mid; p.y = m.gy - 20; p.vy = 0;
      Engine.step(1); max = Math.max(max, m.coco.length);
    }
    return max;
  });
  assert.equal(two, 2);
  const waves = await g.page.evaluate(() => {
    const m = Game.miniboss;
    m.hits = 2; m.hp = 1; m.seen = 2; m.coco = [];
    m.state = 'idle'; m.timer = 0; m.x = m.mid; m.y = m.gy - m.h;
    let max = 0, hurt = 0;
    for (let i = 0; i < 700; i++) {
      const p = Game.players[0]; p.invuln = 1e9; p.x = m.lo + 4; p.y = m.gy - 20; p.vy = 0;
      Engine.step(1); max = Math.max(max, m.waves.length);
    }
    const p = Game.players[0];
    m.state = 'idle'; m.timer = 999; m.waves = [{ x: m.mid, dir: 1, v: 0 }];
    p.invuln = 0; p.hp = 3; p.x = m.mid - 4; p.y = m.gy - 20; p.vy = 0;
    Engine.step(1);
    return { max, hp: p.hp };
  });
  assert.equal(waves.max, 2);
  assert.equal(waves.hp, 2);
  assert.deepEqual(g.errors, []);
});

test('goryl: po porażce powrót do checkpointu, pełne zdrowie bossa i otwarta brama', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => {
    const m = Game.miniboss;
    Game.checkpointX = m.zx - 60; Game.checkpointY = m.gy - 40;
    fight();
    m.hp = 1; m.hits = 2;
    const p = Game.players[0]; p.invuln = 0; p.hp = 1;
    p.hurt(Game, 1);
  });
  await g.step(120);
  assert.equal((await g.state()).state, 'gameover');
  await g.step(60);
  await g.hold('Space');
  await g.step(2);
  await g.release('Space');
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level, p = Game.players[0];
    return { state: Game.state, hp: m.hp, mode: m.mode, gate: L.get(m.gateCol, 5), locked: L.candleLocked, px: p.x, zx: m.zx };
  });
  assert.equal(r.state, 'play');
  assert.equal(r.hp, 3);
  assert.equal(r.mode, 'sleep');
  assert.equal(r.gate, '.');
  assert.equal(r.locked, true);
  assert.ok(r.px < r.zx);
  assert.deepEqual(g.errors, []);
});

test('goryl 2P: celuje w bliższego gracza, banan któregokolwiek wystarcza', async t => {
  const g = await arena(t, true);
  await g.page.evaluate(() => { fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, [a, b] = Game.players;
    a.invuln = b.invuln = 1e9;
    a.x = m.lo + 4; b.x = m.hi - 20; Engine.step(1);
    const n1 = m.nearest(Game) === b;
    a.x = m.x - 30; b.x = m.lo + 4;
    const n2 = m.nearest(Game) === a;
    open();
    Game.boomerangs = [Object.assign(new Boomerang(b), { x: m.x + 8, y: m.y + 8 })];
    m.interact(Game);
    return { n1, n2, hp: m.hp, two: Game.players.length };
  });
  assert.equal(r.two, 2);
  assert.ok(r.n1 && r.n2);
  assert.equal(r.hp, 2);
  assert.deepEqual(g.errors, []);
});

test('poziom jungle-2: od checkpointu 7 do świeczki przez arenę, płaska ziemia, zamknięta kopuła', async t => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), false);
    const cp = Game.level.things.find(x => x.type === 'checkpoint' && x.n === 7);
    Game.level.start = { x: cp.x / TS + 1, y: cp.y / TS + 1 };
  });
  const r = await g.page.evaluate(`(${ANALYZE.toString()})()`);
  Object.assign(r, await g.page.evaluate(() => {
    const L = Game.level, a = L.things.find(x => x.type === 'arena'), c = L.things.find(x => x.type === 'candle');
    const cps = L.things.filter(x => x.type === 'checkpoint');
    const ax = a.x / TS, floor = L.get(ax, 12);
    let flat = true;
    for (let x = ax - 3; x <= c.x / TS; x++) if (L.get(x, 12) !== 'G' || L.get(x, 11) !== '.') flat = false;
    const vines = L.things.filter(t => t.type === 'vine' && t.x > a.x);
    return { locked: L.candleLocked, boss: a.boss, gap: c.x / TS - ax, cpBefore: Math.max(...cps.map(x => x.x)) < a.x, flat, floor, vines: vines.length, wall: L.get(ax + 23, 5), w: L.w };
  }));
  assert.deepEqual(r.errors, []);
  assert.equal(r.counts.arena, 1);
  assert.ok(r.reach.arena);
  assert.ok(r.reach.candle);
  assert.equal(r.locked, true);
  assert.equal(r.boss, 'goryl');
  assert.equal(r.gap, 21);
  assert.ok(r.cpBefore);
  assert.ok(r.flat);
  assert.equal(r.vines, 3);
  assert.equal(r.wall, '#');
  assert.deepEqual(g.errors, []);
});
