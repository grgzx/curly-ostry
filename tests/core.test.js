const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

test('gra w przeglądarce', async (t) => {
  const g = await launch();
  t.after(() => g.close());

  await t.test('ładuje się bez błędów, pokazuje ekran tytułowy', async () => {
    assert.deepEqual(g.errors, []);
    assert.equal((await g.state()).state, 'title');
    const size = await g.page.evaluate(() => { const c = document.getElementById('game'); return [c.width, c.height]; });
    assert.deepEqual(size, [384, 216]);
    await g.shot('01-tytul');
  });

  await t.test('start jednego gracza', async () => {
    await g.tap('Digit1'); await g.tap('Space');
    await g.wait(200);
    const s = await g.state();
    assert.equal(s.state, 'play');
    assert.equal(s.players.length, 1);
    assert.equal(s.maxHp, 3);
    await g.shot('02-poziom1');
  });

  await t.test('bieg w prawo przesuwa gracza', async () => {
    const x0 = (await g.state()).players[0].x;
    await g.hold('KeyD');
    await g.wait(700);
    await g.release('KeyD');
    assert.ok((await g.state()).players[0].x > x0 + 20, 'gracz powinien się przesunąć');
  });

  await t.test('skok odrywa od ziemi', async () => {
    await g.wait(400);
    const y0 = (await g.state()).players[0].y;
    await g.hold('KeyW');
    await g.wait(220);
    const y1 = (await g.state()).players[0].y;
    await g.release('KeyW');
    assert.ok(y1 < y0 - 3, 'y powinno maleć w skoku: ' + y0 + ' -> ' + y1);
  });

  await t.test('bumerang leci i wraca', async () => {
    await g.wait(600);
    await g.tap('KeyC');
    await g.wait(100);
    assert.equal(await g.page.evaluate(() => Game.boomerangs.length), 1);
    await g.step(120);
    assert.equal(await g.page.evaluate(() => Game.boomerangs.length), 0, 'bumerang powinien wrócić');
  });

  await t.test('pauza zatrzymuje grę', async () => {
    await g.tap('Escape');
    assert.equal((await g.state()).paused, true);
    const x0 = (await g.state()).players[0].x;
    await g.hold('KeyD');
    await g.wait(300);
    await g.release('KeyD');
    assert.equal((await g.state()).players[0].x, x0);
    await g.tap('Escape');
    assert.equal((await g.state()).paused, false);
  });

  await t.test('brak błędów po całej sesji', async () => {
    assert.deepEqual(g.errors, []);
  });
});

test('zapis i reset postępu', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => Save.update(s => { s.maxHp = 4; s.lv = { 'jungle-1': { done: true, gifts: 2, bananas: 5 } }; }));
  await g.page.reload();
  await g.page.waitForFunction(() => typeof Game !== 'undefined');
  assert.equal(await g.page.evaluate(() => Save.read().maxHp), 4, 'zapis przeżywa przeładowanie');
  await g.tap('Digit1'); await g.tap('Space');
  assert.equal((await g.state()).maxHp, 4, 'gra czyta zapisane zdrowie');
  await g.page.evaluate(() => { Game.state = 'title'; });
  await g.tap('ArrowDown');
  await g.tap('Enter');
  assert.equal(await g.page.evaluate(() => Game.confirmReset), true);
  await g.shot('03-reset-pytanie');
  await g.tap('KeyT');
  assert.deepEqual(await g.page.evaluate(() => Save.read()), {});
  assert.equal((await g.state()).maxHp, 3);
  assert.deepEqual(g.errors, []);
});

