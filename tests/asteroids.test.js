const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');

test('asteroids: czysta logika (zawijanie, rozbijanie, celowanie) bez przeglądarki', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'screens', 'asteroids.js'), 'utf8');
  const sandbox = { Engine: { rand: () => 0.5 }, Audio_: { play() {} }, W: 384, H: 216 };
  const A = vm.runInNewContext(src + '\n;Asteroids', sandbox, { filename: 'asteroids.js' });

  const o = { x: -8, y: 100, r: 5 };
  A.wrapPos(o, 384, 216);
  assert.equal(o.x, 390, 'zawinięcie z lewej na prawą');
  const p2 = { x: 392, y: 100, r: 5 };
  A.wrapPos(p2, 384, 216);
  assert.equal(p2.x, -6, 'zawinięcie z prawej na lewą');
  const p = { x: 50, y: -8, r: 5 };
  A.wrapPos(p, 384, 216);
  assert.equal(p.y, 222, 'zawinięcie w pionie');
  const q = { x: 100, y: 100, r: 5 };
  A.wrapPos(q, 384, 216);
  assert.deepEqual([q.x, q.y], [100, 100], 'środek ekranu bez zmian');

  const big = { kind: 'big', x: 100, y: 100, r: 14, dir: 0.3 };
  const kids = A.splitRock(big);
  assert.equal(kids.length, 2, 'duży kokos pęka na dwa średnie');
  assert.ok(kids.every(k => k.kind === 'mid' && k.r === 9));
  assert.ok(kids.every(k => Math.abs(k.x - 100) <= 8 && Math.abs(k.y - 100) <= 8), 'dzieci rodzą się obok rodzica');
  assert.ok(kids.every(k => { const v = Math.hypot(k.vx, k.vy); return v >= 0.45 && v <= 1.0; }), 'prędkość średnich w zakresie');
  const grand = A.splitRock(kids[0]);
  assert.equal(grand.length, 2, 'średni kokos pęka na dwa małe');
  assert.ok(grand.every(k => k.kind === 'small' && k.r === 5));
  assert.equal(A.splitRock(grand[0]).length, 0, 'mały kokos znika bez śladu');

  assert.ok(Math.abs(A.aimAt({ x: 0, y: 0 }, { x: 100, y: 0, vx: 0, vy: 0 }, 4)) < 1e-9, 'celny strzał w nieruchomy cel');
  assert.ok(A.aimAt({ x: 0, y: 0 }, { x: 100, y: 0, vx: 0, vy: 40 }, 4) > 1, 'strzał z wyprzedzeniem w ruchomy cel');
});

test('automat arkadowy: wejście ↓ / S, 2P na wspólny wynik, Esc bez nagrody', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit2');
  await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), true);
    Game.enemies.forEach(e => e.dead = true);
    const a = Game.level.things.find(q => q.type === 'arcade');
    const p = Game.players[0];
    p.x = a.x + 10; p.y = a.y + 12; p.vx = 0; p.vy = 0;
    Camera.x = a.x - W / 2 + 40; Camera.y = 8 * 16;
  });
  await g.shot('asteroids-cabinet');
  await g.tap('KeyS');
  await g.wait(100);
  const st = await g.page.evaluate(() => ({
    state: Game.state,
    ships: Asteroids.ships.map(s => ({ kind: s.kind, lives: s.lives })),
  }));
  assert.equal(st.state, 'asteroids', '↓ / S przy automacie wchodzi do podgry');
  assert.deepEqual(st.ships, [{ kind: 'curly', lives: 3 }, { kind: 'prosty', lives: 3 }], 'w 2P dwa statki po 3 życia');
  await g.shot('asteroids-ready');
  await g.step(150);
  await g.shot('asteroids-play');

  const ctrl = await g.page.evaluate(() => {
    const r = {};
    r.a1a = Asteroids.ships[0].a; r.a2a = Asteroids.ships[1].a;
    Engine.virtualPress('KeyD'); Engine.step(10); Engine.virtualRelease('KeyD');
    r.a1b = Asteroids.ships[0].a; r.a2b = Asteroids.ships[1].a;
    Engine.virtualPress('ArrowLeft'); Engine.step(10); Engine.virtualRelease('ArrowLeft');
    r.a2c = Asteroids.ships[1].a;
    Engine.virtualPress('KeyW'); Engine.step(30); Engine.virtualRelease('KeyW');
    r.v1 = Math.hypot(Asteroids.ships[0].vx, Asteroids.ships[0].vy);
    Engine.virtualPress('KeyC'); Engine.step(1); Engine.virtualRelease('KeyC');
    Engine.virtualPress('Period'); Engine.step(1); Engine.virtualRelease('Period');
    r.shots = Asteroids.shots.map(b => b.owner);
    const before = Asteroids.score;
    Asteroids.smashRock(Asteroids.rocks.find(q => !q.dead));
    r.score = [before, Asteroids.score];
    return r;
  });
  assert.ok(ctrl.a1b > ctrl.a1a, 'A obraca statek P1 w prawo');
  assert.equal(ctrl.a2b, ctrl.a2a, 'klawisze P1 nie ruszają P2');
  assert.ok(ctrl.a2c < ctrl.a2b, 'strzałka w lewo obraca statek P2');
  assert.ok(ctrl.v1 > 0.5, 'W daje ciąg');
  assert.deepEqual(ctrl.shots, ['p1', 'p2'], 'C i kropka strzelają bananami obu graczy');
  assert.deepEqual(ctrl.score, [0, 20], 'wspólny wynik rośnie o 20 za duży kokos');

  await g.tap('Escape');
  await g.wait(100);
  const after = await g.page.evaluate(() => ({
    state: Game.state,
    mini: ((Save.read().lv || {})['jungle-2'] || {}).mini,
    gifts: Game.miniGifts('jungle-2'),
    hp: Game.players.map(p => p.hp),
  }));
  assert.equal(after.state, 'play', 'Esc wraca do poziomu');
  assert.equal(after.mini, undefined, 'Esc nie zapisuje wyniku');
  assert.equal(after.gifts, 0, 'bez nagrody i bez kary');
  assert.deepEqual(after.hp, [3, 3], 'kawałki tortu nietknięte');
  assert.deepEqual(g.errors, []);
});

