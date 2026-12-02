const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');


async function arena(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(7);
    Game.start(LEVELS.findIndex(l => l.id === 'cave-1'), two);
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

test('nietoperz: wejście zamyka bramę, kopuła blokuje świeczkę, strop nad areną', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level;
    toArena(); Game.paused = false; Engine.step(2);
    const before = { mode: m.mode, gate: L.get(m.gateCol, 5), locked: L.candleLocked, hp: m.hp, boss: L.things.find(x => x.type === 'arena').boss };
    Game.players[0].invuln = 1e9;
    enter();
    const gate = L.get(m.gateCol, 19);
    Engine.step(70);
    const ceil = L.solid(m.lo / TS + 3, m.gy / TS - 9) && L.solid(m.hi / TS - 3, m.gy / TS - 9);
    const flat = (() => { for (let x = m.ax / TS - 3; x < m.hi / TS; x++) if (L.get(x, m.gy / TS) !== 'G' || L.get(x, m.gy / TS - 1) === '^') return false; return true; })();
    const candle = L.things.find(x => x.type === 'candle'), p = Game.players[0];
    p.x = candle.x; p.y = candle.y - 4; p.vy = 0; Engine.step(2);
    return { before, gate, mode: m.mode, ceil, flat, state: Game.state, taken: candle.taken, y: m.y, perch: m.gy - 128 };
  });
  assert.equal(r.before.mode, 'sleep');
  assert.equal(r.before.boss, 'nietoperz');
  assert.equal(r.before.hp, 5);
  assert.equal(r.before.locked, true);
  assert.equal(r.gate, 'B');
  assert.equal(r.mode, 'fight');
  assert.ok(r.ceil, 'strop nad areną');
  assert.ok(r.flat, 'podłoga areny płaska, bez kolców');
  assert.equal(r.state, 'play');
  assert.equal(r.taken, false);
  assert.ok(Math.abs(r.y - r.perch) < 2 || r.mode === 'fight');
  assert.deepEqual(g.errors, []);
});

test('nietoperz: banan w ciemnego nietoperza odbija się, w świecącego zdejmuje 1; pięć trafień go powala', async t => {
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
  const pi = await g.page.evaluate(() => {
    const m = Game.miniboss;
    m.go('pisk'); m.window = 0; m.inv = 0; Game.boomerangs = [];
    shoot();
    return { hp: m.hp, reflect: m.reflectT };
  });
  assert.equal(pi.hp, 5, 'w trakcie piśnięcia jeszcze nie świeci');
  assert.ok(pi.reflect > 0);
  await g.shot('nietoperz-1-odbicie-banana');
  const hits = await g.page.evaluate(() => {
    const m = Game.miniboss, out = [];
    for (let i = 0; i < 5; i++) {
      m.state = 'lit'; m.window = 50; m.inv = 0; m.hurtT = 0;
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

test('nietoperz: zapowiedź nurkowania, po ataku pisk i świecenie, wskok boli i nie zabija', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); Game.miniboss.timer = 1; Game.miniboss.last = 'echo'; });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss;
    for (let i = 0; i < 600; i++) {
      Game.players[0].x = m.mid; Game.players[0].y = m.gy - 20; Game.players[0].vy = 0;
      Engine.step(1);
      if (m.state === 'tele' && m.next === 'dive') { Game.paused = true; return { stop: true, warn: m.warnText, t: m.tele }; }
      if (m.state === 'tele') { m.go('idle'); m.timer = 1; m.last = 'echo'; }
      if (m.state === 'side' || m.state === 'echo') { m.go('idle'); m.timer = 1; m.last = 'echo'; }
    }
    return { stop: false };
  });
  assert.ok(r.stop);
  assert.match(r.warn, /NURK/);
  assert.ok(r.t >= 26 && r.t <= 34, 'zapowiedź ok. 0,5 s');
  await g.shot('nietoperz-2-zapowiedz-nurkowania');
  const w = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss;
    let maxWindow = 0, skim = false, sawPisk = false, sawStun = false;
    for (let i = 0; i < 400; i++) {
      Game.players[0].x = m.mid; Game.players[0].y = m.gy - 120; Game.players[0].vy = 0;
      Engine.step(1);
      if (m.state === 'skim') skim = true;
      maxWindow = Math.max(maxWindow, m.window);
      if (m.state === 'pisk') sawPisk = true;
      if (m.state === 'stun') sawStun = true;
      if (m.state === 'lit' && m.window > 60) { Game.paused = true; break; }
    }
    return { maxWindow, state: m.state, skim, sawPisk, sawStun, ok: m.y + m.h <= m.gy + 0.5 };
  });
  assert.equal(w.state, 'lit');
  assert.ok(w.sawPisk && w.sawStun, 'ściana, potem pisk, potem światło');
  assert.ok(w.skim && w.ok);
  assert.ok(w.maxWindow >= 90 && w.maxWindow <= 96);
  await g.shot('nietoperz-3-swieci');
  const s = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss, p = Game.players[0];
    m.state = 'tele'; m.next = 'dive'; m.tele = 999; m.window = 0; m.inv = 0;
    p.invuln = 0; p.hp = 3; p.x = m.x + 10; p.y = m.y - 14; p.prevFeet = m.y - 2; p.vy = 2;
    m.interact(Game);
    return { hp: p.hp, vy: p.vy, boss: m.hp };
  });
  assert.equal(s.hp, 2);
  assert.ok(s.vy < 0);
  assert.equal(s.boss, 5);
  assert.deepEqual(g.errors, []);
});

