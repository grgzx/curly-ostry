const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');


async function arena(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(7);
    Game.start(LEVELS.findIndex(l => l.id === 'beach-1'), two);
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
    window.shootFrom = side => {
      const m = Game.miniboss, p = Game.players[0];
      Game.boomerangs = [Object.assign(new Boomerang(p), { x: side < 0 ? m.x + 10 : m.x + m.w - 18, y: m.y + 8 })];
      m.interact(Game);
    };
    window.shoot = () => shootFrom(-1);
  }, two);
  return g;
}

test('krab: wejście w strefę zamyka bramę, kopuła blokuje świeczkę', async t => {
  const g = await arena(t);
  const before = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level;
    toArena(); Game.paused = false; Engine.step(2);
    return { mode: m.mode, gate: L.get(m.gateCol, 5), locked: L.candleLocked, hp: m.hp };
  });
  assert.equal(before.mode, 'sleep');
  assert.equal(before.gate, '.');
  assert.equal(before.locked, true);
  assert.equal(before.hp, 4);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; Engine.step(30); Game.paused = true; });
  await g.shot('krab-1-przed-wejsciem');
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

test('krab: banan od strony pancerza odbija się, od tyłu zdejmuje 1; cztery trafienia go powalają', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); Game.paused = true; });
  const a = await g.page.evaluate(() => {
    const m = Game.miniboss;
    m.go('idle'); m.timer = 999; m.inv = 0; m.hurtT = 0;
    const out = {};
    for (const [name, face, side] of [['przod-lewo', -1, -1], ['przod-prawo', 1, 1], ['tyl-lewo', 1, -1]]) {
      m.face = face; m.inv = 0; m.hurtT = 0; m.state = 'idle'; m.reflectT = 0; m.hp = 4; m.hits = 0;
      shootFrom(side);
      out[name] = { hp: m.hp, reflect: m.reflectT, back: Game.boomerangs[0].back };
    }
    return out;
  });
  for (const k of ['przod-lewo', 'przod-prawo']) {
    assert.equal(a[k].hp, 4, k + ': pancerz nie przepuszcza banana');
    assert.ok(a[k].reflect > 0 && a[k].back, k + ': odbicie');
  }
  assert.equal(a['tyl-lewo'].hp, 3, 'od tyłu rani');
  await g.shot('krab-2-odbicie-banana');
  const hits = await g.page.evaluate(() => {
    const m = Game.miniboss, out = [];
    m.hp = 4; m.hits = 0;
    for (let i = 0; i < 4; i++) {
      m.state = 'stuck'; m.stuckT = 50; m.t = 0; m.inv = 0; m.hurtT = 0; m.face = 1;
      shootFrom(-1);
      out.push({ hp: m.hp, phase: m.phase, mode: m.mode, face: m.face });
    }
    return out;
  });
  assert.deepEqual(hits.map(h => h.hp), [3, 2, 1, 0]);
  assert.deepEqual(hits.map(h => h.phase), [1, 2, 3, 3]);
  assert.equal(hits[3].mode, 'dying');
  assert.equal(hits[0].face, -1, 'po trafieniu pancerz obraca się do gracza');
  assert.ok(await g.page.evaluate(() => Game.level.things.some(x => x.type === 'heart' && x.miniDrop)), 'serce po 2. trafieniu');
  assert.deepEqual(g.errors, []);
});

test('krab: w spokoju obraca pancerz do gracza, utknięty kleszczami nie może się obrócić', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    m.go('idle'); m.timer = 9999; m.face = -1; m.turn = 0;
    p.x = m.x + m.w + 40; p.y = m.gy - 20; p.vx = 0;
    Engine.step(5);
    const early = m.face;
    Engine.step(70);
    const late = m.face;
    m.go('stuck'); m.stuckT = 60; m.t = 0; m.face = -1; m.turn = 0;
    p.x = m.x + m.w + 40;
    Engine.step(40);
    return { early, late, stuck: m.face, hint: m.def.hint(m).text };
  });
  assert.equal(r.early, -1, 'obrót nie jest natychmiastowy');
  assert.equal(r.late, 1, 'po chwili pancerz patrzy na gracza');
  assert.equal(r.stuck, -1, 'utknięty nie obraca się');
  assert.ok(r.hint.length > 0);
  assert.deepEqual(g.errors, []);
});

