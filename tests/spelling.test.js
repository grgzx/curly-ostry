const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

async function setup(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-3'), two);
    Game.enemies.forEach(e => e.dead = true);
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
    // słowo: dobra odpowiedź za pierwszym razem (good) albo dwa błędy i pokazane poprawne słowo
    window.solve = (good) => {
      toGround();
      if (good) { answer(true); Engine.step(85); return; }
      answer(false); Engine.step(65); toGround(); Engine.step(60);
      answer(false); Engine.step(180);
    };
    window.tap = (code) => { Engine.virtualPress(code); Engine.step(1); Engine.virtualRelease(code); };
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

test('dyktando: zła platforma opada bez kary w tortach, po dwóch błędach pokazuje poprawne słowo i idzie dalej', async t => {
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
    Engine.step(30);
    out.back = Dictation.phase;
    out.noHint = Dictation.hint;
    toGround(); Engine.step(1);
    answer(false); Engine.step(2);
    out.reveal = Dictation.phase; out.hint = Dictation.hint; out.idx0 = Dictation.idx; out.marks = Dictation.marks.slice();
    out.tiles = dict.opts.map(q => [0, 1, 2].every(i => Game.level.oneWay(q.tx + i, q.ty)) ? 'F' : '.');
    out.oks = dict.opts.map(q => q.ok);
    Engine.step(175);
    out.next = { phase: Dictation.phase, idx: Dictation.idx, right: Dictation.right };
    return out;
  });
  assert.equal(r.phase, 'bad');
  assert.equal(r.gone, true);
  assert.equal(r.y, r.ground);
  assert.equal(r.hp, true);
  assert.equal(r.alive, true);
  assert.equal(r.back, 'ask');
  assert.equal(r.noHint, '');
  assert.equal(r.reveal, 'reveal');
  assert.ok(r.hint.length > 5);
  assert.deepEqual(r.marks, ['miss']);
  assert.deepEqual(r.tiles, r.oks.map(ok => ok ? 'F' : '.'), 'zostaje tylko poprawna platforma');
  assert.deepEqual(r.next, { phase: 'ask', idx: 1, right: 0 });
  await g.page.evaluate(() => { toGround(); answer(false); Engine.step(65); toGround(); answer(false); Engine.step(10); });
  await g.shot('dictation-hint');
  assert.deepEqual(g.errors, []);
});

test('dyktando: 5 dobrych słów to wygrana i 3 prezenty, powtórka nagrody nie daje, platformy znikają', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    const play = () => { toGround(); press(); Engine.step(2); for (let i = 0; i < 5; i++) solve(true); };
    play();
    const first = { phase: Dictation.phase, right: Dictation.right, state: Game.state, mini: Save.read().lv['jungle-3'].mini.ortografia, gifts: Game.giftTotals().total };
    Engine.step(250);
    const afterEnd = Game.state;
    play();
    const second = Save.read().lv['jungle-3'].mini.ortografia;
    const tilesLeft = dict.plats.every(q => Game.level.get(q[0], q[1]) === '.');
    return { first, afterEnd, second, tilesLeft, gifts: Game.giftTotals().total, opts: dict.opts };
  });
  assert.equal(r.first.phase, 'end');
  assert.equal(r.first.right, 5);
  assert.deepEqual(r.first.mini, { won: true, best: 5 });
  assert.equal(r.first.gifts, 3);
  assert.equal(r.afterEnd, 'play');
  assert.deepEqual(r.second, { won: true, best: 5 });
  assert.equal(r.gifts, 3, 'nagroda tylko raz');
  assert.equal(r.tilesLeft, true);
  await g.page.evaluate(() => { Engine.step(250); });
  await g.page.evaluate(() => { toGround(); press(); Engine.step(2); for (let i = 0; i < 5; i++) solve(true); Engine.step(2); });
  await g.shot('dictation-win');
  assert.deepEqual(g.errors, []);
});

