const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');

// Bot: jedzie pod najniższego wroga i trzyma banan (z wyprzedzeniem na ruch siatki).
// Wstrzykiwany do przeglądarki jako tekst, bo działa w jednym page.evaluate.
const BOT = `
  function botStep(ship, key) {
    const alive = Invaders.foes.filter(f => f.alive);
    if (!alive.length || ship.dead || ship.gone) { Engine.virtualRelease(key.l); Engine.virtualRelease(key.r); Engine.virtualRelease(key.a); return; }
    const lowest = Math.max(...alive.map(f => f.row));
    const tgt = alive.filter(f => f.row === lowest).sort((a, b) => Math.abs(Invaders.foePos(Invaders.grid, a).x - ship.x) - Math.abs(Invaders.foePos(Invaders.grid, b).x - ship.x))[0];
    const ext = Invaders.gridExtent(Invaders.foes);
    const tx = Invaders.foePos(Invaders.grid, tgt).x + Invaders.grid.dir * Invaders.speedFor(ext.alive, Invaders.foes.length) * 34;
    const dx = tx - ship.x;
    Engine[dx > 2 ? 'virtualPress' : 'virtualRelease'](key.r);
    Engine[dx < -2 ? 'virtualPress' : 'virtualRelease'](key.l);
    Engine.virtualPress(key.a);
  }
  function runBot(limit, two) {
    const keys = [{ l: 'KeyA', r: 'KeyD', a: 'KeyC' }, { l: 'ArrowLeft', r: 'ArrowRight', a: 'Period' }];
    let f = 0;
    for (; f < limit && !Invaders.end; f++) {
      Invaders.ships.forEach((s, i) => botStep(s, keys[i]));
      Engine.step(1);
    }
    keys.forEach(k => { Engine.virtualRelease(k.l); Engine.virtualRelease(k.r); Engine.virtualRelease(k.a); });
    return f;
  }
`;

async function enter(g, solo, seed) {
  await g.page.evaluate(([solo, seed]) => {
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), !solo);
    Engine.seed(seed);
    Invaders.start(Game);
    Game.state = 'invaders';
  }, [solo, seed]);
}

