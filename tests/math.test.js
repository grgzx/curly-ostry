const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { launch } = require('./helper');

test('tabliczka: czysty generator, pełny zakres i wiarygodne różne odpowiedzi', () => {
  const data = vm.runInNewContext(fs.readFileSync('js/actors/math_data.js', 'utf8') + '; MathGateData');
  for (let index = 0; index < 8; index++) for (let seed = 0; seed < 100; seed++) {
    const rolls = [seed / 100, ((seed * 17) % 100) / 100, ((seed * 31) % 100) / 100, ((seed * 7) % 100) / 100];
    const task = data.make(index, rolls);
    assert.equal(JSON.stringify(task), JSON.stringify(data.make(index, rolls)));
    assert.equal(task.answer, task.a * task.b);
    assert.equal(task.choices.length, 3);
    assert.equal(new Set(task.choices).size, 3);
    assert.ok(task.choices.includes(task.answer));
    assert.ok(task.choices.every(n => n >= 1 && n <= 100));
    if (index < 2) assert.ok([2, 5, 10].includes(task.a));
  }
  assert.equal(data.make(7, [0.99, 0.99, 0, 0]).answer, 100);
});

async function start(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(731); Game.start(LEVELS.findIndex(l => l.id === 'cave-1'), two);
    Game.enemies = [];
    window.mathTest = {
      gates: () => Game.level.things.filter(t => t.type === 'mathgate'),
      approach(t) {
        Camera.x = Math.max(0, t.x - 160); Camera.y = Math.max(0, t.y - 100);
        for (const p of Game.players) { p.x = t.x - 78; p.y = t.y + 12; p.vx = 0; p.vy = 0; }
        Game.boomerangs = [];
        Engine.step(1);
      },
      hit(t, correct, owner = 0) {
        this.approach(t); t.cooldown = 0;
        const p = Game.players[owner];
        const q = MathGates.bubbles(Game, t).find(q => q.owner === p && (q.value === t.task.answer) === correct);
        const b = new Boomerang(p); b.x = q.x - 3.6; b.y = q.y + 2; p.boom = b; Game.boomerangs.push(b);
        Engine.step(1);
      },
      finish(errors = 0) {
        const list = this.gates();
        for (let i = 0; i < errors; i++) this.hit(list[0], false);
        for (const gate of list) this.hit(gate, true);
      },
    };
  }, two);
  return g;
}

test('tabliczka: osiem bram, wejście bez zmiany widoku i deterministyczne zadania', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const tasks = mathTest.gates().map(t => t.task);
    Engine.seed(731); Game.start(Game.levelIndex, false); Game.enemies = [];
    const same = JSON.stringify(tasks) === JSON.stringify(mathTest.gates().map(t => t.task));
    const gate = mathTest.gates()[0]; mathTest.approach(gate);
    const p = Game.players[0]; p.x = gate.x - 4; p.y = gate.y + 10; p.prevFeet = p.y + p.h;
    THINGS.mathgate.collide(Game, p, gate);
    return { same, count: mathTest.gates().length, last: Math.max(...mathTest.gates().map(t => t.x / TS)), active: Game.level.math.active === gate, state: Game.state, solid: p.x + p.w === gate.x };
  });
  assert.deepEqual(r, { same: true, count: 8, last: 217, active: true, state: 'play', solid: true });
  await g.shot('math-gates');
  assert.deepEqual(g.errors, []);
});

test('tabliczka: zła odpowiedź nie zabiera tortu, po dwóch błędach jest podpowiedź', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const gate = mathTest.gates()[0], hp = Game.players[0].hp;
    mathTest.hit(gate, false);
    const task = JSON.stringify(gate.task);
    mathTest.hit(gate, false);
    return { hp, after: Game.players[0].hp, errors: Game.level.math.errors, streak: Game.level.math.streak, hint: gate.task.hint, open: gate.open, next: task !== JSON.stringify(gate.task) };
  });
  assert.equal(r.hp, r.after); assert.equal(r.errors, 2); assert.equal(r.streak, 2);
  assert.match(r.hint, / \+ .* = /); assert.equal(r.open, false); assert.equal(r.next, true);
  await g.shot('math-hint');
  assert.deepEqual(g.errors, []);
});

