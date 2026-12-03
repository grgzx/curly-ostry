const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');

const root = path.join(__dirname, '..');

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

function loadData() {
  const src = fs.readFileSync(path.join(root, 'js/screens/fractions_data.js'), 'utf8') + '\n;FractionData';
  return vm.runInNewContext(src, {}, { filename: 'fractions-data-test.js' });
}

test('ułamki: generator pytań (poprawność, trudność, brak powtórzeń, różne odpowiedzi)', () => {
  const FD = loadData();
  const tiers = new Set();
  const kinds = { pick: 0, choice: 0 };
  for (let seed = 1; seed <= 400; seed++) {
    const rand = makeRand(seed);
    const qs = FD.makeQuestions(rand, FD.COUNT, null);
    assert.equal(qs.length, 5, 'pięć pytań');
    assert.equal(new Set(qs.map(q => q.key)).size, 5, 'bez powtórzeń w podejściu (ziarno ' + seed + ')');
    const order = Array.from(qs, q => q.tier);
    assert.deepEqual(order, order.slice().sort((a, b) => a - b), 'trudność rośnie');
    assert.deepEqual(order, [0, 0, 1, 1, 2], 'plan: 2 łatwe, 2 średnie, 1 trudne');
    for (const q of qs) {
      tiers.add(q.tier); kinds[q.kind]++;
      assert.ok(q.lines.length >= 1 && q.lines.every(l => l.length > 3), 'treść: ' + q.key);
      assert.ok(q.hint.length > 10 && q.solution.length > 10, 'podpowiedź i rozwiązanie: ' + q.key);
      assert.ok(Array.isArray(q.bars) && q.bars.length >= 1, 'paski do podpowiedzi: ' + q.key);
      if (q.kind === 'pick') {
        assert.ok(q.n >= 2 && q.n <= 12, 'od 2 do 12 kawałków: ' + q.key + ' n=' + q.n);
        assert.ok(Number.isInteger(q.k) && q.k >= 1 && q.k < q.n, 'k całkowite i mniejsze od n: ' + q.key + ' k=' + q.k);
      } else {
        assert.equal(q.options.length, 3, 'trzy odpowiedzi: ' + q.key);
        assert.equal(new Set(q.options).size, 3, 'odpowiedzi różne tekstem: ' + q.key + ' ' + q.options);
        assert.equal(new Set(q.vals.map(v => v.toFixed(6))).size, 3, 'odpowiedzi różne wartością: ' + q.key + ' ' + q.options);
        assert.ok(q.answer >= 0 && q.answer < 3, 'indeks poprawnej');
        assert.ok(Math.abs(q.vals[q.answer] - q.ans) < 1e-9, 'poprawna odpowiedź zgodna z wartością: ' + q.key);
        const same = q.vals.filter(v => Math.abs(v - q.ans) < 1e-9).length;
        assert.equal(same, 1, 'dokładnie jedna dobra odpowiedź: ' + q.key);
      }
    }
  }
  assert.deepEqual([...tiers].sort(), [0, 1, 2], 'wszystkie poziomy trudności występują');
  assert.ok(kinds.pick > 100 && kinds.choice > 100, 'oba rodzaje pytań');
});

