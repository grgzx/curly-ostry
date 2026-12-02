const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

test('PuzzleArt: wszystkie elementy rysują się bez błędów', async t => {
  const g = await launch();
  t.after(() => g.close());
  const r = await g.page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 384; c.height = 216;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#4a6b8a'; ctx.fillRect(0, 0, 384, 216);
    ctx.fillStyle = '#6a8b5a'; ctx.fillRect(0, 150, 384, 66);
    const errs = [];
    const run = f => { try { f(); } catch (e) { errs.push(String(e)); } };
    run(() => {
      PuzzleArt.crate(ctx, 10, 120, {});
      PuzzleArt.crate(ctx, 30, 120, { heavy: true });
      PuzzleArt.crate(ctx, 50, 120, { sliding: true });
      PuzzleArt.crate(ctx, 70, 120);
      ['a', 'b', 'c'].forEach((col, i) => {
        PuzzleArt.plate(ctx, 100 + i * 40, 134, false, col);
        PuzzleArt.plate(ctx, 120 + i * 40, 134, true, col);
        PuzzleArt.gate(ctx, 230 + i * 36, 70, 4, false, col, 0);
        PuzzleArt.gate(ctx, 248 + i * 36, 70, 4, true, col, 20);
      });
      PuzzleArt.banner(ctx, ['Skrzynia wróciła na miejsce', 'Spróbuj jeszcze raz!'], '#e0392b', 0.4);
      for (let a = 0; a <= 30; a += 6) PuzzleArt.smoke(ctx, 20 + a * 3, 190, a);
      PuzzleArt.progress(ctx, 200, 190, 20, 0.5, '#3b8ae8');
      PuzzleArt.progress(ctx, 230, 190, 20, 0, '#3b8ae8');
      PuzzleArt.progress(ctx, 260, 190, 20, 1);
    });
    // długi banner na osobnym canvasie: ramka ma zmieścić się w ekranie (kolumny 0 i 383 bez koloru ramki)
    const c2 = document.createElement('canvas');
    c2.width = 384; c2.height = 216;
    const x2 = c2.getContext('2d');
    run(() => PuzzleArt.banner(x2, ['A very very long message that would overflow the whole screen width easily and more', 'x'], '#ff00ff', 1));
    const d = x2.getImageData(0, 0, 384, 216).data;
    let minX = 384, maxX = -1;
    for (let y = 0; y < 216; y++) for (let x = 0; x < 384; x++) if (d[(y * 384 + x) * 4 + 3]) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); }
    // banner jednoliniowy bez paska też ma działać
    run(() => PuzzleArt.banner(x2, ['Sam tytuł'], '#3fa34d'));
    document.body.innerHTML = '';
    c.style.cssText = 'position:fixed;left:0;top:0;width:1152px;height:648px;image-rendering:pixelated;z-index:99';
    document.body.appendChild(c);
    return { errs, minX, maxX };
  });
  assert.ok(r.minX >= 0 && r.maxX <= 383 && r.maxX > 300, JSON.stringify(r));
  assert.deepEqual(r.errs, []);
  await g.shot('puzzle-art');
  assert.deepEqual(g.errors, []);
});
