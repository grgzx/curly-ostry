const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

test('strzelnica ma deterministyczne kaczki i trafienia punktowane', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  const first = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'city-2'), false); Engine.seed(1); Range.start(Game);
    return Range.ducks.map(d => [d.row, Math.round(d.x), d.kind]);
  });
  const second = await g.page.evaluate(() => {
    Engine.seed(1); Range.start(Game);
    return Range.ducks.map(d => [d.row, Math.round(d.x), d.kind]);
  });
  assert.deepEqual(second, first);
  const result = await g.page.evaluate(() => {
    const silver = Range.ducks.find(d => d.kind === 'silver');
    const hat = Range.ducks.find(d => d.kind === 'hat');
    Range.hitAt(silver.x, RANGE_DATA.rows[silver.row].y);
    const a = Range.score;
    Range.hitAt(hat.x, RANGE_DATA.rows[hat.row].y);
    return [a, Range.score];
  });
  assert.deepEqual(result, [1, 0]);
  await g.page.evaluate(() => { Game.state = 'range'; Engine.step(120); });
  await g.shot('range-hit');
  assert.deepEqual(g.errors, []);
});

test('strzelnica zapisuje nagrodę tylko za pierwszą wygraną', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  const won = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'city-2'), false); Engine.seed(1);
    const id = Game.level.id;
    const round = () => {
      Game.rangeExit = { x: 100, y: 100 }; Game.state = 'range'; Range.start(Game);
      const score = () => { const d = Range.ducks.find(q => q.kind === 'silver'); d.down = 0; Range.hitAt(d.x, RANGE_DATA.rows[d.row].y); };
      for (let i = 0; i < RANGE_DATA.target.solo; i++) score();
      Engine.step(RANGE_DATA.ready + 5);
      const midEnd = Range.end, first = Range.firstPrize;
      Engine.step(RANGE_DATA.winFrames + 5);
      return { midEnd, first, state: Game.state, mini: Save.read().lv[id].mini.range, gifts: Game.miniGifts(id) };
    };
    return { one: round(), two: round() };
  });
  assert.ok(won.one.midEnd > 0, 'osiągnięcie progu kończy rundę wygraną');
  assert.equal(won.one.first, true);
  assert.equal(won.one.state, 'play', 'po wygranej sama wraca do poziomu');
  assert.equal(won.one.mini.won, true);
  assert.equal(won.one.gifts, 5);
  assert.equal(won.two.first, false, 'drugi raz bez nowych prezentów');
  assert.equal(won.two.mini.won, true);
  assert.equal(won.two.gifts, 5);
  assert.ok(won.two.mini.best >= won.one.mini.best);
  await g.page.evaluate(() => { Game.rangeExit = { x: 100, y: 100 }; Game.state = 'range'; Range.start(Game); });
  await g.shot('range-win');
  assert.deepEqual(g.errors, []);
});

test('strzelnica: Esc wychodzi na „Gotowi?”, w rundzie i po przegranej, bez nagrody i kary', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  const r = await g.page.evaluate(() => {
    const esc = () => { Game.miniT = Game.SKIP_T; Engine.virtualPress('Escape'); Engine.step(1); Engine.virtualRelease('Escape'); };
    const open = () => { Game.start(LEVELS.findIndex(l => l.id === 'city-2'), false); Engine.seed(2); Game.miniEntry = { right: 100, y: 100 }; Game.state = 'range'; Range.start(Game); };
    const out = {};
    open(); esc(); out.ready = [Game.state, Game.paused];
    open(); Engine.step(RANGE_DATA.ready + 20); esc(); out.play = [Game.state, Game.paused];
    open(); Engine.step(RANGE_DATA.ready + RANGE_DATA.duration + 20);
    out.end = Range.end;
    esc(); out.lost = [Game.state, Game.paused];
    out.save = ((Save.read().lv || {})['city-2'] || {}).mini;
    out.gifts = Game.miniGifts('city-2');
    out.hp = Game.players.map(p => p.hp);
    return out;
  });
  assert.deepEqual(r.ready, ['play', false]);
  assert.deepEqual(r.play, ['play', false]);
  assert.ok(r.end < 0, 'bez trafień runda kończy się przegraną');
  assert.deepEqual(r.lost, ['play', false]);
  assert.equal(r.gifts, 0);
  assert.deepEqual(r.hp, [3]);
  assert.deepEqual(g.errors, []);
});

