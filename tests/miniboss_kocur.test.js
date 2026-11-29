const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');


async function arena(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(7);
    Game.start(LEVELS.findIndex(l => l.id === 'city-1'), two);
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

test('kocur: wejście w strefę zamyka bramę, kopuła blokuje świeczkę', async t => {
  const g = await arena(t);
  const before = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level;
    toArena(); Game.paused = false; Engine.step(2);
    return { mode: m.mode, gate: L.get(m.gateCol, 5), locked: L.candleLocked, hp: m.hp };
  });
  assert.equal(before.mode, 'sleep');
  assert.equal(before.gate, '.');
  assert.equal(before.locked, true);
  assert.equal(before.hp, 5);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; Engine.step(30); Game.paused = true; });
  await g.shot('kocur-1-przed-wejsciem');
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

test('kocur: poza oknem banan odbija się, w oknie zdejmuje 1; pięć trafień go powala', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); Game.paused = true; });
  const a = await g.page.evaluate(() => {
    const m = Game.miniboss;
    m.go('idle'); m.timer = 999; m.window = 0; m.inv = 0;
    shoot();
    return { hp: m.hp, reflect: m.reflectT };
  });
  assert.equal(a.hp, 5);
  assert.ok(a.reflect > 0);
  await g.shot('kocur-4-odbicie-banana');
  const hits = await g.page.evaluate(() => {
    const m = Game.miniboss, out = [];
    for (let i = 0; i < 5; i++) {
      m.state = 'stun'; m.window = 50; m.inv = 0; m.hurtT = 0;
      shoot();
      out.push({ hp: m.hp, phase: m.phase, mode: m.mode });
    }
    return out;
  });
  assert.deepEqual(hits.map(h => h.hp), [4, 3, 2, 1, 0]);
  assert.deepEqual(hits.map(h => h.phase), [1, 2, 2, 3, 3]);
  assert.equal(hits[4].mode, 'dying');
  assert.ok(await g.page.evaluate(() => Game.level.things.some(x => x.type === 'heart' && x.miniDrop)), 'serce po 2. trafieniu');
  assert.deepEqual(g.errors, []);
});

test('kocur: zapowiedź ataku i okno po pudle, wskok boli i nie zabija', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); const m = Game.miniboss; m.timer = 1; });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss;
    for (let i = 0; i < 400 && m.hp === 5; i++) {
      Game.players[0].x = m.mid; Game.players[0].y = m.gy - 120; Game.players[0].vy = 0;
      Engine.step(1);
      if (m.state === 'tele') { Game.paused = true; return { stop: true }; }
    }
    return { stop: false };
  });
  assert.ok(r.stop, 'każdy atak ma zapowiedź');
  await g.shot('kocur-2-zapowiedz');
  const w = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss;
    let maxWindow = 0;
    for (let i = 0; i < 400; i++) {
      Game.players[0].x = m.mid; Game.players[0].y = m.gy - 120; Game.players[0].vy = 0;
      Engine.step(1);
      maxWindow = Math.max(maxWindow, m.window);
      if (m.state === 'stun' && m.window > 60) { Game.paused = true; break; }
    }
    return { maxWindow, state: m.state };
  });
  assert.equal(w.state, 'stun', 'pudło kończy się ogłuszeniem');
  assert.ok(w.maxWindow >= 125 && w.maxWindow <= 135, 'okno podatności w fazie 1: ' + w.maxWindow);
  await g.shot('kocur-3-okno-podatnosci');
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
  assert.equal(s.boss, 5);
  assert.deepEqual(g.errors, []);
});

