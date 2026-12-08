const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

async function game(t, levelId = 'jungle-1', month = 11) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(({ levelId, month }) => {
    Engine.seed(7);
    Xmas.forceMonth = month;
    Game.start(LEVELS.findIndex(l => l.id === levelId), false);
    window.safe = () => Game.players.forEach(p => { p.hp = Game.maxHp; p.invuln = 1e9; p.dead = false; });
    window.coinsNow = () => (typeof Game.coins === 'number' ? Game.coins : 0) + Wallet.balance();
    Engine.step(2);
  }, { levelId, month });
  return g;
}

test('xmas: poza grudniem nic się nie dzieje, nawet po 20 minutach i na żądanie', async t => {
  const g = await game(t, 'jungle-1', 5);
  const r = await g.page.evaluate(() => {
    let everActive = false, everWorld = false;
    Xmas.force();
    for (let i = 0; i < 72000 / 600; i++) {
      safe(); Engine.step(600);
      everActive = everActive || Xmas.active();
      everWorld = everWorld || Audio_.scene.world === 'xmas' || Game.musicInput().world === 'xmas';
    }
    return { everActive, everWorld, events: Xmas.st.events, coins: Game.xmasCoins.length, intensity: Xmas.intensity(), state: Game.state };
  });
  assert.deepEqual({ everActive: r.everActive, everWorld: r.everWorld, events: r.events, coins: r.coins, intensity: r.intensity }, { everActive: false, everWorld: false, events: 0, coins: 0, intensity: 0 });
  assert.deepEqual(g.errors, []);
});

test('xmas: miesiąc domyślnie z daty systemowej, enabled tylko w grudniu', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    Xmas.forceMonth = null; out.sys = Xmas.month() === new Date().getMonth() && Xmas.enabled() === (new Date().getMonth() === 11);
    Xmas.forceMonth = 10; out.nov = Xmas.enabled();
    Xmas.forceMonth = 11; out.dec = Xmas.enabled();
    return out;
  });
  assert.deepEqual(r, { sys: true, nov: false, dec: true });
});

test('xmas: start nie wcześniej niż po 5 min czasu gry, kolejny nie wcześniej niż 5 min po końcu, czas trwania ok. 60 s', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    const log = [];
    let frame = 0, was = false;
    while (frame < 66000 && log.filter(e => e.end).length < 2) {
      safe(); Engine.step(10); frame += 10;
      const now = Xmas.active();
      if (now && !was) log.push({ start: frame });
      if (!now && was) log[log.length - 1].end = frame;
      was = now;
    }
    return log;
  });
  assert.equal(r.length, 2, JSON.stringify(r));
  assert.ok(r[0].start >= 18000 - 10 && r[0].start <= 28800 + 10, 'pierwszy start: ' + r[0].start);
  for (const e of r) assert.ok(e.end - e.start >= 3500 && e.end - e.start <= 3700, 'czas trwania: ' + (e.end - e.start));
  assert.ok(r[1].start - r[0].end >= 18000 - 10, 'przerwa: ' + (r[1].start - r[0].end));
  assert.ok(r[1].start - r[0].end <= 28800 + 10);
  assert.deepEqual(g.errors, []);
});

test('xmas: pauza zatrzymuje licznik, wznowienie go uruchamia', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    safe(); Engine.step(100);
    const a = Xmas.st.clock;
    Game.paused = true; Engine.step(600);
    const b = Xmas.st.clock;
    Game.paused = false; Engine.step(100);
    return { a, b, c: Xmas.st.clock };
  });
  assert.equal(r.b, r.a);
  assert.ok(r.c >= r.b + 99, JSON.stringify(r));
});

test('xmas: pauza w trakcie zdarzenia zatrzymuje także jego czas', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    Xmas.force(); safe(); Engine.step(200);
    const on = Xmas.active(), a = Xmas.st.t;
    Game.paused = true; Engine.step(500);
    const music = Xmas.musicWorld(Game);
    return { on, same: Xmas.st.t === a, music };
  });
  assert.deepEqual(r, { on: true, same: true, music: null });
});

