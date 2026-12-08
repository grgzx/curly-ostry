const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

test('stroje: 5 strojów × 2 małpy × 5 klatek × L/R, rozmiar 20×24, rysują się bez wyjątku', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const r = await g.page.evaluate(() => {
    const out = { missing: [], badSize: [], drawErr: [], hashes: {} };
    const ids = Wallet.SKINS.map(s => s.id);
    const cv = document.createElement('canvas'); cv.width = 20; cv.height = 24;
    const cx = cv.getContext('2d');
    for (const id of ids) for (const kind of ['curly', 'prosty']) {
      const set = skinSet(id, kind);
      for (const f of ['stand', 'run1', 'run2', 'run3', 'jump']) for (const d of ['L', 'R']) {
        const img = set[f + d];
        if (!img) { out.missing.push([id, kind, f + d].join('/')); continue; }
        if (img.width !== 20 || img.height !== 24) out.badSize.push([id, kind, f + d].join('/'));
        try { cx.clearRect(0, 0, 20, 24); cx.drawImage(img, 0, 0); } catch (e) { out.drawErr.push(String(e)); }
        out.hashes[[id, kind, f + d].join('/')] = Array.from(img.getContext('2d').getImageData(0, 0, 20, 24).data).join(',');
      }
    }
    out.distinct = {};
    for (const kind of ['curly', 'prosty']) for (const f of ['standR', 'run1R', 'jumpR', 'standL']) {
      out.distinct[kind + f] = new Set(ids.map(id => out.hashes[[id, kind, f].join('/')])).size;
    }
    delete out.hashes;
    return out;
  });
  assert.deepEqual(r.missing, []);
  assert.deepEqual(r.badSize, []);
  assert.deepEqual(r.drawErr, []);
  for (const k in r.distinct) assert.equal(r.distinct[k], 5, k + ': każdy strój wygląda inaczej');
  assert.deepEqual(g.errors, []);
});

test('stroje: klasyczny to oryginalny zestaw, a Player rysuje założony strój obu małp', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const r = await g.page.evaluate(() => {
    const same = skinSprites('curly') === Sprites.curly && skinSprites('prosty') === Sprites.prosty;
    Save.update(s => { s.coins = 1000; });
    Wallet.buy('pirate'); Wallet.buy('santa');
    Wallet.equip('curly', 'pirate'); Wallet.equip('prosty', 'santa');
    refreshSkins();
    Game.start(0, true);
    const [a, b] = Game.players;
    return {
      same, a: a.sprites === Sprites.skin.pirate.curly, b: b.sprites === Sprites.skin.santa.prosty,
      hit: [a.w, a.h, b.w, b.h],
    };
  });
  assert.equal(r.same, true);
  assert.equal(r.a, true);
  assert.equal(r.b, true);
  assert.deepEqual(r.hit, [10, 20, 10, 20]);
  await g.step(30);
  assert.deepEqual(g.errors, []);
});