test('asteroids: wygrana zapisuje nagrodę tylko za pierwszą wygraną', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  const one = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), false);
    Engine.seed(1);
    Asteroids.start(Game);
    Game.state = 'asteroids';
    Asteroids.ships.forEach(s => { s.invuln = 1e9; });
    const alive = () => Asteroids.rocks.find(q => !q.dead);
    while (Asteroids.score < 1500) Asteroids.smashRock(alive());
    for (let i = 0; i < 120 + 3600 + 5; i++) Asteroids.update(Game);
    return { save: Save.read().lv['jungle-2'].mini.asteroids, first: Asteroids.firstPrize, end: Asteroids.end };
  });
  await g.shot('asteroids-win');
  assert.deepEqual(one.save, { won: true, best: 1500 }, 'wynik i wygrana w zapisie');
  assert.equal(one.first, true, 'pierwsza wygrana daje prezenty');
  assert.ok(one.end > 0, 'runda wygrana kończy się planszą');

  const two = await g.page.evaluate(() => {
    Engine.seed(2);
    Asteroids.start(Game);
    Asteroids.ships.forEach(s => { s.invuln = 1e9; });
    const alive = () => Asteroids.rocks.find(q => !q.dead);
    while (Asteroids.score < 1500) Asteroids.smashRock(alive());
    for (let i = 0; i < 120 + 3600 + 5; i++) Asteroids.update(Game);
    return { save: Save.read().lv['jungle-2'].mini.asteroids, first: Asteroids.firstPrize, gifts: Game.miniGifts('jungle-2') };
  });
  assert.deepEqual(two.save, { won: true, best: 1500 }, 'rekord zostaje, wygrana się nie dubluje');
  assert.equal(two.first, false, 'druga wygrana nie daje prezentów');
  assert.equal(two.gifts, 3, 'nagroda liczona raz');
  assert.deepEqual(g.errors, []);
});

test('asteroids: koniec czasu bez progu nie daje nagrody', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  const r = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), false);
    Engine.seed(4);
    Asteroids.start(Game);
    Game.state = 'asteroids';
    Asteroids.ships.forEach(s => { s.invuln = 1e9; });
    for (let i = 0; i < 120 + 3600 + 5; i++) Asteroids.update(Game);
    return {
      end: Asteroids.end, why: Asteroids.endWhy, score: Asteroids.score,
      save: Save.read().lv['jungle-2'].mini.asteroids, gifts: Game.miniGifts('jungle-2'),
    };
  });
  await g.shot('asteroids-over');
  assert.ok(r.end < 0, 'przegrana czeka na Spację');
  assert.equal(r.why, 'time');
  assert.equal(r.score, 0, 'bez strzałów nie ma punktów');
  assert.deepEqual(r.save, { won: false, best: 0 }, 'rekord zapisany, wygranej brak');
  assert.equal(r.gifts, 0);
  assert.deepEqual(g.errors, []);
});