test('krab: szarża przeskoczona lub minięta kończy się utknięciem, a banan w plecy kończy się trafieniem', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); const m = Game.miniboss; m.timer = 1; });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    for (let i = 0; i < 600; i++) {
      p.x = m.mid; p.y = m.gy - 120; p.vy = 0; Engine.step(1);
      if (m.state === 'stuck') break;
    }
    if (m.state !== 'stuck') return { stuck: false };
    const out = { stuck: true, face: m.face, dir: m.dir, stuckT: m.stuckT };
    p.invuln = 0; p.hp = 3; p.x = m.x + 20; p.y = m.gy - 20; p.vy = 0;
    p.onGround = true; Engine.step(1);
    out.hpTouch = p.hp;
    p.y = m.gy - 200; p.vy = 0; p.invuln = 1e9;
    m.inv = 0; m.hurtT = 0;
    shootFrom(m.face > 0 ? -1 : 1);
    out.hit = m.hp;
    return out;
  });
  assert.ok(r.stuck);
  assert.equal(r.face, r.dir);
  assert.equal(r.hpTouch, 3, 'utknięty krab nie rani dotykiem z boku');
  assert.equal(r.hit, 3, 'banan od tyłu zdejmuje życie');
  assert.deepEqual(g.errors, []);
});

test('krab: zapowiedź szarży, utknięcie kleszczy w ścianie, wskok boli i nie zabija', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); const m = Game.miniboss; m.timer = 1; });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss;
    for (let i = 0; i < 400 && m.hp === 4; i++) {
      Game.players[0].x = m.mid; Game.players[0].y = m.gy - 120; Game.players[0].vy = 0;
      Engine.step(1);
      if (m.state === 'tele') { Game.paused = true; return { stop: true, tele: m.tele }; }
    }
    return { stop: false, tele: 0 };
  });
  assert.ok(r.stop);
  assert.ok(r.tele >= 26 && r.tele <= 30, 'zapowiedź ok. 0,5 s: ' + r.tele);
  await g.shot('krab-3-zapowiedz');
  const w = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss;
    for (let i = 0; i < 400; i++) {
      Game.players[0].x = m.mid; Game.players[0].y = m.gy - 120; Game.players[0].vy = 0;
      Engine.step(1);
      if (m.state === 'stuck' && m.t > 10) { Game.paused = true; break; }
    }
    return { stuckT: m.stuckT, state: m.state, phase: m.phase };
  });
  assert.equal(w.state, 'stuck');
  assert.equal(w.phase, 1);
  assert.equal(w.stuckT, 96, 'kleszcze w ścianie w fazie 1');
  await g.shot('krab-4-utkniety');
  const s = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss, p = Game.players[0];
    m.state = 'idle'; m.timer = 999; m.inv = 0;
    p.invuln = 0; p.hp = 3; p.x = m.x + 20; p.y = m.y - 14; p.prevFeet = m.y - 2; p.vy = 2;
    m.interact(Game);
    return { hp: p.hp, vy: p.vy, boss: m.hp };
  });
  assert.equal(s.hp, 2);
  assert.ok(s.vy < 0);
  assert.equal(s.boss, 4);
  const c = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    p.invuln = 0; p.hp = 3; p.x = m.x + 20; p.y = m.gy - 20; p.vy = 0; p.prevFeet = p.y + p.h;
    m.state = 'dash'; m.vx = 0;
    m.interact(Game);
    return { hp: p.hp, boss: m.hp };
  });
  assert.equal(c.hp, 2, 'szarża kosztuje kawałek tortu');
  assert.equal(c.boss, 4);
  assert.deepEqual(g.errors, []);
});