test('kocur: po pokonaniu brama się otwiera, kopuła pęka, świeczka kończy poziom', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level;
    Game.boomerangs = [];
    for (let i = 0; i < 5; i++) { m.state = 'stun'; m.window = 50; m.inv = 0; m.hurtT = 0; shoot(); }
    Engine.step(52);
    Game.paused = true;
    return { mode: m.mode, gate: L.get(m.gateCol, 5), locked: L.candleLocked, dome: L.domeBreak };
  });
  assert.equal(r.mode, 'done');
  assert.equal(r.gate, '.');
  assert.equal(r.locked, false);
  assert.ok(r.dome > 0);
  await g.shot('kocur-5-pokonany-kopula-peka');
  const d = await g.page.evaluate(() => {
    Game.paused = false;
    const candle = Game.level.things.find(x => x.type === 'candle'), p = Game.players[0];
    p.x = candle.x; p.y = candle.y - 4; p.vy = 0; Engine.step(2);
    return { state: Game.state };
  });
  assert.equal(d.state, 'done');
  assert.deepEqual(g.errors, []);
});

test('kocur: po porażce powrót do checkpointu, pełne zdrowie bossa i otwarta brama', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => {
    const m = Game.miniboss, cp = Game.level.things.find(x => x.type === 'checkpoint' && x.n === 7);
    Game.checkpointX = cp.x; Game.checkpointY = cp.y;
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
  assert.equal(r.hp, 5);
  assert.equal(r.mode, 'sleep');
  assert.equal(r.gate, '.');
  assert.equal(r.locked, true);
  assert.ok(r.px < r.zx, 'gracz przed areną');
  assert.deepEqual(g.errors, []);
});

test('kocur 2P: celuje w bliższego gracza, banan któregokolwiek wystarcza', async t => {
  const g = await arena(t, true);
  await g.page.evaluate(() => { fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, [a, b] = Game.players;
    a.invuln = b.invuln = 1e9;
    a.x = m.lo + 4; b.x = Math.min(m.hi - 20, m.cx + 40); Engine.step(1);
    const n1 = m.nearest(Game) === b;
    a.x = Math.max(m.lo + 4, m.cx - 40); b.x = m.lo + 4; Engine.step(1);
    const n2 = m.nearest(Game) === a;
    m.state = 'stun'; m.window = 50; m.inv = 0;
    Game.boomerangs = [Object.assign(new Boomerang(b), { x: m.x + 10, y: m.y + 8 })];
    m.interact(Game);
    return { n1, n2, hp: m.hp, two: Game.players.length };
  });
  assert.equal(r.two, 2);
  assert.ok(r.n1 && r.n2);
  assert.equal(r.hp, 4);
  assert.deepEqual(g.errors, []);
});

test('kocur: na kominach od pierwszej sekundy walki siedzą dwie kopie, nie mają hitboxu i znikają przy skoku', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); Game.paused = true; });
  const r = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss;
    m.go('idle'); m.timer = 200;
    Engine.step(30);
    Game.paused = true;
    const ps = [0, 1, 2].map(i => m.lo + (4 + i * 5) * TS + 8);
    return { n: m.ghosts.length, mode: m.ghostMode, alpha: m.ghosts.map(x => x.a), pockets: m.ghosts.map(x => ps.findIndex(c => Math.abs(c - (x.x + m.w / 2)) < 1)), mine: ps.findIndex(c => Math.abs(c - m.cx) < 1) };
  });
  assert.equal(r.n, 2);
  assert.equal(r.mode, 'perch');
  assert.ok(r.alpha.every(a => a > 0.9));
  assert.ok(r.pockets.every(i => i >= 0) && !r.pockets.includes(r.mine), 'kopie na innych kominach niż prawdziwy');
  await g.shot('kocur-6-kopie-na-kominach');
  const h = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss, p = Game.players[0], gh = m.ghosts[0];
    p.invuln = 0; p.hp = 3; p.x = gh.x + 10; p.y = gh.y + 2; p.vy = 0; p.prevFeet = gh.y + 40;
    m.timer = 200; Engine.step(2);
    const hp = p.hp;
    m.go('tele'); m.next = 'pounce'; m.tele = 1;
    Engine.step(3);
    return { hp, after: m.ghosts.length, state: m.state };
  });
  assert.equal(h.hp, 3, 'kopia nie rani');
  assert.equal(h.after, 0, 'skok kota rozwiewa kopie');
  assert.deepEqual(g.errors, []);
});

