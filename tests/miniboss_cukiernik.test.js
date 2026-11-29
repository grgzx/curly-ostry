const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');

// Wspólne stanowisko walki z Cukiernikiem (tower-1), wzorcem tests/miniboss.test.js.
async function arena(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(7);
    Game.start(LEVELS.findIndex(l => l.id === 'tower-1'), two);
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
    // wymusza zapowiedź konkretnego ataku, z pominięciem losowego wyboru
    window.forceAttack = (name, tele) => {
      const m = Game.miniboss;
      m.next = name; m.tele = tele; m.go('tele');
      m.warn(({ pin: 'WAŁEK!', rain: 'CUKIERKI!', traps: 'TORT!', bomb: 'BOMBA!' })[name] || 'CIASTKA!', tele);
    };
  }, two);
  return g;
}

test('cukiernik: wejście w strefę zamyka bramę, kopuła blokuje świeczkę', async t => {
  const g = await arena(t);
  const before = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level;
    toArena(); Game.paused = false; Engine.step(2);
    return { mode: m.mode, gate: L.get(m.gateCol, 5), locked: L.candleLocked, hp: m.hp, boss: m.def.name };
  });
  assert.equal(before.boss, 'Cukiernik');
  assert.equal(before.mode, 'sleep');
  assert.equal(before.gate, '.');
  assert.equal(before.locked, true);
  assert.equal(before.hp, 6);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; Engine.step(30); Game.paused = true; });
  await g.shot('cukiernik-1-przed-wejsciem');
  const r = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss, L = Game.level;
    Game.players[0].invuln = 1e9;
    enter();
    const gate = L.get(m.gateCol, 5), mode = m.mode;
    Engine.step(70);
    const p = Game.players[0];
    p.x = m.gateCol * TS + TS + 2; p.vx = -3; Engine.step(20);
    return { gate, mode, after: m.mode, px: p.x, lo: m.lo };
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

test('cukiernik: poza oknem banan odbija się, w oknie zdejmuje 1; sześć trafień go powala', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); Game.paused = true; });
  const a = await g.page.evaluate(() => {
    const m = Game.miniboss;
    m.go('idle'); m.timer = 999; m.window = 0; m.inv = 0;
    shoot();
    return { hp: m.hp, reflect: m.reflectT };
  });
  assert.equal(a.hp, 6);
  assert.ok(a.reflect > 0);
  await g.shot('cukiernik-4-odbicie-banana');
  const hits = await g.page.evaluate(() => {
    const m = Game.miniboss, out = [];
    for (let i = 0; i < 6; i++) {
      m.state = 'stun'; m.window = 50; m.inv = 0; m.hurtT = 0;
      shoot();
      out.push({ hp: m.hp, phase: m.phase, mode: m.mode });
    }
    return out;
  });
  assert.deepEqual(hits.map(h => h.hp), [5, 4, 3, 2, 1, 0]);
  assert.deepEqual(hits.map(h => h.phase), [1, 2, 2, 3, 3, 3]);
  assert.equal(hits[5].mode, 'dying');
  assert.ok(await g.page.evaluate(() => Game.level.things.some(x => x.type === 'heart' && x.miniDrop)), 'serce po 2. trafieniu');
  assert.deepEqual(g.errors, []);
});

test('cukiernik: wałek z zapowiedzią toczy się po ziemi, odbija od ściany i otwiera okno', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => {
    Game.players[0].invuln = 1e9; fight();
    const m = Game.miniboss, p = Game.players[0];
    p.x = m.mid; p.y = m.gy - 20; p.vx = 0; p.vy = 0;
    forceAttack('pin', 30);
    Game.paused = true; // pauza w klatce 0 zapowiedzi — wałek jeszcze nie istnieje
  });
  await g.shot('cukiernik-2-zapowiedz-walka');
  const r = await g.page.evaluate(() => {
    Game.paused = false;
    const m = Game.miniboss, p = Game.players[0];
    let pinAt = -1, flew = 0, bounced = false, win = 0, state = '';
    for (let i = 0; i < 900; i++) {
      p.x = m.mid; p.vy = 0; Engine.step(1);
      if (m.pin && !m.pin.dead) {
        if (pinAt < 0) pinAt = i;
        flew = Math.max(flew, m.gy - m.pin.y - m.pin.h);
        if (m.pin.bounced) bounced = true;
      }
      if (m.state === 'stun' && m.window > 0) { win = m.window; state = m.state; Game.paused = true; break; }
    }
    return { pinAt, flew, bounced, win, state, hp: m.hp };
  });
  await g.shot('cukiernik-3-okno-podatnosci');
  assert.ok(r.pinAt >= 25, 'wałek pojawia się dopiero po zapowiedzi (~0,5 s): ' + r.pinAt);
  assert.equal(r.flew, 0, 'wałek toczy się po ziemi');
  assert.ok(r.bounced, 'wałek odbił się od ściany');
  assert.equal(r.state, 'stun');
  assert.ok(r.win >= 70 && r.win <= 78, 'okno podatności: ' + r.win);
  assert.equal(r.hp, 6, 'wałek nie szkodzi bossowi');
  assert.deepEqual(g.errors, []);
});