test('invaders: czysta logika (siatka, osłony, punktacja, warunek wygranej) bez przeglądarki', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'screens', 'invaders.js'), 'utf8');
  let seq = 0;
  const sandbox = { Engine: { rand: () => ((seq++ * 0.37) % 1) }, Audio_: { play() {} }, W: 384, H: 216 };
  const I = vm.runInNewContext(src + '\n;Invaders', sandbox, { filename: 'invaders.js' });

  const foes = I.makeFoes();
  assert.equal(foes.length, 18, 'siatka 3 × 6');
  const ext = I.gridExtent(foes);
  assert.deepEqual([ext.lo, ext.hi, ext.bottom, ext.alive], [0, 5, 2, 18]);

  assert.ok(I.speedFor(18, 18) < I.speedFor(9, 18) && I.speedFor(9, 18) < I.speedFor(1, 18), 'im mniej wrogów, tym szybciej');
  assert.ok(I.speedFor(1, 18) < 1.5, 'nawet ostatni wróg jest łagodny');

  const g = { x: 100, y: 52, dir: 1 };
  let dropped = false, guard = 0;
  while (!dropped && guard++ < 5000) dropped = I.advanceGrid(g, ext, 0.5, 12, 372);
  assert.ok(dropped && g.dir === -1, 'przy prawej krawędzi siatka zawraca');
  assert.equal(g.y, 58, 'i schodzi o jeden stopień');
  assert.ok(g.x + 5 * 26 + 8 <= 372 + 1e-9, 'nie wychodzi poza krawędź');
  const g2 = { x: 14, y: 52, dir: -1 };
  assert.equal(I.advanceGrid(g2, ext, 0.5, 12, 372), true, 'przy lewej też');
  assert.equal(g2.dir, 1);

  const half = foes.map((f, i) => ({ ...f, alive: i >= 6 }));
  assert.equal(I.gridExtent(half).bottom, 2);
  const none = foes.map(f => ({ ...f, alive: f.row === 0 && f.col < 2 }));
  assert.equal(I.gridExtent(none).bottom, 0, 'dół siatki liczy tylko żywych');
  assert.equal(I.isInvaded({ x: 0, y: 150, dir: 1 }, ext), true, 'najeźdźcy nisko = przegrana');
  assert.equal(I.isInvaded({ x: 0, y: 52, dir: 1 }, ext), false);
  assert.equal(I.isInvaded({ x: 0, y: 500, dir: 1 }, { alive: 0, bottom: -Infinity }), false, 'bez wrogów nie ma inwazji');

  assert.equal(I.isWon(0, 0), true, 'wszyscy zestrzeleni = wygrana');
  assert.equal(I.isWon(I.WIN_SCORE, 5), true, 'próg punktów = wygrana');
  assert.equal(I.isWon(I.WIN_SCORE - 10, 5), false);
  assert.deepEqual(Array.from(I.POINTS), [30, 20, 10], 'górny rząd wart najwięcej');
  assert.ok(18 * 0 + (6 * 30 + 6 * 20 + 6 * 10) >= I.WIN_SCORE, 'próg da się zdobyć');

  const shields = I.makeShields(384);
  assert.equal(shields.length, 4 * 7 * 0 + 4 * (6 + 8 + 6), 'cztery osłony z cegiełek');
  assert.ok(shields.every(b => b.hp === 2 && b.x >= 12 && b.x < 372));
  const b0 = shields[0];
  assert.equal(I.shootBricks(shields, b0.x, b0.y, 2, 2), true, 'strzał trafia w cegiełkę');
  assert.equal(b0.hp, 1, 'cegiełka ubywa po jednym trafieniu');
  I.shootBricks(shields, b0.x, b0.y, 2, 2);
  assert.equal(b0.hp, 0, 'po dwóch trafieniach znika');
  assert.equal(I.shootBricks(shields, b0.x, b0.y, 2, 2), false, 'przez dziurę już leci');
  assert.equal(I.shootBricks(shields, 5, 5, 2, 2), false, 'poza osłoną nic nie trafia');
  assert.ok(I.eatBricks(shields, b0.x - 20, b0.y - 2, 400, 40) > 10, 'wróg w osłonie rozgniata cegiełki');

  const pick = I.pickShooter(foes, { x: 20, y: 52, dir: 1 }, [20]);
  assert.equal(pick.row, 2, 'strzela najniższy w kolumnie');
  assert.equal(I.pickShooter(foes.map(f => ({ ...f, alive: false })), g, []), null);
  assert.ok(I.overlap(0, 0, 4, 4, 3, 3, 4, 4) && !I.overlap(0, 0, 4, 4, 4, 0, 4, 4));
});

test('automat arkadowy: wejście ↓ / S, 2P na wspólny wynik, sterowanie i Esc wychodzi bez nagrody', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit2'); await g.tap('Space');
  await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), true);
    Game.enemies.forEach(e => e.dead = true);
    const a = Game.level.things.find(q => q.type === 'arcade');
    const p = Game.players[0];
    p.x = a.x + 10; p.y = a.y + 12; p.vx = 0; p.vy = 0;
    Camera.x = a.x - W / 2 + 40; Camera.y = 8 * 16;
  });
  await g.shot('invaders-cabinet');
  await g.tap('KeyS');
  await g.wait(100);
  const st = await g.page.evaluate(() => ({
    state: Game.state,
    ships: Invaders.ships.map(s => ({ kind: s.kind, lives: s.lives })),
    foes: Invaders.foes.length,
  }));
  assert.equal(st.state, 'invaders', '↓ / S przy automacie wchodzi do podgry');
  assert.deepEqual(st.ships, [{ kind: 'curly', lives: 3 }, { kind: 'prosty', lives: 3 }], 'w 2P dwa statki po 3 życia');
  assert.equal(st.foes, 18);
  await g.shot('invaders-ready');
  await g.step(170);
  await g.shot('invaders-play');

  const ctrl = await g.page.evaluate(() => {
    const r = {};
    const [a, b] = Invaders.ships;
    r.x1a = a.x; r.x2a = b.x;
    Engine.virtualPress('KeyD'); Engine.step(10); Engine.virtualRelease('KeyD');
    r.x1b = a.x; r.x2b = b.x;
    Engine.virtualPress('ArrowLeft'); Engine.step(10); Engine.virtualRelease('ArrowLeft');
    r.x2c = b.x;
    Engine.virtualPress('KeyC'); Engine.step(1); Engine.virtualRelease('KeyC');
    Engine.virtualPress('Period'); Engine.step(1); Engine.virtualRelease('Period');
    r.shots = Invaders.shots.map(s => s.owner);
    const before = Invaders.score;
    Invaders.killFoe(Invaders.foes.find(f => f.alive && f.row === 0));
    Invaders.killFoe(Invaders.foes.find(f => f.alive && f.row === 2));
    r.score = [before, Invaders.score];
    return r;
  });
  assert.ok(ctrl.x1b > ctrl.x1a, 'D przesuwa statek P1 w prawo');
  assert.equal(ctrl.x2b, ctrl.x2a, 'klawisze P1 nie ruszają P2');
  assert.ok(ctrl.x2c < ctrl.x2b, 'strzałka w lewo przesuwa statek P2');
  assert.deepEqual(ctrl.shots, ['p1', 'p2'], 'C i kropka strzelają bananami obu graczy');
  assert.deepEqual(ctrl.score, [0, 40], 'wspólny wynik: 30 + 10');

  await g.page.evaluate(() => { Game.miniT = Game.SKIP_T; }); await g.tap('Escape'); await g.wait(30);
  const after = await g.page.evaluate(() => ({
    state: Game.state,
    mini: ((Save.read().lv || {})['jungle-2'] || {}).mini,
    gifts: Game.miniGifts('jungle-2'),
    hp: Game.players.map(p => p.hp),
    score: Invaders.score,
  }));
  assert.equal(after.state, 'play', 'Esc wychodzi z podgry');
  assert.equal(after.mini, undefined, 'nic nie zapisano');
  assert.equal(after.gifts, 0);
  assert.deepEqual(after.hp, [3, 3], 'kawałki tortu nietknięte');
  assert.ok(after.score >= 40, 'wynik zostaje');
  assert.deepEqual(g.errors, []);
});