test('ułamki: obliczenia pytań zgadzają się z treścią (próbki ręcznie)', () => {
  const FD = loadData();
  const all = [];
  for (let seed = 1; seed <= 400; seed++) for (const q of FD.makeQuestions(makeRand(seed), 5, null)) all.push(q);
  const find = re => all.find(q => re.test(q.lines.join(' ')));
  const q1 = find(/^Zaznacz 3\/4 tortu/);
  assert.ok(q1 && q1.k === q1.n * 3 / 4, 'trzy czwarte');
  const q2 = find(/Zaznacz 25% tortu/);
  assert.ok(q2 && q2.k === q2.n / 4, '25% to ćwiartka');
  const q3 = find(/^1\/4 \+ 1\/3/);
  if (q3) assert.equal(q3.options[q3.answer], '7/12');
  const q4 = find(/Co jest większe: 1\/3 czy 1\/4/) || find(/Co jest większe: 1\/4 czy 1\/3/);
  if (q4) assert.equal(q4.options[q4.answer], '1/3');
  // dodawanie: weryfikujemy każdą wygenerowaną sumę niezależnie
  let sums = 0;
  for (const q of all) {
    const m = /^(\d+)\/(\d+) \+ (\d+)\/(\d+) = \?$/.exec(q.lines[0]);
    if (!m) continue;
    sums++;
    const v = m[1] / m[2] + m[3] / m[4];
    assert.ok(Math.abs(q.ans - v) < 1e-9, 'suma ' + q.lines[0]);
    assert.ok(v <= 1, 'suma nie większa od całego tortu: ' + q.lines[0]);
  }
  assert.ok(sums > 20, 'są pytania z dodawaniem różnych mianowników');
  // porównania
  for (const q of all) {
    const m = /^Co jest większe: (\d+)\/(\d+) czy (\d+)\/(\d+)\?$/.exec(q.lines[0]);
    if (!m) continue;
    const a = m[1] / m[2], b = m[3] / m[4];
    assert.notEqual(a, b, 'nierówne ułamki w porównaniu');
    if (q.options[q.answer] === 'tyle samo') assert.fail('tyle samo nie bywa dobrą odpowiedzią');
    const [x, y] = q.options[q.answer].split('/').map(Number);
    assert.ok(Math.abs(x / y - Math.max(a, b)) < 1e-9, 'większy ułamek: ' + q.lines[0]);
  }
  // zadania słowne i procenty z kawałków
  const word = all.find(q => /Ile kawałków zostało/.test(q.lines.join(' ')));
  assert.ok(word && word.ans >= 1, 'zadanie słowne');
  const half = all.find(q => /Zaznacz połowę z/.test(q.lines[0]));
  assert.ok(half && Number.isInteger(half.k), 'połowa z ułamka');
});

test('ułamki: unikanie pytań z poprzedniego podejścia i determinizm', () => {
  const FD = loadData();
  const a1 = FD.makeQuestions(makeRand(5), 5, null).map(q => q.key);
  const a2 = FD.makeQuestions(makeRand(5), 5, null).map(q => q.key);
  assert.deepEqual(a1, a2, 'to samo ziarno, te same pytania');
  let overlap = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const first = FD.makeQuestions(makeRand(seed), 5, null);
    const next = FD.makeQuestions(makeRand(seed + 1000), 5, new Set(first.map(q => q.key)));
    overlap += next.filter(q => first.some(f => f.key === q.key)).length;
  }
  assert.ok(overlap < 40, 'powtórka rzadko zaczyna od tych samych pytań: ' + overlap);
  // sliceAt: numeracja kawałków od góry zgodnie z ruchem wskazówek
  assert.equal(FD.sliceAt(0, -10, 4, 50, 0), 0, 'góra = kawałek 0');
  assert.equal(FD.sliceAt(10, 0, 4, 50, 0), 1, 'prawo = kawałek 1');
  assert.equal(FD.sliceAt(0, 10, 4, 50, 0), 2, 'dół = kawałek 2');
  assert.equal(FD.sliceAt(-10, 0, 4, 50, 0), 3, 'lewo = kawałek 3');
  assert.equal(FD.sliceAt(80, 0, 4, 50, 0), -1, 'poza tortem');
  assert.deepEqual(Array.from(FD.wrap('ala ma kota i psa', 8)), ['ala ma', 'kota i', 'psa']);
});

// --- w przeglądarce ---

