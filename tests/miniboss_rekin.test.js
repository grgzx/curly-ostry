const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');

async function arena(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(19);
    Game.start(LEVELS.findIndex(l => l.id === 'cave-2'), two);
    Game.paused = true;
    window.enterRekin = () => {
      const m = Game.miniboss;
      Game.players.forEach((p, i) => { p.x = m.lo + 36 + i * 14; p.y = m.gy - 20; p.vx = p.vy = 0; });
      Game.paused = false; Engine.step(51); Game.paused = true;
    };
    window.shootRekin = (id = 0) => {
      const m = Game.miniboss;
      Game.boomerangs = [Object.assign(new Boomerang(Game.players[id]), { x: m.x + 10, y: m.y + 6 })];
      m.interact(Game);
    };
  }, two);
  return g;
}

test('Rekin: płaska arena ma dostęp od ostatnich odłamków, checkpoint i ścianę', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    const L = Game.level, m = Game.miniboss;
    L.start = { x: 249, y: 21 };
    const rows = [];
    for (let y = 17; y <= 20; y++) rows.push(Array.from({ length: 38 }, (_, i) => L.get(247 + i, y)).join(''));
    return { rows, w: L.w, cp: L.things.find(t => t.type === 'checkpoint' && t.n === 9).x, zx: m.zx,
      flat: Array.from({ length: 29 }, (_, i) => L.get(256 + i, 20)).every(c => c === 'G'),
      clear: Array.from({ length: 27 }, (_, i) => L.get(256 + i, 19)).every(c => c === '.'), wall: L.get(283, 0) };
  });
  const graph = await g.page.evaluate(ANALYZE);
  assert.deepEqual(graph.errors, []);
  assert.ok(graph.reach.checkpoint9 && graph.reach.arena && graph.reach.candle);
  assert.equal(r.w, 285);
  assert.ok(r.cp < r.zx && r.flat && r.clear);
  assert.equal(r.wall, '#');
  t.diagnostic('Końcówka kafli (kolumny 247–284, rzędy 17–20): ' + r.rows.join(' / '));
  assert.deepEqual(g.errors, []);
});

test('Rekin: wejście zamyka bramę, kopuła blokuje świeczkę i kamera staje', async t => {
  const g = await arena(t);
  const before = await g.page.evaluate(() => ({ hp: Game.miniboss.hp, gate: Game.miniboss.gateClosed, locked: Game.level.candleLocked }));
  assert.deepEqual(before, { hp: 6, gate: false, locked: true });
  await g.page.evaluate(() => { enterRekin(); Game.players[0].invuln = 1e9; });
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, p = Game.players[0], c = Game.level.things.find(t => t.type === 'candle');
    Game.paused = false; Engine.step(80);
    p.x = m.lo; p.vx = -3; Engine.step(20);
    const inside = p.x >= m.lo - 1;
    p.x = c.x; p.y = c.y - 4; p.vy = 0; Engine.step(2); Game.paused = true;
    return { state: Game.state, taken: c.taken, inside, gate: Game.level.get(m.gateCol, 5), cam: Camera.x, ax: m.ax };
  });
  assert.equal(r.state, 'play'); assert.equal(r.taken, false); assert.ok(r.inside);
  assert.equal(r.gate, 'B'); assert.ok(Math.abs(r.cam - r.ax) < 6);
  await g.shot('rekin-1-kopula-brama');
  assert.deepEqual(g.errors, []);
});

test('Rekin: banan odbity od wody w przypływie, sześć trafień i jedno serce po drugim', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    enterRekin();
    const m = Game.miniboss;
    m.state = 'idle'; shootRekin();
    const reflected = m.hp === 6 && Game.boomerangs[0].bossReflected && Game.boomerangs[0].back && m.reflectT > 0;
    const hits = [], hearts = [], phases = [];
    for (let i = 0; i < 6; i++) {
      m.state = 'beach'; m.window = 90; m.inv = 0; shootRekin();
      hits.push(m.hp); phases.push(m.phase);
      hearts.push(Game.level.things.filter(t => t.miniDrop).length);
      m.interact(Game);
      if (m.hp !== 5 - i) throw new Error('Ponowne obrażenie z tego samego banana');
    }
    return { reflected, hits, hearts, phases, mode: m.mode };
  });
  assert.ok(r.reflected);
  assert.deepEqual(r.hits, [5, 4, 3, 2, 1, 0]);
  assert.deepEqual(r.phases, [1, 2, 2, 3, 3, 3]);
  assert.deepEqual(r.hearts, [0, 1, 1, 1, 1, 1]);
  assert.equal(r.mode, 'dying');
  assert.deepEqual(g.errors, []);
});