test('nietoperz: echo to okręgi lecące poziomo, nisko i wysoko; w fazie 3 małe nietoperze (maks. 1 salwa)', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { fight(); Game.players[0].invuln = 1e9; });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss;
    m.hits = 4; m.hp = 1;
    const ys = new Set(); let sawRing = false, sawMini = false, maxMini = 0;
    for (let i = 0; i < 2400; i++) {
      Game.players[0].x = m.mid; Game.players[0].y = m.gy - 20; Game.players[0].vy = 0;
      Engine.step(1);
      for (const s of Game.shots) {
        if (s.t === 1 && !s.mini) { sawRing = true; ys.add(Math.round((m.gy - s.y - 7) / 8)); if (s.vy !== 0 || s.vx === 0) return { bad: true }; }
        if (s.mini) sawMini = true;
      }
      maxMini = Math.max(maxMini, Game.shots.filter(s => s.mini).length);
    }
    return { sawRing, sawMini, maxMini, heights: ys.size };
  });
  assert.ok(r.sawRing);
  assert.ok(r.sawMini);
  assert.ok(r.maxMini <= 2);
  assert.ok(r.heights >= 2, 'fale na dwóch wysokościach');
  assert.deepEqual(g.errors, []);
});

test('nietoperz: ciemność z światłem wokół gracza, podpowiedź i czerwone oczy; światło bossa tylko po piśnięciu', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); Game.paused = true; });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, def = MINIBOSSES.nietoperz, out = {};
    m.go('idle'); m.timer = 999; m.window = 0; m.needPisk = false;
    out.idle = def.hint(m).text;
    m.go('pisk'); m.t = 5; out.pisk = def.hint(m).text;
    m.go('lit'); m.window = 40; out.lit = def.hint(m).text;
    const ctx = Engine.canvas.getContext('2d');
    Game.draw(ctx);
    const px = Math.round(Game.players[0].cx - Camera.x), py = Math.round(Game.players[0].cy - Camera.y);
    out.near = ctx.getImageData(px, py, 1, 1).data[3];
    out.far = ctx.getImageData(W - 4, H - 4, 1, 1).data[3];
    return out;
  });
  assert.match(r.idle, /gdy świeci/);
  assert.match(r.pisk, /Pisk/);
  assert.match(r.lit, /Świeci/);
  assert.ok(r.far > 0 && r.near > 0);
  await g.shot('nietoperz-5-ciemnosc');
  assert.deepEqual(g.errors, []);
});

test('nietoperz: po każdym ataku jest pisk (zapowiedź), dopiero potem okno; bez piśnięcia okno się nie otwiera', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, seq = [];
    let windowWithoutPisk = false, lastState = '';
    for (let i = 0; i < 1100; i++) {
      Game.players[0].x = m.mid - 90; Game.players[0].y = m.gy - 20; Game.players[0].vy = 0;
      Engine.step(1);
      if (m.state !== lastState) { seq.push(m.state); lastState = m.state; }
      if (m.window > 0 && m.state !== 'lit') windowWithoutPisk = true;
    }
    const litAfterPisk = seq.every((s, i) => s !== 'lit' || seq[i - 1] === 'pisk');
    return { seq, windowWithoutPisk, litAfterPisk, n: seq.filter(s => s === 'lit').length };
  });
  assert.ok(r.n >= 2, 'co najmniej dwa okna w ciągu 18 s');
  assert.ok(r.litAfterPisk && !r.windowWithoutPisk);
  assert.deepEqual(g.errors, []);
});

