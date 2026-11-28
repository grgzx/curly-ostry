const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

test('intro pokazuje się raz i da się je pominąć', async (t) => {
  const g = await launch({ skipIntro: false });
  t.after(() => g.close());
  await g.tap('Digit1');
  assert.equal((await g.state()).state, 'intro');
  await g.wait(3000);
  await g.shot('04-intro');
  await g.tap('Space');
  await g.tap('Space');
  assert.equal((await g.state()).state, 'intro', 'spacja przechodzi dalej, nie startuje gry');
  await g.tap('Escape');
  assert.equal((await g.state()).state, 'play');
  assert.equal(await g.page.evaluate(() => Save.read().introSeen), true);
  await g.page.evaluate(() => { Game.state = 'title'; });
  await g.tap('Digit1');
  assert.equal((await g.state()).state, 'play', 'drugi raz bez intra');
  assert.deepEqual(g.errors, []);
});

test('intro da się obejrzeć do końca', async (t) => {
  const g = await launch({ skipIntro: false });
  t.after(() => g.close());
  await g.tap('Digit2');
  for (let i = 0; i < 12 && (await g.state()).state === 'intro'; i++) {
    await g.wait(900);
    await g.tap('Space');
  }
  const s = await g.state();
  assert.equal(s.state, 'play');
  assert.equal(s.players.length, 2);
  assert.deepEqual(g.errors, []);
});

test('boss Ostry: trzy śmiechy (banan i wskok) prowadzą do finału "Sto lat"', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.page.evaluate(() => { Game.start(LEVELS.findIndex(l => l.boss), false); Game.players[0].invuln = 1e9; });
  await g.wait(300);
  assert.equal(await g.page.evaluate(() => !!Game.boss), true);
  await g.shot('10-boss');
  await g.page.evaluate(() => { const b = Game.boss; const p = Game.players[0]; b.state = 'walk'; b.timer = 1e9; b.x = 200; b.y = 132; p.x = 120; p.y = 156; p.facing = 1; });
  await g.page.evaluate(() => { Game.boomerangs.push(Object.assign(new Boomerang(Game.players[0]), { x: Game.boss.x + 4, y: Game.boss.y + 10 })); });
  await g.wait(150);
  assert.equal(await g.page.evaluate(() => Game.boss.laughs), 1, 'banan rozśmiesza');
  await g.page.evaluate(() => { const b = Game.boss; b.inv = 0; b.state = 'walk'; b.timer = 1e9; b.vx = 0; const p = Game.players[0]; p.x = b.x + 5; p.y = b.y - 30; p.vy = 3; p.prevFeet = p.y + p.h; });
  await g.wait(150);
  assert.equal(await g.page.evaluate(() => Game.boss.laughs), 2, 'wskok rozśmiesza');
  await g.shot('11-boss-smiech');
  await g.page.evaluate(() => { const b = Game.boss; b.inv = 0; b.state = 'walk'; b.timer = 1e9; Game.boomerangs.push(Object.assign(new Boomerang(Game.players[0]), { x: b.x + 4, y: b.y + 10 })); });
  await g.wait(200);
  assert.equal(await g.page.evaluate(() => Game.boss.state), 'done');
  await g.page.evaluate(() => { Game.boss.doneT = 2; });
  await g.wait(300);
  assert.equal((await g.state()).state, 'finale');
  await g.tap('Escape');
  await g.wait(200);
  assert.equal(await g.page.evaluate(() => Finale.stage), 'blow');
  await g.shot('12-finale-swieczki');
  for (let i = 0; i < 11; i++) { await g.tap('KeyW'); await g.wait(60); }
  await g.wait(400);
  await g.page.waitForFunction(() => Finale.stage === 'fire', null, { timeout: 8000 });
  await g.wait(1200);
  await g.shot('13-finale-fajerwerki');
  assert.deepEqual(g.errors, []);
});

test('finał: "Sto lat" ma akompaniament (bas, akordy, perkusja) do każdej nuty', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.page.evaluate(() => {
    window.__snd = { note: 0, bass: 0, stab: 0, pad: 0, kick: 0, snare: 0, hat: 0, crash: 0 };
    for (const k of ['note', 'bass', 'stab', 'pad']) { const o = Audio_[k]; Audio_[k] = (...a) => { __snd[k]++; return o(...a); }; }
    const h = Audio_.hit; Audio_.hit = (k, v) => { __snd[k]++; return h(k, v); };
    Game.start(LEVELS.findIndex(l => l.boss), false);
    Game.beatBoss && Game.beatBoss();
  });
  await g.wait(400);
  assert.equal((await g.state()).state, 'finale');
  await g.page.waitForFunction(() => Finale.stage === 'sing', null, { timeout: 8000 });
  await g.page.waitForFunction(() => Finale.stage === 'blow', null, { timeout: 40000 });
  const n = await g.page.evaluate(() => __snd);
  assert.equal(n.note, 36 + 3, 'melodia: 36 nut i 3 dźwięki fanfary');
  assert.equal(n.bass, 22 + 3, 'bas na parzystych nutach i na końcówkach, plus fanfara');
  assert.equal(n.stab, 18 + 1, 'akordy na nieparzystych nutach i końcówkach, plus fanfara');
  assert.equal(n.pad, 4 + 1, 'pad pod 4 długimi końcówkami, plus fanfara');
  assert.equal(n.kick, 22, 'stopa');
  assert.equal(n.snare, 14, 'werbel');
  assert.equal(n.hat, 32, 'hi-hat');
  assert.equal(n.crash, 3, 'talerz: start, ostatnia nuta, fanfara');
  assert.deepEqual(g.errors, []);
});

test('menu startowe: Kontynuuj wznawia od pierwszego niezaliczonego poziomu', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => Save.update(s => { s.introSeen = true; s.lv = { 'jungle-1': { done: true } }; }));
  await g.tap('Enter');
  assert.equal(await g.page.evaluate(() => Game.menu.step), 'players');
  await g.tap('ArrowDown');
  await g.tap('Enter');
  const st = await g.page.evaluate(() => ({ state: Game.state, id: Game.level.id, two: Game.twoPlayers }));
  assert.deepEqual(st, { state: 'play', id: 'jungle-2', two: true });
  assert.deepEqual(g.errors, []);
});

test('menu startowe: bez zapisu Kontynuuj jest wyszarzone, Nowa gra startuje od poziomu 1', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => Save.update(s => { s.introSeen = true; }));
  await g.tap('Enter');
  await g.tap('Enter');
  assert.equal(await g.page.evaluate(() => Game.level && Game.level.id), 'jungle-1');
  assert.deepEqual(g.errors, []);
});
