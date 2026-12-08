const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

const seed = (g, lv) => g.page.evaluate(lv => Save.update(s => { s.introSeen = true; s.lv = lv; }), lv);
const toMap = async (g, two) => {
  await g.page.evaluate(() => { Game.state = 'title'; });
  await g.tap(two ? 'Digit2' : 'Digit1');
  assert.equal((await g.state()).state, 'cakemap');
};
const sel = g => g.page.evaluate(() => LEVELS[CakeMap.sel].id);

test('mapa-tort: po tytule pokazuje się mapa, wybór strzałkami i A/D tylko wśród odblokowanych', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await seed(g, { 'jungle-2': { done: true, best: 61230, gifts: 4 }, 'jungle-3': { done: true, best: 90000, gifts: 2 } });
  await toMap(g, false);
  assert.equal(await sel(g), 'jungle-1', 'zaznaczony pierwszy nieukończony');
  const un = await g.page.evaluate(() => LEVELS.map((l, i) => CakeMap.unlocked(i)));
  assert.deepEqual(un, [true, true, true, false, false, false, false, false, false, false, false]);
  await g.tap('ArrowRight');
  assert.equal(await sel(g), 'jungle-1', 'dalej niż odblokowane się nie da');
  await g.tap('ArrowLeft');
  assert.equal(await sel(g), 'jungle-3');
  await g.tap('KeyA');
  assert.equal(await sel(g), 'jungle-2');
  await g.tap('KeyA');
  assert.equal(await sel(g), 'jungle-2', 'lewa krawędź');
  await g.tap('KeyD');
  assert.equal(await sel(g), 'jungle-3');
  await g.shot('mapa-01-wybor');
  await g.tap('KeyC');
  const s = await g.state();
  assert.equal(s.state, 'play');
  assert.equal(await g.page.evaluate(() => Game.level.id), 'jungle-3', 'ukończony poziom można zagrać ponownie');
  assert.deepEqual(g.errors, []);
});

test('mapa-tort: Enter, Spacja, C i kropka wchodzą w poziom, 2P zachowuje liczbę graczy', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await seed(g, {});
  for (const key of ['Enter', 'Space', 'KeyC', 'Period']) {
    await toMap(g, true);
    await g.tap(key);
    const r = await g.page.evaluate(() => ({ state: Game.state, id: Game.level.id, n: Game.players.length }));
    assert.deepEqual(r, { state: 'play', id: 'jungle-2', n: 2 }, key);
  }
  assert.deepEqual(g.errors, []);
});

test('mapa-tort: poziom 11 odblokowuje się dopiero po ukończeniu 1-10', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const ids = await g.page.evaluate(() => LEVELS.map(l => l.id));
  const nine = Object.fromEntries(ids.slice(0, 9).map(id => [id, { done: true }]));
  await seed(g, nine);
  await toMap(g, false);
  assert.equal(await g.page.evaluate(() => CakeMap.unlocked(10)), false);
  assert.equal(await g.page.evaluate(() => CakeMap.unlocked(9)), true);
  await g.page.evaluate(() => { CakeMap.sel = 10; });
  await g.tap('KeyD');
  assert.equal(await g.page.evaluate(() => CakeMap.sel), 10);
  const ten = Object.fromEntries(ids.slice(0, 10).map(id => [id, { done: true }]));
  await seed(g, ten);
  await toMap(g, false);
  assert.equal(await g.page.evaluate(() => CakeMap.unlocked(10)), true);
  assert.equal(await sel(g), 'boss');
  await g.shot('mapa-02-boss-odblokowany');
  await g.tap('Space');
  assert.equal(await g.page.evaluate(() => !!Game.level.boss), true);
  assert.deepEqual(g.errors, []);
});