test('kocur: w oknie dwie kopie stoją w innych kieszeniach; banan w kopię nie rani i ją rozwiewa, w prawdziwego rani', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); Game.paused = true; });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    m.go('idle'); m.timer = 999; m.inv = 0;
    // prawdziwy na ziemi w kieszeni 1, gracz w kieszeni 0
    const ch = i => m.lo + (4 + i * 5) * TS + 8;
    m.x = ch(1) + 8 + 4; m.y = m.gy - m.h; m.vy = 0; m.dir = -1;
    p.x = m.lo + 20; p.y = m.gy - p.h; p.vy = 0;
    m.state = 'stun'; m.t = 0; m.window = 120; Game.paused = false; Engine.step(1); Game.paused = true;
    const pocket = x => [0, 1, 2].filter(i => x > ch(i)).length;
    const out = { n: m.ghosts.length, real: pocket(m.cx), ghosts: m.ghosts.map(x => pocket(x.x + m.w / 2)), win: m.window };
    // banan w kopię z kieszeni gracza
    const gh = m.ghosts.find(x => pocket(x.x + m.w / 2) === 0);
    Game.boomerangs = [Object.assign(new Boomerang(p), { x: gh.x + 10, y: gh.y + 8 })];
    m.interact(Game);
    out.afterGhost = { hp: m.hp, ghosts: m.ghosts.length, back: Game.boomerangs[0].back, win: m.window };
    // banan w prawdziwego
    Game.boomerangs = [Object.assign(new Boomerang(p), { x: m.x + 10, y: m.y + 8 })];
    m.interact(Game);
    out.afterReal = { hp: m.hp };
    return out;
  });
  assert.equal(r.n, 2);
  assert.ok(!r.ghosts.includes(r.real), 'kopie nie stoją w kieszeni prawdziwego');
  assert.ok(r.ghosts.includes(0), 'jedna kopia w kieszeni gracza');
  assert.equal(r.afterGhost.hp, 5);
  assert.equal(r.afterGhost.ghosts, 1);
  assert.ok(r.afterGhost.back);
  assert.ok(r.afterGhost.win > 0, 'okno trwa po trafieniu kopii');
  assert.equal(r.afterReal.hp, 4);
  await g.shot('kocur-7-kopie-w-oknie');
  const gone = await g.page.evaluate(() => {
    const m = Game.miniboss;
    Game.paused = false; Engine.step(70);
    return { state: m.state, ghosts: m.ghosts.length };
  });
  assert.equal(gone.ghosts, 0, 'po trafieniu kopie znikają');
  assert.deepEqual(g.errors, []);
});

test('kocur 2P: kopia staje w kieszeni bliższego gracza, a banan drugiego gracza rani prawdziwego', async t => {
  const g = await arena(t, true);
  await g.page.evaluate(() => { fight(); Game.paused = true; });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, [a, b] = Game.players;
    a.invuln = b.invuln = 1e9;
    const ch = i => m.lo + (4 + i * 5) * TS + 8;
    const pocket = x => [0, 1, 2].filter(i => x > ch(i)).length;
    m.go('idle'); m.timer = 999; m.inv = 0;
    m.x = ch(0) + 12; m.y = m.gy - m.h; m.vy = 0;
    a.x = m.hi - 40; b.x = m.hi - 20; a.y = b.y = m.gy - a.h;
    m.state = 'stun'; m.t = 0; m.window = 120; Game.paused = false; Engine.step(1); Game.paused = true;
    const out = { real: pocket(m.cx), ghosts: m.ghosts.map(x => pocket(x.x + m.w / 2)) };
    Game.boomerangs = [Object.assign(new Boomerang(b), { x: m.x + 10, y: m.y + 8 })];
    m.interact(Game);
    out.hp = m.hp;
    return out;
  });
  assert.equal(r.real, 1);
  assert.ok(r.ghosts.includes(3), 'kopia w kieszeni graczy: ' + JSON.stringify(r));
  assert.equal(r.hp, 4);
  assert.deepEqual(g.errors, []);
});