test('krab: bąbelki i fala piasku kosztują kawałek, banan pęka bąbel', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); });
  const b1 = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    m.go('idle'); m.timer = 999;
    p.invuln = 0; p.hp = 3; p.x = m.lo + 60; p.y = m.gy - 20; p.vy = 0;
    m.bubbles = [{ x: p.x, y: p.y + 5, w: 10, h: 10, vx: 1, vy: 0, life: 30 }];
    Engine.step(1);
    return { hp: p.hp, left: m.bubbles.length };
  });
  assert.equal(b1.hp, 2, 'bąbel kosztuje kawałek');
  assert.equal(b1.left, 0);
  const w1 = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    p.invuln = 0; p.hp = 3;
    m.waves = [{ x: p.x - 4, y: m.gy - 8, w: 14, h: 8, vx: 2.3, life: 30 }];
    Engine.step(1);
    return { hp: p.hp };
  });
  assert.equal(w1.hp, 2, 'fala piasku kosztuje kawałek');
  const pop = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    p.invuln = 0; p.hp = 3;
    m.waves = [];
    m.bubbles = [{ x: m.cx, y: m.y, w: 10, h: 10, vx: 1, vy: -1, life: 90 }];
    Game.boomerangs = [Object.assign(new Boomerang(p), { x: m.cx, y: m.y })];
    Engine.step(1);
    return { hp: p.hp, left: m.bubbles.length };
  });
  assert.equal(pop.hp, 3, 'pęknięty bąbel nie rani');
  assert.equal(pop.left, 0, 'banan pęka bąbel');
  assert.deepEqual(g.errors, []);
});

test('krab: po pokonaniu brama się otwiera, kopuła pęka, świeczka kończy poziom', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level;
    Game.boomerangs = [];
    for (let i = 0; i < 4; i++) { m.state = 'stuck'; m.stuckT = 50; m.t = 0; m.face = 1; m.inv = 0; m.hurtT = 0; shoot(); }
    Engine.step(52);
    Game.paused = true;
    return { mode: m.mode, gate: L.get(m.gateCol, 5), locked: L.candleLocked, dome: L.domeBreak };
  });
  assert.equal(r.mode, 'done');
  assert.equal(r.gate, '.');
  assert.equal(r.locked, false);
  assert.ok(r.dome > 0);
  await g.shot('krab-5-pokonany');
  const d = await g.page.evaluate(() => {
    Game.paused = false;
    const candle = Game.level.things.find(x => x.type === 'candle'), p = Game.players[0];
    p.x = candle.x; p.y = candle.y - 4; p.vy = 0; Engine.step(2);
    return { state: Game.state };
  });
  assert.equal(d.state, 'done');
  assert.deepEqual(g.errors, []);
});

test('krab: po porażce powrót do checkpointu, pełne zdrowie bossa i otwarta brama', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => {
    const m = Game.miniboss;
    Game.checkpointX = m.zx - 60; Game.checkpointY = m.gy - 40;
    fight();
    m.hp = 1; m.hits = 3;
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
  assert.equal(r.hp, 4);
  assert.equal(r.mode, 'sleep');
  assert.equal(r.gate, '.');
  assert.equal(r.locked, true);
  assert.ok(r.px < r.zx, 'gracz przed areną');
  assert.deepEqual(g.errors, []);
});

test('krab 2P: celuje w bliższego gracza, banan któregokolwiek wystarcza', async t => {
  const g = await arena(t, true);
  await g.page.evaluate(() => { fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, [a, b] = Game.players;
    a.invuln = b.invuln = 1e9;
    a.x = m.lo + 4; b.x = m.hi - 40; Engine.step(1);
    const n1 = m.nearest(Game) === b;
    a.x = m.x - 30; b.x = m.lo + 4;
    const n2 = m.nearest(Game) === a;
    m.state = 'stuck'; m.stuckT = 50; m.t = 0; m.face = 1; m.inv = 0;
    Game.boomerangs = [Object.assign(new Boomerang(b), { x: m.x + 10, y: m.y + 8 })];
    m.interact(Game);
    return { n1, n2, hp: m.hp, two: Game.players.length };
  });
  assert.equal(r.two, 2);
  assert.ok(r.n1 && r.n2);
  assert.equal(r.hp, 3);
  assert.deepEqual(g.errors, []);
});

