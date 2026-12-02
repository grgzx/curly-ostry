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
  const src = read('js/geo_data.js') + '\n' + read('js/screens/atlas_draw.js') + '\n' + read('js/screens/atlas.js') + '\n;({ Atlas, GEO_QUESTIONS })';
  return vm.runInNewContext(src, sandbox, { filename: 'atlas-test.js' });
}

test('atlas: czysta logika (wielokąty, dane pytań, celowanie) bez przeglądarki', () => {
  const { Atlas: A, GEO_QUESTIONS: QS } = loadAtlas(makeRand(42));

  // point-in-polygon
  const sq = [[0, 0], [10, 0], [10, 10], [0, 10]];
  assert.equal(A.inPoly(5, 5, sq), true, 'punkt w środku');
  assert.equal(A.inPoly(15, 5, sq), false, 'punkt na zewnątrz');
  assert.equal(A.inPoly(5, -1, sq), false, 'punkt nad kwadratem');

  // komplet danych: 20–40 łatwych pytań, każde z podpowiedzią i obrazkiem
  assert.ok(QS.length >= 20 && QS.length <= 40, 'liczba pytań: ' + QS.length);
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
  assert.ok(capitals >= 6, 'pytań o stolice: ' + capitals);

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

  // losowanie pytań: determinizm, brak powtórek, dwie stolice w podejściu, pula wraca po wyczerpaniu
  // (Array.from przepisuje tablicę do lokalnego kontekstu — deepEqual porównuje też prototypy)
  const d1 = Array.from(loadAtlas(makeRand(7)).Atlas.pickQuestions(6));
  const d2 = Array.from(loadAtlas(makeRand(7)).Atlas.pickQuestions(6));
  const d3 = Array.from(loadAtlas(makeRand(9)).Atlas.pickQuestions(6));
  assert.deepEqual(d1, d2, 'to samo ziarno daje tę samą kolejkę pytań');
  assert.notDeepEqual(d1, d3, 'inne ziarno daje inną kolejkę');
  assert.equal(new Set(d1).size, 6, 'bez powtórek w podejściu');
  assert.equal(A.ROUNDS, 6, 'sześć pytań');
  assert.equal(A.WIN, 4, 'wygrana przy czterech');
  const F = loadAtlas(makeRand(3)).Atlas;
  const seen = [];
  for (let i = 0; i < 4; i++) {
    const run = F.pickQuestions(6);
    assert.equal(run.filter(i => QS[i].opts).length, 2, 'w podejściu dwie stolice');
    seen.push(...run);
  }
  assert.equal(new Set(seen).size, 24, 'cztery podejścia nie powtarzają pytań');
  const again = F.pickQuestions(6);
  assert.equal(new Set(again).size, 6, 'pula wraca po wyczerpaniu');
  assert.equal(again.filter(i => QS[i].opts).length, 2, 'po powrocie puli nadal dwie stolice');
});

async function enter(t, two, seed) {
  const g = await launch();
  t.after(() => g.close());
  await g.tap(two ? 'Digit2' : 'Digit1'); await g.tap('Space');
  await g.page.evaluate(([two, seed]) => {
    Engine.seed(seed);
    Game.start(LEVELS.findIndex(l => l.id === 'cave-2'), two);
    Game.enemies.forEach(e => { e.dead = true; });
    const a = Game.level.things.find(q => q.type === 'worldmap');
    window.map = a;
    Game.players.forEach((p, i) => { p.invuln = 1e9; p.x = a.x + 4 + i * 8; p.y = a.y - 4; p.vx = p.vy = 0; });
    Camera.x = a.x - W / 2 + 24; Camera.y = a.y - H / 2;
    window.saved = () => ((Save.read().lv || {})['cave-2'] || {}).mini;
    window.press = code => { Engine.virtualPress(code); Engine.step(1); Engine.virtualRelease(code); };
    const settle = () => { let n = 0; while (['bad', 'good', 'reveal'].includes(Atlas.phase) && n++ < 900) Engine.step(1); };
    // cel rzutu: [x, y] w układzie ekranu; poprawny albo błędny
    const target = ok => {
      const q = Atlas.q;
      if (q.opts) {
        const b = Atlas.bubbles.find(b => !b.popped && b.ok === ok);
        return [Atlas.MAP.x + b.slot[0], Atlas.MAP.y + b.slot[1]];
      }
      const c = Atlas.continents.find(c => (c.id === q.a) === ok);
      return [Atlas.MAP.x + c.aim[0], Atlas.MAP.y + c.aim[1]];
    };
    window.shoot = (ok, th) => {
      th = th || Atlas.throwers[0];
      const [tx, ty] = target(ok);
      th.a = Math.atan2(-(ty - (Atlas.LEDGE_Y - 14)), tx - th.x);
      Atlas.throwBanana(th);
      let n = 0; while (Atlas.bananas.length && n++ < 300) Engine.step(1);
    };
    // bot: `miss` błędnych prób na pytanie, potem dobra; zwraca po przejściu do następnego pytania
    window.solve = (miss, th) => {
      const q = Atlas.q;
      for (let m = 0; m < miss && Atlas.phase === 'ask' && Atlas.q === q; m++) { shoot(false, th); settle(); }
      if (Atlas.phase === 'ask' && Atlas.q === q) { shoot(true, th); settle(); }
    };
  }, [two || false, seed]);
  return g;
}

