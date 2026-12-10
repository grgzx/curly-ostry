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
// Sterowanie leży w pikselach okna (poza układem gry 384×216), więc dla niego liczymy współrzędne okna.
const fireWin = (g, type, id, cx, cy) => g.page.evaluate(([type, id, cx, cy]) => {
  Engine.canvas.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, bubbles: true, cancelable: true, clientX: cx, clientY: cy }));
}, [type, id, cx, cy]);
const ctl = (g, id) => g.page.evaluate(id => {
  const L = TouchUI.layout(Game), st = L.stick;
  if (id === 'left') return [st.x - st.r * 0.5, st.y];
  if (id === 'right') return [st.x + st.r * 0.5, st.y];
  if (id === 'duck') return [st.x, st.y + st.r * 0.7];
  const b = L.controls.find(c => c.id === id);
  return [b.x + b.w / 2, b.y + b.h / 2];
}, id);
const downC = async (g, pid, id) => { const [x, y] = await ctl(g, id); await fireWin(g, 'pointerdown', pid, x, y); };
const moveC = async (g, pid, id) => { const [x, y] = await ctl(g, id); await fireWin(g, 'pointermove', pid, x, y); };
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
    await downC(g, id, btn);
    assert.equal(await g.page.evaluate(a => Engine.held('p1', a), act), btn === 'taunt' ? false : true, btn + ' wciśnięty');
    if (btn === 'taunt') { await g.step(1); assert.ok(await g.page.evaluate(() => Game.players[0].tauntT > 0), 'drwina'); }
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
  await downC(g, 1, 'right');
  await downC(g, 2, 'jump');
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
  await downC(g, 1, 'left');
  assert.equal(await g.page.evaluate(() => Engine.held('p1', 'left')), true);
  await moveC(g, 1, 'right');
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
  await tap(g, 240, 180);
  await g.step(1);
  assert.equal((await g.state()).state, 'title', 'Menu z pauzy');
  assert.deepEqual(g.errors, []);
});