test('asteroids: utrata trzech żyć kończy grę, Spacja zaczyna od nowa, podpowiedź po dwóch stratach', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  const r = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), false);
    Engine.seed(5);
    Asteroids.start(Game);
    const s = Asteroids.ships[0];
    for (let i = 0; i < 2; i++) { s.dead = false; s.invuln = 0; Asteroids.hitShip(s); }
    const hint = Asteroids.hintT;
    s.dead = false; s.invuln = 0; Asteroids.hitShip(s);
    const gone = s.gone;
    for (let i = 0; i < 200 && !Asteroids.end; i++) Asteroids.update(Game);
    return { hint, gone, end: Asteroids.end, why: Asteroids.endWhy, save: Save.read().lv['jungle-2'].mini.asteroids };
  });
  assert.ok(r.hint > 0, 'po dwóch stratach z rzędu jest podpowiedź');
  assert.equal(r.gone, true, 'trzecia strata kończy statek');
  assert.ok(r.end < 0, 'koniec gry');
  assert.equal(r.why, 'lives');
  assert.deepEqual(r.save, { won: false, best: 0 }, 'bez wygranej i prezentów');
  const again = await g.page.evaluate(() => {
    Engine.virtualPress('Space'); Asteroids.update(Game); Engine.virtualRelease('Space');
    return { t: Asteroids.t, ready: Asteroids.ready, end: Asteroids.end };
  });
  assert.equal(again.t, 0, 'Spacja resetuje rundę');
  assert.ok(again.ready > 0);
  assert.equal(again.end, 0);
  assert.deepEqual(g.errors, []);
});

test('asteroids: spodek z ufo leci raz na rundę i jest punktowany', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit2');
  const r = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), true);
    Engine.seed(7); Asteroids.start(Game); const at1 = Asteroids.ufoAt;
    Engine.seed(7); Asteroids.start(Game); const at2 = Asteroids.ufoAt;
    Asteroids.ships.forEach(s => { s.invuln = 1e9; });
    let frames = 0;
    for (; frames < 4000 && !Asteroids.ufo; frames++) Asteroids.update(Game);
    const seen = !!Asteroids.ufo;
    const before = Asteroids.score;
    Asteroids.smashUfo();
    for (let i = 0; i < 200; i++) Asteroids.update(Game);
    return { at1, at2, seen, frames, gain: Asteroids.score - before, done: Asteroids.ufoDone, again: !!Asteroids.ufo };
  });
  assert.equal(r.at1, r.at2, 'moment spodka jest deterministyczny dla ziarna');
  assert.ok(r.seen, 'spodek pojawia się w rundzie');
  assert.ok(r.frames < 4000, 'nie trzeba czekać końca rundy');
  assert.equal(r.gain, 200, 'spodek wart 200 punktów');
  assert.equal(r.done, true);
  assert.equal(r.again, false, 'drugi spodek w tej samej rundzie nie leci');
  assert.deepEqual(g.errors, []);
});

test('poziom jungle-2 z automatem: struktura i osiąkalność', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.page.evaluate(() => { Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), false); });
  const info = await g.page.evaluate(ANALYZE);
  assert.deepEqual(info.errors, [], 'struktura poziomu bez zarzutów');
  assert.equal(info.counts.arcade, 1, 'jeden automat arkadowy');
  assert.equal(info.counts.slot1 + info.counts.slot2, 2, 'automaty jednorękie bandyty zostają');
  // Graf osiągalności kitu dla jungle-2 nie łączy startu z resztą poziomu (liany nad przepaścią),
  // więc sprawdzamy lokalnie: szafka stoi na tym samym gruncie co bandyci i niczego nie zasłania.
  const near = await g.page.evaluate(() => {
    const L = Game.level;
    const a = L.things.find(q => q.type === 'arcade');
    const slots = L.things.filter(q => q.type === 'slot1' || q.type === 'slot2');
    const solid = (x, y) => 'G#B=L'.includes(L.get(x, y));
    const from = Math.floor((a.x - 6) / 16), to = Math.floor((a.x + 30) / 16);
    let grounded = true;
    for (let x = from; x <= to; x++) if (!solid(x, 14) || solid(x, 13) || solid(x, 12)) grounded = false;
    let walk = true;
    const s0 = Math.round(slots[0].x / 16), aa = Math.round(a.x / 16);
    for (let x = Math.min(aa, s0); x <= Math.max(aa, s0); x++) if (!solid(x, 14) || solid(x, 13)) walk = false;
    const noOverlap = slots.every(s => {
      const b1 = THINGS.arcade.box(a), b2 = THINGS[s.type].box(s);
      return b1.x + b1.w <= b2.x || b2.x + b2.w <= b1.x || b1.y + b1.h <= b2.y || b2.y + b2.h <= b1.y;
    });
    return { grounded, walk, noOverlap };
  });
  assert.ok(near.grounded, 'szafka stoi na gruncie, nad nią wolna przestrzeń');
  assert.ok(near.walk, 'między automatem a bandytami prowadzi ciągły chodnik');
  assert.ok(near.noOverlap, 'szafka nie nachodzi na automaty do gry');
  assert.deepEqual(g.errors, []);
});