test('mapa-tort: rekord i prezenty z zapisu są widoczne, ukończenie poziomu zapala świeczkę', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await seed(g, { 'jungle-2': { done: true, best: 61230, gifts: 4 }, 'beach-1': { mini: { x: { won: true, best: 1 } } } });
  await toMap(g, false);
  await g.page.evaluate(() => {
    window.__t = [];
    const o = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (s, ...a) { __t.push(String(s)); return o.call(this, s, ...a); };
  });
  await g.page.evaluate(() => { CakeMap.sel = 0; });
  await g.wait(200);
  const txt = await g.page.evaluate(() => __t.join('|'));
  assert.match(txt, /Rekord: 1:01\.23/);
  assert.match(txt, /Prezenty: 4/);
  assert.match(txt, /Ukończony/);
  await g.shot('mapa-03-rekord');
  await g.page.evaluate(() => { window.__t = []; Game.start(2, false); Game.saveProgress(); Game.recordTime(); Game.state = 'done'; Game.doneT = 0; });
  assert.equal(await g.page.evaluate(() => CakeMap.done(2)), true);
  assert.deepEqual(g.errors, []);
});

test('mapa-tort: reset z potwierdzeniem (R, przycisk) kasuje zapis, Esc/N anuluje', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await seed(g, { 'jungle-2': { done: true, best: 5000 } });
  await g.page.evaluate(() => Save.update(s => { s.maxHp = 4; }));
  await toMap(g, false);
  await g.tap('KeyR');
  assert.equal(await g.page.evaluate(() => CakeMap.confirm), true);
  await g.shot('mapa-04-reset-pytanie');
  await g.tap('Escape');
  assert.equal(await g.page.evaluate(() => CakeMap.confirm), false);
  assert.equal(await g.page.evaluate(() => Game.state), 'cakemap', 'Esc zamyka tylko pytanie');
  assert.equal(await g.page.evaluate(() => !!Save.read().lv), true);
  await g.tap('KeyR'); await g.tap('KeyN');
  assert.equal(await g.page.evaluate(() => CakeMap.confirm), false);
  assert.equal(await g.page.evaluate(() => !!Save.read().lv), true);
  await g.tap('KeyR'); await g.tap('Enter');
  const r = await g.page.evaluate(() => ({ lv: Save.read().lv, hp: Save.read().maxHp, game: Game.maxHp, i: CakeMap.sel, c: CakeMap.confirm, st: Game.state }));
  assert.equal(r.lv, undefined);
  assert.equal(r.hp, undefined);
  assert.equal(r.game, 3);
  assert.equal(r.i, 0);
  assert.equal(r.c, false);
  assert.equal(r.st, 'cakemap');
  assert.deepEqual(g.errors, []);
});

test('mapa-tort: dotyk wybiera świeczkę, ponowny dotyk wchodzi; przycisk „zacznij od nowa” pyta', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await seed(g, { 'jungle-2': { done: true }, 'jungle-3': { done: true } });
  await toMap(g, false);
  const pos = await g.page.evaluate(() => {
    const r = Engine.canvas.getBoundingClientRect();
    const at = (x, y) => ({ x: r.left + x * r.width / W, y: r.top + y * r.height / H });
    return { c0: at(CakeMap.candleX(0), 100), c2: at(CakeMap.candleX(2), 100), c5: at(CakeMap.candleX(5), 100), reset: at(CakeMap.RESET_BTN.x + 10, CakeMap.RESET_BTN.y + 5) };
  });
  await g.page.mouse.click(pos.c0.x, pos.c0.y);
  await g.step(1);
  assert.equal(await sel(g), 'jungle-2', 'pierwszy dotyk tylko wybiera');
  assert.equal(await g.page.evaluate(() => Game.state), 'cakemap');
  await g.page.mouse.click(pos.c5.x, pos.c5.y);
  await g.step(1);
  assert.equal(await sel(g), 'jungle-2', 'zablokowana świeczka nie jest wybierana');
  await g.page.mouse.click(pos.reset.x, pos.reset.y);
  await g.step(1);
  assert.equal(await g.page.evaluate(() => CakeMap.confirm), true);
  await g.tap('Escape');
  await g.page.mouse.click(pos.c2.x, pos.c2.y);
  await g.step(1);
  assert.equal(await sel(g), 'jungle-1');
  await g.page.mouse.click(pos.c2.x, pos.c2.y);
  await g.step(1);
  assert.equal(await g.page.evaluate(() => ({ s: Game.state, id: Game.level.id })).then(r => r.s + ':' + r.id), 'play:jungle-1');
  assert.deepEqual(g.errors, []);
});