test('strzelnica kończy się sama w skończonym czasie, także bez wejścia graczy', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit2'); await g.tap('Space');
  const r = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'city-2'), true); Engine.seed(5);
    Game.enemies.forEach(e => e.dead = true);
    Game.rangeExit = { x: 100, y: 100 }; Game.state = 'range'; Range.start(Game);
    const total = RANGE_DATA.ready + RANGE_DATA.duration + RANGE_DATA.retryFrames + 5;
    let endAt = 0, backAt = 0;
    for (let i = 1; i <= total; i++) {
      Engine.step(1);
      if (!endAt && Range.end) endAt = i;
      if (!backAt && Game.state === 'play') backAt = i;
    }
    return { endAt, backAt, state: Game.state, total, mini: Save.read().lv['city-2'].mini.range, hp: Game.players.map(p => p.hp) };
  });
  assert.ok(r.endAt > 0 && r.endAt <= 1900, 'runda kończy się w czasie');
  assert.equal(r.state, 'play', 'po „Spróbuj jeszcze raz!” sam wraca do poziomu po ok. 4 s');
  assert.ok(r.backAt - r.endAt >= 230 && r.backAt - r.endAt <= 250);
  assert.ok(r.backAt <= r.total, 'całość zamyka się w 1,5 minuty');
  assert.deepEqual(r.mini, { won: false, best: 0 });
  assert.deepEqual(r.hp, [3, 3]);
  assert.deepEqual(g.errors, []);
});

test('strzelnica: po przegranej banan powtarza rundę, a bez klawisza wraca do poziomu', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  const r = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'city-2'), false); Engine.seed(7);
    Game.rangeExit = { x: 100, y: 100 }; Game.state = 'range'; Range.start(Game);
    const out = {};
    Engine.step(RANGE_DATA.ready + RANGE_DATA.duration + 5);
    out.lost = Range.end < 0;
    Engine.virtualPress('KeyC'); Engine.step(3); Engine.virtualRelease('KeyC');
    out.lockedState = [Game.state, Range.end < 0];
    Engine.step(RANGE_DATA.retryLock + 5);
    Engine.virtualPress('KeyC'); Engine.step(1); Engine.virtualRelease('KeyC');
    out.again = [Game.state, Range.end, Range.score, Range.cursors[0].bananas];
    Engine.step(RANGE_DATA.ready + 5);
    out.fresh = Range.ducks.length;
    Engine.step(RANGE_DATA.duration + 5);
    out.lostAgain = Range.end < 0;
    Engine.step(RANGE_DATA.retryFrames + 5);
    out.back = Game.state;
    return out;
  });
  assert.ok(r.lost);
  assert.deepEqual(r.lockedState, ['range', true], 'tuż po przegranej banan jeszcze nie restartuje (nie przeskoczy planszy)');
  assert.deepEqual(r.again, ['range', 0, 0, 12]);
  assert.equal(r.fresh, 15);
  assert.ok(r.lostAgain);
  assert.equal(r.back, 'play');
  assert.deepEqual(g.errors, []);
});

