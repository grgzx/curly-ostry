const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

// Replika losowania z js/core/engine.js — deterministyczne pytania bez przeglądarki
function makeRand(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}

function loadAtlas(randFn) {
  const sandbox = { Engine: { rand: randFn }, W: 384, H: 216 };
  const src = read('js/geo_data.js') + '\n' + read('js/screens/atlas.js') + '\n;({ Atlas, GEO_QUESTIONS })';
  return vm.runInNewContext(src, sandbox, { filename: 'atlas-test.js' });
}

test('atlas: czysta logika (wielokąty, dane pytań, celowanie) bez przeglądarki', () => {
  const { Atlas: A, GEO_QUESTIONS: QS } = loadAtlas(makeRand(42));

  // point-in-polygon
  const sq = [[0, 0], [10, 0], [10, 10], [0, 10]];
  assert.equal(A.inPoly(5, 5, sq), true, 'punkt w środku');
  assert.equal(A.inPoly(15, 5, sq), false, 'punkt na zewnątrz');
  assert.equal(A.inPoly(5, -1, sq), false, 'punkt nad kwadratem');

  // komplet danych: 30–40 pytań, każde z podpowiedzią i obrazkiem
  assert.ok(QS.length >= 30 && QS.length <= 40, 'liczba pytań: ' + QS.length);
  const ids = new Set(A.continents.map(c => c.id));
  const icons = new Set(A.iconKeys), flags = new Set(A.flagList);
  let capitals = 0;
  for (const q of QS) {
    assert.ok(typeof q.q === 'string' && q.q.length >= 5, 'treść pytania: ' + q.q);
    assert.ok(typeof q.hint === 'string' && q.hint.length >= 3, 'podpowiedź do: ' + q.q);
    if (q.opts) {
      capitals++;
      assert.equal(q.opts.length, 3, 'trzy opcje: ' + q.q);
      assert.equal(new Set(q.opts).size, 3, 'opcje unikalne: ' + q.q);
      assert.ok(q.opts.includes(q.a), 'poprawna odpowiedź w opcjach: ' + q.q);
      assert.ok(flags.has(q.flag), 'znana flaga: ' + q.flag);
    } else {
      assert.ok(ids.has(q.a), 'odpowiedź to kontynent: ' + q.a);
    }
    if (q.flag) assert.ok(flags.has(q.flag), 'znana flaga: ' + q.flag);
    if (q.icon) assert.ok(icons.has(q.icon), 'znana ikona: ' + q.icon);
    assert.ok(q.flag || q.icon, 'pytanie z obrazkiem: ' + q.q);
  }
  assert.ok(capitals >= 10, 'pytań o stolice: ' + capitals);

  // kontynenty: center i aim leżą w swoim kontynencie, geometria w panelu
  assert.equal(A.continents.length, 7, 'siedem kontynentów');
  for (const c of A.continents) {
    assert.equal(A.hitPanel(c.center[0], c.center[1]), c, c.id + ': center w kontynencie');
    assert.equal(A.hitPanel(c.aim[0], c.aim[1]), c, c.id + ': aim trafialny od razu');
    for (const s of c.shapes) for (const [x, y] of s.pts) {
      assert.ok(x >= 0 && x <= A.MAP.w && y >= 0 && y <= A.MAP.h, c.id + ': geometria w panelu');
    }
  }

  // kluczowa zasada gry: prosty rzut z każdej półki trafia w każdy cel,
  // żaden kontynent nie zasłania celu innego kontynentu ani bąbla
  const spots = [...A.spots1, ...A.spots2];
  const hands = spots.map(x => [x - A.MAP.x, A.LEDGE_Y - 14 - A.MAP.y]);
  for (const c of A.continents) {
    for (const [hx, hy] of hands) {
      const blk = A.shotBlocked(hx, hy, c.aim[0], c.aim[1], c.id);
      assert.equal(blk, null, c.id + ' zasłonięty z x=' + (hx + A.MAP.x) + ' przez ' + (blk && blk.id));
    }
  }
  for (const [sx, sy] of A.BUBBLE_SLOTS) {
    assert.equal(A.hitPanel(sx, sy), null, 'bąbel (' + sx + ',' + sy + ') wisi nad oceanem');
    for (const [hx, hy] of hands) {
      const blk = A.shotBlocked(hx, hy, sx, sy, null);
      assert.equal(blk, null, 'bąbel (' + sx + ',' + sy + ') zasłonięty przez ' + (blk && blk.id));
    }
  }
  // zasłanianie działa w obie strony: ten konkret rzutu musi się o coś zahaczyć
  const blk = A.shotBlocked(150, 146, 24, 18, 'ameryka-polnocna');
  assert.ok(blk && blk.id === 'ameryka-poludniowa', 'rzut z lewej do góry Ameryki zahacza o Amerykę Południową');

  // losowanie pytań: determinizm, brak powtórek, pula wraca po wyczerpaniu
  // (Array.from przepisuje tablicę do lokalnego kontekstu — deepEqual porównuje też prototypy)
  const d1 = Array.from(loadAtlas(makeRand(7)).Atlas.pickQuestions(10));
  const d2 = Array.from(loadAtlas(makeRand(7)).Atlas.pickQuestions(10));
  const d3 = Array.from(loadAtlas(makeRand(9)).Atlas.pickQuestions(10));
  assert.deepEqual(d1, d2, 'to samo ziarno daje tę samą kolejkę pytań');
  assert.notDeepEqual(d1, d3, 'inne ziarno daje inną kolejkę');
  assert.equal(new Set(d1).size, 10, 'bez powtórek w podejściu');
  const F = loadAtlas(makeRand(3)).Atlas;
  const seen = [];
  for (let i = 0; i < 4; i++) seen.push(...F.pickQuestions(10));
  assert.equal(new Set(seen).size, 40, 'cztery podejścia wyczerpują pulę bez powtórek');
  const again = F.pickQuestions(10);
  assert.equal(new Set(again).size, 10, 'pula wraca po wyczerpaniu');
});