test('Rekin: każdy wyskok i woda mają zapowiedź, fazy dają serie 1/2/3 i naturalne okno', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => {
    enterRekin(); const m = Game.miniboss;
    m.timer = 0; Game.paused = false; Engine.step(12); Game.paused = true;
  });
  await g.shot('rekin-2-zapowiedz-wyskoku');
  const phases = await g.page.evaluate(() => {
    const out = [];
    for (let ph = 1; ph <= 3; ph++) {
      Engine.seed(19); Game.start(LEVELS.findIndex(l => l.id === 'cave-2'), false); enterRekin();
      const m = Game.miniboss, p = Game.players[0];
      p.invuln = 1e9; m.hits = (ph - 1) * 2; m.hp = 6 - m.hits; m.timer = 1;
      const counts = { leaps: 0, tele: [], spit: 0, drops: 0, window: 0, lockedTarget: true };
      let previous = m.state, target = null, duration = 0;
      Game.paused = false;
      for (let f = 0; f < 800; f++) {
        Engine.step(1);
        if (m.state === 'tele') {
          if (previous !== 'tele') { target = m.targetX; duration = 0; }
          duration++;
          if (m.targetX !== target) counts.lockedTarget = false;
          p.x = m.targetX < m.mid ? m.hi - 20 : m.lo + 10;
        }
        if (m.state === 'leap' && previous === 'tele') { counts.leaps++; counts.tele.push(duration); }
        if (m.state === 'spitTele') counts.spit++;
        if (m.state === 'ebb') counts.ebb = true;
        counts.drops = Math.max(counts.drops, m.drops.length);
        if (m.window > 0) { counts.window = m.window; break; }
        previous = m.state;
      }
      Game.paused = true; out.push(counts);
    }
    return out;
  });
  for (let i = 0; i < 3; i++) {
    const r = phases[i];
    assert.ok(r.ebb, 'przed oknem jest odpływ');
    assert.equal(r.leaps, i + 1); assert.ok(r.tele.every(n => n >= 42));
    assert.ok(r.lockedTarget && r.window >= 100);
    assert.equal(r.spit, i ? 42 : 0); assert.equal(r.drops, i ? i + 1 : 0);
  }
  await g.shot('rekin-2-okno-zielony-kapelusz');
  assert.deepEqual(g.errors, []);
});

test('Rekin: wyskok i kropla kosztują jeden kawałek, wskok nie zabija, hitbox da się przeskoczyć', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    enterRekin();
    const m = Game.miniboss, p = Game.players[0];
    m.state = 'leap';
    p.hp = 3; p.invuln = 0; p.x = m.x + 12; p.y = m.y; p.vy = 0;
    m.interact(Game); const contact = p.hp;
    p.invuln = 0; p.hp = 3; p.y = m.y - 14; p.prevFeet = m.y - 2; p.vy = 2;
    m.interact(Game); const stomp = { hp: p.hp, vy: p.vy, boss: m.hp };
    p.hp = 3; p.invuln = 0; p.x = m.lo + 80; p.y = m.gy - 20;
    m.state = 'water'; m.drops = [{ x: p.x, y: p.y, w: 6, h: 6, vx: 0, vy: 0 }];
    m.def.update(m, Game); const water = p.hp;
    p.invuln = 0; p.hp = 3; p.x = m.x + 12; p.y = m.gy - 57 - p.h;
    m.state = 'leap'; m.y = m.gy - m.h; m.interact(Game);
    return { contact, stomp, water, jump: p.hp, h: m.h, w: m.w };
  });
  assert.equal(r.contact, 2); assert.equal(r.water, 2);
  assert.deepEqual(r.stomp, { hp: 2, vy: -4.8, boss: 6 });
  assert.equal(r.jump, 3); assert.equal(r.h, 18); assert.equal(r.w, 44);
  assert.deepEqual(g.errors, []);
});

test('Rekin: po zwycięstwie kopuła pęka, otwarta brama i świeczka kończą poziom', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    enterRekin(); const m = Game.miniboss;
    for (let i = 0; i < 6; i++) { m.state = 'beach'; m.inv = 0; m.window = 90; shootRekin(); }
    Game.boomerangs = []; Game.paused = false; Engine.step(51); Game.paused = true;
    return { mode: m.mode, locked: Game.level.candleLocked, gate: m.gateClosed, dome: Game.level.domeBreak };
  });
  assert.deepEqual({ mode: r.mode, locked: r.locked, gate: r.gate }, { mode: 'done', locked: false, gate: false });
  assert.ok(r.dome > 0);
  await g.shot('rekin-3-pokonany');
  const state = await g.page.evaluate(() => {
    const c = Game.level.things.find(t => t.type === 'candle'), p = Game.players[0];
    p.x = c.x; p.y = c.y - 4; p.vy = 0; Game.paused = false; Engine.step(2); return Game.state;
  });
  assert.equal(state, 'done'); assert.deepEqual(g.errors, []);
});

