const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');

async function start(g, two = false) {
  await g.tap(two ? 'Digit2' : 'Digit1'); await g.tap('Space');
  await g.page.evaluate(two => {
    Game.start(LEVELS.findIndex(l => l.id === 'city-2'), two);
    Game.enemies.forEach(e => e.dead = true);
    Engine.seed(1);
  }, two);
}

const enter = () => {
  const b = Game.level.things.find(t => t.type === 'rangebooth');
  for (const p of Game.players) {
    p.x = b.x + 8; p.y = b.y + 20; p.vx = 0; p.vy = 0; p.invuln = 10000;
  }
  Camera.x = b.x - W / 2; Camera.y = b.y - 100;
  Engine.step(24);
  Engine.virtualPress('KeyS'); Engine.step(2); Engine.virtualRelease('KeyS');
};

const win = () => {
  const gold = Range.ducks.find(d => d.kind === 'gold');
  for (let i = 0; i < 4; i++) {
    gold.down = 0;
    Range.hitAt(gold.x, RANGE_DATA.rows[gold.row].y);
  }
  Engine.step(RANGE_DATA.ready + 10);
};

test('wesołe miasteczko: budka i dekoracje osiągalne, arena Klauna bez zmian', async t => {
  const g = await launch(); t.after(() => g.close());
  await start(g);
  const info = await g.page.evaluate(ANALYZE);
  assert.deepEqual(info.errors, []);
  assert.equal(info.reach.rangebooth, true);
  for (const type of ['ferris', 'carousel', 'coaster', 'tickets', 'cottoncandy', 'lanterns', 'organ']) {
    assert.equal(info.counts[type], 1);
    assert.equal(info.reach[type], true);
  }
  const data = await g.page.evaluate(() => {
    const b = Game.level.things.find(t => t.type === 'rangebooth');
    Camera.x = b.x - W / 2; Camera.y = b.y - 100;
    Game.players[0].x = b.x - 40; Game.players[0].y = b.y + 20;
    return {
      zone: Game.level.funfair,
      arena: Game.level.things.filter(t => t.x >= 270 * TS).map(t => [t.type, t.x / TS, t.y / TS, t.boss || t.n || null]),
      floor: Array.from({ length: 28 }, (_, i) => Game.level.get(272 + i, 15)),
    };
  });
  assert.deepEqual(data.zone, { from: 202, to: 242 });
  assert.deepEqual(data.arena, [['checkpoint', 274, 14, 7], ['arena', 275, 14, 'klaun'], ['candle', 296, 14, null]]);
  assert.ok(data.floor.every(c => c === 'G' || c === '#'));
  await g.shot('funfair-booth');
  await g.page.evaluate(() => { Camera.x = 230 * TS; Camera.y = 13 * TS; Game.draw(document.querySelector('canvas').getContext('2d')); });
  await g.shot('funfair-carousel');
  await g.page.evaluate(() => { Camera.x = 222 * TS; Camera.y = 13 * TS; Game.draw(document.querySelector('canvas').getContext('2d')); });
  await g.shot('funfair-organ');
  assert.deepEqual(g.errors, []);
});

test('strzelnica: pasek celu i podpowiedź po dwóch pudłach, dekoracje animowane z klatek', async t => {
  const g = await launch(); t.after(() => g.close());
  await start(g); await g.page.evaluate(enter);
  const data = await g.page.evaluate(() => {
    Engine.step(60);
    const ctx = mkCanvas(W, H).getContext('2d'), texts = [];
    ctx.fillText = text => texts.push(text);
    const labels = () => { texts.length = 0; Range.draw(ctx); return texts.slice(); };
    Range.hitAt(-100, -100); const one = labels();
    Range.hitAt(-100, -100); const two = labels();
    const b = Game.level.things.find(t => t.type === 'rangebooth');
    Camera.x = b.x - W / 2; Camera.y = b.y - 100;
    const trace = () => {
      const calls = [];
      const spy = new Proxy({}, { get: (_, key) => (...args) => calls.push([key, ...args]), set: () => true });
      Backgrounds.funfair.draw(spy, Game.level);
      return JSON.stringify(calls);
    };
    const initial = trace(); Engine.step(40); const later = trace();
    return { one, two, initial, later, repeat: trace() };
  });
  assert.ok(data.one.includes('0/8'));
  assert.ok(!data.one.some(s => s.startsWith('Celuj przed')));
  assert.ok(data.two.some(s => s.startsWith('Celuj przed')));
  assert.notEqual(data.initial, data.later);
  assert.equal(data.later, data.repeat);
  await g.shot('funfair-range-hint');
  assert.deepEqual(g.errors, []);
});

test('strzelnica w poziomie: wejście przyciskiem ↓ / S, zamrożony poziom i Esc nic nie zmienia', async t => {
  const g = await launch(); t.after(() => g.close());
  await start(g);
  await g.page.evaluate(enter);
  assert.equal((await g.state()).state, 'range');
  await g.shot('funfair-range-ready');
  const before = await g.page.evaluate(() => ({ time: Game.time, hp: Game.players.map(p => p.hp), x: Game.players.map(p => p.x) }));
  await g.step(120);
  const after = await g.page.evaluate(() => ({ time: Game.time, hp: Game.players.map(p => p.hp), x: Game.players.map(p => p.x) }));
  assert.deepEqual(after, before);
  const boothX = await g.page.evaluate(() => Game.miniEntry.right);
  await g.page.evaluate(() => { Game.miniT = Game.SKIP_T; }); await g.tap('Escape');
  const out = await g.page.evaluate(() => ({ state: Game.state, xs: Game.players.map(p => p.x), hp: Game.players.map(p => p.hp), gifts: Game.miniGifts('city-2'), mini: ((Save.read().lv || {})['city-2'] || {}).mini }));
  assert.equal(out.state, 'play', 'Esc wychodzi z podgry');
  assert.deepEqual(out.hp, before.hp);
  assert.ok(out.xs.every(x => x >= boothX), 'małpy stoją po prawej stronie budki');
  assert.equal(out.gifts, 0); assert.equal(out.mini, undefined);
  assert.deepEqual(g.errors, []);
});

