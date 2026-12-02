const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');

// Podgra „Angielskie słówka” w Mieście: Dachy (city-1).
// Wszystko deterministycznie: Engine.seed przed Game.start, wejścia przez
// Engine.virtualPress, wrogowie czyszczeni, żeby nikt nie przeszkadzał w skokach.
async function start(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(2026);
    Game.start(LEVELS.findIndex(l => l.id === 'city-1'), two);
    Game.enemies = [];
    window.neonTest = {
      signs: () => Game.level.things.filter(t => t.type === 'neonword'),
      letters: () => Game.level.things.filter(t => t.type === 'letter'),
      word: w => Game.level.neon.words[w],
      place(p, x, groundTop) {
        p.ducking = false; p.h = 20;
        p.x = x; p.y = groundTop - p.h; p.vx = 0; p.vy = 0; p.onGround = true;
      },
      lookAt(x, y) {
        Camera.x = Math.max(0, Math.min(Game.level.w * TS - W, x - W / 2));
        Camera.y = Math.max(0, Math.min(Game.level.h * TS - H, y - H / 2));
      },
      // krok fizyki dopiero po przestawieniu kamery: w 2P tether trzyma obu graczy
      // w kadrze, więc przenosimy ich razem (drugi parkuje obok, na tym samym dachu)
      standUnder(t, pi = 0) {
        const other = Game.players[1 - pi];
        if (other && !other.dead) this.place(other, t.x + 8, t.y + 3 * TS);
        this.place(Game.players[pi], t.x, t.y + 3 * TS);
        this.lookAt(t.x, t.y);
        Engine.step(1);
      },
      enter(si = 0, pi = 0) {
        const s = this.signs()[si];
        const other = Game.players[1 - pi];
        if (other && !other.dead) this.place(other, s.x + 8, s.y + 5 * TS);
        this.place(Game.players[pi], s.x - 4, s.y + 5 * TS);
        this.lookAt(s.x, s.y);
        const key = pi ? 'ArrowDown' : 'KeyS';
        Engine.virtualPress(key); Engine.step(1); Engine.virtualRelease(key);
      },
      jumpFor(t, pi = 0) {
        this.standUnder(t, pi);
        const key = pi ? 'ArrowUp' : 'KeyW';
        Engine.virtualPress(key); Engine.step(26); Engine.virtualRelease(key); Engine.step(14);
      },
      spell(w, pi = 0) {
        for (let k = 0; k < this.word(w).len; k++) {
          this.jumpFor(this.letters().find(t => t.w === w && t.i === k), pi);
        }
      },
      wrongLetter(w) {
        const word = this.word(w);
        return this.letters().find(t => t.w === w && t.i < word.len && word.en[t.i] !== word.en[word.progress]);
      },
      burn(w, pi = 0) {
        for (let e = 0; e < 3; e++) this.jumpFor(this.wrongLetter(w), pi);
      },
      press(key) { Engine.virtualPress(key); Engine.step(1); Engine.virtualRelease(key); },
    };
  }, two);
  return g;
}

test('neon: trzy szyldy, wejście bez zmiany widoku, deterministyczne słowa', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const T = window.neonTest, n = Game.level.neon;
    const words = n.words.map(w => w.en);
    T.enter(0);
    return {
      words,
      signs: T.signs().length,
      letters: T.letters().length,
      active: n.active, done: n.done, state: Game.state, paused: Game.paused,
      fresh: n.words.map(w => ({ progress: w.progress, errors: w.errors, revealed: w.revealed, done: w.done })),
      idle: T.letters().every(t => t.state === 'idle'),
      fromPool: n.words.every(w => WORDS_EN.some(q => q[0] === w.pl && q[1] === w.en && q[2] === w.phon && q[3] === w.icon)),
      distinct: new Set(words).size,
      lens: n.words.every(w => w.len >= 3 && w.len <= 5),
      pool: WORDS_EN.every(q => q[1].length >= 3 && q[1].length <= 5),
    };
  });
  assert.equal(r.signs, 3);
  assert.equal(r.letters, 18);
  assert.equal(r.words.length, 3);
  assert.ok(r.fromPool, 'słowa pochodzą z WORDS_EN');
  assert.equal(r.distinct, 3, 'bez powtórek w jednym podejściu');
  assert.ok(r.lens, 'długości 3-5 liter');
  assert.ok(r.pool, 'cała pula to słowa 3-5 liter');
  assert.equal(r.active, true);
  assert.equal(r.done, false);
  assert.equal(r.state, 'play', 'podgra bez zmiany stanu gry');
  assert.equal(r.paused, false);
  assert.deepEqual(r.fresh, [0, 1, 2].map(() => ({ progress: 0, errors: 0, revealed: false, done: false })));
  assert.ok(r.idle);
  await g.shot('neon-signs');
  // ten sam seed na świeżej stronie daje te same słowa
  const g2 = await launch();
  t.after(() => g2.close());
  const again = await g2.page.evaluate(() => {
    Engine.seed(2026);
    Game.start(LEVELS.findIndex(l => l.id === 'city-1'), false);
    return Game.level.neon.words.map(w => w.en);
  });
  assert.deepEqual(again, r.words);
  // struktura poziomu z nowymi rzeczami dalej bez zastrzeżeń
  const info = await g.page.evaluate(ANALYZE);
  assert.deepEqual(info.errors, []);
  assert.equal(info.counts.neonword, 3);
  assert.equal(info.counts.letter, 18);
  assert.deepEqual(g.errors, []);
  assert.deepEqual(g2.errors, []);
});