test('mapa świata: wejście ↓ / S, sterowanie P1, Esc bez nagrody i bez kary', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'cave-2'), false);
    Game.enemies.forEach(e => e.dead = true);
    const a = Game.level.things.find(q => q.type === 'worldmap');
    const p = Game.players[0];
    p.x = a.x + 4; p.y = a.y - 4; p.vx = 0; p.vy = 0; p.invuln = 1e9;
    Camera.x = a.x - W / 2 + 24; Camera.y = a.y - H / 2;
  });
  await g.shot('atlas-worldmap');
  await g.tap('KeyS');
  await g.wait(100);
  const st = await g.page.evaluate(() => ({
    state: Game.state,
    ready: Atlas.ready,
    throwers: Atlas.throwers.map(th => ({ kind: th.kind, x: th.x })),
  }));
  assert.equal(st.state, 'atlas', '↓ / S przy mapie wchodzi do podgry');
  assert.ok(st.ready > 0, 'karta startu czeka na gracza');
  assert.equal(st.throwers.length, 1, 'w 1P jedna małpa');
  assert.equal(st.throwers[0].kind, 'curly');
  await g.shot('atlas-ready');
  await g.step(125);
  await g.shot('atlas-play');

  const ctrl = await g.page.evaluate(() => {
    const r = {};
    const th = Atlas.throwers[0];
    r.hasQ = !!Atlas.q;
    r.opts = !!(Atlas.q && Atlas.q.opts);
    r.a0 = th.a;
    Engine.virtualPress('KeyA'); Engine.step(6); Engine.virtualRelease('KeyA');
    r.a1 = th.a;
    Engine.virtualPress('KeyD'); Engine.step(6); Engine.virtualRelease('KeyD');
    r.a2 = th.a;
    Engine.virtualPress('KeyC'); Engine.step(1); Engine.virtualRelease('KeyC');
    r.bananas = Atlas.bananas.map(b => b.owner.kind);
    return r;
  });
  assert.ok(ctrl.hasQ, 'pytanie gotowe po odliczaniu');
  assert.equal(typeof ctrl.opts, 'boolean', 'pytanie ma określony typ');
  assert.ok(ctrl.a1 > ctrl.a0, 'A celuje bardziej w lewo');
  assert.ok(ctrl.a2 < ctrl.a1, 'D celuje bardziej w prawo');
  assert.deepEqual(ctrl.bananas, ['curly'], 'C rzuca bananem');

  await g.tap('Escape');
  await g.wait(100);
  const after = await g.page.evaluate(() => ({
    state: Game.state,
    mini: ((Save.read().lv || {})['cave-2'] || {}).mini,
    gifts: Game.miniGifts('cave-2'),
    hp: Game.players.map(p => p.hp),
  }));
  assert.equal(after.state, 'play', 'Esc wraca do jaskini');
  assert.equal(after.mini, undefined, 'Esc nie zapisuje wyniku');
  assert.equal(after.gifts, 0, 'bez nagrody i bez kary');
  assert.deepEqual(after.hp, [3], 'kawałki tortu nietknięte');
  assert.deepEqual(g.errors, []);
});

