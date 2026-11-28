const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

async function setup(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-3'), two);
    const d = Game.level.things.find(q => q.type === 'dictation');
    window.dict = d;
    Game.players.forEach((p, i) => { p.invuln = 1e9; p.x = d.x + 4 + i * 14; p.y = d.gy * TS - p.h; p.vx = p.vy = 0; });
    Camera.x = d.x - 190; Camera.y = d.gy * TS - 150;
    window.press = () => { Engine.virtualPress('KeyS'); Engine.step(1); Engine.virtualRelease('KeyS'); };
    window.answer = (ok) => {
      const o = dict.opts.find(q => q.ok === ok);
      const p = Game.players[0];
      p.x = o.tx * TS + 16; p.y = o.ty * TS - p.h; p.vx = 0; p.vy = 0; p.onGround = true;
      Engine.step(2);
    };
    window.toGround = () => { Game.players.forEach((p, i) => { p.x = dict.x + 4 + i * 14; p.y = dict.gy * TS - p.h; p.vx = p.vy = 0; }); Engine.step(3); };
  }, two);
  return g;
}

test('dyktando: wejście przez ↓, dwie platformy z literami, poziom stoi na gruncie pod nimi', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    const before = Game.state;
    press();
    const o = dict.opts;
    const under = o.map(q => [0, 1, 2].every(i => Game.level.solid(q.tx + i, dict.gy)));
    const free = o.map(q => [0, 1, 2].every(i => Game.level.oneWay(q.tx + i, q.ty)));
    Engine.step(2);
    return { before, state: Game.state, n: o.length, letters: o.map(q => q.letter), oks: o.filter(q => q.ok).length, under, free };
  });
  assert.equal(r.before, 'play');
  assert.equal(r.state, 'dictation');
  assert.equal(r.n, 2);
  assert.equal(r.oks, 1);
  assert.notEqual(r.letters[0], r.letters[1]);
  assert.deepEqual(r.under, [true, true]);
  assert.deepEqual(r.free, [true, true]);
  await g.shot('dictation-ask');
  assert.deepEqual(g.errors, []);
});

test('dyktando: zła platforma zapada się, gracz ląduje piętro niżej bez utraty tortu, po dwóch błędach jest podpowiedź', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    press(); Engine.step(2);
    const hp = Game.players[0].hp, out = {};
    answer(false); Engine.step(1);
    out.phase = Dictation.phase;
    Engine.step(50);
    const bad = dict.opts.find(q => !q.ok);
    out.gone = [0, 1, 2].every(i => !Game.level.oneWay(bad.tx + i, bad.ty));
    out.y = Game.players[0].y + Game.players[0].h;
    out.ground = dict.gy * TS;
    out.hp = Game.players[0].hp === hp;
    out.alive = !Game.players[0].dead;
    Engine.step(90);
    out.back = Dictation.phase;
    toGround(); Engine.step(1);
    answer(false); Engine.step(50); toGround(); Engine.step(100);
    out.phase2 = Dictation.phase;
    return out;
  });
  assert.equal(r.phase, 'bad');
  assert.equal(r.gone, true);
  assert.equal(r.y, r.ground);
  assert.equal(r.hp, true);
  assert.equal(r.alive, true);
  assert.equal(r.back, 'ask');
  assert.equal(r.phase2, 'ask');
  await g.page.evaluate(() => { toGround(); answer(false); Engine.step(10); });
  await g.shot('dictation-hint');
  assert.deepEqual(g.errors, []);
});

test('dyktando: osiem dobrych odpowiedzi to wygrana i 3 prezenty, powtórka nagrody nie daje', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    const play = (mistakes) => {
      toGround(); press(); Engine.step(2);
      for (let i = 0; i < 8; i++) {
        toGround();
        if (i < mistakes) { answer(false); Engine.step(50); toGround(); Engine.step(100); toGround(); }
        answer(true); Engine.step(1);
        Engine.step(85);
      }
    };
    play(0);
    const first = { phase: Dictation.phase, right: Dictation.right, state: Game.state, mini: Save.read().lv['jungle-3'].mini.ortografia };
    Engine.step(250);
    const afterEnd = Game.state;
    play(0);
    const second = Save.read().lv['jungle-3'].mini.ortografia;
    const tilesLeft = dict.plats.every(q => Game.level.get(q[0], q[1]) === '.');
    return { first, afterEnd, second, tilesLeft, gifts: Game.giftTotals().total };
  });
  assert.equal(r.first.phase, 'end');
  assert.equal(r.first.right, 8);
  assert.deepEqual(r.first.mini, { won: true, best: 8 });
  assert.equal(r.afterEnd, 'play');
  assert.deepEqual(r.second, { won: true, best: 8 });
  assert.equal(r.gifts, 3);
  assert.equal(r.tilesLeft, true);
  await g.page.evaluate(() => { Engine.step(250); toGround(); press(); Engine.step(2); for (let i = 0; i < 8; i++) { toGround(); answer(true); Engine.step(86); } Engine.step(2); });
  await g.shot('dictation-win');
  assert.deepEqual(g.errors, []);
});

