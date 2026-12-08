const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Dotknięcia w układzie gry (384×216) zamieniamy na zdarzenia wskaźnika z pointerType 'touch'; każdy palec ma własny id.
const fire = (g, type, id, x, y) => g.page.evaluate(([type, id, x, y]) => {
  const c = Engine.canvas, r = c.getBoundingClientRect();
  c.dispatchEvent(new PointerEvent(type, {
    pointerId: id, pointerType: 'touch', isPrimary: id === 1, bubbles: true, cancelable: true,
    clientX: r.left + x * r.width / W, clientY: r.top + y * r.height / H,
  }));
}, [type, id, x, y]);
const down = (g, id, x, y) => fire(g, 'pointerdown', id, x, y);
const up = (g, id, x = 0, y = 0) => fire(g, 'pointerup', id, x, y);
const center = id => {
  const b = ({ left: [6, 182], right: [40, 182], jump: [352, 182], banana: [318, 182], swing: [352, 150], duck: [318, 150], taunt: [298, 194] })[id];
  return [b[0] + 8, b[1] + 8];
};
const tap = async (g, x, y, id = 1) => { await down(g, id, x, y); await g.step(1); await up(g, id, x, y); };
const startPlay = (g, two = false) => g.page.evaluate(two => { Game.start(0, two); }, two);

test('dotyk: bez dotknięcia przyciski się nie pokazują, mysz ich nie włącza', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await startPlay(g);
  await g.step(2);
  assert.equal(await g.page.evaluate(() => TouchUI.active), false);
  await g.page.mouse.click(400, 300);
  assert.equal(await g.page.evaluate(() => TouchUI.active), false, 'mysz nie włącza trybu dotyku');
  await g.shot('dotyk-00-bez-dotyku');
  await down(g, 1, 200, 100);
  assert.equal(await g.page.evaluate(() => TouchUI.active), true);
  await up(g, 1);
  await g.wait(100);
  await g.shot('dotyk-01-przyciski');
  assert.deepEqual(g.errors, []);
});

test('dotyk: każdy przycisk wciska i puszcza klawisz P1', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await startPlay(g);
  const map = { left: 'left', right: 'right', jump: 'jump', duck: 'down', banana: 'action', swing: 'special', taunt: 'taunt' };
  let id = 1;
  for (const [btn, act] of Object.entries(map)) {
    const [x, y] = center(btn);
    await down(g, id, x, y);
    assert.equal(await g.page.evaluate(a => Engine.held('p1', a), act), btn === 'taunt' ? false : true, btn + ' wciśnięty');
    if (btn === 'taunt') { assert.equal(await g.page.evaluate(() => Game.players[0].tauntT > 0), false); await g.step(1); assert.ok(await g.page.evaluate(() => Game.players[0].tauntT > 0), 'drwina'); }
    await up(g, id);
    assert.equal(await g.page.evaluate(a => Engine.held('p1', a), act), false, btn + ' puszczony');
    id++;
  }
  assert.deepEqual(g.errors, []);
});

test('dotyk: wielodotyk, kierunek i skok naraz', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await startPlay(g);
  await g.step(30);
  const x0 = (await g.state()).players[0].x;
  const [rx, ry] = center('right'), [jx, jy] = center('jump');
  await down(g, 1, rx, ry);
  await down(g, 2, jx, jy);
  assert.deepEqual(await g.page.evaluate(() => [Engine.held('p1', 'right'), Engine.held('p1', 'jump')]), [true, true]);
  await g.step(8);
  const s = await g.state();
  assert.ok(s.players[0].x > x0, 'idzie w prawo');
  assert.equal(s.players[0].onGround, false, 'skacze');
  await up(g, 2);
  assert.deepEqual(await g.page.evaluate(() => [Engine.held('p1', 'right'), Engine.held('p1', 'jump')]), [true, false], 'puszczenie skoku nie puszcza kierunku');
  await up(g, 1);
  assert.deepEqual(await g.page.evaluate(() => [Engine.held('p1', 'right'), Engine.held('p1', 'jump')]), [false, false]);
  assert.deepEqual(g.errors, []);
});

test('dotyk: przesunięcie palca z lewej strzałki na prawą zmienia kierunek', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await startPlay(g);
  const [lx, ly] = center('left'), [rx, ry] = center('right');
  await down(g, 1, lx, ly);
  assert.equal(await g.page.evaluate(() => Engine.held('p1', 'left')), true);
  await fire(g, 'pointermove', 1, rx, ry);
  assert.deepEqual(await g.page.evaluate(() => [Engine.held('p1', 'left'), Engine.held('p1', 'right')]), [false, true]);
  await up(g, 1);
  assert.deepEqual(await g.page.evaluate(() => [Engine.held('p1', 'left'), Engine.held('p1', 'right')]), [false, false]);
  assert.deepEqual(g.errors, []);
});

