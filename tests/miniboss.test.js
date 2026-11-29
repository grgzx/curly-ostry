const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');


async function arena(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(7);
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-1'), two);
    window.toArena = (x = 0) => {
      const m = Game.miniboss;
      Game.players.forEach((p, i) => { p.x = m.zx - 40 + x + i * 12; p.y = m.gy - 20 - 40; p.vx = 0; p.vy = 0; p.hp = Game.maxHp; });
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
      Game.boomerangs = [Object.assign(new Boomerang(p), { x: m.x + 10, y: m.y + 8 })];
      m.interact(Game);
    };
  }, two);
  return g;
}

test('mini boss: wejście w strefę zamyka bramę, kopuła blokuje świeczkę', async t => {
  const g = await arena(t);
  const before = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level;
    toArena(); Game.paused = false; Engine.step(2);
    return { mode: m.mode, gate: L.get(m.gateCol, 5), locked: L.candleLocked, hp: m.hp };
  });
  assert.equal(before.mode, 'sleep');
  assert.equal(before.gate, '.');
  assert.equal(before.locked, true);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; Engine.step(30); Game.paused = true; });
  await g.shot('miniboss-1-przed-wejsciem');
  const r = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss, L = Game.level;
    Game.players[0].invuln = 1e9;
    enter();
    const gate = L.get(m.gateCol, 5), mode = m.mode;
    Engine.step(70);
    const p = Game.players[0];
    p.x = m.gateCol * TS + TS + 2; p.vx = -3; Engine.step(20);
    return { gate, mode, after: m.mode, px: p.x, gateX: m.gateCol * TS, lo: m.lo };
  });
  assert.equal(r.gate, 'B');
  assert.equal(r.mode, 'wake');
  assert.equal(r.after, 'fight');
  assert.ok(r.px >= r.lo - 1, 'nie da się wyjść za bramę');
  const c = await g.page.evaluate(() => {
    Engine.step(80);
    const L = Game.level, candle = L.things.find(x => x.type === 'candle'), p = Game.players[0];
    Game.paused = false;
    p.x = candle.x; p.y = candle.y - 4; p.vy = 0; Engine.step(2);
    return { state: Game.state, taken: candle.taken, cam: Camera.x, ax: Game.miniboss.ax };
  });
  assert.equal(c.state, 'play');
  assert.equal(c.taken, false);
  assert.ok(Math.abs(c.cam - c.ax) < 6, 'kamera zablokowana na arenie');
  assert.deepEqual(g.errors, []);
});

test('mini boss: poza oknem banan odbija się, w oknie zdejmuje 1; trzy trafienia go powalają', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); Game.paused = true; });
  const a = await g.page.evaluate(() => {
    const m = Game.miniboss;
    m.go('idle'); m.timer = 999; m.window = 0; m.inv = 0;
    shoot();
    return { hp: m.hp, reflect: m.reflectT };
  });
  assert.equal(a.hp, 3);
  assert.ok(a.reflect > 0);
  await g.shot('miniboss-4-odbicie-banana');
  const hits = await g.page.evaluate(() => {
    const m = Game.miniboss, out = [];
    for (let i = 0; i < 3; i++) {
      m.state = 'stun'; m.window = 50; m.inv = 0; m.hurtT = 0;
      shoot();
      out.push({ hp: m.hp, phase: m.phase, mode: m.mode });
      if (i === 0) { m.state = 'stun'; }
    }
    return out;
  });
  assert.deepEqual(hits.map(h => h.hp), [2, 1, 0]);
  assert.deepEqual(hits.map(h => h.phase), [2, 3, 3]);
  assert.equal(hits[2].mode, 'dying');
  assert.ok(await g.page.evaluate(() => Game.level.things.some(x => x.type === 'heart' && x.miniDrop)), 'serce po 2. trafieniu');
  assert.deepEqual(g.errors, []);
});

test('mini boss: zapowiedź szarży i okno po uderzeniu w ścianę, wskok boli i nie zabija', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); const m = Game.miniboss; m.timer = 1; });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss;
    let sawTele = false, win = 0, maxWindow = 0;
    for (let i = 0; i < 400 && m.hp === 3; i++) {
      Game.players[0].x = m.mid; Game.players[0].y = m.gy - 120; Game.players[0].vy = 0;
      Engine.step(1);
      if (m.state === 'tele' && !sawTele) { sawTele = true; Game.paused = true; return { stop: true }; }
    }
    return { sawTele };
  });
  assert.ok(r.stop);
  await g.shot('miniboss-2-zapowiedz-szarzy');
  const w = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss;
    let maxWindow = 0;
    for (let i = 0; i < 300; i++) {
      Game.players[0].x = m.mid; Game.players[0].y = m.gy - 120; Game.players[0].vy = 0;
      Engine.step(1);
      maxWindow = Math.max(maxWindow, m.window);
      if (m.state === 'stun' && m.window > 60) { Game.paused = true; break; }
    }
    return { maxWindow, state: m.state };
  });
  assert.equal(w.state, 'stun');
  assert.ok(w.maxWindow >= 65 && w.maxWindow <= 70);
  await g.shot('miniboss-3-okno-podatnosci');
  const s = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss, p = Game.players[0];
    m.state = 'idle'; m.timer = 999; m.window = 60; m.inv = 0;
    p.invuln = 0; p.hp = 3; p.x = m.x + 20; p.y = m.y - 14; p.prevFeet = m.y - 2; p.vy = 2;
    m.interact(Game);
    return { hp: p.hp, vy: p.vy, boss: m.hp };
  });
  assert.equal(s.hp, 2);
  assert.ok(s.vy < 0);
  assert.equal(s.boss, 3);
  assert.deepEqual(g.errors, []);
});