test('budka uruchamia strzelnicę, Esc wychodzi, a dwa celowniki są w 2P z jednym progiem', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit2'); await g.tap('Space');
  await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'city-2'), true);
    Game.level.things.push({ type: 'rangebooth', x: 80, y: 80 });
    const booth = Game.level.things.at(-1); THINGS.rangebooth.init(Game, booth);
  });
  await g.shot('range-booth');
  const state = await g.page.evaluate(() => {
    const p = Game.players[0]; p.x = 89; p.y = 100; p.onGround = true; Engine.virtualPress('KeyS'); Engine.step(1); Engine.virtualRelease('KeyS');
    return { state: Game.state, cursors: Range.cursors.length, players: Game.players.length, target: RANGE_DATA.target.duo };
  });
  assert.equal(state.state, 'range');
  assert.equal(state.cursors, 2);
  assert.equal(state.target, 12);
  await g.page.evaluate(() => { Range.start(Game); Game.state = 'range'; });
  await g.shot('range-fps');
  await g.page.evaluate(() => { Game.miniT = Game.SKIP_T; }); await g.tap('Escape');
  assert.equal((await g.state()).state, 'play', 'Esc wychodzi ze strzelnicy');
  assert.deepEqual(g.errors, []);
});

test('strzelnica: pełna celebracja po wygranej trwa 2,5 s, gra dźwięk, rysuje konfetti i kończy się sama', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  const r = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'city-2'), false); Engine.seed(1);
    Game.rangeExit = { x: 100, y: 100 }; Game.state = 'range'; Range.start(Game);
    const played = [];
    const play = Audio_.play; Audio_.play = n => { played.push(n); return play(n); };
    const gold = Range.ducks.find(d => d.kind === 'gold');
    for (let i = 0; i < 3; i++) { gold.down = 0; Range.hitAt(gold.x, RANGE_DATA.rows[gold.row].y); }
    Range.hitAt(-100, -100);
    const silver = Range.ducks.find(d => d.kind === 'silver'); silver.down = 0; Range.hitAt(silver.x, RANGE_DATA.rows[silver.row].y);
    Engine.step(RANGE_DATA.ready + 3);
    const trace = () => {
      const texts = [], fills = new Set(); let rects = 0;
      const ctx = new Proxy({}, { get: (_, k) => k === 'fillText' ? text => texts.push(text) : k === 'measureText' ? () => ({ width: 0 }) : (...a) => { if (k === 'fillRect') rects++; }, set: (_, k, v) => { if (k === 'fillStyle') fills.add(v); return true; } });
      Range.draw(ctx);
      return { texts, rects, colors: fills.size };
    };
    const out = { end: Range.end, first: Range.firstPrize };
    out.early = trace();
    Engine.step(40); out.mid = trace();
    Engine.step(Range.end - 6);
    out.late = trace(); out.beforeLeave = Game.state;
    Game.miniT = Game.SKIP_T; Engine.virtualPress('Escape'); Engine.step(1); Engine.virtualRelease('Escape');
    out.afterEsc = Game.state;
    Engine.step(5);
    out.state = Game.state; out.played = played.slice();
    return out;
  });
  assert.ok(r.end > 0 && r.end <= 150, 'celebracja najwyżej 2,5 s');
  assert.ok(r.early.texts.includes('WYGRANA!') && r.early.texts.includes('+5 PREZENTÓW!'));
  assert.ok(r.mid.rects > r.late.rects, 'w środku celebracji więcej konfetti i błysków niż na końcu');
  assert.ok(r.mid.colors >= 5, 'konfetti ma kilka kolorów');
  assert.equal(r.beforeLeave, 'range');
  assert.equal(r.afterEsc, 'play', 'Esc kończy celebrację od razu');
  assert.equal(r.state, 'play', 'celebracja kończy się sama');
  assert.equal(r.played.filter(n => n === 'cheer').length, 1, 'fanfara raz');
  assert.ok(r.played.includes('gift') && r.played.includes('ding'));
  await g.page.evaluate(() => { Game.rangeExit = { x: 100, y: 100 }; Game.state = 'range'; Range.start(Game); Engine.seed(1); Range.start(Game);
    const gold = Range.ducks.find(d => d.kind === 'gold'); for (let i = 0; i < 4; i++) { gold.down = 0; Range.hitAt(gold.x, RANGE_DATA.rows[gold.row].y); }
    Engine.step(RANGE_DATA.ready + 3 + 14); });
  await g.shot('range-celebration-start');
  await g.step(40);
  await g.shot('range-celebration-mid');
  assert.deepEqual(g.errors, []);
});