test('invaders: Esc wychodzi także z planszy „Gotowi?” i po przegranej', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  const r = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), false);
    Engine.seed(3);
    Invaders.start(Game);
    Game.state = 'invaders';
    const out = {};
    Game.miniT = Game.SKIP_T; Engine.virtualPress('Escape'); Engine.step(1); Engine.virtualRelease('Escape');
    out.ready = Game.state;
    Invaders.start(Game); Game.state = 'invaders';
    Engine.step(200);
    Invaders.ships[0].lives = 1;
    Invaders.hitShip(Invaders.ships[0]);
    Engine.step(2);
    out.end = Invaders.end;
    Game.miniT = Game.SKIP_T; Engine.virtualPress('Escape'); Engine.step(1); Engine.virtualRelease('Escape');
    out.lost = Game.state;
    return out;
  });
  assert.equal(r.ready, 'play');
  assert.ok(r.end < 0, 'przegrana');
  assert.equal(r.lost, 'play', 'Esc kończy planszę „Spróbuj jeszcze raz!”');
  assert.deepEqual(g.errors, []);
});

test('invaders: bot strzelający wygrywa w 1P szybko, zapis i nagroda tylko raz', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await enter(g, true, 1);
  const one = await g.page.evaluate(`(() => {${BOT}
    const f = runBot(60 * 100);
    return { f, sec: f / 60, end: Invaders.end, why: Invaders.endWhy, score: Invaders.score, first: Invaders.firstPrize,
      save: Save.read().lv['jungle-2'].mini.invaders, gifts: Game.miniGifts('jungle-2'), lives: Invaders.ships[0].lives };
  })()`);
  await g.shot('invaders-win');
  assert.ok(one.end > 0, 'runda wygrana (' + JSON.stringify(one) + ')');
  assert.ok(one.sec < 90, 'bot wygrywa w mniej niż 90 s, a było ' + one.sec);
  assert.ok(one.sec > 10, 'ale nie w mgnieniu oka: ' + one.sec);
  assert.equal(one.save.won, true);
  assert.equal(one.save.best, one.score);
  assert.equal(one.first, true, 'pierwsza wygrana daje prezenty');
  assert.equal(one.gifts, 5);

  const two = await g.page.evaluate(`(() => {${BOT}
    Engine.seed(2);
    Invaders.start(Game);
    Engine.step(130);
    runBot(60 * 100);
    return { end: Invaders.end, first: Invaders.firstPrize, gifts: Game.miniGifts('jungle-2'), total: Game.giftTotals().total, save: Save.read().lv['jungle-2'].mini.invaders };
  })()`);
  assert.ok(two.end > 0);
  assert.equal(two.first, false, 'druga wygrana nie daje prezentów');
  assert.equal(two.gifts, 5, 'nagroda liczona raz');
  assert.equal(two.save.won, true);

  const back = await g.page.evaluate(() => {
    Engine.step(400);
    return { state: Game.state, end: Invaders.end };
  });
  assert.equal(back.state, 'play', 'po wygranej gra sama wraca do poziomu');
  assert.deepEqual(g.errors, []);
});