test('dotyk: tytuł → wybór liczby graczy → intro → mapa → poziom → kartka → mapa', async (t) => {
  const g = await launch({ skipIntro: false });
  t.after(() => g.close());
  await g.step(2);
  assert.equal((await g.state()).state, 'title');
  await tap(g, 100, 60);
  assert.equal(await g.page.evaluate(() => Game.menu.step), 'main', 'pierwszy dotyk tylko pokazuje przyciski');
  await tap(g, 192, 144);
  await g.step(2);
  assert.equal(await g.page.evaluate(() => Game.menu.step), 'players', 'dotknięcie „Nowa gra”');
  await g.wait(100);
  await g.shot('dotyk-03-wybor-graczy');
  await tap(g, 192, 144);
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

test('dotyk: przycisk „Dwóch graczy” wybiera 2 graczy, w 2P przyciski dostaje tylko P1', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => { Save.update(s => { s.introSeen = true; s.lv = {}; }); });
  await g.step(2);
  await tap(g, 100, 60);
  await tap(g, 192, 144);
  await g.step(2);
  assert.equal(await g.page.evaluate(() => Game.menu.step), 'players');
  await tap(g, 192, 168);
  await g.step(2);
  assert.equal((await g.state()).state, 'cakemap');
  assert.equal(await g.page.evaluate(() => Game.twoPlayers), true);
  await tap(g, await g.page.evaluate(() => CakeMap.candleX(0)), 100);
  await tap(g, await g.page.evaluate(() => CakeMap.candleX(0)), 100);
  await g.step(2);
  assert.equal(await g.page.evaluate(() => Game.players.length), 2);
  await downC(g, 1, 'right');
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
  const [rx, ry] = await page.evaluate(() => { const st = TouchUI.layout(Game).stick; return [st.x + st.r * 0.5, st.y]; });
  await page.touchscreen.tap(rx, ry);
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
  await tap(g, 192, 168);
  await g.step(2);
  assert.equal(await g.page.evaluate(() => Game.confirmReset), true, 'dotknięcie „Nowa gra” pyta o reset');
  await g.wait(100);
  await g.shot('dotyk-07-reset');
  await tap(g, 240, 156);
  await g.step(2);
  assert.equal(await g.page.evaluate(() => Game.confirmReset), false, 'Nie');
  assert.equal(await g.page.evaluate(() => Game.hasProgress()), true);
  await tap(g, 192, 168);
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

test('dotyk: joystick w dół kuca, przeciągnięcie przez środek zmienia kierunek, a sterowanie mieści się w oknie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await startPlay(g);
  await g.page.evaluate(() => {});
  const [ux, uy] = await g.page.evaluate(() => { const s = TouchUI.layout(Game).stick; return [s.x, s.y - s.r * 0.7]; });
  await fireWin(g, 'pointerdown', 3, ux, uy);
  assert.equal(await g.page.evaluate(() => Engine.held('p1', 'jump')), true, 'joystick w górę skacze');
  await up(g, 3);
  assert.equal(await g.page.evaluate(() => Engine.held('p1', 'jump')), false);
  await downC(g, 1, 'duck');
  assert.equal(await g.page.evaluate(() => Engine.held('p1', 'down')), true);
  await moveC(g, 1, 'right');
  assert.deepEqual(await g.page.evaluate(() => [Engine.held('p1', 'down'), Engine.held('p1', 'right')]), [false, true]);
  await up(g, 1);
  assert.deepEqual(await g.page.evaluate(() => [Engine.held('p1', 'down'), Engine.held('p1', 'right')]), [false, false]);
  const fits = await g.page.evaluate(() => {
    const L = TouchUI.layout(Game), vw = innerWidth, vh = innerHeight;
    const inW = b => b.x >= 0 && b.y >= 0 && b.x + b.w <= vw && b.y + b.h <= vh;
    return L.controls.every(inW) && L.stick.x - L.stick.r >= 0 && L.stick.y + L.stick.r <= vh;
  });
  assert.equal(fits, true);
  assert.deepEqual(g.errors, []);
});

test('dotyk: puszczenie joysticka nie przerywa skoku trzymanego przyciskiem', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await startPlay(g);
  const [ux, uy] = await g.page.evaluate(() => { const s = TouchUI.layout(Game).stick; return [s.x, s.y - s.r * 0.7]; });
  await fireWin(g, 'pointerdown', 3, ux, uy);
  await downC(g, 4, 'jump');
  await up(g, 3);
  assert.equal(await g.page.evaluate(() => Engine.held('p1', 'jump')), true, 'skok trzymany przyciskiem');
  await up(g, 4);
  assert.equal(await g.page.evaluate(() => Engine.held('p1', 'jump')), false);
  await fireWin(g, 'pointerdown', 4, ...(await ctl(g, 'jump')));
  await fireWin(g, 'pointerdown', 3, ux, uy);
  await up(g, 4);
  assert.equal(await g.page.evaluate(() => Engine.held('p1', 'jump')), true, 'skok trzymany joystickiem');
  await up(g, 3);
  assert.equal(await g.page.evaluate(() => Engine.held('p1', 'jump')), false);
  assert.deepEqual(g.errors, []);
});

test('dotyk: tytuł ma widoczne, nienakładające się przyciski, a przycisk trybu przełącza tryb trudny', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => { Save.reset(); Save.update(s => { s.introSeen = true; s.lv = { 'jungle-1': { done: true } }; }); });
  await g.step(2);
  await tap(g, 100, 60);
  for (const step of ['main', 'players']) {
    const r = await g.page.evaluate(step => {
      Game.menu.step = step;
      const list = TouchUI.buttons(Game).filter(b => !b.win);
      const hidden = list.filter(b => b.hidden).map(b => b.id);
      const overlaps = [];
      for (const a of list) for (const b of list) {
        if (a.id < b.id && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) overlaps.push(a.id + '/' + b.id);
      }
      return { hidden, overlaps, ids: list.map(b => b.id) };
    }, step);
    assert.deepEqual(r.hidden, [], step + ': wszystkie przyciski widoczne');
    assert.deepEqual(r.overlaps, [], step + ': przyciski się nie nakładają');
  }
  await g.page.evaluate(() => { Game.menu.step = 'main'; });
  const hard = () => g.page.evaluate(() => !!Save.read().hard);
  assert.equal(await hard(), false);
  const mode = await g.page.evaluate(() => TouchUI.buttons(Game).find(b => b.id === 'mode'));
  await tap(g, mode.x + 5, mode.y + 5);
  assert.equal(await hard(), true, 'dotknięcie trybu włącza trudny');
  assert.equal(await g.page.evaluate(() => Game.menu.step), 'main', 'wybór trybu nie zaczyna gry');
  await tap(g, mode.x + 5, mode.y + 5);
  assert.equal(await hard(), false);
  await g.page.evaluate(() => { Game.menu.step = 'players'; });
  const two = await g.page.evaluate(() => TouchUI.buttons(Game).find(b => b.id === 'two'));
  await tap(g, two.x + two.w - 3, two.y + 2);
  assert.equal(await g.page.evaluate(() => Game.twoPlayers), true, 'róg przycisku „Dwóch graczy” nie wpada w inny przycisk');
  assert.deepEqual(g.errors, []);
});