test('krab: w fazie 2 strzela trzema bąbelkami, w fazie 3 podskakuje z falą piasku', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); });
  const fan = await g.page.evaluate(() => {
    const m = Game.miniboss;
    m.hits = 2; m.hp = 2; m.state = 'idle'; m.timer = 0;
    m.next = 'spit'; m.tele = 5; m.go('tele'); m.warn('x', 5);
    Engine.step(12);
    return { n: m.bubbles.length, phase: m.phase };
  });
  assert.equal(fan.phase, 2);
  assert.equal(fan.n, 3, 'trzy bąbelki w wachlarz');
  const slam = await g.page.evaluate(() => {
    const m = Game.miniboss;
    m.bubbles = []; m.waves = [];
    m.hits = 3; m.hp = 1; m.state = 'idle'; m.timer = 0;
    let sawJump = false, maxWaves = 0, landWin = 0;
    for (let i = 0; i < 1800; i++) {
      Game.players[0].x = m.mid; Game.players[0].y = m.gy - 160; Game.players[0].vy = 0;
      Engine.step(1);
      if (m.state === 'jump') sawJump = true;
      maxWaves = Math.max(maxWaves, m.waves.length);
      if (m.state === 'land') landWin = Math.max(landWin, m.stuckT);
    }
    return { sawJump, maxWaves, landWin };
  });
  assert.ok(slam.sawJump, 'podskok w fazie 3');
  assert.ok(slam.maxWaves >= 2, 'fala piasku po lądowaniu');
  assert.equal(slam.landWin, 60, 'kleszcze w piasku po skoku: ' + slam.landWin);
  assert.deepEqual(g.errors, []);
});

test('poziom beach-1: ostatni odcinek (od checkpointu 6) przez arenę sięga świeczki, a świeczka jest zamknięta kopułą', async t => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'beach-1'), false);
    const cp6 = Game.level.things.find(x => x.type === 'checkpoint' && x.n === 6);
    Game.level.start = { x: cp6.x / TS + 1, y: cp6.y / TS + 1 };
  });
  const r = await g.page.evaluate(`(${ANALYZE.toString()})()`);
  Object.assign(r, await g.page.evaluate(() => {
    const L = Game.level, a = L.things.find(x => x.type === 'arena'), c = L.things.find(x => x.type === 'candle');
    const cps = L.things.filter(x => x.type === 'checkpoint');
    let flat = true;
    for (let x = a.x / TS; x <= c.x / TS; x++) if (L.get(x, 27) !== 'G' || L.get(x, 26) !== '.') flat = false;
    return { locked: L.candleLocked, boss: a.boss, gap: c.x / TS - a.x / TS, cpBefore: Math.max(...cps.map(x => x.x)) < a.x, flat, wall: L.get(275, 20) };
  }));
  assert.deepEqual(r.errors, []);
  assert.equal(r.counts.arena, 1);
  assert.ok(r.reach.arena, 'strefa areny osiągalna');
  assert.ok(r.reach.candle, 'świeczka osiągalna przez arenę');
  assert.ok(r.reach.checkpoint7, 'checkpoint przed areną osiągalny');
  assert.equal(r.locked, true);
  assert.equal(r.boss, 'krab');
  assert.ok(r.gap >= 20 && r.gap <= 24, 'arena ok. 24 kafli: ' + r.gap);
  assert.ok(r.cpBefore, 'checkpoint przed areną');
  assert.ok(r.flat, 'arena to płaska ziemia bez kolców');
  assert.equal(r.wall, '#', 'ściana końcowa za areną');
  assert.deepEqual(g.errors, []);
});