test('invaders: zestrzelenie wszystkich też wygrywa (bez progu punktów) i zbieranie progu kończy wcześniej', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await enter(g, true, 5);
  const r = await g.page.evaluate(() => {
    Engine.step(130);
    const out = {};
    const rows = Invaders.foes.filter(f => f.row === 2);
    rows.forEach(f => Invaders.killFoe(f));
    Engine.step(1);
    out.beforeEnd = Invaders.end;
    Invaders.foes.filter(f => f.alive && f.row === 1).slice(0, 5).forEach(f => Invaders.killFoe(f));
    Invaders.foes.filter(f => f.alive && f.row === 0).forEach(f => Invaders.killFoe(f));
    Engine.step(1);
    out.score = Invaders.score;
    out.end = Invaders.end; out.why = Invaders.endWhy;
    return out;
  });
  assert.equal(r.beforeEnd, 0, 'przed progiem gra trwa');
  assert.ok(r.end > 0, 'próg punktów wygrywa: ' + JSON.stringify(r));
  assert.equal(r.why, 'score');

  await enter(g, true, 6);
  const all = await g.page.evaluate(() => {
    Engine.step(130);
    Invaders.foes.forEach(f => { if (f.row !== 0) Invaders.killFoe(f); });
    const mid = Invaders.end;
    Invaders.foes.forEach(f => Invaders.killFoe(f));
    Engine.step(1);
    return { mid, end: Invaders.end, why: Invaders.endWhy };
  });
  assert.ok(all.end > 0);
  assert.ok(all.mid >= 0);
  assert.deepEqual(g.errors, []);
});

test('invaders: bez żadnego wejścia gra kończy się przegraną w skończonym czasie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await enter(g, true, 4);
  const r = await g.page.evaluate(() => {
    let f = 0;
    for (; f < 60 * 400 && !Invaders.end; f++) Engine.step(1);
    return { f, sec: f / 60, end: Invaders.end, why: Invaders.endWhy, score: Invaders.score,
      save: Save.read().lv['jungle-2'].mini.invaders, gifts: Game.miniGifts('jungle-2'), state: Game.state };
  });
  await g.shot('invaders-over');
  assert.ok(r.end < 0, 'przegrana: ' + JSON.stringify(r));
  assert.ok(['lives', 'invaded'].includes(r.why));
  assert.ok(r.sec < 400, 'kończy się w skończonym czasie: ' + r.sec);
  assert.equal(r.score, 0);
  assert.deepEqual(r.save, { won: false, best: 0 }, 'bez wygranej i prezentów');
  assert.equal(r.gifts, 0);
  assert.equal(r.state, 'invaders');
  assert.deepEqual(g.errors, []);
});

test('invaders: wrogi strzał kruszy osłonę, a po dwóch trafieniach cegiełka znika', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await enter(g, true, 12);
  const r = await g.page.evaluate(() => {
    Engine.step(130);
    Invaders.ships[0].invuln = 1e9;
    const b = Invaders.shields[0];
    const before = Invaders.shields.length;
    const hp = [];
    for (let i = 0; i < 2; i++) {
      Invaders.foeShots.push({ x: b.x + 2, y: b.y - 8 });
      Engine.step(12);
      hp.push(b.hp);
    }
    return { before, after: Invaders.shields.length, hp, shots: Invaders.foeShots.length };
  });
  assert.deepEqual(r.hp, [1, 0], 'cegiełka ubywa w dwóch trafieniach');
  assert.equal(r.after, r.before - 1, 'zniszczona cegiełka znika z osłony');
  assert.deepEqual(g.errors, []);
});