test('dotyk: pociągnięcie palcem w dół na tytule odświeża grę, w grze i na przyciskach nie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => { Game.state = 'title'; });
  const swipe = (x, y0, y1, id) => g.page.evaluate(([x, y0, y1, id]) => {
    const ev = (type, y) => Engine.canvas.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y }));
    ev('pointerdown', y0); ev('pointermove', (y0 + y1) / 2); ev('pointermove', y1); ev('pointerup', y1);
  }, [x, y0, y1, id]);
  await g.page.evaluate(() => { window.__fired = 0; const o = Track.event.bind(Track); Track.event = (n, p) => { if (n === 'game_refresh') window.__fired++; o(n, p); }; });
  const count = () => g.page.evaluate(() => window.__fired);
  await g.page.evaluate(() => { Game.confirmReset = true; });
  await swipe(60, 20, 200, 5);
  assert.equal(await count(), 0, 'okno kasowania: bez odświeżania');
  await g.page.evaluate(() => { Game.confirmReset = false; });
  await swipe(60, 20, 40, 6);
  assert.equal(await count(), 0, 'krótki ruch nie odświeża');
  await startPlay(g);
  await swipe(60, 20, 200, 7);
  assert.equal(await count(), 0, 'w grze bez odświeżania');
});

test('dotyk: pociągnięcie w dół na tytule wywołuje odświeżenie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => { Game.state = 'title'; window.__fired = 0; Track.event = n => { if (n === 'game_refresh') window.__fired++; }; });
  await g.page.evaluate(() => {
    const ev = (type, y) => Engine.canvas.dispatchEvent(new PointerEvent(type, { pointerId: 9, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: 60, clientY: y }));
    ev('pointerdown', 20); ev('pointermove', 80); ev('pointermove', 180);
  });
  assert.equal(await g.page.evaluate(() => window.__fired), 1, 'odświeżenie po pociągnięciu w dół');
});

test('dotyk: przycisk „Odśwież grę” jest tylko na tytule i przeładowuje stronę, zachowując zapis', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => { Save.update(s => { s.introSeen = true; s.lv = { 'jungle-1': { done: true } }; }); });
  await g.step(2);
  await tap(g, 100, 60);
  const btn = await g.page.evaluate(() => TouchUI.buttons(Game).find(b => b.id === 'refresh'));
  assert.ok(btn && !btn.hidden, 'przycisk widoczny na tytule');
  await g.page.evaluate(() => { Game.menu.step = 'players'; });
  assert.ok(await g.page.evaluate(() => TouchUI.buttons(Game).some(b => b.id === 'refresh')), 'także przy wyborze graczy');
  await g.page.evaluate(() => { Game.menu.step = 'main'; Game.confirmReset = true; });
  assert.equal(await g.page.evaluate(() => TouchUI.buttons(Game).some(b => b.id === 'refresh')), false, 'nie w oknie kasowania postępu');
  await g.page.evaluate(() => { Game.confirmReset = false; });
  await startPlay(g);
  assert.equal(await g.page.evaluate(() => TouchUI.buttons(Game).some(b => b.id === 'refresh')), false, 'nie w trakcie gry');
  await g.page.evaluate(() => { Game.state = 'title'; window.__marker = 1; });
  const loaded = g.page.waitForEvent('load', { timeout: 10000 });
  await down(g, 1, btn.x + 5, btn.y + 5).catch(() => {});
  await loaded;
  await g.page.waitForFunction(() => typeof Game !== 'undefined');
  assert.equal(await g.page.evaluate(() => window.__marker), undefined, 'strona została przeładowana');
  assert.equal(await g.page.evaluate(() => TouchUI.active), true, 'tryb dotyku przetrwał przeładowanie (przycisk nie znika)');
  assert.equal(await g.page.evaluate(() => Save.read().lv && !!Save.read().lv['jungle-1'].done), true, 'zapis przetrwał');
});

