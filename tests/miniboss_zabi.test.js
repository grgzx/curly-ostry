const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');

async function arena(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(11);
    Game.start(LEVELS.findIndex(l => l.id === 'beach-2'), two);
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
    window.air = (lift = 40) => { const m = Game.miniboss; m.go('jump'); m.vx = 0; m.vy = 0; m.y = m.gy - m.h - lift; m.window = 0; m.inv = 0; m.hurtT = 0; };
    window.fromGround = (dx = 40) => {
      const m = Game.miniboss, p = Game.players[0];
      p.x = m.cx - dx - p.w / 2; p.y = m.gy - p.h; p.vy = 0; p.facing = 1;
      Game.boomerangs = [Object.assign(new Boomerang(p), { x: m.x - 20 })];
      for (let i = 0; i < 30 && Game.boomerangs.length && !Game.boomerangs[0].back; i++) { Game.boomerangs[0].update(Game.level); m.interact(Game); }
      return Game.boomerangs[0];
    };
    window.shoot = () => {
      const m = Game.miniboss, p = Game.players[0];
      Game.boomerangs = [Object.assign(new Boomerang(p), { x: m.x + 10, y: m.y + 8 })];
      m.interact(Game);
    };
  }, two);
  return g;
}

test('Żabi Król: wejście zamyka bramę, kopuła blokuje świeczkę', async t => {
  const g = await arena(t);
  const before = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level;
    toArena(); Game.paused = false; Engine.step(2);
    return { mode: m.mode, gate: L.get(m.gateCol, 5), locked: L.candleLocked, hp: m.hp, name: m.def.name };
  });
  assert.equal(before.mode, 'sleep');
  assert.equal(before.gate, '.');
  assert.equal(before.locked, true);
  assert.equal(before.hp, 4);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; Engine.step(30); Game.paused = true; });
  await g.shot('zabi-1-przed-wejsciem');
  const r = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss, L = Game.level, p = Game.players[0];
    p.invuln = 1e9;
    enter();
    const gate = L.get(m.gateCol, 25), mode = m.mode;
    Engine.step(70);
    p.x = m.gateCol * TS + TS + 2; p.vx = -3; Engine.step(20);
    return { gate, mode, after: m.mode, px: p.x, lo: m.lo };
  });
  assert.equal(r.gate, 'B');
  assert.equal(r.mode, 'wake');
  assert.equal(r.after, 'fight');
  assert.ok(r.px >= r.lo - 1, 'nie da się wyjść za bramę');
  const c = await g.page.evaluate(() => {
    Engine.step(80);
    const candle = Game.level.things.find(x => x.type === 'candle'), p = Game.players[0];
    Game.paused = false;
    p.x = candle.x; p.y = candle.y - 4; p.vy = 0; Engine.step(2);
    return { state: Game.state, taken: candle.taken, cam: Camera.x, ax: Game.miniboss.ax };
  });
  assert.equal(c.state, 'play');
  assert.equal(c.taken, false);
  assert.ok(Math.abs(c.cam - c.ax) < 6, 'kamera zablokowana na arenie');
  assert.deepEqual(g.errors, []);
});

test('Żabi Król: banan na ziemi i przy skoku nisko odbija się, w szczycie skoku zdejmuje 1, cztery trafienia go powalają', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); Game.paused = true; });
  const a = await g.page.evaluate(() => {
    const m = Game.miniboss;
    m.go('idle'); m.timer = 999; m.window = 0; m.inv = 0;
    shoot();
    const ground = { hp: m.hp, reflect: m.reflectT, back: Game.boomerangs[0].back };
    air(3); m.vy = -4;
    fromGround(); const low = { hp: m.hp, reflect: m.reflectT };
    m.reflectT = 0;
    air(90);
    fromGround(); const high = { hp: m.hp };
    air(24); const hint = m.def.hint(m).text;
    const ok = fromGround(); const mid = { hp: m.hp, back: ok.back };
    return { ground, low, high, mid, hint };
  });
  assert.equal(a.ground.hp, 4);
  assert.ok(a.ground.reflect > 0 && a.ground.back);
  assert.equal(a.low.hp, 4);
  assert.ok(a.low.reflect > 0);
  assert.equal(a.high.hp, 4, 'banan z ziemi nie sięga żaby wysoko w górze');
  assert.equal(a.mid.hp, 3, 'banan rzucony z ziemi trafia żabę w szczycie skoku');
  assert.ok(a.mid.back);
  assert.match(a.hint, /BANAN/);
  await g.shot('zabi-2-szczyt-skoku');
  const hits = await g.page.evaluate(() => {
    const m = Game.miniboss, out = [];
    m.hp = 4; m.hits = 0;
    for (let i = 0; i < 4; i++) {
      air(40);
      shoot();
      out.push({ hp: m.hp, phase: m.phase, mode: m.mode, back: Game.boomerangs[0].back });
    }
    return out;
  });
  assert.deepEqual(hits.map(h => h.hp), [3, 2, 1, 0]);
  assert.deepEqual(hits.map(h => h.phase), [1, 2, 3, 3]);
  assert.ok(hits.every(h => h.back), 'banan wraca do gracza');
  assert.equal(hits[3].mode, 'dying');
  assert.ok(await g.page.evaluate(() => Game.level.things.some(x => x.type === 'heart' && x.miniDrop)), 'serce po 2. trafieniu');
  assert.deepEqual(g.errors, []);
});