async function enter(t, two = false, seed = 7) {
  const g = await launch();
  t.after(() => g.close());
  await g.tap(two ? 'Digit2' : 'Digit1'); await g.tap('Space');
  await g.page.evaluate(([two, seed]) => {
    Engine.seed(seed);
    Game.start(LEVELS.findIndex(l => l.id === 'tower-1'), two);
    Game.enemies.forEach(e => { e.dead = true; });
    const c = Game.level.things.find(q => q.type === 'caketable');
    window.table = c; c.seen = true;
    Game.players.forEach((p, i) => { p.invuln = 1e9; p.x = c.x + 4 + i * 14; p.y = c.y + 32 - p.h; p.vx = p.vy = 0; });
    Camera.x = c.x - W / 2 + 20; Camera.y = c.y - H / 2;
    window.press = code => { Engine.virtualPress(code); Engine.step(1); Engine.virtualRelease(code); };
    // pomocnik: bot rozwiązuje pytanie, `miss` = liczba błędnych prób na pytanie
    window.solve = (missPerQ) => {
      const th = Fractions.throwers[0];
      const aim = tg => { th.cur = Fractions.targets.findIndex(x => x === tg); Fractions.throwBanana(th); let n = 0; while (Fractions.bananas.length && n++ < 200) Engine.step(1); };
      const q = Fractions.q, T = Fractions.targets;
      const wait = () => { let n = 0; while ((Fractions.phase === 'bad' || Fractions.phase === 'good' || Fractions.phase === 'reveal') && n++ < 600) Engine.step(1); };
      for (let m = 0; m < missPerQ; m++) {
        if (Fractions.phase !== 'ask') break;
        if (q.kind === 'pick') aim(T[0]);
        else aim(T[(q.answer + 1) % 3]);
        wait();
      }
      if (Fractions.phase === 'ask' && Fractions.q === q) {
        if (q.kind === 'pick') {
          for (let i = 0; i < q.k; i++) Fractions.navigate(th, 'right');
          aim(T[0]);
        } else aim(T[q.answer]);
        wait();
      }
    };
  }, [two, seed]);
  return g;
}

async function begin(g) {
  await g.page.evaluate(() => { press('KeyS'); Engine.step(Fractions.READY_T + 2); });
}

test('ułamki: budka stoi na osiągalnej platformie wieży, komnata areny bez zmian', async t => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await g.page.evaluate(() => { Game.start(LEVELS.findIndex(l => l.id === 'tower-1'), false); });
  const info = await g.page.evaluate(ANALYZE);
  assert.deepEqual(info.errors, [], 'struktura poziomu');
  assert.equal(info.counts.caketable, 1, 'jedna budka');
  assert.ok(info.reach.caketable, 'budka osiągalna');
  assert.ok(info.reach.candle, 'świeczka nadal osiągalna');
  const pos = await g.page.evaluate(() => {
    const L = Game.level, c = L.things.find(q => q.type === 'caketable'), a = L.things.find(q => q.type === 'arena');
    const tx = Math.round(c.x / TS), ty = Math.round(c.y / TS);
    return {
      tx, ty, arenaX: Math.round(a.x / TS), arenaY: Math.round(a.y / TS),
      floor: [0, 1, 2].map(i => L.solid(tx + i, ty + 2)),
      free: [0, 1].every(i => [0, 1].every(j => !L.solid(tx + i, ty + j))),
    };
  });
  assert.deepEqual(pos.floor, [true, true, true], 'budka stoi na pełnej półce');
  assert.ok(pos.free, 'budka nie wchodzi w ścianę');
  assert.ok(pos.tx < pos.arenaX - 5, 'budka przed areną, nie w niej');
  assert.equal(pos.arenaX, 51, 'arena na swoim miejscu');
  assert.equal(pos.arenaY, 7);
  assert.deepEqual(g.errors, []);
});

test('ułamki: wejście ↓ / S, Esc wychodzi bez nagrody i kary', async t => {
  const g = await enter(t);
  await g.shot('fractions-booth');
  const r = await g.page.evaluate(() => {
    const out = { before: Game.state };
    press('KeyS');
    out.after = Game.state; out.ready = Fractions.ready; out.throwers = Fractions.throwers.length;
    Engine.step(Fractions.READY_T + 2);
    out.phase = Fractions.phase;
    Game.miniT = Game.SKIP_T; Engine.virtualPress('Escape'); Engine.step(2); Engine.virtualRelease('Escape');
    out.stillState = Game.state; out.stillPaused = Game.paused; out.idx = Fractions.idx;
    out.save = ((Save.read().lv || {})['tower-1'] || {}).mini;
    out.hp = Game.players.map(p => p.hp);
    return out;
  });
  assert.equal(r.before, 'play');
  assert.equal(r.after, 'fractions');
  assert.ok(r.ready > 0);
  assert.equal(r.throwers, 1);
  assert.equal(r.phase, 'ask');
  assert.equal(r.stillState, 'play', 'Esc wychodzi z podgry');
  assert.equal(r.stillPaused, false, 'Esc nie włącza pauzy w podgrze');
  assert.equal(r.idx, 0);
  assert.equal(r.save, undefined, 'nic nie zapisane w trakcie');
  assert.deepEqual(g.errors, []);
});

