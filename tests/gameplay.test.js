const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

test('dwóch graczy na jednej klawiaturze', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit2');
  await g.wait(200);
  assert.equal((await g.state()).players.length, 2);
  const [a, b] = (await g.state()).players;
  await g.hold('KeyD'); await g.hold('ArrowLeft');
  await g.wait(400);
  await g.release('KeyD'); await g.release('ArrowLeft');
  const [a2, b2] = (await g.state()).players;
  assert.ok(a2.x > a.x, 'P1 w prawo');
  assert.ok(b2.x < b.x, 'P2 w lewo');
  assert.deepEqual(g.errors, []);
});

test('P2 rzuca bananem kropką, a prawy Shift już nie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit2');
  await g.wait(300);
  await g.page.evaluate(() => { Game.players.forEach(p => { p.invuln = 1e9; }); });
  await g.tap('ShiftRight');
  await g.wait(100);
  assert.equal(await g.page.evaluate(() => Game.boomerangs.length), 0, 'prawy Shift nie powinien rzucać');
  await g.tap('Period');
  await g.wait(100);
  assert.equal(await g.page.evaluate(() => Game.boomerangs.filter(b => b.owner === Game.players[1]).length), 1, 'kropka rzuca bananem P2');
  assert.deepEqual(g.errors, []);
});

test('huśtawka: ` łapie lianę P1, a / łapie lianę P2', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit2');
  await g.wait(300);
  const li = await g.page.evaluate(() => {
    const L = Game.level; const v = L.things.find(t => t.type === 'vine');
    return v ? { x: v.x, y: v.y, len: v.len } : null;
  });
  assert.ok(li, 'poziom 1 ma liany');
  for (const [i, key] of [[0, 'KeyV'], [1, 'Comma']]) {
    await g.page.evaluate(({ li, i }) => {
      const p = Game.players[i];
      Game.players.forEach(q => { q.invuln = 1e9; q.vx = 0; q.vy = 0; q.hook = null; q.x = li.x + 20; q.y = li.y + li.len - 30; });
      Camera.x = li.x - 150; Camera.y = Math.max(0, li.y - 20);
      p.onGround = false;
    }, { li, i });
    await g.hold(key);
    await g.wait(250);
    const hooked = await g.page.evaluate(i => !!Game.players[i].hook, i);
    await g.release(key);
    assert.equal(hooked, true, key + ' powinien złapać lianę gracza ' + (i + 1));
  }
  assert.deepEqual(g.errors, []);
});

test('po game over Spacja wraca do ostatniego checkpointu z zachowanymi prezentami i czasem', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  const before = await g.page.evaluate(() => {
    const cp = Game.level.things.find(t => t.type === 'checkpoint');
    const gift = Game.level.things.find(t => t.type === 'gift');
    cp.taken = true; Game.checkpointX = cp.x; Game.checkpointY = cp.y - 8;
    gift.taken = true; Game.gifts = 3; Game.time = 500;
    const p = Game.players[0]; p.hp = 1; p.invuln = 0; p.hurt(Game, 1);
    return { x: cp.x, y: cp.y - 8 };
  });
  await g.step(120);
  assert.equal((await g.state()).state, 'gameover');
  await g.step(60);
  await g.tap('Space');
  const after = await g.page.evaluate(() => ({ state: Game.state, x: Game.players[0].x, y: Game.players[0].y, gifts: Game.gifts, time: Game.time, taken: Game.level.things.find(t => t.type === 'gift').taken, hp: Game.players[0].hp }));
  assert.equal(after.state, 'play');
  assert.ok(Math.abs(after.x - before.x) < 2 && Math.abs(after.y - before.y) < 4, 'gracz stoi przy checkpoincie');
  assert.equal(after.gifts, 3);
  assert.ok(after.time >= 500);
  assert.equal(after.taken, true);
  assert.ok(after.hp >= 3);
  assert.deepEqual(g.errors, []);
});