test('kocur: w fazie 3 woła dwa koty (maks. 2) i dotyk z boku kosztuje kawałek tortu', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { fight(); Game.players[0].invuln = 1e9; });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss;
    m.hits = 4; m.hp = 1; m.state = 'idle'; m.timer = 0; m.summonCd = 0;
    let max = 0, summoned = false;
    for (let i = 0; i < 1500; i++) {
      Game.players[0].x = m.mid; Game.players[0].y = m.gy - 160; Game.players[0].vy = 0;
      Engine.step(1);
      const n = Game.enemies.filter(e => e.helper && !e.dead).length;
      if (n > 0) summoned = true;
      max = Math.max(max, n);
      if (summoned && max >= 2 && m.summonCd > 0) break;
    }
    return { max, summoned };
  });
  assert.ok(r.summoned, 'koty zostały przywołane');
  assert.equal(r.max, 2, 'maksymalnie dwa koty naraz');
  const hurt = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    Game.enemies.forEach(e => e.dead = true);
    p.invuln = 0; p.hp = 3; p.x = m.x + 24; p.y = m.y - 2; p.vy = 0; p.prevFeet = m.y + 40;
    m.state = 'pounce'; m.vx = 0;
    m.interact(Game);
    return p.hp;
  });
  assert.equal(hurt, 2);
  assert.deepEqual(g.errors, []);
});

test('poziom city-1: ostatni odcinek (od checkpointu 7) przez arenę sięga świeczki zamkniętej kopułą', async t => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'city-1'), false);
    const cp7 = Game.level.things.find(x => x.type === 'checkpoint' && x.n === 7);
    Game.level.start = { x: cp7.x / TS + 1, y: cp7.y / TS + 1 };
  });
  const r = await g.page.evaluate(`(${ANALYZE.toString()})()`);
  Object.assign(r, await g.page.evaluate(() => {
    const L = Game.level, a = L.things.find(x => x.type === 'arena'), c = L.things.find(x => x.type === 'candle');
    const cps = L.things.filter(x => x.type === 'checkpoint');
    const ax = a.x / TS, cx = c.x / TS;
    let flat = true, chimneys = [];
    for (let x = ax + 2; x <= cx; x++) {
      if (L.get(x, 13) !== 'G') flat = false;
      if (L.get(x, 12) !== '.' && L.get(x, 12) !== '#') flat = false;
      if (L.get(x, 12) === '#') chimneys.push(x);
    }
    return {
      locked: L.candleLocked, boss: a.boss, gap: cx - ax,
      cpBefore: Math.max(...cps.map(x => x.x)) < a.x, flat, chimneys,
      wall: L.get(ax + 23, 5), hp: MINIBOSSES.kocur.hp,
      wantChimneys: [ax + 6, ax + 11, ax + 16],
    };
  }));
  assert.deepEqual(r.errors, []);
  assert.equal(r.counts.arena, 1);
  assert.ok(r.reach.arena, 'strefa areny osiągalna');
  assert.ok(r.reach.candle, 'świeczka osiągalna przez arenę');
  assert.ok(r.reach.checkpoint7, 'checkpoint przed areną osiągalny');
  assert.equal(r.locked, true);
  assert.equal(r.boss, 'kocur');
  assert.equal(r.hp, 5);
  assert.ok(r.gap >= 20 && r.gap <= 24, 'arena ok. 24 kafli: ' + r.gap);
  assert.ok(r.cpBefore, 'checkpoint przed areną');
  assert.ok(r.flat, 'podłoga areny płaska, poza kominami pusto');
  assert.deepEqual(r.chimneys, r.wantChimneys, 'trzy kominy w równych odstępach');
  assert.equal(r.wall, '#', 'stała ściana za świeczką');
  assert.deepEqual(g.errors, []);
});