test('dotyk: pauza i wyjście z poziomu przyciskami', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await startPlay(g);
  await tap(g, 374, 35);
  await g.step(1);
  assert.equal((await g.state()).paused, true, 'przycisk pauzy');
  await g.wait(100);
  await g.shot('dotyk-02-pauza');
  await tap(g, 100, 180);
  await g.step(1);
  assert.equal((await g.state()).paused, false, 'Wróć');
  await tap(g, 374, 35);
  await g.step(1);
  await tap(g, 190, 180);
  await g.step(1);
  assert.equal((await g.state()).state, 'title', 'Menu z pauzy');
  assert.deepEqual(g.errors, []);
});

test('dotyk: tytuł → wybór liczby graczy → intro → mapa → poziom → kartka → mapa', async (t) => {
  const g = await launch({ skipIntro: false });
  t.after(() => g.close());
  await g.step(2);
  assert.equal((await g.state()).state, 'title');
  await tap(g, 192, 145);
  await g.step(2);
  assert.equal(await g.page.evaluate(() => Game.menu.step), 'players', 'dotknięcie „Nowa gra”');
  await g.wait(100);
  await g.shot('dotyk-03-wybor-graczy');
  await tap(g, 60, 100);
  await g.step(2);
  let s = await g.state();
  assert.equal(s.state, 'intro');
  assert.equal(await g.page.evaluate(() => Game.players.length), 0);
  await g.shot('dotyk-04-intro');
  await tap(g, 190, 100);
  await g.step(2);
  assert.equal((await g.state()).state, 'intro', 'dotknięcie dopisuje tekst lub idzie dalej');
  for (let i = 0; i < 8 && (await g.state()).state === 'intro'; i++) { await tap(g, 190, 100); await g.step(1); }
  assert.equal((await g.state()).state, 'cakemap', 'intro skończone dotykiem');
  await g.step(3);
  await tap(g, await g.page.evaluate(() => CakeMap.candleX(0)), 100);
  await g.step(2);
  assert.equal((await g.state()).state, 'play', 'drugi dotyk świeczki wchodzi w poziom');
  assert.equal(await g.page.evaluate(() => Game.players.length), 1, 'wybrano 1 gracza');
  await g.page.evaluate(() => { Game.recordTime(); Game.saveProgress(); Game.state = 'done'; Game.doneT = 0; });
  await g.step(2);
  await tap(g, 190, 100);
  await g.step(2);
  assert.equal((await g.state()).state, 'card', 'po ekranie wyniku kartka');
  await g.step(Card_LOCK);
  await tap(g, 190, 100);
  await g.step(2);
  assert.equal((await g.state()).state, 'shop', 'kartka zamknięta dotykiem, dalej sklep');
  const nb = await g.page.evaluate(() => Shop.NEXT_BTN);
  await tap(g, nb.x + 5, nb.y + 5);
  await g.step(2);
  assert.equal((await g.state()).state, 'cakemap', 'sklep zamknięty przyciskiem Dalej');
  assert.deepEqual(g.errors, []);
});
const Card_LOCK = 65;

test('dotyk: prawa połowa ekranu wyboru wybiera 2 graczy, w 2P przyciski dostaje tylko P1', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => { Save.update(s => { s.introSeen = true; s.lv = {}; }); });
  await g.step(2);
  await tap(g, 192, 145);
  await g.step(2);
  assert.equal(await g.page.evaluate(() => Game.menu.step), 'players');
  await tap(g, 300, 50);
  await g.step(2);
  assert.equal((await g.state()).state, 'cakemap');
  assert.equal(await g.page.evaluate(() => Game.twoPlayers), true);
  await tap(g, await g.page.evaluate(() => CakeMap.candleX(0)), 100);
  await tap(g, await g.page.evaluate(() => CakeMap.candleX(0)), 100);
  await g.step(2);
  assert.equal(await g.page.evaluate(() => Game.players.length), 2);
  const [rx, ry] = center('right');
  await down(g, 1, rx, ry);
  assert.deepEqual(await g.page.evaluate(() => [Engine.held('p1', 'right'), Engine.held('p2', 'right')]), [true, false]);
  await up(g, 1);
  assert.deepEqual(g.errors, []);
});