test('ułamki: wygrana (bez błędów), nagroda tylko raz, powrót na wieżę', async t => {
  const g = await enter(t);
  await begin(g);
  const one = await g.page.evaluate(() => {
    for (let i = 0; i < Fractions.ROUNDS; i++) solve(0);
    return {
      right: Fractions.right, marks: Fractions.marks.slice(), phase: Fractions.phase, end: Fractions.end, first: Fractions.firstPrize,
      save: ((Save.read().lv || {})['tower-1'] || {}).mini, gifts: Game.miniGifts('tower-1'),
    };
  });
  await g.shot('fractions-win');
  assert.equal(one.right, 5);
  assert.deepEqual(one.marks, ['ok', 'ok', 'ok', 'ok', 'ok']);
  assert.equal(one.phase, 'end');
  assert.equal(one.end, 150);
  assert.equal(one.first, true);
  assert.deepEqual(one.save, { ulamki: { won: true, best: 5 } });
  assert.equal(one.gifts, 5);
  const back = await g.page.evaluate(() => { Engine.step(155); return Game.state; });
  assert.equal(back, 'play', 'wygrana sama wraca na wieżę');

  // druga wygrana: bez nowych prezentów
  const two = await g.page.evaluate(() => {
    const c = window.table;
    Game.players.forEach(p => { p.x = c.x + 4; p.y = c.y + 32 - p.h; p.vx = p.vy = 0; });
    Engine.step(100);
    press('KeyS'); Engine.step(Fractions.READY_T + 2);
    for (let i = 0; i < Fractions.ROUNDS; i++) solve(0);
    return { first: Fractions.firstPrize, gifts: Game.miniGifts('tower-1'), save: Save.read().lv['tower-1'].mini };
  });
  assert.equal(two.first, false);
  assert.equal(two.gifts, 5);
  assert.deepEqual(two.save, { ulamki: { won: true, best: 5 } });
  assert.deepEqual(g.errors, []);
});

test('ułamki: jedna pomyłka na pytanie (podpowiedź, druga próba) nadal wygrywa przy 5/5 poprawnych', async t => {
  const g = await enter(t, false, 3);
  await begin(g);
  const r = await g.page.evaluate(() => {
    const out = { hint: [], tries: [] };
    for (let i = 0; i < Fractions.ROUNDS; i++) {
      const q = Fractions.q;
      const th = Fractions.throwers[0];
      // jedna zła próba: SPRAWDŹ bez zaznaczenia albo zły talerzyk
      th.cur = q.kind === 'pick' ? 0 : (q.answer + 1) % 3;
      Fractions.throwBanana(th);
      let n = 0; while (Fractions.bananas.length && n++ < 200) Engine.step(1);
      out.hint.push(Fractions.hintOn); out.tries.push(Fractions.tries);
      let k = 0; while (Fractions.phase === 'bad' && k++ < 200) Engine.step(1);
      out.sel0 = Fractions.sel.size;
      solve(0);
    }
    out.right = Fractions.right; out.phase = Fractions.phase; out.first = Fractions.firstPrize;
    return out;
  });
  assert.deepEqual(r.hint, [true, true, true, true, true], 'podpowiedź po pierwszym błędzie');
  assert.deepEqual(r.tries, [1, 1, 1, 1, 1]);
  assert.equal(r.sel0, 0, 'po błędzie kawałki znikają');
  assert.equal(r.right, 5);
  assert.equal(r.first, true);
  assert.deepEqual(g.errors, []);
});