test('cukiernik: poślizg na własnej śmietanie otwiera okno i zjada plamę', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    // gracz na drugim końcu areny — cukiernik wychodzi mu naprzeciw i musi wejść na plamę
    p.x = m.lo + 40; p.y = m.gy - 20; p.vx = 0; p.vy = 0;
    m.go('idle'); m.timer = 999;
    m.cream.push({ x: m.x - 30, life: 300 });
    let slipped = false, win = 0, state = '';
    for (let i = 0; i < 300; i++) {
      p.x = m.lo + 40; p.vy = 0; Engine.step(1);
      if (m.state === 'slip') slipped = true;
      if (m.state === 'stun' && m.window > 0) { win = m.window; state = m.state; break; }
    }
    return { slipped, win, state, hp: m.hp, patches: m.cream.length };
  });
  assert.ok(r.slipped, 'cukiernik się poślizgnął');
  assert.equal(r.state, 'stun');
  assert.ok(r.win >= 70 && r.win <= 78, 'okno podatności: ' + r.win);
  assert.equal(r.patches, 0, 'plama zużyta');
  assert.equal(r.hp, 6);
  assert.deepEqual(g.errors, []);
});

test('cukiernik: deszcz cukierków spada tam, gdzie mignęły znaczniki', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    m.hits = 2; m.hp = 4; // faza 2
    p.x = m.mid; p.y = m.gy - 20; p.vx = 0; p.vy = 0;
    forceAttack('rain', 20);
    let marks = 0, candyFrames = 0, inArena = true;
    for (let i = 0; i < 260; i++) {
      Engine.step(1);
      marks = Math.max(marks, m.rainMarks.length);
      for (const mk of m.rainMarks) if (mk.x < m.lo || mk.x > m.hi) inArena = false;
      if (m.proj.some(pr => pr.kind === 'candy')) {
        candyFrames++;
        p.invuln = 0; p.x = m.rainMarks[0].x - 5; p.y = m.gy - 20; p.vy = 0;
        if (p.hp < Game.maxHp) break;
      }
    }
    return { marks, candyFrames, inArena, hp: p.hp, max: Game.maxHp };
  });
  assert.ok(r.marks >= 4, 'znaczniki na podłodze: ' + r.marks);
  assert.ok(r.inArena, 'znaczniki w granicach areny');
  assert.ok(r.candyFrames > 0, 'cukierki spadają');
  assert.equal(r.hp, r.max - 1, 'cukierek w graza');
  assert.deepEqual(g.errors, []);
});

test('cukiernik: tortowe pułapki stoją na kaflach, wybuchają i znikają', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    m.hits = 2; m.hp = 4; // faza 2
    p.x = m.mid; p.y = m.gy - 20; p.vx = 0; p.vy = 0;
    forceAttack('traps', 20);
    let placed = 0, aligned = true, armed = false;
    for (let i = 0; i < 400; i++) {
      Engine.step(1);
      placed = Math.max(placed, m.traps.length);
      for (const tr of m.traps) if (tr.x % TS !== 0 || tr.x < m.lo || tr.x + TS > m.hi) aligned = false;
      // po rzucie pułapek cukiernik wraca do idle — wtedy ustawiamy gracza i uspokajamy bossa
      if (!armed && placed >= 1 && m.state === 'idle') {
        armed = true;
        p.invuln = 0; p.hp = Game.maxHp;
        p.x = m.traps[0].x + 2; p.y = m.gy - 20; p.vy = 0;
        m.x = m.lo + 4; m.timer = 99999;
      }
      if (armed && m.traps.length === 0) return { placed, aligned, hp: p.hp, max: Game.maxHp, left: 0 };
    }
    return { placed, aligned, hp: p.hp, max: Game.maxHp, left: m.traps.length };
  });
  assert.ok(r.placed >= 1, 'pułapki rzucone: ' + r.placed);
  assert.ok(r.aligned, 'pułapki na kaflach areny');
  assert.equal(r.hp, r.max - 1, 'wybuch pułapki boli');
  assert.equal(r.left, 0, 'pułapki znikają po wybuchu');
  assert.deepEqual(g.errors, []);
});

