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
        for (let e = 0; e < 4; e++) this.jumpFor(this.wrongLetter(w), pi);
      },
    };
  }, two);
  return g;
}

test('neon: pięć szyldów, wejście bez zmiany widoku, deterministyczne słowa', async t => {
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
      fresh: n.words.map(w => ({ progress: w.progress, errors: w.errors, burned: w.burned, done: w.done })),
      idle: T.letters().every(t => t.state === 'idle'),
      fromPool: n.words.every(w => WORDS_EN.some(q => q[0] === w.pl && q[1] === w.en && q[2] === w.phon && q[3] === w.icon)),
      distinct: new Set(words).size,
      lens: n.words.every(w => w.len >= 3 && w.len <= 6),
    };
  });
  assert.equal(r.signs, 5);
  assert.equal(r.letters, 30);
  assert.equal(r.words.length, 5);
  assert.ok(r.fromPool, 'słowa pochodzą z WORDS_EN');
  assert.equal(r.distinct, 5, 'bez powtórek w jednym podejściu');
  assert.ok(r.lens, 'długości 3-6 liter');
  assert.equal(r.active, true);
  assert.equal(r.done, false);
  assert.equal(r.state, 'play', 'podgra bez zmiany stanu gry');
  assert.equal(r.paused, false);
  assert.deepEqual(r.fresh, [0, 1, 2, 3, 4].map(() => ({ progress: 0, errors: 0, burned: false, done: false })));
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
  assert.equal(info.counts.neonword, 5);
  assert.equal(info.counts.letter, 30);
  assert.deepEqual(g.errors, []);
  assert.deepEqual(g2.errors, []);
});

test('neon: składanie po kolei, serce za słowo, wygrana i nagroda tylko raz', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const T = window.neonTest, n = Game.level.neon;
    T.enter(0);
    const p = Game.players[0];
    p.hp = 1;
    T.spell(0);
    const heart = p.hp;
    const word0 = { done: n.words[0].done, slots: n.words[0].slots.join(''), en: n.words[0].en };
    T.spell(1); T.spell(2); T.spell(3);
    T.burn(4);
    const win = { done: n.done, active: n.active, score: n.result.score, won: n.result.won, first: n.first };
    const saved = ((Save.read().lv || {})['city-1'] || {}).mini;
    const gifts = Game.miniGifts('city-1');
    T.enter(0);
    const restart = { done: n.done, active: n.active, progress: n.words.map(w => w.progress), idle: T.letters().every(t => t.state === 'idle') };
    T.spell(0); T.spell(1); T.spell(2); T.spell(3); T.spell(4);
    const again = { score: n.result.score, won: n.result.won, first: n.first, saved: ((Save.read().lv || {})['city-1'] || {}).mini, gifts: Game.miniGifts('city-1') };
    return { heart, word0, win, saved, gifts, restart, again };
  });
  assert.equal(r.heart, 2, 'serce (kawałek tortu) za złożone słowo');
  assert.equal(r.word0.done, true);
  assert.equal(r.word0.slots, r.word0.en, 'litery ułożyły się w słowo');
  assert.deepEqual(r.win, { done: true, active: false, score: 4, won: true, first: true });
  assert.deepEqual(r.saved, { angielski: { won: true, best: 4 } }, 'wynik w lv[city-1].mini.angielski');
  assert.equal(r.gifts, 3, 'trzy prezenty za pierwszą wygraną');
  assert.deepEqual(r.restart, { done: false, active: true, progress: [0, 0, 0, 0, 0], idle: true });
  assert.equal(r.again.score, 5);
  assert.equal(r.again.won, true);
  assert.equal(r.again.first, false, 'druga wygrana bez nowych prezentów');
  assert.deepEqual(r.again.saved, { angielski: { won: true, best: 5 } });
  assert.equal(r.again.gifts, 3);
  await g.page.evaluate(() => window.neonTest.standUnder(window.neonTest.letters()[0]));
  await g.shot('neon-win');
  assert.deepEqual(g.errors, []);
});

