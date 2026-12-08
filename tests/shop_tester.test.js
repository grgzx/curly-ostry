const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

test('przymierzalnia: K na tytule otwiera sklep z odblokowanymi strojami, bez zapisu zakupów', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => { Save.update(s => { s.introSeen = true; }); Game.state = 'title'; });
  await g.tap('KeyK');
  assert.equal(await g.page.evaluate(() => Game.state), 'shop');
  assert.equal(await g.page.evaluate(() => Wallet.owned().length), 5);
  await g.tap('ArrowRight'); await g.tap('Space');
  assert.equal(await g.page.evaluate(() => Wallet.equipped('curly')), 'pirate');
  await g.tap('Tab'); await g.tap('ArrowRight'); await g.tap('ArrowRight'); await g.tap('Space');
  assert.equal(await g.page.evaluate(() => Wallet.equipped('prosty')), 'astro');
  const saved = await g.page.evaluate(() => ({ skins: Save.read().skins || null, coins: Save.read().coins || 0 }));
  assert.equal(saved.skins, null);
  assert.equal(saved.coins, 0);
  await g.tap('Escape');
  assert.equal(await g.page.evaluate(() => Game.state), 'title');
});

test('przymierzalnia: po wyłączeniu trybu niekupione stroje wracają do klasycznego', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => { Wallet.setUnlockAll(true); Wallet.equip('curly', 'santa'); Wallet.setUnlockAll(false); });
  assert.equal(await g.page.evaluate(() => Wallet.equipped('curly')), 'classic');
  assert.deepEqual(await g.page.evaluate(() => Wallet.owned()), ['classic']);
});