test('dotyk: dotknięcie poza przyciskami to Spacja na game over, a w podgrze „jeszcze raz” to banan', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await startPlay(g);
  await g.page.evaluate(() => { Game.state = 'gameover'; Game.overT = 0; });
  await g.step(2);
  await tap(g, 190, 100);
  await g.step(2);
  assert.equal((await g.state()).state, 'play', 'game over: dotyk = Spacja = jeszcze raz');
  await down(g, 1, 190, 100);
  assert.equal(await g.page.evaluate(() => Engine.keyHit('Space')), false, 'w trakcie gry dotyk w polu gry nic nie robi');
  await up(g, 1);
  await g.page.evaluate(() => { Game.state = 'range'; Range.start(Game); });
  await g.step(2);
  assert.equal(await g.page.evaluate(() => TouchUI.retrying(Game)), false);
  assert.deepEqual(g.errors, []);
});

test('dotyk: w podgrze przycisk wyjścia działa jak Esc', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await startPlay(g);
  await g.page.evaluate(() => { Game.miniEntry = null; Coder.start(Game); });
  await g.step(2);
  assert.equal((await g.state()).state, 'coder');
  await down(g, 9, 190, 5); await up(g, 9);
  await g.shot('dotyk-05-podgra');
  await tap(g, 374, 35);
  await g.step(2);
  assert.equal((await g.state()).state, 'coder', 'przycisk wyjścia nic nie robi przed 8 s');
  await g.page.evaluate(() => { Game.miniT = Game.SKIP_T; });
  await tap(g, 374, 35);
  await g.step(2);
  assert.equal((await g.state()).state, 'play', 'wyjście z podgry');
  assert.deepEqual(g.errors, []);
});

test('dotyk: prawdziwy ekran dotykowy (hasTouch) wciska przycisk', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const browser = g.context.browser();
  const ctx = await browser.newContext({ viewport: { width: 1152, height: 648 }, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(g.url);
  await page.waitForFunction(() => typeof Game !== 'undefined');
  await page.evaluate(() => { Save.update(s => { s.introSeen = true; }); Game.start(0, false); });
  assert.equal(await page.evaluate(() => TouchUI.active), false);
  const box = await page.evaluate(() => { const r = Engine.canvas.getBoundingClientRect(); return { l: r.left, t: r.top, k: r.width / W }; });
  const at = (x, y) => [box.l + x * box.k, box.t + y * box.k];
  const [rx, ry] = center('right');
  await page.touchscreen.tap(...at(rx, ry));
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => TouchUI.active), true, 'pierwszy dotyk włącza przyciski');
  await page.screenshot({ path: require('path').join(__dirname, 'out', 'dotyk-06-prawdziwy-dotyk.png') });
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('dotyk: reset postępu z tytułu przyciskami Tak/Nie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => { Save.update(s => { s.introSeen = true; s.lv = { 'jungle-1': { done: true } }; }); });
  await g.step(2);
  await down(g, 1, 100, 100); await up(g, 1);
  await tap(g, 192, 142);
  await g.step(2);
  assert.equal(await g.page.evaluate(() => Game.confirmReset), true, 'dotknięcie „Nowa gra” pyta o reset');
  await g.wait(100);
  await g.shot('dotyk-07-reset');
  await tap(g, 240, 156);
  await g.step(2);
  assert.equal(await g.page.evaluate(() => Game.confirmReset), false, 'Nie');
  assert.equal(await g.page.evaluate(() => Game.hasProgress()), true);
  await tap(g, 192, 142);
  await g.step(2);
  await tap(g, 140, 156);
  await g.step(2);
  assert.equal(await g.page.evaluate(() => Game.hasProgress()), false, 'Tak kasuje postęp');
  assert.deepEqual(g.errors, []);
});

test('dotyk: na ekranie „Spróbuj jeszcze raz” w podgrze dotknięcie startuje od nowa (banan)', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await startPlay(g);
  await g.page.evaluate(() => Range.start(Game));
  await g.step(Range_READY);
  await g.page.evaluate(() => { Game.state = 'range'; });
  const lost = await g.page.evaluate(() => { for (let i = 0; i < 3000 && !Range.end; i++) Engine.step(1); return Range.end; });
  assert.ok(lost < 0, 'podgra przegrana po upływie czasu');
  await g.step(RETRY_WAIT);
  assert.equal(await g.page.evaluate(() => TouchUI.retrying(Game)), true);
  await tap(g, 190, 100);
  await g.step(2);
  assert.equal(await g.page.evaluate(() => Range.end), 0, 'nowa próba');
  assert.deepEqual(g.errors, []);
});
const Range_READY = 200, RETRY_WAIT = 60;