test('dyktando: próg wygranej to 4 z 5 (jedno słowo można stracić)', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    toGround(); press(); Engine.step(2);
    for (let i = 0; i < 5; i++) solve(i !== 2);
    return { phase: Dictation.phase, right: Dictation.right, mini: Save.read().lv['jungle-3'].mini.ortografia, gifts: Game.giftTotals().total, win: Dictation.WIN, rounds: Dictation.ROUNDS };
  });
  assert.equal(r.win, 4);
  assert.equal(r.rounds, 5);
  assert.equal(r.right, 4);
  assert.equal(r.phase, 'end');
  assert.deepEqual(r.mini, { won: true, best: 4 });
  assert.equal(r.gifts, 3);
  assert.deepEqual(g.errors, []);
});

test('dyktando: przegrana (3 z 5) to brak prezentów i „Spróbuj jeszcze raz!”, klawisz banana powtarza od nowa', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    toGround(); press(); Engine.step(2);
    for (let i = 0; i < 5; i++) solve(i < 3);
    const out = { phase: Dictation.phase, right: Dictation.right, state: Game.state, mini: Save.read().lv['jungle-3'].mini.ortografia, gifts: Game.giftTotals().total };
    const keep = Game.players[0].hp;
    Engine.step(10);
    tap('KeyC');
    out.early = Dictation.phase;
    Engine.step(40);
    tap('KeyC');
    out.again = { phase: Dictation.phase, idx: Dictation.idx, right: Dictation.right, state: Game.state, marks: Dictation.marks.length };
    out.hpKept = Game.players[0].hp === keep;
    return out;
  });
  assert.equal(r.phase, 'retry');
  assert.equal(r.right, 3);
  assert.deepEqual(r.mini, { won: false, best: 3 });
  assert.equal(r.gifts, 0);
  assert.equal(r.early, 'retry', 'tuż po planszy klawisz jeszcze nie powtarza (nie ucieka przypadkowo)');
  assert.deepEqual(r.again, { phase: 'ask', idx: 0, right: 0, state: 'dictation', marks: 0 });
  assert.equal(r.hpKept, true, 'bez kary w tortach');
  await g.page.evaluate(() => { for (let i = 0; i < 5; i++) solve(false); Engine.step(3); });
  await g.shot('dictation-retry');
  assert.deepEqual(g.errors, []);
});

test('dyktando: powtórka po przegranej można wygrać, nagroda pada raz', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    toGround(); press(); Engine.step(2);
    for (let i = 0; i < 5; i++) solve(false);
    Engine.step(40); tap('KeyC');
    for (let i = 0; i < 5; i++) solve(true);
    const out = { phase: Dictation.phase, mini: Save.read().lv['jungle-3'].mini.ortografia, gifts: Game.giftTotals().total };
    Engine.step(250);
    out.state = Game.state;
    return out;
  });
  assert.equal(r.phase, 'end');
  assert.deepEqual(r.mini, { won: true, best: 5 });
  assert.equal(r.gifts, 3);
  assert.equal(r.state, 'play');
  assert.deepEqual(g.errors, []);
});

test('dyktando: bez klawisza po przegranej gra sama wraca do poziomu po ok. 4 s, bez blokady i można wejść ponownie', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    toGround(); press(); Engine.step(2);
    for (let i = 0; i < 5; i++) solve(false);
    const out = { phase: Dictation.phase, win: Save.read().lv['jungle-3'].mini.ortografia };
    Engine.step(200);
    out.stillRetry = Dictation.phase;
    Engine.step(60);
    out.state = Game.state; out.opts = dict.opts; out.tiles = dict.plats.map(q => Game.level.get(q[0], q[1]));
    toGround(); press(); Engine.step(2);
    out.reenter = Game.state;
    out.gifts = Game.giftTotals().total;
    return out;
  });
  assert.equal(r.phase, 'retry');
  assert.deepEqual(r.win, { won: false, best: 0 });
  assert.equal(r.stillRetry, 'retry');
  assert.equal(r.state, 'play');
  assert.equal(r.opts, null);
  assert.deepEqual(r.tiles, ['.', '.']);
  assert.equal(r.reenter, 'dictation');
  assert.equal(r.gifts, 0);
  assert.deepEqual(g.errors, []);
});