test('Żabi Król: skok ma zapowiedź, w locie kapelusz zielenieje tylko w szczycie, lądowanie puszcza fale, wskok boli i nie zabija', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); const m = Game.miniboss; m.timer = 1; m.last = 'tongue'; });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss;
    for (let i = 0; i < 600; i++) {
      Game.players[0].x = m.mid; Game.players[0].y = m.gy - 120; Game.players[0].vy = 0;
      Engine.step(1);
      if (m.state === 'tele' && (m.next === 'far' || m.next === 'aim') && m.t > 12) { Game.paused = true; return { stop: true, tele: m.tele, warn: m.warnText, win: m.window }; }
    }
    return { stop: false };
  });
  assert.ok(r.stop);
  assert.ok(r.tele >= 26 && r.tele <= 36, 'zapowiedź ok. 0,5 s: ' + r.tele);
  assert.equal(r.warn, 'SKOK!');
  assert.equal(r.win, 0, 'przy zapowiedzi okno zamknięte');
  await g.shot('zabi-3-zapowiedz-skoku');
  const w = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss;
    const x0 = m.cx;
    let jumped = false, open = 0, air = 0, lowOpen = 0, waves = 0, maxLift = 0, grounded = 0;
    for (let i = 0; i < 300; i++) {
      Game.players[0].x = m.mid; Game.players[0].y = m.gy - 120; Game.players[0].vy = 0;
      Engine.step(1);
      if (m.state === 'jump') {
        jumped = true; air++;
        const lift = m.gy - (m.y + m.h);
        maxLift = Math.max(maxLift, lift);
        if (m.window > 0) open++;
        if (lift < 4 && m.window > 0) lowOpen++;
      } else if (jumped && m.window > 0) grounded++;
      waves = Math.max(waves, m.waves.length);
      if (jumped && m.state === 'idle' && m.waves.length) { Game.paused = true; break; }
    }
    return { jumped, open, air, lowOpen, waves, grounded, maxLift, moved: Math.abs(m.cx - x0) };
  });
  assert.ok(w.jumped);
  assert.ok(w.open > 8 && w.open < w.air, 'okno tylko w części skoku: ' + w.open + '/' + w.air);
  assert.equal(w.lowOpen, 0);
  assert.equal(w.grounded, 0, 'na ziemi okno zamknięte');
  assert.equal(w.waves, 2, 'dwie fale po lądowaniu');
  assert.ok(w.maxLift > 30, 'żaba odrywa się od ziemi: ' + w.maxLift);
  await g.shot('zabi-4-fale-po-ladowaniu');
  const s = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss, p = Game.players[0];
    m.state = 'idle'; m.timer = 999; m.window = 0; m.inv = 0; m.waves = [];
    p.invuln = 0; p.hp = 3; p.x = m.x + 14; p.y = m.y - 14; p.prevFeet = m.y - 2; p.vy = 2;
    m.interact(Game);
    return { hp: p.hp, vy: p.vy, boss: m.hp };
  });
  assert.equal(s.hp, 2);
  assert.ok(s.vy < 0);
  assert.equal(s.boss, 4);
  assert.deepEqual(g.errors, []);
});