test('mini boss: po pokonaniu brama się otwiera, kopuła pęka, świeczka kończy poziom', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level;
    Game.boomerangs = [];
    for (let i = 0; i < 3; i++) { m.state = 'stun'; m.window = 50; m.inv = 0; m.hurtT = 0; shoot(); }
    Engine.step(52);
    Game.paused = true;
    return { mode: m.mode, gate: L.get(m.gateCol, 5), locked: L.candleLocked, dome: L.domeBreak };
  });
  assert.equal(r.mode, 'done');
  assert.equal(r.gate, '.');
  assert.equal(r.locked, false);
  assert.ok(r.dome > 0);
  await g.shot('miniboss-5-pokonany-kopula-peka');
  const d = await g.page.evaluate(() => {
    Game.paused = false;
    const candle = Game.level.things.find(x => x.type === 'candle'), p = Game.players[0];
    p.x = candle.x; p.y = candle.y - 4; p.vy = 0; Engine.step(2);
    return { state: Game.state };
  });
  assert.equal(d.state, 'done');
  assert.deepEqual(g.errors, []);
});

test('mini boss: po porażce powrót do checkpointu, pełne zdrowie bossa i otwarta brama', async t => {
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
  assert.ok(r.px < r.zx, 'gracz przed areną');
  assert.deepEqual(g.errors, []);
});

test('mini boss 2P: celuje w bliższego gracza, banan któregokolwiek wystarcza, szarża jamnika nie zabija jednym trafieniem', async t => {
  const g = await arena(t, true);
  await g.page.evaluate(() => { fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, [a, b] = Game.players;
    a.invuln = b.invuln = 1e9;
    a.x = m.lo + 4; b.x = m.hi - 20; Engine.step(1);
    const n1 = m.nearest(Game) === b;
    a.x = m.x - 30; b.x = m.lo + 4;
    const n2 = m.nearest(Game) === a;
    m.state = 'stun'; m.window = 50; m.inv = 0;
    Game.boomerangs = [Object.assign(new Boomerang(b), { x: m.x + 10, y: m.y + 8 })];
    m.interact(Game);
    return { n1, n2, hp: m.hp, two: Game.players.length };
  });
  assert.equal(r.two, 2);
  assert.ok(r.n1 && r.n2);
  assert.equal(r.hp, 2);
  assert.deepEqual(g.errors, []);
});

test('mini boss: w fazie 3 woła jamnika-pomocnika (maks. 1) i szarża kosztuje kawałek tortu', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { fight(); Game.players[0].invuln = 1e9; });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss;
    m.hits = 2; m.hp = 1; m.state = 'idle'; m.timer = 0;
    let max = 0;
    for (let i = 0; i < 1500; i++) {
      Game.players[0].x = m.mid; Game.players[0].y = m.gy - 160; Game.players[0].vy = 0;
      Engine.step(1);
      max = Math.max(max, Game.enemies.filter(e => e.helper && !e.dead).length);
    }
    return { max, enemies: Game.enemies.filter(e => e.helper).length > 0 };
  });
  assert.equal(r.max, 1);
  const hurt = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    Game.enemies.forEach(e => e.dead = true);
    p.invuln = 0; p.hp = 3; p.x = m.x + 20; p.y = m.gy - 20; p.vy = 0;
    m.state = 'run'; m.vx = 0;
    m.interact(Game);
    return p.hp;
  });
  assert.equal(hurt, 2);
  assert.deepEqual(g.errors, []);
});

test('poziom jungle-1: ostatni odcinek (od checkpointu 6) przez arenę sięga świeczki, a świeczka jest zamknięta kopułą', async t => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-1'), false);
    const cp6 = Game.level.things.find(x => x.type === 'checkpoint' && x.n === 6);
    Game.level.start = { x: cp6.x / TS + 1, y: cp6.y / TS + 1 };
  });
  const r = await g.page.evaluate(`(${ANALYZE.toString()})()`);
  Object.assign(r, await g.page.evaluate(() => {
    const L = Game.level, a = L.things.find(x => x.type === 'arena'), c = L.things.find(x => x.type === 'candle');
    const cps = L.things.filter(x => x.type === 'checkpoint');
    let flat = true;
    for (let x = a.x / TS; x <= c.x / TS; x++) if (L.get(x, 12) !== 'G' || L.get(x, 11) !== '.') flat = false;
    return { locked: L.candleLocked, boss: a.boss, gap: c.x / TS - a.x / TS, cpBefore: Math.max(...cps.map(x => x.x)) < a.x, flat };
  }));
  assert.deepEqual(r.errors, []);
  assert.equal(r.counts.arena, 1);
  assert.ok(r.reach.arena, 'strefa areny osiągalna');
  assert.ok(r.reach.candle, 'świeczka osiągalna przez arenę');
  assert.ok(r.reach.checkpoint7, 'checkpoint przed areną osiągalny');
  assert.equal(r.locked, true);
  assert.equal(r.boss, 'jamnik');
  assert.ok(r.gap >= 20 && r.gap <= 24, 'arena ok. 24 kafli: ' + r.gap);
  assert.ok(r.cpBefore, 'checkpoint przed areną');
  assert.ok(r.flat, 'arena to płaska ziemia bez kolców');
  assert.deepEqual(g.errors, []);
});