test('dyktando: kończy się sama w skończonym czasie, gdy nikt nic nie robi (bez nagrody, bez kary)', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    press(); Engine.step(2);
    const hp = Game.players.map(p => p.hp);
    let frames = 0, retryAt = -1;
    while (Game.state === 'dictation' && frames < 8000) {
      Engine.step(1); frames++;
      if (retryAt < 0 && Dictation.phase === 'retry') retryAt = frames;
    }
    return {
      frames, retryAt, state: Game.state, hp: Game.players.map((p, i) => p.hp === hp[i] && !p.dead),
      mini: Save.read().lv['jungle-3'].mini.ortografia, gifts: Game.giftTotals().total, opts: dict.opts,
    };
  });
  assert.equal(r.state, 'play');
  assert.ok(r.retryAt > 0 && r.retryAt <= 5 * (600 + 170 + 60) + 120, 'plansza wyniku po ' + r.retryAt + ' klatkach');
  assert.ok(r.frames <= 60 * 90, 'całość najwyżej 90 s: ' + r.frames);
  assert.ok(r.hp.every(Boolean));
  assert.deepEqual(r.mini, { won: false, best: 0 });
  assert.equal(r.gifts, 0);
  assert.equal(r.opts, null);
  assert.deepEqual(g.errors, []);
});

test('dyktando: szybkie podejście trwa ok. minuty (5 dobrych odpowiedzi w mniej niż 40 s)', async t => {
  const g = await setup(t);
  const frames = await g.page.evaluate(() => {
    press(); Engine.step(2);
    let f = 2;
    for (let i = 0; i < 5; i++) { toGround(); f += 3; answer(true); f += 2; Engine.step(85); f += 85; }
    return f;
  });
  assert.ok(frames < 60 * 40, 'klatek: ' + frames);
  assert.deepEqual(g.errors, []);
});

test('dyktando: losowanie jest deterministyczne i bez powtórek, dane mają 45–80 łatwych słów z pasującą literą', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    const pick = () => { Engine.seed(9); return pickWords(5, new Set()); };
    const a = pick(), b = pick();
    const used = new Set(), all = [];
    for (let i = 0; i < 9; i++) all.push(...pickWords(5, used));
    const bad = WORDS_PL.filter(w => !w[0].includes('_') || !w[2] || !WORD_WRONG[w[1]] || !w[2].includes(w[0].replace('_', w[1]).replace(/^_/, '')) && !w[2].toLowerCase().includes(w[1]));
    return { a, b, uniq: new Set(a).size, n: WORDS_PL.length, firstNine: new Set(all.slice(0, 45)).size, bad: bad.map(w => w[0]) };
  });
  assert.deepEqual(r.a, r.b);
  assert.equal(r.uniq, 5);
  assert.ok(r.n >= 45 && r.n <= 80, 'słów: ' + r.n);
  assert.equal(r.firstNine, 45);
  assert.deepEqual(r.bad, []);
  assert.deepEqual(g.errors, []);
});