test('game over po stracie wszystkich kawałków tortu', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.page.evaluate(() => { Game.players[0].hp = 1; Game.players[0].invuln = 0; Game.players[0].hurt(Game, 1); });
  await g.step(120);
  assert.equal((await g.state()).state, 'gameover');
  await g.shot('06-gameover');
  await g.step(60);
  await g.tap('Space');
  const s = await g.state();
  assert.equal(s.state, 'play');
  assert.equal(s.players[0].hp, s.maxHp);
  assert.deepEqual(g.errors, []);
});

test('czas poziomu i historia wyników', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.step(30);
  assert.ok(await g.page.evaluate(() => Game.time) >= 30, 'licznik czasu rośnie');
  for (const frames of [3000, 2000]) {
    await g.page.evaluate(f => { Game.time = f; Game.recordTime(); }, frames);
  }
  const l0 = await g.page.evaluate(() => Save.read().lv[Game.level.id]);
  assert.equal(l0.best, 33333, 'najlepszy czas to krótszy z dwóch');
  assert.equal(l0.history.length, 2);
  assert.deepEqual(g.errors, []);
});

test('z pauzy da się wyjść do menu', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.wait(200);
  await g.tap('Escape');
  assert.equal((await g.state()).paused, true);
  await g.shot('07-pauza');
  await g.tap('KeyQ');
  const s = await g.state();
  assert.equal(s.state, 'title');
  assert.equal(s.paused, false);
  await g.tap('Digit2');
  assert.equal((await g.state()).state, 'play', 'nową grę da się zacząć po wyjściu');
  assert.deepEqual(g.errors, []);
});

test('poziom 1: samo bieganie i skakanie w prawo nie wystarcza', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.page.evaluate(() => { Game.players[0].invuln = 1e9; });
  await g.hold('KeyD');
  for (let i = 0; i < 40; i++) { await g.tap('KeyW', 80); await g.wait(220); }
  await g.release('KeyD');
  const s = await g.state();
  assert.notEqual(s.state, 'done', 'poziom nie powinien się dać przejść biegnąc w prawo');
  assert.ok(await g.page.evaluate(() => Game.level.h) > 14, 'poziom ma kilka pięter');
  assert.ok(s.players[0].x < 40 * 16 + 40, 'gracz utknął przed pierwszą ścianą');
  assert.deepEqual(g.errors, []);
});

test('po zaliczeniu poziomu 1 Spacja prowadzi do poziomu 2', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.page.evaluate(() => { Game.state = 'done'; Game.doneT = 0; });
  await g.wait(100);
  await g.tap('Space');
  await g.wait(200);
  const s = await g.state();
  assert.equal(s.state, 'play');
  assert.equal(s.level, 1);
  assert.deepEqual(g.errors, []);
});

test('poziom 2: w trybie 2P są dwa automaty i rozgrywka PvP', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit2');
  await g.page.evaluate(() => { Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), true); Game.enemies.forEach(e => e.dead = true); });
  const n = await g.page.evaluate(() => Game.level.things.filter(x => /^slot/.test(x.type) && !x.taken).length);
  assert.equal(n, 2, 'dwa automaty w 2P');
  await g.page.evaluate(() => { const p = Game.players[0]; p.x = 85 * 16 + 4; p.y = 12 * 16 - 8; p.vy = 0; const q = Game.players[1]; q.x = 87 * 16; q.y = 12 * 16 - 8; q.vy = 0; Camera.x = 85 * 16 - 190; Camera.y = 8 * 16; });
  await g.wait(250);
  await g.tap('KeyS');
  await g.wait(100);
  assert.equal((await g.state()).state, 'slots', 'jeden gracz uruchamia grę dla obu');
  await g.shot('08-automat');
  await g.page.evaluate(() => { Engine.rand = () => 0.05; });
  for (let i = 0; i < 10; i++) { await g.tap('KeyC'); await g.step(40); }
  await g.page.evaluate(() => { Engine.rand = () => 0.9; });
  for (let i = 0; i < 10; i++) { await g.tap('Period'); await g.step(40); }
  await g.step(70);
  const sc = await g.page.evaluate(() => Slots.machines.map(m => m.score));
  assert.deepEqual(sc, [30, 0], 'P1 trafił same małpy, P2 żadnej');
  assert.equal(await g.page.evaluate(() => Slots.firstId), 'p1', 'pierwszy z trzema małpami skacze z radości');
  await g.shot('09-automat-wynik');
  await g.tap('Space');
  await g.wait(100);
  assert.equal((await g.state()).state, 'play', 'powrót do gry');
  assert.deepEqual(g.errors, []);
});