test('atlas: wygrana 10/10 zapisuje nagrodę tylko za pierwszą', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  const one = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'cave-2'), false);
    Engine.seed(11);
    Atlas.start(Game);
    Game.state = 'atlas';
    const th = Atlas.throwers[0];
    for (let i = 0; i < 125; i++) Atlas.update(Game);
    const hy = Atlas.LEDGE_Y - 14;
    for (let r = 0; r < Atlas.ROUNDS; r++) {
      const q = Atlas.q;
      let tx, ty;
      if (q.opts) { const b = Atlas.bubbles.find(b => b.ok); tx = Atlas.MAP.x + b.slot[0]; ty = Atlas.MAP.y + b.slot[1]; }
      else { const c = Atlas.continents.find(c => c.id === q.a); tx = Atlas.MAP.x + c.aim[0]; ty = Atlas.MAP.y + c.aim[1]; }
      th.a = Math.atan2(-(ty - hy), tx - th.x);
      Atlas.throwBanana(th);
      let guard = 0;
      while (Atlas.phase === 'ask' && guard++ < 900) Atlas.update(Game);
      if (Atlas.phase !== 'good') throw new Error('runda ' + r + ': banana nie trafił, phase=' + Atlas.phase);
      while (Atlas.phase === 'good') Atlas.update(Game);
    }
    return {
      right: Atlas.right,
      marks: Atlas.marks.slice(),
      save: ((Save.read().lv || {})['cave-2'] || {}).mini,
      first: Atlas.firstPrize,
      end: Atlas.end,
      phase: Atlas.phase,
    };
  });
  await g.shot('atlas-win');
  assert.equal(one.right, 10, 'dziesięć dobrych odpowiedzi');
  assert.deepEqual(one.marks, new Array(10).fill('ok'), 'pasek postępu sami zieloni');
  assert.deepEqual(one.save, { atlas: { won: true, best: 10 } }, 'wynik i wygrana w zapisie');
  assert.equal(one.first, true, 'pierwsza wygrana daje prezenty');
  assert.equal(one.end, 150, 'wygrana sama wychodzi do jaskini po 150 klatkach');
  assert.equal(one.phase, 'end');
  assert.equal(await g.page.evaluate(() => Game.miniGifts('cave-2')), 3, 'trzy prezenty za wygraną');

  const two = await g.page.evaluate(() => {
    Engine.seed(12);
    Atlas.start(Game);
    Game.state = 'atlas';
    const th = Atlas.throwers[0];
    for (let i = 0; i < 125; i++) Atlas.update(Game);
    const hy = Atlas.LEDGE_Y - 14;
    for (let r = 0; r < Atlas.ROUNDS; r++) {
      const q = Atlas.q;
      let tx, ty;
      if (q.opts) { const b = Atlas.bubbles.find(b => b.ok); tx = Atlas.MAP.x + b.slot[0]; ty = Atlas.MAP.y + b.slot[1]; }
      else { const c = Atlas.continents.find(c => c.id === q.a); tx = Atlas.MAP.x + c.aim[0]; ty = Atlas.MAP.y + c.aim[1]; }
      th.a = Math.atan2(-(ty - hy), tx - th.x);
      Atlas.throwBanana(th);
      let guard = 0;
      while (Atlas.phase === 'ask' && guard++ < 900) Atlas.update(Game);
      while (Atlas.phase === 'good') Atlas.update(Game);
    }
    return { save: ((Save.read().lv || {})['cave-2'] || {}).mini, first: Atlas.firstPrize, gifts: Game.miniGifts('cave-2') };
  });
  assert.deepEqual(two.save, { atlas: { won: true, best: 10 } }, 'rekord zostaje, wygrana się nie dubluje');
  assert.equal(two.first, false, 'druga wygrana nie daje prezentów');
  assert.equal(two.gifts, 3, 'nagroda liczona raz');
  assert.deepEqual(g.errors, []);
});