test('muzyka gra w trakcie rozgrywki, nie na tytule i nie na pauzie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const on = () => g.page.evaluate(() => Audio_.musicOn);
  assert.equal(await on(), false, 'cicho na ekranie tytułowym');
  await g.tap('Digit1'); await g.tap('Space');
  await g.wait(600);
  assert.equal(await on(), true, 'gra po starcie');
  const s0 = await g.page.evaluate(() => Audio_.musicStep);
  await g.wait(800);
  assert.notEqual(await g.page.evaluate(() => Audio_.musicStep), s0, 'sekwencer idzie do przodu');
  await g.tap('Escape');
  await g.wait(100);
  assert.equal(await on(), false, 'cicho na pauzie');
  await g.tap('Escape');
  await g.wait(100);
  assert.equal(await on(), true, 'wraca po pauzie');
  assert.deepEqual(g.errors, []);
});

test('pętla gry przeżywa wyjątek w update i draw, a licznik błędów rośnie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  const r = await g.page.evaluate(async () => {
    const wait = ms => new Promise(res => setTimeout(res, ms));
    const update = Game.update, draw = Game.draw;
    const e0 = Engine.stats.errors;
    Game.update = () => { throw new Error('test-update'); };
    await wait(200);
    const afterUpdate = Engine.stats.errors - e0;
    Game.update = update;
    const t0 = Game.time;
    Game.draw = () => { throw new Error('test-draw'); };
    await wait(300);
    const timeRan = Game.time - t0;
    Game.draw = draw;
    const e1 = Engine.stats.errors;
    await wait(200);
    return { afterUpdate, timeRan, stable: Engine.stats.errors === e1, last: Engine.stats.lastError && Engine.stats.lastError.message };
  });
  assert.ok(r.afterUpdate > 3, 'błędy update są liczone, pętla trwa: ' + r.afterUpdate);
  assert.ok(r.timeRan > 5, 'logika idzie dalej mimo błędu w draw');
  assert.equal(r.stable, true, 'po naprawie błędy przestają się liczyć');
  assert.ok(g.errors.length >= 1 && g.errors.length <= 4, 'błąd trafia do konsoli co najwyżej raz na sekundę: ' + g.errors.length);
  assert.ok(g.errors.every(e => /Błąd w pętli gry/.test(e)));
});

test('utrata widoczności karty i fokusu pauzuje grę i zwalnia klawisze', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const held = () => g.page.evaluate(() => Engine.held('p1', 'right'));
  await g.page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal((await g.state()).paused, false, 'na ekranie tytułowym nie ma pauzy');
  await g.tap('Digit1'); await g.tap('Space');
  await g.hold('KeyD');
  assert.equal(await held(), true);
  await g.page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal((await g.state()).paused, true, 'ukrycie karty pauzuje');
  assert.equal(await held(), false, 'klawisz nie jest przyklejony');
  await g.page.evaluate(() => { delete document.hidden; });
  await g.release('KeyD');
  await g.tap('Escape');
  assert.equal((await g.state()).paused, false);
  await g.hold('KeyD');
  await g.page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal((await g.state()).paused, true, 'utrata fokusu pauzuje');
  assert.equal(await held(), false);
  await g.release('KeyD');
  assert.deepEqual(g.errors, []);
});

test('skala: całkowita, gdy mieści się z zapasem, inaczej ułamkowa na całe okno', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const size = async () => (await g.page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))), await g.wait(100), g.page.evaluate(() => ({ w: parseFloat(Engine.canvas.style.width), h: parseFloat(Engine.canvas.style.height), s: Engine.scale })));
  let r = await size();
  assert.deepEqual([r.w, r.h, r.s], [1152, 648, 3], 'okno 3x: skala całkowita');
  await g.page.setViewportSize({ width: 1000, height: 600 });
  r = await size();
  assert.ok(r.s > 2.5 && r.s < 2.7, 'skala ułamkowa zamiast 2x: ' + r.s);
  assert.ok(Math.abs(r.w - 384 * r.s) < 1 && Math.abs(r.h - 216 * r.s) < 1, 'proporcje 16:9 zachowane');
  assert.ok(r.w <= 1000 && r.h <= 600 && (r.w > 990 || r.h > 590), 'wypełnia okno');
  await g.page.setViewportSize({ width: 800, height: 380 });
  r = await size();
  assert.ok(Math.abs(r.h - 380) < 1 && r.w < 800, 'telefon w poziomie: dopasowanie do wysokości');
  assert.equal(await g.page.evaluate(() => getComputedStyle(Engine.canvas).imageRendering), 'pixelated');
  await g.page.setViewportSize({ width: 800, height: 450 });
  r = await size();
  assert.equal(r.s, 2, '800x450: 2x mieści się z zapasem > 85%');
  assert.deepEqual(g.errors, []);
});