test('cukiernik: tort-bomba wybucha z opóźnieniem i zostawia śmietanę', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0];
    m.hits = 4; m.hp = 2; // faza 3
    p.x = m.mid; p.y = m.gy - 20; p.vx = 0; p.vy = 0;
    forceAttack('bomb', 20);
    let waited = -1;
    for (let i = 0; i < 500; i++) {
      Engine.step(1);
      if (waited < 0 && m.bomb && m.bomb.landed) {
        waited = 0;
        p.invuln = 0; p.hp = Game.maxHp;
        p.x = m.bomb.x + 2; p.y = m.gy - 20; p.vy = 0;
        // boss zamarza w stunie z dala od wybuchu — testujemy bombe, a nie poślizg
        // (kroczący w stronę gracza cukiernik potrafi wskoczyć na własną świeżą śmietanę)
        m.x = m.lo + 4; m.go('stun'); m.window = 99999;
      }
      if (waited >= 0) {
        waited++;
        if (!m.bomb || m.bomb.dead) return { waited, hp: p.hp, max: Game.maxHp, patches: m.cream.length, bossHp: m.hp };
      }
    }
    return { waited, hp: p.hp, max: Game.maxHp, patches: m.cream.length, bossHp: m.hp };
  });
  assert.ok(r.waited >= 80, 'bomba wybuchła z opóźnieniem: ' + r.waited);
  assert.equal(r.hp, r.max - 1, 'wybuch boli z bliska');
  assert.ok(r.patches >= 2, 'po wybuchu zostaje śmietana: ' + r.patches);
  assert.equal(r.bossHp, 2, 'własna bomba nie szkodzi cukiernikowi');
  assert.deepEqual(g.errors, []);
});

test('cukiernik: po pokonaniu brama się otwiera, kopuła pęka, świeczka kończy poziom', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; fight(); });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, L = Game.level;
    Game.boomerangs = [];
    for (let i = 0; i < 6; i++) { m.state = 'stun'; m.window = 50; m.inv = 0; m.hurtT = 0; shoot(); }
    Engine.step(52);
    Game.paused = true;
    return { mode: m.mode, gate: L.get(m.gateCol, 5), locked: L.candleLocked, dome: L.domeBreak };
  });
  assert.equal(r.mode, 'done');
  assert.equal(r.gate, '.');
  assert.equal(r.locked, false);
  assert.ok(r.dome > 0);
  await g.shot('cukiernik-5-pokonany-kopula-peka');
  const d = await g.page.evaluate(() => {
    Game.paused = false;
    const candle = Game.level.things.find(x => x.type === 'candle'), p = Game.players[0];
    p.x = candle.x; p.y = candle.y - 4; p.vy = 0; Engine.step(2);
    return { state: Game.state };
  });
  assert.equal(d.state, 'done');
  assert.deepEqual(g.errors, []);
});

test('cukiernik: po porażce powrót do checkpointu, pełne zdrowie bossa i otwarta brama', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => {
    const m = Game.miniboss;
    Game.checkpointX = m.zx - 60; Game.checkpointY = m.gy - 40;
    fight();
    m.hp = 1; m.hits = 5;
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
  assert.equal(r.hp, 6);
  assert.equal(r.mode, 'sleep');
  assert.equal(r.gate, '.');
  assert.equal(r.locked, true);
  assert.ok(r.px < r.zx, 'gracz przed areną');
  assert.deepEqual(g.errors, []);
});

test('cukiernik 2P: celuje w bliższego gracza, banan któregokolwiek wystarcza', async t => {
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
  assert.equal(r.hp, 5);
  assert.deepEqual(g.errors, []);
});

test('poziom tower-1: od checkpointu 7 przez arenę sięga świeczki zamkniętej kopułą', async t => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Engine.seed(11);
    Game.start(LEVELS.findIndex(l => l.id === 'tower-1'), false);
    const cp7 = Game.level.things.find(x => x.type === 'checkpoint' && x.n === 7);
    Game.level.start = { x: cp7.x / TS + 1, y: cp7.y / TS + 1 };
  });
  const r = await g.page.evaluate(`(${ANALYZE.toString()})()`);
  Object.assign(r, await g.page.evaluate(() => {
    const L = Game.level, a = L.things.find(x => x.type === 'arena'), c = L.things.find(x => x.type === 'candle');
    const cps = L.things.filter(x => x.type === 'checkpoint');
    let flat = true;
    for (let x = a.x / TS; x <= c.x / TS; x++) if (L.get(x, 8) !== 'G' || L.get(x, 7) !== '.') flat = false;
    return { locked: L.candleLocked, boss: a.boss, gap: c.x / TS - a.x / TS, cpBefore: Math.max(...cps.map(x => x.x)) < a.x, flat, wall: L.get(74, 3) };
  }));
  assert.deepEqual(r.errors, []);
  assert.equal(r.counts.arena, 1);
  assert.ok(r.reach.arena, 'strefa areny osiągalna');
  assert.ok(r.reach.candle, 'świeczka osiągalna przez arenę');
  assert.ok(r.reach.checkpoint7, 'checkpoint przed areną osiągalny');
  assert.equal(r.locked, true);
  assert.equal(r.boss, 'cukiernik');
  assert.ok(r.gap >= 20 && r.gap <= 24, 'arena ok. 24 kafli: ' + r.gap);
  assert.ok(r.cpBefore, 'checkpoint przed areną');
  assert.ok(r.flat, 'arena to płaska ziemia bez kolców');
  assert.equal(r.wall, '#', 'stała ściana za świeczką');
  assert.deepEqual(g.errors, []);
});