test('neon: składanie po kolei, serce za słowo, wygrana (2 z 3) i nagroda tylko raz', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const T = window.neonTest, n = Game.level.neon;
    T.enter(0);
    const p = Game.players[0];
    p.hp = 1;
    T.spell(0);
    const heart = p.hp;
    const word0 = { done: n.words[0].done, slots: n.words[0].slots.join(''), en: n.words[0].en };
    T.spell(1);
    const midOpen = n.active && !n.done;
    T.burn(2);
    const win = { done: n.done, active: n.active, score: n.result.score, won: n.result.won, first: n.first, panel: n.panel };
    const saved = ((Save.read().lv || {})['city-1'] || {}).mini;
    const gifts = Game.miniGifts('city-1');
    Engine.step(Neon.WON_T + 5);
    const closed = { panel: n.panel, state: Game.state };
    T.enter(0);
    const restart = { done: n.done, active: n.active, progress: n.words.map(w => w.progress), idle: T.letters().every(t => t.state === 'idle') };
    T.spell(0); T.spell(1); T.spell(2);
    const again = { score: n.result.score, won: n.result.won, first: n.first, saved: ((Save.read().lv || {})['city-1'] || {}).mini, gifts: Game.miniGifts('city-1') };
    return { heart, word0, midOpen, win, saved, gifts, closed, restart, again };
  });
  assert.equal(r.heart, 2, 'serce (kawałek tortu) za złożone słowo');
  assert.equal(r.word0.done, true);
  assert.equal(r.word0.slots, r.word0.en, 'litery ułożyły się w słowo');
  assert.equal(r.midOpen, true, 'próba trwa do rozstrzygnięcia ostatniego słowa');
  assert.equal(r.win.done, true);
  assert.equal(r.win.active, false);
  assert.equal(r.win.score, 2, 'wygrana już przy 2 złożonych słowach');
  assert.deepEqual([r.win.won, r.win.first], [true, true]);
  assert.ok(r.win.panel > 0, 'plansza wygranej');
  assert.deepEqual(r.saved, { angielski: { won: true, best: 2 } }, 'wynik w lv[city-1].mini.angielski');
  assert.equal(r.gifts, 5, 'pięć prezentów za pierwszą wygraną');
  assert.deepEqual(r.closed, { panel: 0, state: 'play' }, 'plansza znika sama, bez zmiany widoku');
  assert.deepEqual(r.restart, { done: false, active: true, progress: [0, 0, 0], idle: true });
  assert.equal(r.again.score, 3);
  assert.equal(r.again.won, true);
  assert.equal(r.again.first, false, 'druga wygrana bez nowych prezentów');
  assert.deepEqual(r.again.saved, { angielski: { won: true, best: 3 } });
  assert.equal(r.again.gifts, 5);
  await g.page.evaluate(() => window.neonTest.standUnder(window.neonTest.letters()[0]));
  await g.shot('neon-win');
  assert.deepEqual(g.errors, []);
});

