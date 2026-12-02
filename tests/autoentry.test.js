const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

test('podgra wchodzi sama przy pierwszym podejściu, potem trzeba ↓ / S', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const r = await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'tower-1'), false);
    Game.enemies.forEach(e => { e.dead = true; });
    const c = Game.level.things.find(q => q.type === 'caketable');
    const place = () => Game.players.forEach(p => { p.invuln = 1e9; p.x = c.x + 4; p.y = c.y + 32 - p.h; p.vx = p.vy = 0; });
    place(); Engine.step(3);
    const first = Game.state;
    Game.miniT = Game.SKIP_T; Engine.virtualPress('Escape'); Engine.step(2); Engine.virtualRelease('Escape');
    const left = Game.state;
    place(); Engine.step(100);
    const idle = Game.state;
    Engine.virtualPress('KeyS'); Engine.step(1); Engine.virtualRelease('KeyS');
    return { first, left, idle, again: Game.state };
  });
  assert.equal(r.first, 'fractions', 'pierwszy raz wchodzi samo');
  assert.equal(r.left, 'play', 'Esc po 8 s wychodzi');
  assert.equal(r.idle, 'play', 'drugi raz samo już nie wchodzi');
  assert.equal(r.again, 'fractions', 'drugi raz wchodzi po ↓ / S');
  assert.deepEqual(g.errors, []);
});

test('podgrę można ominąć skokiem nad wejściem, a po wylądowaniu na wejściu włącza się sama', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const r = await g.page.evaluate(() => {
    const cases = [['tower-1', 'caketable'], ['jungle-3', 'dictation'], ['beach-2', 'bikeshop'], ['jungle-2', 'arcade'], ['city-2', 'rangebooth']];
    const out = [];
    for (const [id, type] of cases) {
      const jumped = [];
      for (let lead = 0; lead <= 60; lead += 2) {
        Engine.seed(5);
        Game.start(LEVELS.findIndex(l => l.id === id), false);
        Game.enemies.forEach(e => { e.dead = true; });
        const c = Game.level.things.find(q => q.type === type);
        const box = (THINGS[c.type].box || THING_BOX)(c);
        const P = Game.players[0];
        P.invuln = 1e9; P.x = box.x - lead - P.w; P.y = box.y + box.h - P.h; P.vx = P.vy = 0; P.facing = 1;
        Engine.step(20);
        Engine.virtualPress('KeyD'); Engine.step(2);
        Engine.virtualPress('KeyW'); Engine.step(1);
        let entered = false;
        for (let i = 0; i < 60 && !entered; i++) { P.invuln = 1e9; Engine.step(1); entered = Game.state !== 'play'; }
        Engine.virtualRelease('KeyW'); Engine.virtualRelease('KeyD');
        jumped.push({ lead, entered, past: P.x >= box.x + box.w, seen: !!c.seen });
      }
      Engine.seed(5);
      Game.start(LEVELS.findIndex(l => l.id === id), false);
      Game.enemies.forEach(e => { e.dead = true; });
      const c = Game.level.things.find(q => q.type === type);
      const box = (THINGS[c.type].box || THING_BOX)(c);
      const P = Game.players[0];
      P.invuln = 1e9; P.x = box.x + box.w / 2 - P.w / 2; P.y = box.y + box.h - P.h; P.vx = P.vy = 0;
      Engine.step(10);
      out.push({ type, jumped, walked: Game.state !== 'play' });
    }
    return out;
  });
  for (const e of r) {
    assert.ok(e.walked, e.type + ': na wejściu włącza się sama');
    assert.ok(e.jumped.some(j => !j.entered && j.past && !j.seen), e.type + ': skok pozwala ominąć wejście');
    assert.ok(e.jumped.some(j => j.entered), e.type + ': lądowanie na wejściu je włącza');
  }
  assert.deepEqual(g.errors, []);
});

test('Esc w podgrze przed 8 sekundami nic nie robi, po 8 sekundach wychodzi', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const r = await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'tower-1'), false);
    Game.enemies.forEach(e => { e.dead = true; });
    const c = Game.level.things.find(q => q.type === 'caketable');
    Game.players.forEach(p => { p.invuln = 1e9; p.x = c.x + 4; p.y = c.y + 32 - p.h; p.vx = p.vy = 0; });
    Engine.step(3);
    const esc = () => { Engine.virtualPress('Escape'); Engine.step(1); Engine.virtualRelease('Escape'); };
    Engine.step(60); esc();
    const early = Game.state;
    Engine.step(Game.SKIP_T - 80); esc();
    const almost = Game.state;
    Engine.step(120); esc();
    return { early, almost, late: Game.state, paused: Game.paused };
  });
  assert.equal(r.early, 'fractions');
  assert.equal(r.almost, 'fractions');
  assert.equal(r.late, 'play');
  assert.equal(r.paused, false);
  assert.deepEqual(g.errors, []);
});