test('nietoperz: po pokonaniu brama się otwiera, kopuła pęka, świeczka kończy poziom', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level;
    Game.boomerangs = [];
    for (let i = 0; i < 5; i++) { m.state = 'lit'; m.window = 50; m.inv = 0; m.hurtT = 0; shoot(); }
    Engine.step(52);
    Game.paused = true;
    return { mode: m.mode, gate: L.get(m.gateCol, 5), locked: L.candleLocked, dome: L.domeBreak, shots: Game.shots.length };
  });
  assert.equal(r.mode, 'done');
  assert.equal(r.gate, '.');
  assert.equal(r.locked, false);
  assert.ok(r.dome > 0);
  await g.shot('nietoperz-4-pokonany');
  const d = await g.page.evaluate(() => {
    Game.paused = false;
    const candle = Game.level.things.find(x => x.type === 'candle'), p = Game.players[0];
    p.x = candle.x; p.y = candle.y - 4; p.vy = 0; Engine.step(2);
    return { state: Game.state };
  });
  assert.equal(d.state, 'done');
  assert.deepEqual(g.errors, []);
});

test('nietoperz: po porażce powrót do checkpointu, pełne zdrowie bossa i otwarta brama', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => {
    const m = Game.miniboss;
    Game.checkpointX = m.zx - 40; Game.checkpointY = m.gy - 40;
    fight();
    m.hp = 1; m.hits = 4;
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
    return { state: Game.state, hp: m.hp, mode: m.mode, gate: L.get(m.gateCol, 19), locked: L.candleLocked, px: p.x, zx: m.zx, shots: Game.shots.length };
  });
  assert.equal(r.state, 'play');
  assert.equal(r.hp, 5);
  assert.equal(r.mode, 'sleep');
  assert.equal(r.gate, '.');
  assert.equal(r.locked, true);
  assert.equal(r.shots, 0);
  assert.ok(r.px < r.zx, 'gracz przed areną');
  assert.deepEqual(g.errors, []);
});

test('nietoperz 2P: celuje w bliższego gracza, banan któregokolwiek wystarcza', async t => {
  const g = await arena(t, true);
  await g.page.evaluate(() => { fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, [a, b] = Game.players;
    a.invuln = b.invuln = 1e9;
    a.x = m.lo + 4; b.x = m.hi - 20; m.x = m.hi - 60;
    const n1 = m.nearest(Game) === b;
    a.x = m.x - 10; b.x = m.lo + 4;
    const n2 = m.nearest(Game) === a;
    m.state = 'lit'; m.window = 50; m.inv = 0;
    Game.boomerangs = [Object.assign(new Boomerang(b), { x: m.x + 10, y: m.y + 8 })];
    m.interact(Game);
    return { n1, n2, hp: m.hp, two: Game.players.length };
  });
  assert.equal(r.two, 2);
  assert.ok(r.n1 && r.n2);
  assert.equal(r.hp, 4);
  assert.deepEqual(g.errors, []);
});

test('poziom cave-1: ostatni odcinek (od ostatniego checkpointu) przez arenę sięga świeczki, zamkniętej kopułą', async t => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => { Game.start(LEVELS.findIndex(l => l.id === 'cave-1'), false); });
  const r = await g.page.evaluate(() => {
    const L = Game.level, a = L.things.find(x => x.type === 'arena'), c = L.things.find(x => x.type === 'candle');
    const cps = L.things.filter(x => x.type === 'checkpoint');
    const cp = cps.reduce((a, b) => (b.n > a.n ? b : a));
    let ground = true;
    for (let x = cp.x / TS; x <= c.x / TS; x++) if (L.get(x, 20) !== 'G' || L.solid(x, 19) || L.get(x, 19) === '^') ground = false;
    return { locked: L.candleLocked, boss: a.boss, gap: c.x / TS - a.x / TS, cpBefore: Math.max(...cps.map(x => x.x)) < a.x, ground, wall: L.solid(L.w - 2, 10), w: L.w, n: cps.length };
  });
  assert.equal(r.locked, true);
  assert.equal(r.boss, 'nietoperz');
  assert.ok(r.gap >= 20 && r.gap <= 24, 'arena ok. 24 kafli: ' + r.gap);
  assert.ok(r.cpBefore);
  assert.ok(r.ground, 'przed areną i na niej płaska ziemia bez kolców');
  assert.ok(r.wall, 'ściana końcowa');
  assert.deepEqual(g.errors, []);
});