test('atlas: przegrana 7/10, podpowiedź po dwóch pomyłkach, Spacja zaczyna od nowa', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  const r = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'cave-2'), false);
    Engine.seed(21);
    Atlas.start(Game);
    Game.state = 'atlas';
    const th = Atlas.throwers[0];
    for (let i = 0; i < 125; i++) Atlas.update(Game);
    const hy = Atlas.LEDGE_Y - 14;
    const aimAt = (tx, ty) => { th.a = Math.atan2(-(ty - hy), tx - th.x); Atlas.throwBanana(th); };
    const correct = () => {
      const q = Atlas.q;
      if (q.opts) { const b = Atlas.bubbles.find(b => b.ok); aimAt(Atlas.MAP.x + b.slot[0], Atlas.MAP.y + b.slot[1]); }
      else { const c = Atlas.continents.find(c => c.id === q.a); aimAt(Atlas.MAP.x + c.aim[0], Atlas.MAP.y + c.aim[1]); }
    };
    const wrong = () => {
      const q = Atlas.q;
      if (q.opts) { const b = Atlas.bubbles.find(b => !b.ok && !b.popped); aimAt(Atlas.MAP.x + b.slot[0], Atlas.MAP.y + b.slot[1]); }
      else { const c = Atlas.continents.find(c => c.id !== q.a); aimAt(Atlas.MAP.x + c.aim[0], Atlas.MAP.y + c.aim[1]); }
    };
    const settle = () => {
      let guard = 0;
      while (Atlas.phase === 'ask' && guard++ < 900) Atlas.update(Game);
      while (Atlas.phase === 'bad' || Atlas.phase === 'good') Atlas.update(Game);
    };
    let hintSeen = false;
    for (let round = 0; round < Atlas.ROUNDS; round++) {
      if (round < 7) { correct(); settle(); continue; }
      wrong(); settle();
      if (round === 7) { wrong(); settle(); hintSeen = Atlas.hintOn; }
      correct(); settle();
    }
    return {
      right: Atlas.right,
      marks: Atlas.marks.slice(),
      hintSeen,
      phase: Atlas.phase,
      end: Atlas.end,
      save: ((Save.read().lv || {})['cave-2'] || {}).mini,
      gifts: Game.miniGifts('cave-2'),
    };
  });
  await g.shot('atlas-over');
  assert.equal(r.right, 7, 'siedem dobrych odpowiedzi za pierwszym razem');
  assert.equal(r.marks.filter(m => m === 'ok').length, 7, 'pasek: 7 zielonych');
  assert.equal(r.marks.filter(m => m === 'miss').length, 3, 'pasek: 3 czerwone');
  assert.equal(r.hintSeen, true, 'po dwóch pomyłkach z rzędu włącza się podpowiedź');
  assert.equal(r.phase, 'end');
  assert.ok(r.end < 0, 'przegrana czeka na Spację');
  assert.deepEqual(r.save, { atlas: { won: false, best: 7 } }, 'rekord zapisany, wygranej brak');
  assert.equal(r.gifts, 0, 'bez prezentów');
  const again = await g.page.evaluate(() => {
    Engine.virtualPress('Space'); Atlas.update(Game); Engine.virtualRelease('Space');
    return { ready: Atlas.ready, phase: Atlas.phase, right: Atlas.right };
  });
  assert.ok(again.ready > 0, 'Spacja zaczyna nowe podejście');
  assert.equal(again.right, 0, 'licznik startuje od zera');
  assert.deepEqual(g.errors, []);
});