test('neon: zła litera bez kary w tortach, podpowiedź po dwóch, po trzech błędach pokazane słowo', async t => {
  const g = await start(t);
  const r1 = await g.page.evaluate(() => {
    const T = window.neonTest, n = Game.level.neon;
    T.enter(0);
    T.jumpFor(T.wrongLetter(0));
    T.jumpFor(T.wrongLetter(0));
    const w = n.words[0];
    return { errors: w.errors, wrongRun: w.wrongRun, hp: Game.players[0].hp, hint: w.wrongRun >= 2 };
  });
  assert.deepEqual(r1, { errors: 2, wrongRun: 2, hp: 3, hint: true }, 'dwa błędy: podpowiedź, tort nietknięty');
  await g.shot('neon-hint');
  const r2 = await g.page.evaluate(() => {
    const T = window.neonTest, n = Game.level.neon;
    T.jumpFor(T.wrongLetter(0));
    const w = n.words[0];
    return { revealed: w.revealed, errors: w.errors, slots: w.slots.join(''), en: w.en, done: n.done, active: n.active, hp: Game.players[0].hp };
  });
  assert.equal(r2.revealed, true, 'po trzech błędach słowo jest pokazane');
  assert.equal(r2.errors, 3);
  assert.equal(r2.slots, r2.en, 'szyld pokazuje rozwiązanie');
  assert.equal(r2.done, false, 'gra idzie dalej do pozostałych słów');
  assert.equal(r2.hp, 3);
  await g.shot('neon-reveal');
  assert.deepEqual(g.errors, []);
});

test('neon: przegrana to brak prezentów, bez kary; banan powtarza, bez klawisza powrót po ok. 4 s', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const T = window.neonTest, n = Game.level.neon;
    T.enter(0);
    const firstWords = n.words.map(w => w.en);
    T.spell(0);
    T.burn(1); T.burn(2);
    const loss = { done: n.done, score: n.result.score, won: n.result.won, first: n.first, panelOn: n.panel > 0 };
    const saved = ((Save.read().lv || {})['city-1'] || {}).mini;
    const gifts = Game.miniGifts('city-1');
    const hpAfter = Game.players[0].hp;
    Engine.step(30);
    T.press('KeyC');
    const retry = { active: n.active, done: n.done, panel: n.panel, newWords: n.words.map(w => w.en).join() !== firstWords.join(), idle: T.letters().every(t => t.state === 'idle') };
    return { loss, saved, gifts, hpAfter, retry };
  });
  assert.deepEqual(r.loss, { done: true, score: 1, won: false, first: false, panelOn: true });
  assert.deepEqual(r.saved, { angielski: { won: false, best: 1 } }, 'przegrana zapisuje wynik, ale bez wygranej');
  assert.equal(r.gifts, 0);
  assert.equal(r.hpAfter, 3, 'bez kary w tortach');
  assert.deepEqual([r.retry.active, r.retry.done, r.retry.panel], [true, false, 0], 'banan powtarza podgrę');
  assert.ok(r.retry.newWords, 'nowe słowa w powtórce');
  assert.ok(r.retry.idle);
  await g.shot('neon-retry');
  const r2 = await g.page.evaluate(() => {
    const T = window.neonTest, n = Game.level.neon;
    for (const w of [0, 1, 2]) T.burn(w);
    const shown = n.panel;
    Engine.step(Neon.RETRY_T + 5);
    return { shown, panel: n.panel, active: n.active, done: n.done, state: Game.state, won: n.result.won, saved: ((Save.read().lv || {})['city-1'] || {}).mini };
  });
  assert.ok(r2.shown > 0);
  assert.deepEqual([r2.panel, r2.active, r2.done, r2.state, r2.won], [0, false, true, 'play', false], 'bez klawisza plansza znika sama');
  assert.deepEqual(r2.saved, { angielski: { won: false, best: 1 } }, 'gorszy wynik nie nadpisuje rekordu');
  assert.deepEqual(g.errors, []);
});

test('neon: Esc nic nie zmienia ani w próbie, ani na planszy końcowej; poza podgrą pauzuje', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const T = window.neonTest, n = Game.level.neon;
    T.press('Escape');
    const pausedOutside = Game.paused;
    T.press('Escape');
    const unpaused = !Game.paused;
    T.enter(0);
    T.jumpFor(T.letters().find(t => t.w === 0 && t.i === 0));
    const snap = () => JSON.stringify({ a: n.active, d: n.done, p: n.words.map(w => [w.progress, w.errors, w.revealed, w.done]), paused: Game.paused, state: Game.state, hp: Game.players[0].hp, saved: (Save.read().lv || {})['city-1'] || null });
    const before = snap();
    T.press('Escape'); T.press('Escape');
    const after = snap();
    T.burn(1); T.burn(2); T.spell(0);
    const onPanel = n.panel > 0;
    const panelBefore = snap();
    T.press('Escape');
    const panelAfter = snap();
    return { pausedOutside, unpaused, before, after, onPanel, panelBefore, panelAfter };
  });
  assert.equal(r.pausedOutside, true, 'Esc poza podgrą dalej pauzuje');
  assert.equal(r.unpaused, true);
  assert.equal(r.after, r.before, 'Esc w próbie nic nie zmienia');
  assert.equal(r.onPanel, true);
  assert.equal(r.panelAfter, r.panelBefore, 'Esc na planszy końcowej nic nie zmienia');
  assert.deepEqual(g.errors, []);
});