test('neon: zła litera bez kary w tortach, podpowiedź po dwóch, przegrana po wypaleniu', async t => {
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
    T.jumpFor(T.wrongLetter(0));
    const burned = { burned: n.words[0].burned, errors: n.words[0].errors, done: n.done, active: n.active };
    for (let w = 1; w < 5; w++) T.burn(w);
    return {
      burned,
      loss: { done: n.done, score: n.result.score, won: n.result.won, first: n.first },
      saved: ((Save.read().lv || {})['city-1'] || {}).mini,
      gifts: Game.miniGifts('city-1'),
    };
  });
  assert.deepEqual(r2.burned, { burned: true, errors: 4, done: false, active: true }, 'słowo przepala się po czterech błędach');
  assert.deepEqual(r2.loss, { done: true, score: 0, won: false, first: false });
  assert.deepEqual(r2.saved, { angielski: { won: false, best: 0 } }, 'przegrana zapisuje wynik, ale bez wygranej');
  assert.equal(r2.gifts, 0);
  await g.shot('neon-burn');
  assert.deepEqual(g.errors, []);
});

test('neon: Esc wychodzi bez nagrody i bez kary, ↓ zaczyna nową próbę', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const T = window.neonTest, n = Game.level.neon;
    Engine.virtualPress('Escape'); Engine.step(1); Engine.virtualRelease('Escape');
    const pausedOutside = Game.paused;
    Engine.virtualPress('Escape'); Engine.step(1); Engine.virtualRelease('Escape');
    const unpaused = !Game.paused;
    T.enter(0);
    T.jumpFor(T.letters().find(t => t.w === 0 && t.i === 0));
    const mid = { active: n.active, progress: n.words[0].progress };
    Engine.virtualPress('Escape'); Engine.step(1); Engine.virtualRelease('Escape');
    const out = {
      active: n.active, done: n.done, cancelled: n.cancelled, paused: Game.paused, state: Game.state,
      hp: Game.players[0].hp,
      saved: (((Save.read().lv || {})['city-1'] || {}).mini) || null,
    };
    T.enter(0);
    const restart = { done: n.done, active: n.active, progress: n.words[0].progress, idle: T.letters().every(t => t.state === 'idle') };
    return { pausedOutside, unpaused, mid, out, restart };
  });
  assert.equal(r.pausedOutside, true, 'Esc poza podgrą dalej pauzuje');
  assert.equal(r.unpaused, true);
  assert.deepEqual(r.mid, { active: true, progress: 1 });
  assert.deepEqual(r.out, { active: false, done: true, cancelled: true, paused: false, state: 'play', hp: 3, saved: null }, 'wyjście bez nagrody, bez kary i bez pauzy');
  assert.deepEqual(r.restart, { done: false, active: true, progress: 0, idle: true }, 'nowa próba po wyjściu');
  assert.deepEqual(g.errors, []);
});

test('neon: dwie małpy składają wspólny wynik', async t => {
  const g = await start(t, true);
  const r = await g.page.evaluate(() => {
    const T = window.neonTest, n = Game.level.neon;
    T.enter(0, 0);
    T.spell(0, 1);
    T.spell(1, 0);
    T.spell(2, 1);
    T.spell(3, 0);
    T.burn(4, 1);
    return {
      players: Game.players.length,
      win: { done: n.done, score: n.result.score, won: n.result.won },
      saved: ((Save.read().lv || {})['city-1'] || {}).mini,
      gifts: Game.miniGifts('city-1'),
    };
  });
  assert.equal(r.players, 2);
  assert.deepEqual(r.win, { done: true, score: 4, won: true }, 'litery obu graczy liczą się do jednego wyniku');
  assert.deepEqual(r.saved, { angielski: { won: true, best: 4 } });
  assert.equal(r.gifts, 3);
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
  assert.equal(r.reach.length, 30);
  for (const q of r.reach) {
    assert.equal(q.standing, false, 'litera ' + q.w + '/' + q.i + ' dotykalna na stojąco');
    assert.equal(q.air, true, 'litera ' + q.w + '/' + q.i + ' nieosiągalna w skoku');
  }
  assert.deepEqual(r.calm, { idle: true, errors: 0, progress: 0 }, 'stojąc pod literami nie robi się błędów');
  assert.deepEqual(g.errors, []);
});