test('ułamki: dwie błędne próby pokazują rozwiązanie i idą dalej; przegrana 3/5 bez nagrody i powtórka', async t => {
  const g = await enter(t, false, 9);
  await begin(g);
  const r = await g.page.evaluate(() => {
    const out = { reveal: [] };
    for (let i = 0; i < Fractions.ROUNDS; i++) {
      if (i < 2) { // dwa pytania do pary błędnych prób
        const q = Fractions.q, th = Fractions.throwers[0];
        for (let m = 0; m < 2; m++) {
          th.cur = q.kind === 'pick' ? 0 : (q.answer + 1) % 3;
          Fractions.throwBanana(th);
          let n = 0; while (Fractions.bananas.length && n++ < 200) Engine.step(1);
          if (m === 0) { let k = 0; while (Fractions.phase === 'bad' && k++ < 200) Engine.step(1); }
        }
        out.reveal.push([Fractions.phase, Fractions.revealed, Fractions.sel.size]);
        let k = 0; while (Fractions.phase === 'reveal' && k++ < 600) Engine.step(1);
      } else solve(0);
    }
    out.right = Fractions.right; out.marks = Fractions.marks.slice(); out.phase = Fractions.phase; out.end = Fractions.end;
    out.save = ((Save.read().lv || {})['tower-1'] || {}).mini; out.gifts = Game.miniGifts('tower-1');
    out.hp = Game.players.map(p => p.hp);
    return out;
  });
  await g.shot('fractions-lose');
  const card = await g.page.evaluate(() => {
    const ctx = Engine.canvas.getContext('2d'), texts = [], origT = ctx.fillText, origR = ctx.fillRect;
    let afterPanel = false;
    ctx.fillRect = function (x, y, w, h) { if (w === Fractions.END_PANEL.w) afterPanel = true; return origR.call(this, x, y, w, h); };
    ctx.fillText = function (txt, ...a) { if (afterPanel) texts.push(String(txt)); return origT.call(this, txt, ...a); };
    Fractions.draw(ctx);
    ctx.fillText = origT; ctx.fillRect = origR;
    const P = Fractions.END_PANEL, sx = Engine.canvas.width / W, sy = Engine.canvas.height / H;
    const px = (x, y) => Array.from(ctx.getImageData(Math.round(x * sx), Math.round(y * sy), 1, 1).data.slice(0, 3));
    const inside = (x, y, w, h) => x >= P.x && y >= P.y && x + w <= P.x + P.w && y + h <= P.y + P.h;
    const B = Fractions.BTN;
    const cake = { x: Fractions.CX - Fractions.R - 6, y: Fractions.CY - Fractions.R - 6, w: 2 * (Fractions.R + 6), h: 2 * (Fractions.R + 6) };
    return {
      texts, panel: P,
      covers: [cake, B, { x: Fractions.PLATE_X, y: Fractions.PLATE_Y[0], w: Fractions.PLATE_W, h: Fractions.PLATE_H },
        { x: Fractions.PLATE_X, y: Fractions.PLATE_Y[2], w: Fractions.PLATE_W, h: Fractions.PLATE_H }].map(r => inside(r.x, r.y, r.w, r.h)),
      topClear: P.y >= 12,
      samples: [px(64, 166), px(B.x + B.w / 2, B.y + B.h / 2), px(340, 89), px(340, 157), px(192, 178), px(20, 100), px(370, 30)],
    };
  });
  assert.ok(card.covers.every(Boolean), 'panel przegranej zakrywa tort, przycisk i talerzyki: ' + card.covers);
  assert.ok(card.topClear, 'panel nie nachodzi na pasek HUD u góry');
  for (const c of card.samples) assert.deepEqual(c, [13, 8, 24], 'brak prześwitów planszy spod panelu');
  assert.ok(card.texts.some(x => /^Albo wrócisz na wieżę za [1-4] s$/.test(x)), 'licznik sekund w zdaniu: ' + card.texts.join(' | '));
  assert.ok(!card.texts.some(x => /^\d$/.test(x)), 'brak samotnej cyfry');
  assert.ok(!card.texts.some(x => /^zaznaczone:/.test(x) || x === 'SPRAWDŹ'), 'napisy planszy nie są rysowane nad panelem');
  assert.equal(r.reveal.length, 2);
  for (const x of r.reveal) { assert.equal(x[0], 'reveal'); assert.equal(x[1], true); }
  assert.equal(r.right, 3);
  assert.deepEqual(r.marks, ['miss', 'miss', 'ok', 'ok', 'ok']);
  assert.equal(r.phase, 'end');
  assert.ok(r.end < 0, 'przegrana czeka na banan albo upływ czasu');
  assert.deepEqual(r.save, { ulamki: { won: false, best: 3 } });
  assert.equal(r.gifts, 0);
  assert.deepEqual(r.hp, [3], 'bez kary w tortach');

  // powtórka bananem
  const again = await g.page.evaluate(() => {
    Engine.step(30);
    Engine.virtualPress('KeyC'); Engine.step(1); Engine.virtualRelease('KeyC');
    return { state: Game.state, ready: Fractions.ready, right: Fractions.right, idx: Fractions.idx, phase: Fractions.phase };
  });
  assert.equal(again.state, 'fractions');
  assert.ok(again.ready > 0, 'nowe podejście od karty startowej');
  assert.equal(again.right, 0);
  assert.equal(again.idx, 0);

  // brak klawisza: po ok. 4 s wraca do poziomu, bez nagrody
  const idle = await g.page.evaluate(() => {
    Engine.step(Fractions.READY_T + 2);
    for (let i = 0; i < Fractions.ROUNDS; i++) {
      // zawsze źle, dwa razy: gracz nic nie wie
      const q = Fractions.q, th = Fractions.throwers[0];
      for (let m = 0; m < 2; m++) {
        th.cur = q.kind === 'pick' ? 0 : (q.answer + 1) % 3;
        Fractions.throwBanana(th);
        let n = 0; while (Fractions.bananas.length && n++ < 200) Engine.step(1);
        let k = 0; while (Fractions.phase === 'bad' && k++ < 200) Engine.step(1);
      }
      let k = 0; while (Fractions.phase === 'reveal' && k++ < 600) Engine.step(1);
    }
    const out = { phase: Fractions.phase, end: Fractions.end, right: Fractions.right };
    Engine.step(Fractions.RETRY_T + 5);
    out.state = Game.state;
    out.gifts = Game.miniGifts('tower-1');
    return out;
  });
  assert.equal(idle.phase, 'end');
  assert.equal(idle.right, 0);
  assert.equal(idle.state, 'play', 'po ok. 4 s bez klawisza wraca do poziomu');
  assert.equal(idle.gifts, 0);
  assert.ok(g.errors.length === 0, g.errors.join('\n'));
});