test('automat: trzy małpy wypadają w ok. 10% ciągnięć, nigdy przez przypadek poza tym', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const r = await g.page.evaluate(() => {
    let three = 0, bad = 0; const N = 20000;
    for (let i = 0; i < N; i++) { const x = Slots.rollTriple(); const m = x.filter(s => s === 0).length; if (m === 3) three++; if (x.length !== 3 || x.some(s => s < 0 || s > 4)) bad++; }
    return { p: three / N, bad };
  });
  assert.ok(r.p > 0.09 && r.p < 0.11, 'szansa na 3 małpy: ' + r.p);
  assert.equal(r.bad, 0);
});

test('poziom 2: w trybie 1P jest jeden automat', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.page.evaluate(() => Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), false));
  const n = await g.page.evaluate(() => Game.level.things.filter(x => /^slot/.test(x.type) && !x.taken).length);
  assert.equal(n, 1);
  assert.deepEqual(g.errors, []);
});

test('złoty tort: zdrowie zapisuje się dopiero po ukończeniu poziomu i liczy się raz', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => Save.update(s => { s.introSeen = true; }));
  const grab = () => g.page.evaluate(() => {
    const i = LEVELS.findIndex((l, k) => loadLevel(k).things.some(x => x.type === 'cake'));
    Game.start(i, false);
    const c = Game.level.things.find(x => x.type === 'cake');
    Game.players[0].x = c.x; Game.players[0].y = c.y;
    return i;
  });
  await grab();
  await g.step(5);
  let s = await g.page.evaluate(() => ({ max: Game.maxHp, hp: Game.players[0].hp, saved: Save.read().maxHp || 3, done: Object.keys(Save.read().lv || {}).length }));
  assert.deepEqual(s, { max: 4, hp: 4, saved: 3, done: 0 }, 'tort działa w grze, ale nic nie zapisuje przed końcem poziomu');
  await g.page.evaluate(() => { Game.state = 'title'; });
  await grab(); await g.step(5);
  s = await g.page.evaluate(() => Game.maxHp);
  assert.equal(s, 4, 'po wyjściu do menu bonus nie kumuluje się');
  await g.page.evaluate(() => { Game.state = 'done'; Game.doneT = 0; Game.saveProgress(); });
  await grab(); await g.step(5);
  s = await g.page.evaluate(() => ({ max: Game.maxHp, saved: Save.read().maxHp }));
  assert.deepEqual(s, { max: 4, saved: 4 }, 'po ukończeniu poziomu zapis ma 4, a drugi tort nic nie daje');
  assert.deepEqual(g.errors, []);
});

test('nagroda za podgrę: 3 prezenty tylko za pierwszą wygraną, wynik się zapisuje', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => { Save.update(s => { s.introSeen = true; }); Game.start(0, false); });
  const r = await g.page.evaluate(() => {
    const a = Game.awardMini('test', 5, false);
    const b = Game.awardMini('test', 9, true);
    const c = Game.awardMini('test', 12, true);
    return { a, b, c, hud: Game.miniGifts(Game.level.id), saved: Save.read().lv[Game.level.id].mini.test, totals: Game.giftTotals() };
  });
  assert.deepEqual([r.a, r.b, r.c], [false, true, false]);
  assert.equal(r.hud, 3);
  assert.deepEqual(r.saved, { won: true, best: 12 });
  assert.equal(r.totals.total, 3);
  assert.deepEqual(r.totals.minis, ['test']);
  assert.deepEqual(g.errors, []);
});