test('xmas: brak startu w arenie mini bossa, pokoju łamigłówki i podgrze; zdarzenie czeka na wolną chwilę', async t => {
  const g = await game(t, 'jungle-2');
  const arena = await g.page.evaluate(() => {
    const m = Game.miniboss;
    Xmas.force();
    Game.players.forEach((p, i) => { p.x = m.lo + 30 + i * 12; p.y = m.gy - 20; p.vx = p.vy = 0; });
    safe(); Engine.step(30);
    const inside = Xmas.active();
    const clock = Xmas.st.clock;
    Game.players.forEach(p => { p.x = 2 * TS; p.y = (m.gy - 3 * TS); p.vx = p.vy = 0; });
    Engine.step(30);
    return { inside, clock, after: Xmas.active() };
  });
  assert.equal(arena.inside, false, 'arena mini bossa');
  assert.equal(arena.after, true, 'po wyjściu zdarzenie startuje');

  const g2 = await game(t, 'jungle-1');
  const room = await g2.page.evaluate(() => {
    const r = Game.puz.rooms[0], p = Game.players[0];
    Xmas.force();
    p.x = (r.x + 4) * TS; p.y = (r.y + r.h - 1) * TS - p.h; p.vx = p.vy = 0;
    safe(); Engine.step(30);
    const inside = Xmas.active();
    p.x = 2 * TS; p.y = 26 * TS - p.h; p.vx = p.vy = 0;
    Engine.step(30);
    return { inside, after: Xmas.active() };
  });
  assert.equal(room.inside, false, 'pokój łamigłówki');
  assert.equal(room.after, true);

  const mini = await g2.page.evaluate(() => {
    Xmas.force(); Xmas.st.clock = Xmas.MIN_WAIT; Xmas.st.active = false;
    Game.state = 'invaders';
    for (let i = 0; i < 100; i++) Xmas.update(Game);
    const started = Xmas.active();
    Game.state = 'play';
    return { started };
  });
  assert.equal(mini.started, false, 'podgra');
});

test('xmas: zdarzenie w toku cichnie po wejściu do pokoju łamigłówki i do podgry', async t => {
  const g = await game(t, 'jungle-1');
  const r = await g.page.evaluate(() => {
    Xmas.force(); safe(); Engine.step(30);
    const on = Xmas.active();
    Game.state = 'invaders';
    const inMini = { music: Xmas.musicWorld(Game), world: Game.musicInput().world };
    Game.state = 'play';
    const room = Game.puz.rooms[0], p = Game.players[0];
    p.x = (room.x + 4) * TS; p.y = (room.y + room.h - 1) * TS - p.h; p.vx = p.vy = 0;
    Engine.step(5);
    const musicInRoom = Xmas.musicWorld(Game);
    Engine.step(300);
    return { on, inMini, musicInRoom, afterRoom: Xmas.active() };
  });
  assert.equal(r.on, true);
  assert.equal(r.inMini.music, null);
  assert.equal(r.inMini.world, 'jungle');
  assert.equal(r.musicInRoom, null);
  assert.equal(r.afterRoom, false);
});

test('xmas: brak startu przy King Kongu', async t => {
  const g = await game(t, 'boss');
  const r = await g.page.evaluate(() => {
    Xmas.force(); safe(); Engine.step(200);
    return { active: Xmas.active(), boss: !!Game.boss && !Game.boss.over };
  });
  assert.deepEqual(r, { active: false, boss: true });
  assert.deepEqual(g.errors, []);
});