test('ułamki: kończy się sama w skończonym czasie, gdy nikt nic nie robi', async t => {
  const g = await enter(t, false, 21);
  await begin(g);
  const r = await g.page.evaluate(() => {
    // czas samej gry: karta startowa jest już za nami; bez żadnego klawisza
    let frames = 0;
    while (Game.state === 'fractions' && frames < 60 * 300) { Engine.step(1); frames++; }
    return { frames, state: Game.state, gifts: Game.miniGifts('tower-1'), save: ((Save.read().lv || {})['tower-1'] || {}).mini };
  });
  assert.equal(r.state, 'play', 'podgra zakończyła się sama');
  assert.ok(r.frames < 60 * 120, 'w rozsądnym czasie: ' + Math.round(r.frames / 60) + ' s');
  assert.equal(r.gifts, 0);
  assert.deepEqual(r.save, { ulamki: { won: false, best: 0 } }, 'wynik 0, bez wygranej');
  assert.deepEqual(g.errors, []);
});

test('ułamki: czas bota na całą podgrę mieści się w ok. 1,5 minuty', async t => {
  const g = await enter(t, false, 33);
  await begin(g);
  const frames = await g.page.evaluate(() => {
    let n = 0;
    for (let i = 0; i < Fractions.ROUNDS; i++) { const f0 = Engine.frame; solve(1); n += Engine.frame - f0; }
    return n;
  });
  assert.ok(frames < 60 * 60, 'sama zabawa bota z jedną pomyłką na pytanie: ' + Math.round(frames / 60) + ' s');
  assert.deepEqual(g.errors, []);
});