test('tabliczka: wygrana z trzema błędami i trzy prezenty tylko raz na zapis', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    mathTest.finish(3);
    const first = { ...Game.level.math }, one = Save.read().lv['cave-1'].mini.math;
    const gifts = Game.miniGifts('cave-1');
    Game.start(Game.levelIndex, false); Game.enemies = []; mathTest.finish();
    return { first, one, gifts, second: Game.level.math.first, best: Save.read().lv['cave-1'].mini.math.best, total: Game.miniGifts('cave-1'), opened: mathTest.gates().every(t => t.open) };
  });
  assert.equal(r.first.opened, 8); assert.equal(r.first.first, true);
  assert.deepEqual(r.one, { won: true, best: 700 }); assert.equal(r.gifts, 3);
  assert.equal(r.second, false); assert.equal(r.best, 1000); assert.equal(r.total, 3); assert.equal(r.opened, true);
  await g.shot('math-win');
  assert.deepEqual(g.errors, []);
});

test('tabliczka: cztery błędy to brak nagrody, ale wszystkie bramy można otworzyć', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    mathTest.finish(4);
    return { done: Game.level.math.done, opened: Game.level.math.opened, saved: Save.read().lv['cave-1'].mini.math, gifts: Game.miniGifts('cave-1') };
  });
  assert.deepEqual(r, { done: true, opened: 8, saved: { won: false, best: 600 }, gifts: 0 });
  await g.shot('math-no-prize');
  assert.deepEqual(g.errors, []);
});

test('tabliczka: Esc pomija bramy bez zapisu, a ↓ pozwala zacząć nową próbę', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    mathTest.approach(mathTest.gates()[0]);
    const hp = Game.players[0].hp;
    Engine.virtualPress('Escape'); Engine.step(1); Engine.virtualRelease('Escape');
    const cancelled = Game.level.math.cancelled, opened = mathTest.gates().every(t => t.open);
    const saved = Save.read().lv && Save.read().lv['cave-1'];
    const paused = Game.paused;
    Engine.virtualPress('KeyS'); Engine.step(1); Engine.virtualRelease('KeyS');
    return { cancelled, opened, saved: saved || null, paused, state: Game.state, hp: Game.players[0].hp === hp, restarted: !Game.level.math.done && mathTest.gates().every(t => !t.open) };
  });
  assert.deepEqual(r, { cancelled: true, opened: true, saved: null, paused: false, state: 'play', hp: true, restarted: true });
  assert.deepEqual(g.errors, []);
});

test('tabliczka: własne bąble obu graczy, wspólna brama i wynik 2P', async t => {
  const g = await start(t, true);
  const r = await g.page.evaluate(() => {
    const first = mathTest.gates()[0]; mathTest.approach(first);
    const counts = Game.players.map(p => MathGates.bubbles(Game, first).filter(q => q.owner === p).length);
    mathTest.hit(first, true, 1);
    const shared = first.open && !Game.level.solid(first.x / TS, first.y / TS);
    for (const gate of mathTest.gates().slice(1)) mathTest.hit(gate, true, gate.order % 2);
    return { counts, shared, opened: Game.level.math.opened, saved: ((Save.read().lv || {})['cave-1'] || {}).mini, gifts: Game.miniGifts('cave-1') };
  });
  assert.deepEqual(r, { counts: [3, 3], shared: true, opened: 8, saved: { math: { won: true, best: 1000 } }, gifts: 3 });
  await g.shot('math-coop');
  assert.deepEqual(g.errors, []);
});