test('mapa-tort: Esc wraca na tytuł, a wyjście z podgry (Esc) nie otwiera mapy', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await seed(g, {});
  await toMap(g, false);
  await g.tap('Escape');
  assert.equal(await g.page.evaluate(() => Game.state), 'title');
  await toMap(g, false);
  await g.tap('Space');
  await g.page.evaluate(() => { Game.state = 'range'; Game.exitMini(); });
  assert.equal(await g.page.evaluate(() => Game.state), 'play');
  assert.deepEqual(g.errors, []);
});

test('przepływ: poziom → kartka → mapa → kolejny poziom (1P i 2P)', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await seed(g, {});
  for (const two of [false, true]) {
    await g.page.evaluate(() => Save.update(s => { s.lv = {}; }));
    await toMap(g, two);
    await g.tap('Space');
    assert.equal(await g.page.evaluate(() => Game.levelIndex), 0);
    await g.page.evaluate(() => { Game.saveProgress(); Game.recordTime(); Game.state = 'done'; Game.doneT = 0; });
    await g.step(2);
    await g.tap('Space');
    assert.equal(await g.page.evaluate(() => Game.state), 'card');
    assert.equal(await g.page.evaluate(() => Card.index), 0);
    await g.tap('Space');
    assert.equal(await g.page.evaluate(() => Game.state), 'card', 'przez pierwszą sekundę kartka się nie zamyka');
    await g.shot('karta-' + (two ? '2p' : '1p'));
    await g.step(Card_LOCK);
    await g.tap('KeyX');
    assert.equal(await g.page.evaluate(() => Game.state), 'shop', 'po kartce sklep');
    await g.tap('Escape');
    assert.equal(await g.page.evaluate(() => Game.state), 'cakemap');
    assert.equal(await sel(g), 'jungle-3', 'zaznaczony następny poziom');
    await g.tap('Space');
    const r = await g.page.evaluate(() => ({ s: Game.state, i: Game.levelIndex, n: Game.players.length }));
    assert.deepEqual(r, { s: 'play', i: 1, n: two ? 2 : 1 });
  }
  assert.deepEqual(g.errors, []);
});
const Card_LOCK = 60;

test('kartka: Esc pomija od razu, dotknięcie zamyka po sekundzie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await seed(g, {});
  await g.page.evaluate(() => { Game.start(0, false); Card.show(Game, 3, () => { Game.state = 'title'; }); });
  await g.tap('Escape');
  assert.equal(await g.page.evaluate(() => Game.state), 'title', 'Esc pomija kartkę, nie wychodzi z gry');
  await g.page.evaluate(() => { Card.show(Game, 3, () => { Game.state = 'title'; }); });
  await g.step(Card_LOCK);
  const r = await g.page.evaluate(() => Engine.canvas.getBoundingClientRect().toJSON());
  await g.page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
  await g.step(1);
  assert.equal(await g.page.evaluate(() => Game.state), 'title');
  assert.deepEqual(g.errors, []);
});

test('kartki: 11 unikalnych zdań po polsku, każda linia mieści się w szerokości, bez imion i bez Ostrego-złoczyńcy', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const r = await g.page.evaluate(() => {
    const c = document.createElement('canvas').getContext('2d');
    c.font = 'bold 8px monospace';
    return {
      n: Card.DATA.length, levels: LEVELS.length,
      rows: Card.DATA.map(d => ({ lines: d.lines, sprite: d.sprite, w: d.lines.map(l => c.measureText(l).width), ok: !!(d.sprite === 'kong' || Sprites[d.sprite]) })),
    };
  });
  assert.equal(r.n, r.levels);
  assert.equal(r.n, 11);
  assert.equal(new Set(r.rows.map(x => x.lines.join(' '))).size, 11, 'zdania są unikalne');
  for (const x of r.rows) {
    assert.equal(x.lines.length, 2);
    assert.ok(x.ok, 'sprite ' + x.sprite);
    for (const l of x.lines) assert.ok(l.length <= 36, l + ' (' + l.length + ')');
    assert.ok(x.lines.join(' ').length <= 70);
    for (const w of x.w) assert.ok(w <= 256 - 8, 'szerokość ' + w + ' mieści się w dymku 256 px');
    assert.doesNotMatch(x.lines.join(' '), /Ostry (jest|był) (zły|zła)/i);
  }
  assert.deepEqual(g.errors, []);
});