test('invaders: przegrana, banan powtarza grę, a bez klawisza po ok. 4 s wraca do poziomu', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await enter(g, true, 8);
  const lose = await g.page.evaluate(() => {
    Engine.step(130);
    const s = Invaders.ships[0];
    const out = {};
    for (let i = 0; i < 2; i++) { s.dead = false; s.invuln = 0; Invaders.hitShip(s); }
    out.hint = Invaders.hintT; out.hintKind = Invaders.hintKind;
    s.dead = false; s.invuln = 0; Invaders.hitShip(s);
    out.gone = s.gone;
    Engine.step(2);
    out.end = Invaders.end; out.why = Invaders.endWhy; out.retry = Invaders.retry;
    out.save = Save.read().lv['jungle-2'].mini.invaders;
    out.state = Game.state;
    return out;
  });
  assert.ok(lose.hint > 0 && lose.hintKind === 'hit', 'po dwóch trafieniach z rzędu podpowiedź');
  assert.equal(lose.gone, true);
  assert.ok(lose.end < 0);
  assert.equal(lose.why, 'lives');
  assert.ok(lose.retry > 3 * 60 && lose.retry <= 5 * 60, 'okno powtórki ok. 4 s');
  assert.deepEqual(lose.save, { won: false, best: 0 });

  const again = await g.page.evaluate(() => {
    Engine.virtualPress('KeyC'); Engine.step(1); Engine.virtualRelease('KeyC');
    const early = Invaders.end;
    Engine.step(60);
    Engine.virtualPress('KeyC'); Engine.step(1); Engine.virtualRelease('KeyC');
    return { early, t: Invaders.t, ready: Invaders.ready, end: Invaders.end, lives: Invaders.ships[0].lives, foes: Invaders.foes.filter(f => f.alive).length, state: Game.state };
  });
  assert.ok(again.early < 0, 'tuż po przegranej banan nie przeskakuje planszy przypadkiem');
  assert.equal(again.t, 0, 'banan zaczyna rundę od nowa');
  assert.ok(again.ready > 0);
  assert.equal(again.end, 0);
  assert.equal(again.lives, 3);
  assert.equal(again.foes, 18);
  assert.equal(again.state, 'invaders');

  const timeout = await g.page.evaluate(() => {
    Engine.step(130);
    const s = Invaders.ships[0];
    s.lives = 1; s.invuln = 0; s.dead = false; Invaders.hitShip(s);
    Engine.step(1);
    const mid = { state: Game.state, end: Invaders.end };
    Engine.step(4 * 60 + 30);
    return { mid, state: Game.state, miniGifts: Game.miniGifts('jungle-2'), hp: Game.players.map(p => p.hp) };
  });
  assert.equal(timeout.mid.state, 'invaders');
  assert.ok(timeout.mid.end < 0);
  assert.equal(timeout.state, 'play', 'po ok. 4 s bez klawisza gra wraca do poziomu');
  assert.equal(timeout.miniGifts, 0, 'przegrana bez nagrody');
  assert.deepEqual(timeout.hp, [3], 'bez kary w tortach');
  assert.deepEqual(g.errors, []);
});

test('invaders: najeźdźcy nisko = przegrana, a 2P wygrywa wspólnie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit2'); await g.tap('Space');
  await enter(g, false, 9);
  const low = await g.page.evaluate(() => {
    Engine.step(130);
    Invaders.grid.y = 150;
    Engine.step(2);
    return { end: Invaders.end, why: Invaders.endWhy };
  });
  assert.ok(low.end < 0);
  assert.equal(low.why, 'invaded');

  await enter(g, false, 10);
  const co = await g.page.evaluate(`(() => {${BOT}
    Engine.step(130);
    const f = runBot(60 * 100);
    const [a, b] = Invaders.ships;
    return { sec: f / 60, end: Invaders.end, score: Invaders.score, lives: [a.lives, b.lives], gifts: Game.miniGifts('jungle-2') };
  })()`);
  assert.ok(co.end > 0, 'dwa boty wygrywają razem: ' + JSON.stringify(co));
  assert.ok(co.sec < 90);
  assert.equal(co.gifts, 5);
  await g.page.evaluate(() => { Invaders.ships[0].lives = 2; });
  assert.deepEqual(g.errors, []);
});