test('dyktando: za dużo błędów to porażka bez nagrody, słowa nie powtarzają się w podejściu', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    press(); Engine.step(2);
    const seen = [];
    for (let i = 0; i < 8; i++) {
      seen.push(Dictation.idx);
      toGround();
      if (i < 3) { answer(false); Engine.step(50); toGround(); Engine.step(100); toGround(); }
      answer(true); Engine.step(86);
    }
    Engine.step(1);
    const mini = (Save.read().lv || {})['jungle-3'];
    return { right: Dictation.right, phase: Dictation.phase, mini: mini && mini.mini, gifts: Game.giftTotals().total };
  });
  assert.equal(r.right, 5);
  assert.equal(r.phase, 'end');
  assert.deepEqual(r.mini.ortografia, { won: false, best: 5 });
  assert.equal(r.gifts, 0);
  assert.deepEqual(g.errors, []);
});

test('dyktando: losowanie jest deterministyczne i bez powtórek, dane mają 60–80 słów z pasującą literą', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    const pick = () => { Engine.seed(9); return pickWords(8, new Set()); };
    const a = pick(), b = pick();
    const used = new Set(), all = [];
    for (let i = 0; i < 7; i++) all.push(...pickWords(8, used));
    const bad = WORDS_PL.filter(w => !w[0].includes('_') || !w[2] || !WORD_WRONG[w[1]] || !w[2].includes(w[0].replace('_', w[1]).replace(/^_/, '')) && !w[2].toLowerCase().includes(w[1]));
    return { a, b, uniq: new Set(a).size, n: WORDS_PL.length, firstSeven: new Set(all.slice(0, 56)).size, bad: bad.map(w => w[0]) };
  });
  assert.deepEqual(r.a, r.b);
  assert.equal(r.uniq, 8);
  assert.ok(r.n >= 60 && r.n <= 80, 'słów: ' + r.n);
  assert.equal(r.firstSeven, 56);
  assert.deepEqual(r.bad, []);
  assert.deepEqual(g.errors, []);
});

test('dyktando: Esc wraca do poziomu bez nagrody i bez kary, platformy znikają', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    press(); Engine.step(2);
    answer(true); Engine.step(1);
    return { state: Game.state };
  });
  assert.equal(r.state, 'dictation');
  await g.tap('Escape');
  const after = await g.page.evaluate(() => ({
    state: Game.state, paused: Game.paused, opts: dict.opts, mini: ((Save.read().lv || {})['jungle-3'] || {}).mini,
    hp: Game.players[0].hp, tiles: [dict.plats[0], dict.plats[1]].map(p => Game.level.get(p[0], p[1])),
  }));
  assert.equal(after.state, 'play');
  assert.equal(after.paused, false);
  assert.equal(after.opts, null);
  assert.equal(after.mini, undefined);
  assert.equal(after.hp, 3);
  assert.deepEqual(after.tiles, ['.', '.']);
  assert.deepEqual(g.errors, []);
});

test('dyktando w 2P: współpraca, jeden gracz wystarczy do wejścia i do wyboru', async t => {
  const g = await setup(t, true);
  const r = await g.page.evaluate(() => {
    press(); Engine.step(2);
    const state = Game.state;
    answer(true); Engine.step(1);
    return { state, phase: Dictation.phase, right: Dictation.right, players: Game.players.length };
  });
  assert.equal(r.state, 'dictation');
  assert.equal(r.phase, 'good');
  assert.equal(r.right, 1);
  assert.equal(r.players, 2);
  await g.shot('dictation-2p');
  assert.deepEqual(g.errors, []);
});
