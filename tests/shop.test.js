const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

const fire = (g, id, x, y) => g.page.evaluate(([id, x, y]) => {
  const c = Engine.canvas, r = c.getBoundingClientRect();
  const o = { pointerId: id, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + x * r.width / W, clientY: r.top + y * r.height / H };
  c.dispatchEvent(new PointerEvent('pointerdown', o));
  c.dispatchEvent(new PointerEvent('pointerup', o));
}, [id, x, y]);
const touch = async (g, x, y) => { await fire(g, 1, x, y); await g.step(1); };
const open = (g, two = false, coins = 0) => g.page.evaluate(([two, coins]) => {
  Save.update(s => { s.introSeen = true; s.coins = coins; });
  Game.start(0, two);
  Shop.open(Game, () => { window.__closed = (window.__closed || 0) + 1; });
}, [two, coins]);
const tapStep = async (g, code) => { await g.page.evaluate(c => Engine.virtualTap(c), code); await g.step(1); };
const save = g => g.page.evaluate(() => { const s = Save.read(); return { coins: s.coins, skins: s.skins, look: s.look }; });
const shopState = g => g.page.evaluate(() => ({ state: Game.state, cur: Shop.cur, who: Shop.who, msg: Shop.msg }));

test('sklep: zakup przy wystarczających środkach zdejmuje monety i zakłada strój', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await open(g, false, 130);
  assert.equal((await shopState(g)).state, 'shop');
  await tapStep(g, 'KeyD');
  await tapStep(g, 'Enter');
  const s = await save(g);
  assert.equal(s.coins, 30);
  assert.deepEqual(s.skins, ['classic', 'pirate']);
  assert.equal(s.look.curly, 'pirate');
  assert.equal(s.look.prosty, undefined, 'strój kupiony dla Curly\'ego jest tylko odblokowany dla Prostego');
  assert.equal(await g.page.evaluate(() => Wallet.has('pirate') && Wallet.equipped('prosty')), 'classic');
  assert.deepEqual(g.errors, []);
});

test('sklep: brak środków nie kupuje, pokazuje „Brakuje X monet”', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await open(g, false, 90);
  await tapStep(g, 'KeyD');
  await tapStep(g, 'Enter');
  assert.equal((await shopState(g)).msg, 'Brakuje 10 monet');
  const s = await save(g);
  assert.equal(s.coins, 90);
  assert.ok(!s.skins || s.skins.length === 0 || (s.skins.length === 1 && s.skins[0] === 'classic'));
  assert.deepEqual(g.errors, []);
});

test('sklep: odblokowany strój zakłada każda małpa osobno (Tab), wybór jest zapisany', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await open(g, false, 400);
  await tapStep(g, 'KeyD'); await tapStep(g, 'Space');
  await tapStep(g, 'KeyD'); await tapStep(g, 'Space');
  assert.equal((await save(g)).look.curly, 'cowboy');
  await tapStep(g, 'Tab');
  assert.equal((await shopState(g)).who, 1);
  await tapStep(g, 'KeyA');
  await tapStep(g, 'Space');
  const s = await save(g);
  assert.equal(s.look.prosty, 'pirate');
  assert.equal(s.look.curly, 'cowboy');
  assert.equal(s.coins, 150);
  const w = await g.page.evaluate(() => [Wallet.equipped('curly'), Wallet.equipped('prosty')]);
  assert.deepEqual(w, ['cowboy', 'pirate']);
  await g.page.evaluate(() => location.reload());
  await g.page.waitForFunction(() => typeof Game !== 'undefined');
  assert.deepEqual(await g.page.evaluate(() => [Wallet.equipped('curly'), Wallet.equipped('prosty'), Wallet.balance()]), ['cowboy', 'pirate', 150]);
});

test('sklep: w 2P gracze rysują się w różnych strojach', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await open(g, true, 500);
  await tapStep(g, 'KeyD'); await tapStep(g, 'Space');
  await tapStep(g, 'Tab'); await tapStep(g, 'KeyD'); await tapStep(g, 'Space');
  const r = await g.page.evaluate(() => {
    Shop.close();
    Game.start(0, true);
    const [a, b] = Game.players;
    return [a.sprites === Sprites.skin.pirate.curly, b.sprites === Sprites.skin.cowboy.prosty];
  });
  assert.deepEqual(r, [true, true]);
  assert.deepEqual(g.errors, []);
});

test('sklep: Esc zamyka bez zakupu i wywołuje nextFn raz', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await open(g, false, 500);
  await tapStep(g, 'Escape');
  assert.equal(await g.page.evaluate(() => window.__closed), 1);
  assert.equal((await save(g)).coins, 500);
  assert.equal(await g.page.evaluate(() => Shop.active), false);
  assert.deepEqual(g.errors, []);
});

test('sklep: dotyk wybiera strój, drugi dotyk kupuje, przyciski „Curly/Prosty” i „Dalej”', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await open(g, false, 300);
  const pos = await g.page.evaluate(() => ({ cell: Shop.CELL, x1: Shop.cellX(1) + 25, x2: Shop.cellX(2) + 25, who: Shop.WHO_BTN, next: Shop.NEXT_BTN }));
  const y = pos.cell.y + 40;
  await touch(g, pos.x1, y);
  assert.equal((await shopState(g)).cur, 1);
  assert.equal((await save(g)).coins, 300, 'pierwszy dotyk tylko wybiera');
  await touch(g, pos.x1, y);
  assert.equal((await save(g)).coins, 200);
  assert.equal((await save(g)).look.curly, 'pirate');
  await touch(g, pos.who.x + 5, pos.who.y + 5);
  assert.equal((await shopState(g)).who, 1);
  await touch(g, pos.x1, y);
  assert.equal((await save(g)).look.prosty, 'pirate');
  await touch(g, pos.next.x + 5, pos.next.y + 5);
  assert.equal(await g.page.evaluate(() => window.__closed), 1);
  assert.deepEqual(g.errors, []);
});

test('sklep: po poziomach 1-10 po kartce, nie po 11; z mapy-tortu klawisz K i przycisk', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const toDone = (i) => g.page.evaluate(i => {
    Save.update(s => { s.introSeen = true; });
    Game.start(i, false); Game.saveProgress(); Game.recordTime(); Game.state = 'done'; Game.doneT = 0;
  }, i);
  await toDone(0);
  await tapStep(g, 'Space');
  assert.equal((await g.page.evaluate(() => Game.state)), 'card');
  await g.step(70);
  await tapStep(g, 'Space');
  assert.equal(await g.page.evaluate(() => Game.state), 'shop');
  await tapStep(g, 'Escape');
  assert.deepEqual(await g.page.evaluate(() => [Game.state, CakeMap.sel]), ['cakemap', 1]);
  await tapStep(g, 'KeyK');
  assert.equal(await g.page.evaluate(() => Game.state), 'shop');
  await tapStep(g, 'Escape');
  assert.deepEqual(await g.page.evaluate(() => [Game.state, CakeMap.sel]), ['cakemap', 1], 'po K wraca na tę samą świeczkę');
  const b = await g.page.evaluate(() => CakeMap.SHOP_BTN);
  await touch(g, b.x + 5, b.y + 5);
  assert.equal(await g.page.evaluate(() => Game.state), 'shop');
  await tapStep(g, 'Escape');
  await toDone(10);
  await tapStep(g, 'Space');
  assert.notEqual(await g.page.evaluate(() => Game.state), 'shop');
  assert.notEqual(await g.page.evaluate(() => Game.state), 'card');
  assert.deepEqual(g.errors, []);
});