test('wirtualne przyciski: virtualPress porusza gracza i działa jak klawisz', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await g.wait(200);
  const x0 = (await g.state()).players[0].x;
  await g.page.evaluate(() => Engine.virtualPress('KeyD'));
  assert.equal(await g.page.evaluate(() => Engine.held('p1', 'right')), true);
  await g.wait(400);
  await g.page.evaluate(() => Engine.virtualRelease('KeyD'));
  assert.equal(await g.page.evaluate(() => Engine.held('p1', 'right')), false);
  assert.ok((await g.state()).players[0].x > x0 + 10, 'gracz idzie w prawo');
  await g.page.evaluate(() => Engine.virtualPress('KeyC'));
  await g.wait(100);
  assert.equal(await g.page.evaluate(() => Game.boomerangs.length), 1, 'virtualPress daje hit (bumerang)');
  await g.page.evaluate(() => Engine.virtualRelease('KeyC'));
  assert.deepEqual(g.errors, []);
});

test('Engine.anyKeyHit: świeże naciśnięcie dowolnego klawisza w klatce, także wirtualne', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const r = await g.page.evaluate(() => {
    const out = {};
    Engine.step(2);
    const f = Engine.anyKeyHit;
    out.none = f();
    Engine.virtualPress('KeyX');
    out.pressed = f();
    out.except = f(['KeyX']);
    Engine.step(1);
    out.nextFrame = f();
    Engine.virtualPress('KeyX');
    out.held = f();
    Engine.virtualRelease('KeyX');
    Engine.virtualPress('ShiftLeft');
    out.shift = f();
    Engine.step(1);
    return out;
  });
  assert.deepEqual(r, { none: false, pressed: true, except: false, nextFrame: false, held: false, shift: true });
  assert.deepEqual(g.errors, []);
});

test('Engine: licznik klatek, step i generator z ziarnem', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const f0 = await g.page.evaluate(() => { const f = Engine.frame; Engine.step(10); return Engine.frame - f; });
  assert.ok(f0 >= 10, 'step(10) dodaje co najmniej 10 klatek: ' + f0);
  const r = await g.page.evaluate(() => {
    Engine.seed(42); const a = [Engine.rand(), Engine.rand(), Engine.rand()];
    Engine.seed(42); const b = [Engine.rand(), Engine.rand(), Engine.rand()];
    Engine.seed(43); const c = Engine.rand();
    let min = 1, max = 0;
    for (let i = 0; i < 1000; i++) { const x = Engine.rand(); min = Math.min(min, x); max = Math.max(max, x); }
    return { same: JSON.stringify(a) === JSON.stringify(b), diff: c !== a[0], min, max };
  });
  assert.equal(r.same, true, 'to samo ziarno daje ten sam ciąg');
  assert.equal(r.diff, true);
  assert.ok(r.min >= 0 && r.max < 1);
  await g.tap('Digit1'); await g.tap('Space');
  const d = await g.page.evaluate(() => {
    const run = () => { Engine.seed(7); Game.fx = []; Game.spawnFx('conf', 0, 0); return JSON.stringify(Game.fx.map(f => [f.vx, f.vy])); };
    return run() === run();
  });
  assert.equal(d, true, 'efekty są deterministyczne po Engine.seed');
  assert.deepEqual(g.errors, []);
});