test('ułamki: 2P współpracują na wspólny wynik', async t => {
  const g = await enter(t, true, 11);
  await begin(g);
  const r = await g.page.evaluate(() => {
    const out = {};
    out.throwers = Fractions.throwers.map(th => ({ kind: th.kind, x: th.x }));
    const [p1, p2] = Fractions.throwers;
    // P2: strzałka w prawo przesuwa tylko jego wybór, kropka rzuca
    const pickQ = Fractions.q.kind === 'pick';
    if (pickQ) {
      Engine.virtualPress('ArrowRight'); Engine.step(1); Engine.virtualRelease('ArrowRight');
      out.p2moved = Fractions.sel.size === 1; out.p1still = true;
      Engine.virtualPress('KeyD'); Engine.step(1); Engine.virtualRelease('KeyD');
      out.p1moved = Fractions.sel.size === 2;
    } else {
      const c1 = p1.cur, c2 = p2.cur;
      Engine.virtualPress('ArrowDown'); Engine.step(1); Engine.virtualRelease('ArrowDown');
      out.p2moved = p2.cur !== c2; out.p1still = p1.cur === c1;
      Engine.virtualPress('KeyS'); Engine.step(1); Engine.virtualRelease('KeyS');
      out.p1moved = p1.cur !== c1;
    }
    p2.cur = Fractions.q.kind === 'pick' ? 0 : (Fractions.q.answer + 1) % 3;
    Engine.virtualPress('Period'); Engine.step(1); Engine.virtualRelease('Period');
    out.p2banana = Fractions.bananas.map(b => b.owner.id);
    let n = 0; while (Fractions.bananas.length && n++ < 200) Engine.step(1);
    n = 0; while (Fractions.phase === 'bad' && n++ < 200) Engine.step(1);
    // wspólny wynik: obaj trafiają na przemian
    const real = Fractions.throwers;
    for (let i = 0; i < Fractions.ROUNDS; i++) {
      const th = Fractions.throwers[i % 2], q = Fractions.q, T = Fractions.targets;
      const hit = tg => { th.cur = T.indexOf(tg); Fractions.throwBanana(th); let k = 0; while (Fractions.bananas.length && k++ < 200) Engine.step(1); };
      if (q.kind === 'pick') { for (let s = 0; s < q.k; s++) Fractions.navigate(th, 'right'); hit(T[0]); } else hit(T[q.answer]);
      let k = 0; while (['bad', 'good', 'reveal'].includes(Fractions.phase) && k++ < 600) Engine.step(1);
    }
    out.right = Fractions.right; out.first = Fractions.firstPrize;
    out.save = ((Save.read().lv || {})['tower-1'] || {}).mini; out.gifts = Game.miniGifts('tower-1');
    return out;
  });
  await g.shot('fractions-2p');
  assert.deepEqual(r.throwers.map(x => x.kind), ['curly', 'prosty']);
  assert.ok(r.p2moved && r.p1still, 'strzałki ruszają tylko P2');
  assert.ok(r.p1moved, 'A/D ruszają P1');
  assert.deepEqual(r.p2banana, ['p2'], 'kropka rzuca bananem P2');
  assert.equal(r.right, 5, 'wspólny wynik');
  assert.equal(r.first, true);
  assert.deepEqual(r.save, { ulamki: { won: true, best: 5 } });
  assert.equal(r.gifts, 5);
  assert.deepEqual(g.errors, []);
});