test('Rekin: porażka przywraca prawdziwy checkpoint, otwartą bramę i sześć żyć', async t => {
  const g = await arena(t);
  await g.page.evaluate(() => {
    const cp = Game.level.things.find(t => t.type === 'checkpoint' && t.n === 9), p = Game.players[0];
    p.x = cp.x; p.y = cp.y - 4; Game.paused = false; Engine.step(1);
    enterRekin(); Game.miniboss.hp = 1; Game.miniboss.hits = 5;
    p.hp = 1; p.invuln = 0; p.hurt(Game, 1); Game.paused = false; Engine.step(180);
  });
  assert.equal((await g.state()).state, 'gameover');
  await g.hold('Space'); await g.step(2); await g.release('Space');
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss;
    return { state: Game.state, hp: m.hp, mode: m.mode, gate: m.gateClosed, locked: Game.level.candleLocked, px: Game.players[0].x, cp: 257 * TS };
  });
  assert.equal(r.state, 'play'); assert.equal(r.hp, 6); assert.equal(r.mode, 'sleep');
  assert.equal(r.gate, false); assert.equal(r.locked, true); assert.ok(Math.abs(r.px - r.cp) < 20);
  assert.deepEqual(g.errors, []);
});

test('Rekin 2P: zamknięcie nie zostawia partnera, celuje w bliższego, banan drugiego działa', async t => {
  const g = await arena(t, true);
  const r = await g.page.evaluate(() => {
    const m = Game.miniboss, [a, b] = Game.players;
    a.x = m.lo + 30; b.x = m.zx - 50; a.y = b.y = m.gy - 20;
    Camera.x = m.ax; Camera.y = m.gy - 176;
    Game.paused = false; Engine.step(1);
    const inside = b.x >= m.lo;
    Engine.step(50); Game.paused = true;
    a.x = m.lo + 5; b.x = m.x - 20;
    m.timer = 0; m.def.update(m, Game); const target = m.targetX, nearest = m.nearest(Game) === b;
    m.state = 'beach'; m.window = 90; m.inv = 0; shootRekin(1);
    a.dead = true; m.state = 'idle'; m.timer = 0; m.def.update(m, Game);
    return { inside, nearest, target, expected: b.cx, hp: m.hp, survivor: m.nearest(Game) === b };
  });
  assert.ok(r.inside, 'partner w arenie'); assert.ok(r.nearest, 'cel to bliższy gracz'); assert.ok(r.survivor, 'żywy partner pozostaje celem');
  assert.equal(r.target, r.expected); assert.equal(r.hp, 5);
  assert.deepEqual(g.errors, []);
});

test('Rekin: pływ — w odpływie banan rani, w przypływie i w wyskoku odbija się', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    enterRekin(); Game.players[0].invuln = 1e9;
    const m = Game.miniboss, out = {};
    m.timer = 9999; m.state = 'idle'; m.tide = 1; Engine.step(2);
    shootRekin(); out.idle = { hp: m.hp, back: Game.boomerangs[0].back };
    m.state = 'leap'; m.window = 0; m.inv = 0; m.y = m.gy - 40; shootRekin(); out.leap = { hp: m.hp, back: Game.boomerangs[0].back };
    m.y = m.gy - m.h; m.state = 'ebb'; m.t = 0; m.tide = 1; Game.paused = false; Engine.step(2); Game.paused = true;
    shootRekin(); out.ebb = { hp: m.hp, tide: m.tide };
    m.go('idle'); m.timer = 9999; m.tide = 1; m.state = 'ebb'; m.t = 0;
    Game.paused = false; Engine.step(36 + 60); Game.paused = true;
    out.tideLow = m.tide; out.state = m.state; out.window = m.window;
    shootRekin(); out.beach = { hp: m.hp, state: m.state };
    m.inv = 0; m.hits = 0; m.hp = 6; m.state = 'beach'; m.window = 100; m.t = 0; m.tide = 0;
    Game.paused = false; Engine.step(100); Game.paused = true;
    out.back = { state: m.state, tide: m.tide };
    Engine.step(0);
    Game.paused = false; Engine.step(60); Game.paused = true;
    out.after = { state: m.state, tide: m.tide };
    return out;
  });
  assert.deepEqual(r.idle, { hp: 6, back: true });
  assert.deepEqual(r.leap, { hp: 6, back: true });
  assert.equal(r.ebb.hp, 6);
  assert.ok(r.tideLow < 0.1 && r.state === 'beach' && r.window > 0);
  assert.equal(r.beach.hp, 5);
  assert.ok(r.back.tide > 0.5, 'woda wraca przed końcem okna');
  assert.equal(r.after.state, 'idle'); assert.ok(r.after.tide > 0.95);
  await g.shot('rekin-4-odplyw');
  assert.deepEqual(g.errors, []);
});

test('Rekin: hint i poziom wody są widoczne, gdy trwa walka', async t => {
  const g = await arena(t);
  const r = await g.page.evaluate(() => {
    enterRekin(); const m = Game.miniboss;
    const idle = m.def.hint(m).text;
    m.state = 'beach'; m.window = 100; const beach = m.def.hint(m).text;
    m.window = 20; const back = m.def.hint(m).text;
    return { idle, beach, back };
  });
  assert.match(r.idle, /Przypływ/); assert.match(r.beach, /Odpływ/); assert.match(r.back, /Woda/);
  assert.deepEqual(g.errors, []);
});