test('tabliczka: rzut klawiszem trafia liczbę, a każdą bramę można ominąć skokiem nad kolcami', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const first = mathTest.gates()[0], p = Game.players[0];
    mathTest.approach(first);
    const target = MathGates.bubbles(Game, first).find(q => q.value === first.task.answer);
    p.x = target.x - 8; p.y = target.y - 2; p.facing = 1;
    Engine.virtualPress('KeyC'); Engine.step(8); Engine.virtualRelease('KeyC');
    const thrown = first.open;
    const jumps = [];
    for (const gate of mathTest.gates()) {
      gate.open = false; Game.boomerangs = []; p.boom = null;
      p.x = gate.x - 30; p.y = gate.y + 32 - p.h; p.vx = RUN; p.vy = 0; p.hp = 3; p.invuln = 0;
      p.onGround = true; p.coyote = 6; Camera.x = Math.max(0, gate.x - 160); Camera.y = gate.y - 100;
      Engine.virtualPress('KeyD'); Engine.virtualPress('KeyW'); Engine.step(27);
      Engine.virtualRelease('KeyW'); Engine.virtualRelease('KeyD'); Engine.step(4);
      Engine.virtualPress('KeyD'); Engine.virtualPress('KeyW'); Engine.step(30);
      Engine.virtualRelease('KeyD'); Engine.virtualRelease('KeyW');
      jumps.push({ order: gate.order, crossed: p.x >= gate.x + 32, hp: p.hp, x: p.x - gate.x, y: p.y - gate.y });
    }
    return { thrown, jumps };
  });
  assert.equal(r.thrown, true);
  assert.ok(r.jumps.every(j => j.crossed && j.hp === 3), JSON.stringify(r.jumps));
  for (const jump of r.jumps) {
    assert.equal(jump.crossed, true, 'ominięcie bramy ' + JSON.stringify(jump));
    assert.equal(jump.hp, 3, 'skok bez dotknięcia kolców przy bramie ' + jump.order);
  }
  assert.deepEqual(g.errors, []);
});

test('tabliczka: łuk nie zasłania tablicy, stojącej małpy ani kolców; każdy bąbel osiągalny rzutem w skoku', async t => {
  const g = await start(t, true);
  const result = await g.page.evaluate(() => {
    const gate = mathTest.gates()[0];
    const layout = MathGates.bubbles(Game, gate).map(q => ({ x: q.x - gate.x, y: q.y - gate.y, w: q.w, h: q.h }));
    const hits = [];
    for (let owner = 0; owner < 2; owner++) for (let choice = 0; choice < 3; choice++) {
      let reached = false;
      for (let delay = 0; delay <= 24 && !reached; delay++) {
        mathTest.approach(gate);
        gate.open = false; gate.cooldown = 0;
        Game.level.math.done = false;
        const p = Game.players[owner], q = MathGates.bubbles(Game, gate).filter(q => q.owner === p)[choice];
        gate.task.answer = q.value;
        p.x = q.x - 8; p.y = gate.y + 12; p.facing = 1;
        p.onGround = true; p.coyote = 6; p.boom = null;
        Camera.x = gate.x - 160;
        const jump = owner ? 'ArrowUp' : 'KeyW', action = owner ? 'Period' : 'KeyC';
        Engine.virtualPress(jump); Engine.step(delay + 1);
        Engine.virtualPress(action); Engine.step(26);
        Engine.virtualRelease(action); Engine.virtualRelease(jump);
        reached = gate.open;
      }
      hits.push({ owner, choice, reached });
    }
    return { layout, hits };
  });
  for (const q of result.layout) {
    assert.ok(q.y >= -47, 'bąbel poniżej tablicy z działaniem');
    assert.ok(q.y + q.h <= 8, 'bąbel powyżej sprite’a stojącej małpy i kolców');
  }
  for (let i = 0; i < result.layout.length; i++) for (let j = i + 1; j < result.layout.length; j++) {
    const a = result.layout[i], b = result.layout[j];
    assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, 'bąble obu graczy nie nachodzą na siebie');
  }
  for (const hit of result.hits) assert.equal(hit.reached, true, JSON.stringify(hit));
  await g.page.evaluate(() => {
    const gate = mathTest.gates()[0]; gate.open = false;
    mathTest.approach(gate);
  });
  await g.shot('math-bubble-layout-coop');
  assert.deepEqual(g.errors, []);
});