test('ułamki: A/D dokładają i zdejmują kawałki, C sprawdza, przycisk bez podpowiedzi; W/S po talerzykach', async t => {
  const g = await enter(t, true, 7);
  await begin(g);
  const r = await g.page.evaluate(() => {
    const out = {}, q = Fractions.q, [p1, p2] = Fractions.throwers;
    out.kind = q.kind; out.targets = Fractions.targets.length;
    press('KeyD'); out.d1 = [...Fractions.sel];
    press('KeyD'); out.d2 = [...Fractions.sel];
    press('KeyA'); out.a1 = [...Fractions.sel];
    press('KeyA'); press('KeyA'); out.a0 = [...Fractions.sel];
    press('ArrowRight'); out.p2d = [...Fractions.sel];
    press('ArrowLeft'); out.p2a = [...Fractions.sel];
    const ctx = Engine.canvas.getContext('2d'), B = Fractions.BTN;
    const sx = Engine.canvas.width / W, sy = Engine.canvas.height / H;
    const btn = () => { Fractions.draw(ctx); return Array.from(ctx.getImageData(Math.round((B.x + 4) * sx), Math.round((B.y + 3) * sy), 1, 1).data.slice(0, 3)); };
    const btn0 = btn();
    for (let i = 0; i < q.n + 3; i++) press('KeyD');
    out.max = Fractions.sel.size; out.n = q.n;
    while (Fractions.sel.size > q.k) press('KeyA');
    while (Fractions.sel.size < q.k) press('KeyD');
    out.selOk = Fractions.sel.size === q.k;
    out.btn = btn(); out.btn0 = btn0;
    Engine.virtualPress('Period'); Engine.step(1); Engine.virtualRelease('Period');
    let n = 0; while (Fractions.bananas.length && n++ < 200) Engine.step(1);
    out.phase = Fractions.phase; out.right = Fractions.right;
    return out;
  });
  assert.equal(r.kind, 'pick');
  assert.equal(r.targets, 1, 'jedyny cel to SPRAWDŹ');
  assert.deepEqual(r.d1, [0]);
  assert.deepEqual(r.d2, [0, 1]);
  assert.deepEqual(r.a1, [0], 'A zdejmuje ostatni kawałek');
  assert.deepEqual(r.a0, [], 'A nie schodzi poniżej zera');
  assert.deepEqual(r.p2d, [0], 'strzałka w prawo dokłada (P2)');
  assert.deepEqual(r.p2a, [], 'strzałka w lewo zdejmuje (P2)');
  assert.equal(r.max, r.n, 'D nie dokłada ponad cały tort');
  assert.equal(r.selOk, true);
  assert.deepEqual(r.btn, r.btn0, 'SPRAWDŹ wygląda tak samo przy dobrej liczbie kawałków');
  assert.equal(r.phase, 'good', 'C sprawdza');
  assert.equal(r.right, 1);
  const c = await g.page.evaluate(() => {
    Engine.step(200);
    let guard = 0; while (Fractions.q.kind !== 'choice' && guard++ < 10) { Fractions.apply(); Fractions.apply(); Engine.step(700); }
    const th = Fractions.throwers[0], out = { kind: Fractions.q.kind, a: th.cur };
    press('KeyS'); out.s = th.cur;
    press('KeyW'); out.w = th.cur;
    press('KeyW'); out.wrap = th.cur;
    return out;
  });
  assert.equal(c.kind, 'choice');
  assert.deepEqual([c.a, c.s, c.w, c.wrap], [0, 1, 0, 2], 'W/S po talerzykach z zawijaniem');
  assert.deepEqual(g.errors, []);
});

test('ułamki: rysowanie wszystkich pytań bez błędów konsoli', async t => {
  const g = await enter(t, false, 2);
  await begin(g);
  await g.page.evaluate(() => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    for (let s = 1; s <= 30; s++) {
      Engine.seed(s);
      Fractions.start(Game);
      Engine.step(Fractions.READY_T + 2);
      for (let i = 0; i < Fractions.ROUNDS; i++) {
        Fractions.draw(ctx);
        const th = Fractions.throwers[0], q = Fractions.q;
        th.cur = q.kind === 'pick' ? 0 : (q.answer + 1) % 3;
        Fractions.throwBanana(th);
        let n = 0; while (Fractions.bananas.length && n++ < 200) Engine.step(1);
        Fractions.draw(ctx);
        solve(0);
      }
      Fractions.draw(ctx);
      Engine.step(160);
      if (Game.state !== 'fractions') { Game.state = 'fractions'; }
    }
  });
  assert.deepEqual(g.errors, []);
});