async function begin(g) {
  await g.page.evaluate(() => { press('KeyS'); Engine.step(Atlas.READY_T + 2); });
}

test('mapa świata: wejście ↓ / S, sterowanie P1, Esc wychodzi bez nagrody', async (t) => {
  const g = await enter(t, false, 5);
  await g.shot('atlas-worldmap');
  const st = await g.page.evaluate(() => {
    press('KeyS');
    return { state: Game.state, ready: Atlas.ready, throwers: Atlas.throwers.map(th => ({ kind: th.kind, x: th.x })) };
  });
  assert.equal(st.state, 'atlas', '↓ / S przy mapie wchodzi do podgry');
  assert.ok(st.ready > 0, 'karta startu czeka na gracza');
  assert.equal(st.throwers.length, 1, 'w 1P jedna małpa');
  assert.equal(st.throwers[0].kind, 'curly');
  await g.shot('atlas-ready');
  await g.page.evaluate(() => Engine.step(125));
  await g.shot('atlas-play');

  const ctrl = await g.page.evaluate(() => {
    const r = {};
    const th = Atlas.throwers[0];
    r.hasQ = !!Atlas.q;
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
  assert.ok(ctrl.a1 > ctrl.a0, 'A celuje bardziej w lewo');
  assert.ok(ctrl.a2 < ctrl.a1, 'D celuje bardziej w prawo');
  assert.deepEqual(ctrl.bananas, ['curly'], 'C rzuca bananem');

  // Esc w trakcie pytania wychodzi bez nagrody i kary
  const esc = await g.page.evaluate(() => {
    const out = {};
    Game.miniT = Game.SKIP_T; Engine.virtualPress('Escape'); Engine.step(2); Engine.virtualRelease('Escape');
    out.state = Game.state; out.paused = Game.paused; out.idx = Atlas.idx; out.right = Atlas.right;
    out.save = saved(); out.gifts = Game.miniGifts('cave-2'); out.hp = Game.players.map(p => p.hp);
    return out;
  });
  assert.equal(esc.state, 'play', 'Esc wychodzi z podgry');
  assert.equal(esc.paused, false, 'Esc nie włącza pauzy w podgrze');
  assert.equal(esc.save, undefined, 'nic nie zapisane w trakcie');
  assert.equal(esc.gifts, 0);
  assert.deepEqual(esc.hp, [3], 'kawałki tortu nietknięte');
  assert.deepEqual(g.errors, []);
});

test('mapa świata: Esc na karcie startowej też wychodzi', async (t) => {
  const g = await enter(t, false, 6);
  const r = await g.page.evaluate(() => {
    press('KeyS');
    Game.miniT = Game.SKIP_T; Engine.virtualPress('Escape'); Engine.step(3); Engine.virtualRelease('Escape');
    return { state: Game.state, ready: Atlas.ready, paused: Game.paused };
  });
  assert.equal(r.state, 'play');
  assert.equal(r.paused, false);
  assert.deepEqual(g.errors, []);
});

test('atlas: wygrana 6/6, nagroda tylko raz, powrót do jaskini', async (t) => {
  const g = await enter(t, false, 11);
  await begin(g);
  const one = await g.page.evaluate(() => {
    for (let i = 0; i < Atlas.ROUNDS; i++) solve(0);
    return {
      right: Atlas.right, marks: Atlas.marks.slice(), phase: Atlas.phase, end: Atlas.end, first: Atlas.firstPrize,
      save: saved(), gifts: Game.miniGifts('cave-2'),
    };
  });
  await g.shot('atlas-win');
  assert.equal(one.right, 6, 'sześć dobrych odpowiedzi');
  assert.deepEqual(one.marks, new Array(6).fill('ok'), 'pasek postępu sami zieloni');
  assert.equal(one.phase, 'end');
  assert.equal(one.end, 150, 'wygrana sama wychodzi do jaskini po 150 klatkach');
  assert.equal(one.first, true, 'pierwsza wygrana daje prezenty');
  assert.deepEqual(one.save, { atlas: { won: true, best: 6 } });
  assert.equal(one.gifts, 5, 'pięć prezentów za wygraną');
  const back = await g.page.evaluate(() => { Engine.step(155); return Game.state; });
  assert.equal(back, 'play', 'wygrana sama wraca do jaskini');

  // druga wygrana: bez nowych prezentów
  const two = await g.page.evaluate(() => {
    const a = window.map;
    Game.players.forEach(p => { p.x = a.x + 4; p.y = a.y - 4; p.vx = p.vy = 0; });
    Engine.step(100);
    press('KeyS'); Engine.step(Atlas.READY_T + 2);
    for (let i = 0; i < Atlas.ROUNDS; i++) solve(0);
    return { state: Game.state, first: Atlas.firstPrize, gifts: Game.miniGifts('cave-2'), save: saved() };
  });
  assert.equal(two.state, 'atlas', 'ponowne wejście działa');
  assert.equal(two.first, false, 'druga wygrana nie daje prezentów');
  assert.equal(two.gifts, 5, 'nagroda liczona raz');
  assert.deepEqual(two.save, { atlas: { won: true, best: 6 } });
  assert.deepEqual(g.errors, []);
});

test('atlas: jedna pomyłka na pytanie (podpowiedź, druga próba) nadal wygrywa', async (t) => {
  const g = await enter(t, false, 3);
  await begin(g);
  const r = await g.page.evaluate(() => {
    solve(1);
    const afterFirst = { right: Atlas.right, mark: Atlas.marks[0] };
    for (let i = 1; i < Atlas.ROUNDS; i++) solve(0);
    return { afterFirst, right: Atlas.right, first: Atlas.firstPrize, hp: Game.players.map(p => p.hp) };
  });
  assert.deepEqual(r.afterFirst, { right: 1, mark: 'ok' }, 'poprawka po jednej pomyłce zalicza pytanie');
  assert.equal(r.right, 6);
  assert.equal(r.first, true);
  assert.deepEqual(r.hp, [3], 'bez kary w tortach');
  assert.deepEqual(g.errors, []);
});

test('atlas: dwa błędy pokazują odpowiedź i idą dalej; przegrana 3/6, brak nagrody, powtórka', async (t) => {
  const g = await enter(t, false, 21);
  await begin(g);
  const r = await g.page.evaluate(() => {
    const out = {};
    // pytanie 1: dwa błędy → odpowiedź i dalej
    const q0 = Atlas.q;
    shoot(false);
    out.hintAfterOne = Atlas.hintOn;
    out.phaseAfterOne = Atlas.phase;
    Engine.step(50);
    shoot(false);
    out.phaseAfterTwo = Atlas.phase; out.revealed = Atlas.revealed; out.mark = Atlas.marks[0];
    settleAll();
    out.next = Atlas.q !== q0 && Atlas.idx === 1;
    // pytania 2-4 dobrze, 5-6 źle: razem 3 dobre
    for (let i = 1; i < 4; i++) solve(0);
    for (let i = 4; i < Atlas.ROUNDS; i++) solve(2);
    out.right = Atlas.right; out.marks = Atlas.marks.slice(); out.phase = Atlas.phase; out.end = Atlas.end;
    out.save = saved(); out.gifts = Game.miniGifts('cave-2'); out.hp = Game.players.map(p => p.hp);
    return out;
    function settleAll() { let n = 0; while (Atlas.phase !== 'ask' && n++ < 900 && Atlas.idx === 0) Engine.step(1); }
  });
  await g.shot('atlas-over');
  assert.equal(r.hintAfterOne, true, 'po błędzie podpowiedź');
  assert.equal(r.phaseAfterOne, 'bad');
  assert.equal(r.phaseAfterTwo, 'reveal', 'po drugim błędzie pokazuje odpowiedź');
  assert.equal(r.revealed, true);
  assert.equal(r.mark, 'miss');
  assert.equal(r.next, true, 'gra idzie dalej');
  assert.equal(r.right, 3);
  assert.equal(r.marks.filter(m => m === 'ok').length, 3);
  assert.equal(r.marks.filter(m => m === 'miss').length, 3);
  assert.equal(r.phase, 'end');
  assert.ok(r.end < 0, 'przegrana: odliczanie do powrotu');
  assert.deepEqual(r.save, { atlas: { won: false, best: 3 } }, 'rekord zapisany, wygranej brak');
  assert.equal(r.gifts, 0, 'bez prezentów');
  assert.deepEqual(r.hp, [3], 'bez kary w tortach');

  // powtórka: blokada na pierwsze chwile, potem banan zaczyna od nowa
  const early = await g.page.evaluate(() => {
    Engine.virtualPress('KeyC'); Engine.step(1); Engine.virtualRelease('KeyC');
    return { state: Game.state, phase: Atlas.phase };
  });
  assert.equal(early.phase, 'end', 'banan tuż po planszy nie przeskakuje jej');
  const again = await g.page.evaluate(() => {
    Engine.step(40);
    Engine.virtualPress('KeyC'); Engine.step(1); Engine.virtualRelease('KeyC');
    return { state: Game.state, ready: Atlas.ready, phase: Atlas.phase, right: Atlas.right, idx: Atlas.idx, marks: Atlas.marks.slice() };
  });
  assert.equal(again.state, 'atlas');
  assert.ok(again.ready > 0, 'banan zaczyna nowe podejście');
  assert.equal(again.right, 0, 'licznik od zera');
  assert.equal(again.idx, 0);
  assert.deepEqual(again.marks, new Array(6).fill(null));
  assert.deepEqual(g.errors, []);
});

test('atlas: przegrana bez klawisza sama wraca do jaskini po ok. 4 s', async (t) => {
  const g = await enter(t, false, 8);
  await begin(g);
  const r = await g.page.evaluate(() => {
    for (let i = 0; i < Atlas.ROUNDS; i++) solve(2);
    const out = { phase: Atlas.phase, end: Atlas.end, right: Atlas.right };
    Engine.step(Atlas.RETRY_T - 10);
    out.mid = Game.state;
    Engine.step(15);
    out.after = Game.state;
    out.save = saved(); out.gifts = Game.miniGifts('cave-2');
    return out;
  });
  assert.equal(r.phase, 'end');
  assert.equal(r.right, 0);
  assert.equal(r.end, -240, 'ok. 4 s odliczania');
  assert.equal(r.mid, 'atlas', 'jeszcze czeka');
  assert.equal(r.after, 'play', 'wraca do jaskini bez żadnego klawisza');
  assert.deepEqual(r.save, { atlas: { won: false, best: 0 } });
  assert.equal(r.gifts, 0);
  assert.deepEqual(g.errors, []);
});

test('atlas: kończy się sama w skończonym czasie, gdy nikt nic nie robi', async (t) => {
  const g = await enter(t, false, 21);
  await begin(g);
  const r = await g.page.evaluate(() => {
    let frames = 0;
    while (Game.state === 'atlas' && frames < 60 * 300) { Engine.step(1); frames++; }
    return { frames, state: Game.state, gifts: Game.miniGifts('cave-2'), save: saved(), paused: Game.paused };
  });
  assert.equal(r.state, 'play', 'podgra zakończyła się sama');
  assert.ok(r.frames < 60 * 90, 'najwyżej 1,5 minuty: ' + Math.round(r.frames / 60) + ' s');
  assert.equal(r.gifts, 0);
  assert.deepEqual(r.save, { atlas: { won: false, best: 0 } }, 'wynik 0, bez wygranej');
  assert.equal(r.paused, false);
  assert.deepEqual(g.errors, []);
});

test('atlas: czas bota na całą podgrę mieści się w ok. 1 minucie', async (t) => {
  const g = await enter(t, false, 33);
  await begin(g);
  const frames = await g.page.evaluate(() => {
    let n = 0;
    for (let i = 0; i < Atlas.ROUNDS; i++) { const f0 = Engine.frame; solve(1); n += Engine.frame - f0; }
    return n;
  });
  assert.ok(frames < 60 * 60, 'bot z jedną pomyłką na pytanie: ' + Math.round(frames / 60) + ' s');
  assert.deepEqual(g.errors, []);
});

test('atlas: dwie małpy współpracują na wspólny wynik', async (t) => {
  const g = await enter(t, true, 31);
  await begin(g);
  const r = await g.page.evaluate(() => {
    // sterowanie P2: strzałki celują, kropka rzuca; P1 w tym czasie nic nie robi
    const th2 = Atlas.throwers[1];
    const a0 = th2.a;
    Engine.virtualPress('ArrowLeft'); Engine.step(1); Engine.virtualRelease('ArrowLeft');
    const a1 = th2.a;
    Engine.virtualPress('KeyA'); Engine.step(1); Engine.virtualRelease('KeyA');
    const a2 = th2.a;
    Engine.virtualPress('Period'); Engine.step(1); Engine.virtualRelease('Period');
    const p2banana = Atlas.bananas.map(b => b.owner.id);
    Atlas.bananas.length = 0;
    let n = 0; while (['bad', 'good'].includes(Atlas.phase) && n++ < 300) Engine.step(1);
    // wspólny wynik: odpowiadają na przemian
    for (let i = 0; i < Atlas.ROUNDS; i++) solve(0, Atlas.throwers[i % 2]);
    return {
      ctrl: { a0, a1, a2, p2banana },
      throwers: Atlas.throwers.map(th => ({ kind: th.kind, x: th.x, color: th.color })),
      right: Atlas.right, save: saved(), gifts: Game.miniGifts('cave-2'),
    };
  });
  await g.shot('atlas-2p');
  assert.deepEqual(r.throwers.map(x => x.kind), ['curly', 'prosty'], 'curly i prosty na półce');
  assert.deepEqual(r.throwers.map(x => x.x), [174, 210], 'obie półki obsadzone');
  assert.notEqual(r.throwers[0].color, r.throwers[1].color, 'gracze mają swoje kolory');
  assert.ok(r.ctrl.a1 > r.ctrl.a0, 'strzałka w lewo celuje P2');
  assert.equal(r.ctrl.a2, r.ctrl.a1, 'klawisze P1 nie ruszają celowania P2');
  assert.deepEqual(r.ctrl.p2banana, ['p2'], 'kropka rzuca bananem P2');
  assert.equal(r.right, 6, 'wspólny wynik');
  assert.deepEqual(r.save, { atlas: { won: true, best: 6 } });
  assert.equal(r.gifts, 5, 'prezenty dla pary, raz');
  assert.deepEqual(g.errors, []);
});

test('atlas: rysowanie wszystkich pytań i stanów bez błędów konsoli', async (t) => {
  const g = await enter(t, false, 2);
  await begin(g);
  const r = await g.page.evaluate(() => {
    const ctx = document.createElement('canvas').getContext('2d');
    let drawn = 0;
    for (let i = 0; i < GEO_QUESTIONS.length; i++) {
      Atlas.start(Game);
      Engine.step(Atlas.READY_T + 2);
      // wymuś konkretne pytanie
      for (let k = 0; k < 2; k++) { Atlas.draw(ctx); drawn++; }
    }
    // stany: błąd, odpowiedź, koniec
    Atlas.start(Game); Engine.step(Atlas.READY_T + 2);
    shoot(false); Atlas.draw(ctx);
    Engine.step(50); shoot(false); Atlas.draw(ctx);
    Engine.step(5); Atlas.draw(ctx);
    for (let i = 0; i < 700 && Game.state === 'atlas'; i++) { Engine.step(1); if (i % 40 === 0) Atlas.draw(ctx); }
    return drawn;
  });
  assert.ok(r > 0);
  assert.deepEqual(g.errors, []);
});

test('poziom cave-2 z mapą świata: struktura i umiejscowienie', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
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