test('neon: kończy się sama w skończonym czasie, bez żadnego ruchu graczy', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const T = window.neonTest, n = Game.level.neon;
    T.enter(0);
    const fresh = { active: n.active, done: n.done };
    Engine.step(Neon.TIME + 5);
    const timeout = { active: n.active, done: n.done, score: n.result.score, won: n.result.won, revealed: n.words.map(w => w.revealed), slots: n.words.every(w => w.slots.join('') === w.en), panelOn: n.panel > 0 };
    const gifts = Game.miniGifts('city-1');
    Engine.step(Neon.RETRY_T + 5);
    return { fresh, timeout, gifts, panel: n.panel, state: Game.state, hp: Game.players[0].hp, limitS: Neon.TIME / 60 };
  });
  assert.deepEqual(r.fresh, { active: true, done: false });
  assert.deepEqual(r.timeout.revealed, [true, true, true], 'po czasie wszystkie słowa pokazane');
  assert.ok(r.timeout.slots);
  assert.deepEqual([r.timeout.active, r.timeout.done, r.timeout.score, r.timeout.won, r.timeout.panelOn], [false, true, 0, false, true]);
  assert.equal(r.gifts, 0);
  assert.equal(r.panel, 0, 'plansza znika sama');
  assert.equal(r.state, 'play');
  assert.equal(r.hp, 3);
  assert.ok(r.limitS <= 90, 'limit czasu najwyżej 1,5 minuty');
  assert.deepEqual(g.errors, []);
});

test('neon: dwie małpy składają wspólny wynik', async t => {
  const g = await start(t, true);
  const r = await g.page.evaluate(() => {
    const T = window.neonTest, n = Game.level.neon;
    T.enter(0, 0);
    T.spell(0, 1);
    T.spell(1, 0);
    T.burn(2, 1);
    return {
      players: Game.players.length,
      win: { done: n.done, score: n.result.score, won: n.result.won },
      saved: ((Save.read().lv || {})['city-1'] || {}).mini,
      gifts: Game.miniGifts('city-1'),
    };
  });
  assert.equal(r.players, 2);
  assert.deepEqual(r.win, { done: true, score: 2, won: true }, 'litery obu graczy liczą się do jednego wyniku');
  assert.deepEqual(r.saved, { angielski: { won: true, best: 2 } });
  assert.equal(r.gifts, 5);
  await g.page.evaluate(() => window.neonTest.standUnder(window.neonTest.letters()[0], 1));
  await g.shot('neon-coop');
  assert.deepEqual(g.errors, []);
});

test('neon: każda litera osiągalna w skoku i nietykalna na stojąco', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const T = window.neonTest, n = Game.level.neon;
    // zasięg fizyczny: ciało o parametrach małpy skacze spod każdej litery
    const reach = T.letters().map(t => {
      const b = { x: t.x, y: t.y + 3 * TS - 20, w: 10, h: 20, vx: 0, vy: 0, onGround: false, hitWall: false };
      const box = { x: t.x, y: t.y, w: 12, h: 14 };
      const standing = aabb(b, box);
      let air = false;
      b.vy = JUMP_V;
      for (let f = 0; f < 90 && !air; f++) {
        b.vy = Math.min(MAXFALL, b.vy + GRAV);
        moveBody(b, Game.level);
        if (aabb(b, box)) air = true;
      }
      return { w: t.w, i: t.i, standing, air };
    });
    // podczas próby stania pod literami nic nie zbiera się i nie liczy błędów
    T.enter(0);
    for (const t of T.letters()) {
      T.standUnder(t);
      Engine.step(12);
    }
    const calm = {
      idle: T.letters().every(t => t.state === 'idle'),
      errors: n.words.reduce((s, w) => s + w.errors, 0),
      progress: n.words.reduce((s, w) => s + w.progress, 0),
    };
    return { reach, calm };
  });
  assert.equal(r.reach.length, 18);
  for (const q of r.reach) {
    assert.equal(q.standing, false, 'litera ' + q.w + '/' + q.i + ' dotykalna na stojąco');
    assert.equal(q.air, true, 'litera ' + q.w + '/' + q.i + ' nieosiągalna w skoku');
  }
  assert.deepEqual(r.calm, { idle: true, errors: 0, progress: 0 }, 'stojąc pod literami nie robi się błędów');
  assert.deepEqual(g.errors, []);
});
