const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

test('szyldy miasta: napis mieści się w ramce, font od 8 px, szyldy się nie nakładają', async t => {
  const g = await launch(); t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  const r = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'city-2'), false);
    const signs = Game.bg.signs;
    const bad = [];
    for (const s of signs) {
      const inside = s.ink.x0 >= s.x + 1 && s.ink.x1 <= s.x + s.w - 1 && s.ink.y0 >= s.y + 1 && s.ink.y1 <= s.y + s.h - 1;
      const onWall = s.x >= s.building.x && s.x + s.w <= s.building.x + s.building.w && s.y + s.h <= s.building.bottom;
      if (!inside || !onWall || s.size < 8) bad.push({ text: s.text, inside, onWall, size: s.size });
    }
    const par = [0.12, 0.28, 0.46];
    const clashes = new Set();
    for (let cam = 0; cam < 4800; cam += 3) {
      const rects = signs.map(s => {
        const off = -((Math.floor(cam * par[s.depth]) % 384 + 384) % 384);
        return { s, x: off + s.x, y: s.y, w: s.w, h: s.h };
      });
      for (const copy of [0, 384]) for (let i = 0; i < rects.length; i++) for (let j = 0; j < rects.length; j++) {
        if (i === j) continue;
        const a = rects[i], b = { ...rects[j], x: rects[j].x + copy };
        if (a.s.depth === b.s.depth && copy === 0 && i > j) continue;
        if (a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y) clashes.add(a.s.text + '/' + b.s.text + ':' + a.s.depth + b.s.depth);
      }
    }
    return { count: signs.length, bad, clashes: [...clashes], texts: signs.map(s => s.text) };
  });
  assert.ok(r.count >= 8, 'miasto ma szyldy: ' + r.count);
  assert.deepEqual(r.bad, []);
  assert.deepEqual(r.clashes, []);
  const boards = await g.page.evaluate(() => {
    const ctx = mkCanvas(8, 8).getContext('2d');
    ctx.font = 'bold 8px monospace';
    const wide = t => Math.ceil(ctx.measureText(t).width);
    return { booth: wide('STRZELNICA'), kasa: wide('KASA'), wata: wide('WATA') };
  });
  assert.ok(boards.booth + 2 <= 52, 'STRZELNICA w ramce budki: ' + boards.booth);
  assert.ok(boards.kasa + 2 <= 38 && boards.wata + 2 <= 38, 'KASA i WATA w ramkach kramów');
  await g.page.evaluate(() => { Camera.x = 40 * TS; Camera.y = 14 * TS; Game.draw(document.querySelector('canvas').getContext('2d')); });
  await g.shot('city-signs');
  assert.deepEqual(g.errors, []);
});