test('Żabi Król: fala po lądowaniu boli (jeden kawałek), da się ją przeskoczyć', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { fight(); Game.players[0].invuln = 1e9; });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    Game.enemies.forEach(e => e.dead = true);
    m.x = m.lo + 20; m.y = m.gy - m.h; m.vx = 0; m.vy = 0; m.go('idle'); m.timer = 9999;
    m.waves = [{ x: m.cx + 24, x0: m.cx + 24, d: 1 }];
    p.x = m.cx + 70; p.y = m.gy - p.h; p.vx = 0; p.vy = 0; p.invuln = 0; p.hp = 3;
    for (let i = 0; i < 80; i++) { p.x = m.cx + 70; p.vx = 0; Engine.step(1); }
    const hit = p.hp;
    m.waves = [{ x: m.cx + 24, x0: m.cx + 24, d: 1 }];
    p.invuln = 0; p.hp = 3; p.y = m.gy - p.h; p.vy = 0; p.onGround = true;
    for (let i = 0; i < 80; i++) {
      p.x = m.cx + 70; p.vx = 0;
      const w = m.waves[0];
      if (w && p.onGround && w.x > p.cx - 34 && w.x < p.cx - 20) Engine.virtualPress('KeyW');
      else if (!p.onGround) Engine.virtualPress('KeyW');
      else Engine.virtualRelease('KeyW');
      Engine.step(1);
    }
    Engine.virtualRelease('KeyW');
    return { hit, jumped: p.hp, left: m.waves.length };
  });
  assert.equal(r.hit, 2, 'fala zabiera jeden kawałek');
  assert.equal(r.jumped, 3, 'przeskok ratuje');
  assert.deepEqual(g.errors, []);
});

test('Żabi Król: język boli (jeden kawałek) i da się go przeskoczyć', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { fight(); Game.players[0].invuln = 1e9; });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    Game.enemies.forEach(e => e.dead = true);
    m.x = m.lo + 20; m.y = m.gy - m.h; m.dir = 1; m.vx = 0; m.vy = 0;
    m.go('tele'); m.next = 'tongue'; m.seq = []; m.tele = 30; m.last = 'tongue';
    p.x = m.cx + 60; p.y = m.gy - p.h; p.vx = 0; p.vy = 0;
    const out = { sawTongue: false };
    for (let i = 0; i < 120; i++) {
      p.x = m.cx + 60; p.y = Math.min(p.y, m.gy - p.h); p.vx = 0;
      if (i === 5) p.invuln = 0, p.hp = 3;
      Engine.step(1);
      if (m.state === 'tongue') out.sawTongue = true;
    }
    out.hp = p.hp;
    return out;
  });
  assert.ok(r.sawTongue);
  assert.equal(r.hp, 2, 'język zabiera jeden kawałek');
  const j = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    m.go('idle'); m.timer = 999; m.vx = 0; m.x = m.lo + 20; m.y = m.gy - m.h; m.dir = 1;
    p.invuln = 0; p.hp = 3; p.vx = 0; p.vy = 0; p.x = m.cx + 60; p.y = m.gy - p.h; Engine.step(2);
    m.go('tele'); m.next = 'tongue'; m.seq = []; m.tele = 30;
    for (let i = 0; i < 90; i++) {
      p.x = m.cx + 60; p.vx = 0;
      if (m.state === 'tele' && m.t === 26) { p.vy = JUMP_V; p.onGround = false; p.y -= 1; }
      Engine.step(1);
    }
    return { hp: p.hp };
  });
  assert.equal(j.hp, 3, 'skok nad językiem ratuje');
  assert.deepEqual(g.errors, []);
});

test('Żabi Król: po pokonaniu brama się otwiera, kopuła pęka, świeczka kończy poziom', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level;
    Game.boomerangs = [];
    for (let i = 0; i < 4; i++) { air(40); shoot(); }
    Engine.step(52);
    Game.paused = true;
    return { mode: m.mode, gate: L.get(m.gateCol, 25), locked: L.candleLocked, dome: L.domeBreak };
  });
  assert.equal(r.mode, 'done');
  assert.equal(r.gate, '.');
  assert.equal(r.locked, false);
  assert.ok(r.dome > 0);
  await g.shot('zabi-5-pokonany-kopula-peka');
  const d = await g.page.evaluate(() => {
    Game.paused = false;
    const candle = Game.level.things.find(x => x.type === 'candle'), p = Game.players[0];
    p.x = candle.x; p.y = candle.y - 4; p.vy = 0; Engine.step(2);
    return { state: Game.state };
  });
  assert.equal(d.state, 'done');
  assert.deepEqual(g.errors, []);
});

test('Żabi Król: po porażce powrót do checkpointu, pełne zdrowie bossa i otwarta brama', async t => {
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
    return { state: Game.state, hp: m.hp, mode: m.mode, gate: L.get(m.gateCol, 25), locked: L.candleLocked, px: p.x, zx: m.zx };
  });
  assert.equal(r.state, 'play');
  assert.equal(r.hp, 4);
  assert.equal(r.mode, 'sleep');
  assert.equal(r.gate, '.');
  assert.equal(r.locked, true);
  assert.ok(r.px < r.zx, 'gracz przed areną');
  assert.deepEqual(g.errors, []);
});