test('dotyk: przycisk dźwięku jest w grze pod pauzą i przełącza wyciszenie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await startPlay(g);
  const btn = await g.page.evaluate(() => TouchUI.buttons(Game).find(b => b.id === 'sound'));
  assert.ok(btn, 'przycisk dźwięku w trakcie gry');
  const geo = await g.page.evaluate(() => {
    const c = TouchUI.layout(Game).controls, by = id => c.find(b => b.id === id);
    const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    return { overlap: c.filter(b => b.id !== 'sound').some(b => hit(by('sound'), b)), belowPause: by('sound').y > by('pause').y };
  });
  assert.equal(geo.overlap, false, 'nie zasłania innych przycisków');
  assert.equal(geo.belowPause, true, 'pod pauzą');
  const before = await g.page.evaluate(() => Audio_.isMuted());
  await downC(g, 1, 'sound');
  await g.step(2);
  assert.equal(await g.page.evaluate(() => Audio_.isMuted()), !before, 'dotknięcie przełącza dźwięk');
  assert.equal(await g.page.evaluate(() => TouchUI.buttons(Game).find(b => b.id === 'sound').icon), before ? 'sound' : 'mute');
  const before2 = await g.page.evaluate(() => TouchUI.layout(Game).controls.find(b => b.id === 'sound'));
  await g.page.evaluate(() => { Game.paused = true; });
  const inPause = await g.page.evaluate(() => ({ round: TouchUI.layout(Game).controls.find(b => b.id === 'sound'), flat: TouchUI.buttons(Game).filter(b => b.id === 'sound').length }));
  assert.deepEqual([inPause.round.x, inPause.round.y, inPause.round.w], [before2.x, before2.y, before2.w], 'w pauzie przycisk dźwięku jest w tym samym miejscu');
  assert.equal(inPause.flat, 1, 'w pauzie nie ma drugiego, prostokątnego przycisku dźwięku');
  const m0 = await g.page.evaluate(() => Audio_.isMuted());
  await downC(g, 2, 'sound'); await g.step(2);
  assert.equal(await g.page.evaluate(() => Audio_.isMuted()), !m0, 'w pauzie przycisk też przełącza dźwięk');
  assert.deepEqual(g.errors, []);
});

test('dotyk: na tytule telefonu nie ma opisów klawiszy, na komputerze są', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  const texts = async (page) => {
    await page.evaluate(() => {
      window.__txt = []; const d = window.drawText;
      window.drawText = (c, s, ...r) => { window.__txt.push(String(s)); return d(c, s, ...r); };
      Game.state = 'title'; Game.menu.step = 'main';
    });
    await page.waitForTimeout(250);
    return page.evaluate(() => window.__txt.join('|'));
  };
  const pc = await texts(g.page);
  assert.match(pc, /A D W S/, 'komputer: sterowanie P1');
  assert.match(pc, /Enter - zatwierdź/, 'komputer: podpowiedź menu');
  const ctx = await g.context.browser().newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.goto(g.url);
  await page.waitForFunction(() => typeof Game !== 'undefined');
  assert.equal(await page.evaluate(() => TouchUI.coarse), true, 'telefon: pointer coarse');
  const phone = await texts(page);
  assert.doesNotMatch(phone, /A D W S|strzałki|Enter - zatwierdź|Esc - wstecz|\(H\)/, 'telefon: bez opisów klawiszy przed pierwszym dotknięciem');
  await page.touchscreen.tap(200, 100);
  const after = await texts(page);
  assert.doesNotMatch(after, /A D W S|strzałki|Enter - zatwierdź|Esc - wstecz|\(H\)/, 'telefon: bez opisów klawiszy po dotknięciu');
  await ctx.close();
});
