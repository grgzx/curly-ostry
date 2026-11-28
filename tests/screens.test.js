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
  assert.equal((await g.state()).state, 'cakemap', 'po intro jest mapa-tort');
  assert.equal(await g.page.evaluate(() => Save.read().introSeen), true);
  await g.page.evaluate(() => { Game.state = 'title'; });
  await g.tap('Digit1');
  assert.equal((await g.state()).state, 'intro', 'nowa gra (bez postępu) znów pokazuje intro');
  await g.tap('Escape');
  assert.equal((await g.state()).state, 'cakemap', 'po intro mapa-tort');
  await g.page.evaluate(() => { Save.update(s => { s.lv = { 'jungle-2': { done: true } }; }); Game.state = 'title'; });
  await g.tap('Digit1');
  assert.equal((await g.state()).state, 'cakemap', 'kontynuacja z postępem bez intra, od razu mapa');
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
  let s = await g.state();
  assert.equal(s.state, 'cakemap');
  await g.tap('Space');
  s = await g.state();
  assert.equal(s.state, 'play');
  assert.equal(s.players.length, 2);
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

test('menu startowe: Kontynuuj otwiera mapę z zaznaczonym pierwszym niezaliczonym poziomem', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => Save.update(s => { s.introSeen = true; s.lv = { 'jungle-1': { done: true } }; }));
  await g.tap('Enter');
  assert.equal(await g.page.evaluate(() => Game.menu.step), 'players');
  await g.tap('ArrowDown');
  await g.tap('Enter');
  const st = await g.page.evaluate(() => ({ state: Game.state, id: LEVELS[CakeMap.sel].id, two: Game.twoPlayers }));
  assert.deepEqual(st, { state: 'cakemap', id: 'jungle-2', two: true });
  await g.tap('Space');
  assert.equal(await g.page.evaluate(() => Game.level.id), 'jungle-2');
  assert.deepEqual(g.errors, []);
});

test('menu startowe: bez zapisu Kontynuuj jest wyszarzone, Nowa gra startuje od poziomu 1', async (t) => {
  const g = await launch({ skipIntro: false });
  t.after(() => g.close());
  await g.page.evaluate(() => Save.update(s => { s.introSeen = true; }));
  await g.tap('Enter');
  await g.tap('Enter');
  assert.equal(await g.page.evaluate(() => Game.state), 'intro', 'nowa gra pokazuje intro, nawet gdy zapis je pamięta');
  await g.tap('Escape');
  assert.equal(await g.page.evaluate(() => Game.state), 'cakemap');
  await g.tap('Space');
  assert.equal(await g.page.evaluate(() => Game.level && Game.level.id), await g.page.evaluate(() => LEVEL_ORDER[0]));
  assert.deepEqual(g.errors, []);
});

test('menu startowe: kontynuacja z postępem nie pokazuje intro', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => Save.update(s => { s.introSeen = true; s.lv = { 'jungle-2': { done: true } }; }));
  await g.tap('Enter');
  await g.tap('Enter');
  assert.equal(await g.page.evaluate(() => Game.state), 'cakemap');
  assert.deepEqual(g.errors, []);
});

test('fabuła: tort porywa King Kong, a Ostry jest po stronie graczy', async (t) => {
  const g = await launch({ skipIntro: false });
  t.after(() => g.close());
  const text = await g.page.evaluate(async () => {
    const src = await (await fetch('js/screens/intro.js')).text();
    return src;
  });
  assert.match(text, /King Kong/);
  assert.match(text, /pomogą Ostremu/);
  assert.doesNotMatch(text, /Tort będzie TYLKO JEGO/);
  const sprites = await g.page.evaluate(() => ({ kong: Intro.kongSprite().width + 'x' + Intro.kongSprite().height, hud: typeof Boss }));
  assert.equal(sprites.kong, '32x48');
  const boss = await g.page.evaluate(async () => (await (await fetch('js/actors/boss.js')).text()));
  assert.match(boss, /Nakarm Konga/);
  assert.doesNotMatch(boss, /Rozśmiesz Ostrego/);
  assert.deepEqual(g.errors, []);
});