test('strzelnica w poziomie: wygrana z ziarnem 1, powrót i tylko jedna nagroda', async t => {
  const g = await launch(); t.after(() => g.close());
  await start(g); await g.page.evaluate(enter); await g.page.evaluate(win);
  await g.shot('funfair-range-win');
  const first = await g.page.evaluate(() => ({ mini: Save.read().lv['city-2'].mini.range, gifts: Game.miniGifts('city-2') }));
  assert.equal(first.mini.won, true); assert.equal(first.mini.best, 12); assert.equal(first.gifts, 5);
  await g.step(150);
  assert.equal((await g.state()).state, 'play');
  await g.page.evaluate(enter); await g.page.evaluate(win);
  const second = await g.page.evaluate(() => ({ mini: Save.read().lv['city-2'].mini.range, gifts: Game.miniGifts('city-2') }));
  assert.deepEqual(second, first);
  assert.deepEqual(g.errors, []);
});

test('strzelnica w poziomie: przegrana, powtórka bananem i brak utraty tortu', async t => {
  const g = await launch(); t.after(() => g.close());
  await start(g); await g.page.evaluate(enter);
  await g.step(30 * 60 + 60 + 60);
  const lost = await g.page.evaluate(() => ({ mini: Save.read().lv['city-2'].mini.range, gifts: Game.miniGifts('city-2'), hp: Game.players[0].hp }));
  assert.deepEqual(lost, { mini: { won: false, best: 0 }, gifts: 0, hp: 3 });
  await g.shot('funfair-range-loss');
  await g.step(45); await g.tap('KeyC'); await g.step(65);
  const reset = await g.page.evaluate(() => ({ state: Game.state, score: Range.score, ammo: Range.cursors[0].bananas }));
  assert.deepEqual(reset, { state: 'range', score: 0, ammo: 12 });
  await g.step(30 * 60 + 240 + 100);
  assert.equal((await g.state()).state, 'play');
  assert.deepEqual(g.errors, []);
});

test('strzelnica w poziomie: drugi gracz wchodzi za obu, osobne sterowanie i wspólna nagroda', async t => {
  const g = await launch(); t.after(() => g.close());
  await start(g, true);
  await g.page.evaluate(() => {
    const b = Game.level.things.find(t => t.type === 'rangebooth');
    for (const p of Game.players) { p.x = b.x - 18; p.y = b.y + 20; p.invuln = 10000; }
    const p = Game.players[1]; p.x = b.x + 10; Engine.virtualPress('ArrowDown'); Engine.step(1); Engine.virtualRelease('ArrowDown');
  });
  assert.equal((await g.state()).state, 'range');
  const movement = await g.page.evaluate(() => {
    Engine.step(60);
    const before = Range.cursors.map(c => c.x);
    Engine.virtualPress('ArrowRight'); Engine.step(5); Engine.virtualRelease('ArrowRight');
    const after = Range.cursors.map(c => c.x);
    Engine.virtualPress('KeyC'); Engine.virtualPress('Period'); Engine.step(1);
    Engine.virtualRelease('KeyC'); Engine.virtualRelease('Period');
    return { before, after, ammo: Range.cursors.map(c => c.bananas) };
  });
  assert.equal(movement.after[0], movement.before[0]); assert.ok(movement.after[1] > movement.before[1]);
  assert.deepEqual(movement.ammo, [11, 11]);
  await g.page.evaluate(win);
  assert.equal(await g.page.evaluate(() => Game.miniGifts('city-2')), 5);
  await g.shot('funfair-range-2p');
  assert.deepEqual(g.errors, []);
});

test('organy kolejkowe: migają lampki, rysunek zależy tylko od klatek', async t => {
  const g = await launch(); t.after(() => g.close());
  await start(g);
  const r = await g.page.evaluate(() => {
    const organ = Game.level.things.find(x => x.type === 'organ');
    const draw = () => {
      Camera.x = organ.x - W / 2; Camera.y = organ.y - 100;
      const calls = [];
      const ctx = new Proxy({}, { get: (_, key) => (...args) => calls.push([key, ...args]), set: (_, key, v) => { calls.push(['set', key, v]); return true; } });
      Backgrounds.funfair.draw(ctx, Game.level);
      return JSON.stringify(calls);
    };
    Camera.x = organ.x - W / 2; Camera.y = organ.y - 100;
    const a = draw(); Engine.step(10); const b = draw(); Engine.step(14); const c = draw();
    const fills = JSON.parse(a).filter(q => q[0] === 'fillRect').length;
    return { a, b, c, again: draw() === c, fills, pipes: JSON.parse(a).filter(q => q[0] === 'set' && q[2] === '#e9cb82').length };
  });
  assert.notEqual(r.a, r.b, 'lampki zmieniają się z klatkami');
  assert.notEqual(r.b, r.c);
  assert.ok(r.again, 'rysunek zależy tylko od Engine.frame');
  assert.ok(r.pipes >= 9, 'są piszczałki');
  assert.deepEqual(g.errors, []);
});