test('neony i tabliczka: Esc po 8 s przerywa podgrę bez nagrody', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const r = await g.page.evaluate(() => {
    Engine.seed(5);
    const esc = () => { Engine.virtualPress('Escape'); Engine.step(1); Engine.virtualRelease('Escape'); };
    Game.start(LEVELS.findIndex(l => l.id === 'city-1'), false);
    Game.enemies.forEach(e => { e.dead = true; });
    const s = Game.level.things.find(q => q.type === 'neonword');
    Game.players.forEach(p => { p.invuln = 1e9; p.x = s.x; p.y = s.y + 70 - p.h; p.vx = p.vy = 0; });
    Engine.step(30);
    const active = Game.level.neon.active;
    esc();
    const early = { active: Game.level.neon.active, paused: Game.paused };
    Engine.step(Game.SKIP_T);
    esc();
    const neon = { active: Game.level.neon.active, paused: Game.paused, mini: ((Save.read().lv || {})['city-1'] || {}).mini };

    Game.start(LEVELS.findIndex(l => l.id === 'cave-1'), false);
    Game.enemies.forEach(e => { e.dead = true; });
    const gt = Game.level.things.find(q => q.type === 'mathgate');
    Game.players.forEach(p => { p.invuln = 1e9; p.x = gt.x - 40; p.y = gt.y + 32 - p.h; p.vx = p.vy = 0; });
    const hold = () => Game.players.forEach(p => { p.invuln = 1e9; p.x = gt.x - 40; p.y = gt.y + 32 - p.h; p.vx = p.vy = 0; });
    hold(); Engine.step(3);
    esc();
    const mEarly = Game.level.math.done;
    esc();
    for (let i = 0; i < Game.SKIP_T + 5; i++) { hold(); Engine.step(1); }
    esc();
    const math = { done: Game.level.math.done, lost: Game.level.math.lost, mini: ((Save.read().lv || {})['cave-1'] || {}).mini, paused: Game.paused };
    return { active, early, neon, mEarly, math };
  });
  assert.equal(r.active, true, 'próba neonów ruszyła sama');
  assert.deepEqual(r.early, { active: true, paused: false }, 'przed 8 s Esc nic nie robi');
  assert.equal(r.neon.active, false, 'po 8 s próba przerwana');
  assert.equal(r.neon.paused, false);
  assert.equal(r.neon.mini, undefined, 'bez nagrody i bez kary');
  assert.equal(r.mEarly, false);
  assert.equal(r.math.done, true, 'bramy otwarte po 8 s');
  assert.equal(r.math.lost, false);
  assert.equal(r.math.mini, undefined, 'bez nagrody');
  assert.deepEqual(g.errors, []);
});

test('klaun jeździ w obie strony', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const r = await g.page.evaluate(() => {
    Engine.seed(17);
    Game.start(LEVELS.findIndex(l => l.id === 'city-2'), false);
    const m = Game.miniboss, p = Game.players[0];
    p.invuln = 1e9;
    const stops = []; let old = '';
    for (let i = 0; i < 1500 && stops.length < 2; i++) {
      p.x = m.lo + 25; p.y = m.gy - p.h; p.vx = 0; p.vy = 0;
      Engine.step(1);
      if (old === 'ride' && m.state === 'stun') stops.push(m.x < m.mid ? 'lewo' : 'prawo');
      old = m.state;
    }
    return stops;
  });
  assert.deepEqual(r, ['lewo', 'prawo']);
  assert.deepEqual(g.errors, []);
});

test('zwierzaki na kartce i w finale stoją na podłodze, nie lewitują', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const r = await g.page.evaluate(() => {
    const names = ['dachshund', 'dachshund2', 'jrt', 'frog', 'hedgehog', 'parrot'];
    return names.map(n => [n, footPad(Sprites[n]), Sprites[n].height]);
  });
  for (const [n, pad, h] of r) assert.ok(pad >= 0 && pad < h, n + ' ma poprawny odstęp od dołu');
  assert.ok(r.some(([, pad]) => pad > 0), 'któryś sprite ma puste dolne wiersze, które trzeba skompensować');
  assert.deepEqual(g.errors, []);
});