test('dyktando: nie ma wyjścia w środku (Esc to tylko pauza, nic nie kończy ani nie daje nagrody)', async t => {
  const g = await setup(t);
  await g.page.evaluate(() => { press(); Engine.step(2); answer(true); Engine.step(1); });
  await g.tap('Escape');
  const mid = await g.page.evaluate(() => ({ state: Game.state, phase: Dictation.phase, opts: !!dict.opts, mini: ((Save.read().lv || {})['jungle-3'] || {}).mini, paused: Game.paused }));
  assert.equal(mid.state, 'dictation');
  assert.equal(mid.phase, 'good');
  assert.equal(mid.opts, true);
  assert.equal(mid.mini, undefined);
  assert.equal(mid.paused, true);
  const frozen = await g.page.evaluate(() => { const i = Dictation.idx; Engine.step(300); return { same: Dictation.idx === i, state: Game.state }; });
  assert.equal(frozen.state, 'dictation');
  assert.equal(frozen.same, true, 'w pauzie słowo stoi');
  await g.tap('Escape');
  const after = await g.page.evaluate(() => { Engine.step(100); return { state: Game.state, paused: Game.paused, idx: Dictation.idx, right: Dictation.right, hp: Game.players[0].hp }; });
  assert.equal(after.paused, false);
  assert.equal(after.state, 'dictation');
  assert.equal(after.idx, 1);
  assert.equal(after.right, 1);
  assert.equal(after.hp, 3);
  const noExit = await g.page.evaluate(() => {
    const out = [];
    for (const k of ['Escape', 'Escape', 'Space', 'Enter', 'KeyV']) { window.tap(k); Engine.step(5); out.push(Game.state); }
    return out;
  });
  assert.deepEqual(noExit, ['dictation', 'dictation', 'dictation', 'dictation', 'dictation']);
  assert.deepEqual(g.errors, []);
});

test('dyktando w 2P: współpraca, jeden gracz wystarczy do wejścia i do wyboru, wynik wspólny', async t => {
  const g = await setup(t, true);
  const r = await g.page.evaluate(() => {
    press(); Engine.step(2);
    const state = Game.state;
    answer(true); Engine.step(1);
    const out = { state, phase: Dictation.phase, right: Dictation.right, players: Game.players.length };
    Engine.step(85);
    for (let i = 1; i < 5; i++) solve(true);
    out.mini = Save.read().lv['jungle-3'].mini.ortografia;
    out.inside = Game.players.every(p => Math.abs(p.x - dict.x) < 7 * TS);
    return out;
  });
  assert.equal(r.state, 'dictation');
  assert.equal(r.phase, 'good');
  assert.equal(r.right, 1);
  assert.equal(r.players, 2);
  assert.deepEqual(r.mini, { won: true, best: 5 });
  assert.ok(r.inside);
  await g.shot('dictation-2p');
  assert.deepEqual(g.errors, []);
});

test('dyktando: wrogowie stoją na czas podgry i wracają po niej, gracze nie wychodzą poza płaski odcinek', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    const e = new Enemy('dachshund', dict.x + 60, dict.gy * TS - 30);
    Game.enemies.push(e);
    press(); Engine.step(2);
    const x0 = e.x;
    Engine.step(60);
    const frozen = e.x === x0;
    const tx = Math.round(dict.x / TS);
    Game.players[0].x = (tx - 30) * TS; Engine.step(2);
    const left = Game.players[0].x >= (tx - 5) * TS;
    Game.players[0].x = (tx + 30) * TS; Engine.step(2);
    const right = Game.players[0].x < (tx + 6) * TS;
    return { frozen, left, right, listed: Game.enemies.includes(e) };
  });
  assert.equal(r.frozen, true);
  assert.equal(r.left, true);
  assert.equal(r.right, true);
  assert.equal(r.listed, true);
  assert.deepEqual(g.errors, []);
});

test('dyktando: na platformę da się wskoczyć zwykłym skokiem z ziemi', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    press(); Engine.step(2);
    toGround();
    const o = dict.opts[0], p = Game.players[0];
    p.x = o.tx * TS + 20; p.y = dict.gy * TS - p.h; p.vx = p.vy = 0; Engine.step(2);
    Engine.virtualPress('KeyW'); Engine.step(30); Engine.virtualRelease('KeyW'); Engine.step(10);
    return Dictation.phase;
  });
  assert.ok(['good', 'bad', 'reveal'].includes(r), 'skok z ziemi wybrał literę: ' + r);
  assert.deepEqual(g.errors, []);
});