test('xmas: śnieg gęstnieje i słabnie, rysowanie bez błędów, choinka przed graczem', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    const cx = document.getElementById('game').getContext('2d');
    const out = { ints: [], tree: null };
    Xmas.force(); safe();
    for (let i = 0; i < 3700; i += 30) {
      Engine.step(30);
      out.ints.push(Xmas.intensity());
      if (i % 600 === 0) Game.draw(cx);
      if (Xmas.st.tree && !out.tree) out.tree = { dx: Xmas.st.tree.x - Game.players[0].x };
    }
    out.endActive = Xmas.active();
    return out;
  });
  assert.ok(r.ints[0] > 0 && r.ints[0] < 1, 'narasta od zera');
  assert.ok(r.ints[1] > r.ints[0] || r.ints[1] === 1);
  assert.ok(r.ints.slice(10, 100).every(v => v === 1), 'pełny śnieg w środku');
  assert.ok(r.ints[r.ints.length - 8] < 1, 'wygasa na końcu');
  assert.equal(r.endActive, false);
  assert.ok(r.tree && r.tree.dx >= 64 && r.tree.dx <= 224, 'choinka kilka kafli przed graczem: ' + JSON.stringify(r.tree));
  assert.deepEqual(g.errors, []);
});

test('xmas: Mikołaj zrzuca 3 do 5 monet, jedna złota warta 5, zebranie dolicza wartość', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    Xmas.force(); safe();
    let total = 0;
    Engine.step(1100);
    const planned = Xmas.st.drops.length;
    Engine.step(60);
    const coins = Game.xmasCoins.slice();
    total = coins.reduce((s, c) => s + c.v, 0);
    const before = coinsNow();
    for (const c of coins) {
      const p = Game.players[0];
      p.x = c.x1 - 2; p.y = c.y1 - 6; p.vx = p.vy = 0;
      Engine.step(2);
    }
    return { planned, n: coins.length, gold: coins.filter(c => c.gold).map(c => c.v), total, gained: coinsNow() - before, left: Game.xmasCoins.length, music: Audio_.scene.world };
  });
  assert.ok(r.planned >= 3 && r.planned <= 5, 'zaplanowano ' + r.planned);
  assert.equal(r.n, r.planned);
  assert.deepEqual(r.gold, [5]);
  assert.equal(r.total, r.planned - 1 + 5);
  assert.equal(r.gained, r.total);
  assert.equal(r.left, 0);
  assert.deepEqual(g.errors, []);
});

test('xmas: muzyka zmienia świat na świąteczny na czas zdarzenia i wraca; mute wyciszone', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    safe(); Engine.step(30); out.before = Audio_.scene.world;
    Xmas.force(); Engine.step(30); out.during = Audio_.scene.world;
    out.params = JSON.parse(JSON.stringify(Audio_.musicParams({ world: 'xmas', enemies: [] })));
    Xmas.st.t = 3590; Engine.step(30); out.after = Audio_.scene.world;
    Xmas.force(); Engine.step(1);
    Audio_.toggleMute();
    out.mutedBefore = Audio_.scene.world;
    Xmas.st.active = false; Engine.step(30);
    out.mutedAfter = Audio_.scene.world;
    Audio_.toggleMute();
    return out;
  });
  assert.equal(r.before, 'jungle');
  assert.equal(r.during, 'xmas');
  assert.equal(r.params.world, 'xmas');
  assert.equal(r.params.bpm, 132);
  assert.equal(r.after, 'jungle');
  assert.equal(r.mutedAfter, r.mutedBefore, 'przy mute adaptacja nic nie zmienia');
  assert.deepEqual(g.errors, []);
});

test('xmas: zmiana poziomu kończy zdarzenie i czyści monety, licznik zostaje globalny', async t => {
  const g = await game(t);
  const r = await g.page.evaluate(() => {
    safe(); Engine.step(300);
    const c1 = Xmas.st.clock;
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-3'), false);
    Engine.step(5);
    return { c1, c2: Xmas.st.clock, coins: Game.xmasCoins.length };
  });
  assert.ok(r.c2 >= r.c1 + 5);
  assert.equal(r.coins, 0);
});