test('invaders: wrogowie strzelają rzadko i wolno, ufo leci i jest punktowane, ziarno daje te same strzały', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  const run = seed => g.page.evaluate((seed) => {
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), false);
    Engine.seed(seed);
    Invaders.start(Game);
    Game.state = 'invaders';
    Invaders.ships[0].invuln = 1e9;
    const out = { shots: 0, max: 0, firstUfo: -1, vmax: 0, seen: [] };
    let prev = new Set();
    for (let i = 0; i < 60 * 30; i++) {
      Engine.step(1);
      Invaders.foeShots.forEach(b => { if (!prev.has(b)) { out.shots++; out.seen.push(Math.round(b.x)); } });
      prev = new Set(Invaders.foeShots);
      out.max = Math.max(out.max, Invaders.foeShots.length);
      if (out.firstUfo < 0 && Invaders.ufo) out.firstUfo = Invaders.t;
      if (Invaders.end) break;
    }
    for (let i = 0; i < 60 * 40 && !Invaders.ufo && !Invaders.end; i++) Engine.step(1);
    out.ufoSeen = !!Invaders.ufo;
    const before = Invaders.score;
    Invaders.killUfo();
    out.gain = Invaders.score - before;
    return out;
  }, seed);
  const a = await run(11), b = await run(11);
  assert.deepEqual(a.seen, b.seen, 'to samo ziarno = te same strzały');
  assert.ok(a.max <= 2, 'najwyżej dwa wrogie strzały naraz');
  assert.ok(a.shots >= 3 && a.shots <= 25, 'strzały rzadkie: ' + a.shots + ' w 30 s');
  assert.ok(a.firstUfo > 0, 'ufo pojawia się w ciągu 30 s');
  assert.equal(a.gain, 100, 'ufo warte 100 punktów');
  assert.deepEqual(g.errors, []);
});

test('poziom jungle-2 z automatem: struktura i osiągalność', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await g.page.evaluate(() => { Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), false); });
  const info = await g.page.evaluate(ANALYZE);
  assert.deepEqual(info.errors, [], 'struktura poziomu bez zarzutów');
  assert.equal(info.counts.arcade, 1, 'jeden automat arkadowy');
  assert.equal(info.counts.slot1 || 0, 0, 'jednoręcy bandyci przeniesieni na poziom 3');
  const near = await g.page.evaluate(() => {
    const L = Game.level;
    const a = L.things.find(q => q.type === 'arcade');
    const solid = (x, y) => 'G#B=L'.includes(L.get(x, y));
    const from = Math.floor((a.x - 6) / 16), to = Math.floor((a.x + 30) / 16);
    let grounded = true;
    for (let x = from; x <= to; x++) if (!solid(x, 14) || solid(x, 13) || solid(x, 12)) grounded = false;
    return { grounded };
  });
  assert.ok(near.grounded, 'szafka stoi na gruncie, nad nią wolna przestrzeń');
  assert.deepEqual(g.errors, []);
});

test('poziom jungle-1 z automatami jednorękiego bandyty: struktura i osiągalność', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await g.page.evaluate(() => { Game.start(LEVELS.findIndex(l => l.id === 'jungle-1'), false); });
  const info = await g.page.evaluate(ANALYZE);
  assert.deepEqual(info.errors, [], 'struktura poziomu bez zarzutów');
  assert.equal(info.counts.slot1 + info.counts.slot2, 2, 'dwa automaty jednorękie bandyty');
  const near = await g.page.evaluate(() => {
    const L = Game.level;
    const slots = L.things.filter(q => q.type === 'slot1' || q.type === 'slot2');
    const solid = (x, y) => 'G#B=L'.includes(L.get(x, y));
    let grounded = true, free = true;
    for (const s of slots) {
      const x0 = Math.floor((s.x - 6) / 16), x1 = Math.floor((s.x + 30) / 16);
      for (let x = x0; x <= x1; x++) { if (!solid(x, 12)) grounded = false; for (let y = 8; y <= 11; y++) if (solid(x, y)) free = false; }
    }
    const [a, b] = slots.map(s => THINGS[s.type].box(s));
    return { grounded, free, apart: a.x + a.w <= b.x || b.x + b.w <= a.x };
  });
  assert.ok(near.grounded, 'automaty stoją na ziemi');
  assert.ok(near.free, 'nad automatami jest wolna przestrzeń, nic ich nie zasłania');
  assert.ok(near.apart, 'automaty nie nachodzą na siebie');
  assert.deepEqual(g.errors, []);
});

test('stare zapisy: klucz asteroids nie liczy się do prezentów, invaders tak', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  const r = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-2'), false);
    Save.update(s => { s.lv = { 'jungle-2': { mini: { asteroids: { won: true, best: 1500 } } } }; });
    const old = Game.miniGifts('jungle-2');
    Game.awardMini('invaders', 300, true);
    return { old, now: Game.miniGifts('jungle-2'), names: Game.miniWonNames('jungle-2'), totals: Game.giftTotals().minis };
  });
  assert.equal(r.old, 0, 'wygrana w dawnym Asteroids nie daje prezentów');
  assert.equal(r.now, 5);
  assert.deepEqual(r.names, ['invaders']);
  assert.deepEqual(r.totals, ['invaders']);
  assert.deepEqual(g.errors, []);
});