test('Żabi Król 2P: celuje w bliższego gracza, banan któregokolwiek wystarcza', async t => {
  const g = await arena(t, true);
  await g.page.evaluate(() => { fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, [a, b] = Game.players;
    a.invuln = b.invuln = 1e9;
    a.x = m.lo + 4; b.x = m.hi - 20; Engine.step(1);
    const n1 = m.nearest(Game) === b;
    a.x = m.x - 30; b.x = m.lo + 4;
    const n2 = m.nearest(Game) === a;
    m.go('idle'); m.timer = 0; m.last = 'tongue'; m.hits = 0;
    a.x = m.hi - 40; a.y = m.gy - a.h; b.x = m.lo + 4; b.y = m.gy - b.h;
    let tx = null;
    for (let i = 0; i < 200 && tx === null; i++) { Engine.step(1); if (m.state === 'tele' && m.seq && m.seq.length) tx = m.tx; }
    air(40);
    Game.boomerangs = [Object.assign(new Boomerang(b), { x: m.x + 10, y: m.y + 8 })];
    m.interact(Game);
    return { n1, n2, hp: m.hp, two: Game.players.length, tx, mid: m.mid, ax: a.cx };
  });
  assert.equal(r.two, 2);
  assert.ok(r.n1 && r.n2);
  assert.equal(r.hp, 3);
  assert.ok(r.tx !== null, 'boss wybrał cel skoku');
  assert.deepEqual(g.errors, []);
});

test('Żabi Król: w fazie 2–3 przywołuje żaby (maks. 2), a w fazie 3 skacze trzy razy pod rząd', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { fight(); Game.players[0].invuln = 1e9; });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss;
    m.hits = 2; m.hp = 2; m.state = 'idle'; m.timer = 0;
    let max = 0, triple = false, hops = 0, prev = '', seq = 0;
    for (let i = 0; i < 4000; i++) {
      Game.players[0].x = m.mid; Game.players[0].y = m.gy - 160; Game.players[0].vy = 0;
      Engine.step(1);
      max = Math.max(max, Game.enemies.filter(e => e.helper && !e.dead).length);
      if (m.state === 'jump' && prev !== 'jump') hops++;
      if (m.state === 'idle') { if (hops >= 3) triple = true; hops = 0; }
      prev = m.state;
      if (m.hits === 2 && i === 2000) { m.hits = 3; m.hp = 1; }
    }
    return { max, triple, summoned: Game.enemies.some(e => e.helper) };
  });
  assert.equal(r.max, 2);
  assert.ok(r.triple, 'trzy skoki pod rząd w fazie 3');
  assert.deepEqual(g.errors, []);
});

test('poziom beach-2: ostatni odcinek (od checkpointu 7) przez arenę sięga świeczki, arena to płaska ziemia', async t => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'beach-2'), false);
    const cp = Game.level.things.find(x => x.type === 'checkpoint' && x.n === 7);
    Game.level.start = { x: cp.x / TS + 1, y: cp.y / TS + 1 };
  });
  const r = await g.page.evaluate(`(${ANALYZE.toString()})()`);
  Object.assign(r, await g.page.evaluate(() => {
    const L = Game.level, a = L.things.find(x => x.type === 'arena'), c = L.things.find(x => x.type === 'candle');
    const cps = L.things.filter(x => x.type === 'checkpoint');
    const ax = a.x / TS, gy = a.y / TS + 1;
    let flat = true;
    for (let x = ax; x <= c.x / TS; x++) if (L.get(x, gy) !== 'G' || L.get(x, gy - 1) !== '.' || L.get(x, gy - 4) !== '.') flat = false;
    let entry = true;
    for (let x = ax - 8; x < ax; x++) if (L.get(x, gy) !== 'G' || L.get(x, gy - 1) !== '.' || L.get(x, gy - 3) !== '.') entry = false;
    return { locked: L.candleLocked, boss: a.boss, gap: c.x / TS - ax, cpBefore: Math.max(...cps.map(x => x.x)) < a.x, flat, entry, wall: L.get(ax + 23, gy - 1) };
  }));
  assert.deepEqual(r.errors, []);
  assert.equal(r.counts.arena, 1);
  assert.ok(r.reach.arena, 'strefa areny osiągalna');
  assert.ok(r.reach.candle, 'świeczka osiągalna przez arenę');
  assert.ok(r.reach.checkpoint7, 'checkpoint przed areną osiągalny');
  assert.equal(r.locked, true);
  assert.equal(r.boss, 'zabi');
  assert.ok(r.gap >= 20 && r.gap <= 24, 'arena ok. 24 kafli: ' + r.gap);
  assert.ok(r.cpBefore, 'checkpoint przed areną');
  assert.ok(r.flat, 'arena to płaska ziemia bez kolców');
  assert.ok(r.entry, 'przed areną jest ziemia, wejście nie jest zasłonięte');
  assert.equal(r.wall, '#', 'ściana końcowa');
  assert.deepEqual(g.errors, []);
});