test('atlas: dwie małpy współpracują na wspólny wynik', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit2');
  const r = await g.page.evaluate(() => {
    Game.start(LEVELS.findIndex(l => l.id === 'cave-2'), true);
    Engine.seed(31);
    Atlas.start(Game);
    Game.state = 'atlas';
    while (Atlas.ready > 0) Atlas.update(Game);
    // sterowanie P2: strzałki celują, kropka rzuca; P1 w tym czasie nic nie robi
    const th1 = Atlas.throwers[0], th2 = Atlas.throwers[1];
    const a0 = th2.a;
    Engine.virtualPress('ArrowLeft'); Atlas.update(Game); Engine.virtualRelease('ArrowLeft');
    const a1 = th2.a;
    Engine.virtualPress('KeyA'); Atlas.update(Game); Engine.virtualRelease('KeyA');
    const a2 = th2.a;
    Engine.virtualPress('Period'); Atlas.update(Game); Engine.virtualRelease('Period');
    const p2banana = Atlas.bananas.map(b => b.owner.id);
    Atlas.bananas.length = 0; // banan ze sprawdzenia sterowania znika, niczego nie trafia
    while (Atlas.phase === 'bad' || Atlas.phase === 'good') Atlas.update(Game);
    for (let round = 0; round < Atlas.ROUNDS; round++) {
      const q = Atlas.q;
      let tx, ty;
      if (q.opts) { const b = Atlas.bubbles.find(b => b.ok); tx = Atlas.MAP.x + b.slot[0]; ty = Atlas.MAP.y + b.slot[1]; }
      else { const c = Atlas.continents.find(c => c.id === q.a); tx = Atlas.MAP.x + c.aim[0]; ty = Atlas.MAP.y + c.aim[1]; }
      th2.a = Math.atan2(-(ty - (Atlas.LEDGE_Y - 14)), tx - th2.x);
      Atlas.throwBanana(th2);
      let g2 = 0;
      while (Atlas.phase === 'ask' && g2++ < 900) Atlas.update(Game);
      while (Atlas.phase === 'good') Atlas.update(Game);
    }
    return {
      ctrl: { a0, a1, a2, p2banana },
      throwers: Atlas.throwers.map(th => ({ kind: th.kind, x: th.x, color: th.color })),
      right: Atlas.right,
      save: ((Save.read().lv || {})['cave-2'] || {}).mini,
      gifts: Game.miniGifts('cave-2'),
    };
  });
  await g.shot('atlas-2p');
  assert.deepEqual(r.throwers.map(x => x.kind), ['curly', 'prosty'], 'curly i prosty na półce');
  assert.deepEqual(r.throwers.map(x => x.x), [174, 210], 'obie półki obsadzone');
  assert.notEqual(r.throwers[0].color, r.throwers[1].color, 'gracze mają swoje kolory');
  assert.ok(r.ctrl.a1 > r.ctrl.a0, 'strzałka w lewo celuje P2');
  assert.equal(r.ctrl.a2, r.ctrl.a1, 'klawisze P1 nie ruszają celowania P2');
  assert.deepEqual(r.ctrl.p2banana, ['p2'], 'kropka rzuca bananem P2');
  assert.equal(r.right, 10, 'wynik wspólny: P2 nazbierał 10 za dwójkę');
  assert.deepEqual(r.save, { atlas: { won: true, best: 10 } });
  assert.equal(r.gifts, 3, 'prezenty dla pary, raz');
  assert.deepEqual(g.errors, []);
});

test('poziom cave-2 z mapą świata: struktura i umiejscowienie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1');
  await g.page.evaluate(() => { Game.start(LEVELS.findIndex(l => l.id === 'cave-2'), false); });
  const info = await g.page.evaluate(ANALYZE);
  assert.deepEqual(info.errors, [], 'struktura poziomu bez zarzutów');
  assert.equal(info.counts.worldmap, 1, 'jedna mapa świata');
  assert.ok(info.reach.worldmap, 'mapa osiągalna');
  const pos = await g.page.evaluate(() => {
    const t = Game.level.things.find(q => q.type === 'worldmap');
    const arena = Game.level.things.find(q => q.type === 'arena');
    const candle = Game.level.things.find(q => q.type === 'candle');
    return {
      x: Math.round(t.x / TS), y: Math.round(t.y / TS), w: Game.level.w,
      arenaX: Math.round(arena.x / TS), candleX: Math.round(candle.x / TS),
    };
  });
  assert.ok(pos.x > pos.w / 3 && pos.x < 2 * pos.w / 3, 'mapa w środkowej jednej trzeciej poziomu');
  assert.ok(pos.x < pos.arenaX - 30, 'mapa daleko przed areną Rekina');
  assert.equal(pos.arenaX, 260, 'arena na swoim miejscu');
  assert.equal(pos.candleX, 281, 'świeczka na swoim miejscu');
  assert.deepEqual(g.errors, []);
});
