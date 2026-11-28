const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');

const LEVEL = 'beach-1';

async function setup(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(([two, LEVEL]) => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === LEVEL), two);
    Game.enemies.forEach(e => e.dead = true);
    const d = Game.level.things.find(q => q.type === 'pattern');
    window.pat = d;
    Game.players.forEach((p, i) => { p.invuln = 1e9; p.x = d.x + 4 + i * 14; p.y = d.gy * TS - p.h; p.vx = p.vy = 0; });
    Camera.x = d.x - 190; Camera.y = d.gy * TS - 150;
    window.press = () => { Engine.virtualPress('KeyS'); Engine.step(1); Engine.virtualRelease('KeyS'); };
    window.toGround = () => { Game.players.forEach((p, i) => { p.x = pat.x + 4 + i * 14; p.y = pat.gy * TS - p.h; p.vx = p.vy = 0; }); Engine.step(3); };
    window.answer = (ok) => {
      const o = pat.opts.find(q => q.ok === ok && q.state !== 'gone');
      const p = Game.players[0];
      p.x = o.tx * TS + 16; p.y = o.ty * TS - p.h; p.vx = 0; p.vy = 0; p.onGround = true;
      Engine.step(2);
    };
    // zadanie: dobra odpowiedź za pierwszym razem (`mistakes` = 0), albo dwa błędy i pokazane rozwiązanie
    window.solve = (good) => {
      toGround();
      if (good) { answer(true); Engine.step(85); return; }
      answer(false); Engine.step(55); toGround(); Engine.step(60);
      answer(false); Engine.step(180);
    };
    window.tap = (code) => { Engine.virtualPress(code); Engine.step(1); Engine.virtualRelease(code); };
  }, [two, LEVEL]);
  return g;
}

test('generator: jedno poprawne rozwiązanie, bez powtórzeń, deterministyczny dla ziarna', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'actors', 'patterns_data.js'), 'utf8');
  const P = vm.runInNewContext(src + '\n;PatternData', {});
  assert.equal(P.ROUNDS, 5);
  const kinds = new Set();
  for (let seed = 1; seed <= 3000; seed++) {
    const tasks = P.generate(seed);
    assert.equal(tasks.length, 5);
    assert.equal(new Set(tasks.map(k => k.sig)).size, 5, 'bez powtórzeń w podejściu, ziarno ' + seed);
    tasks.forEach((k, i) => {
      assert.equal(P.check(k).length, 0, 'ziarno ' + seed + ', zadanie ' + i + ': ' + k.sig + ' ' + P.check(k));
      assert.equal(k.choices.length, i < 3 ? 2 : 3, 'liczba odpowiedzi rośnie z trudnością');
      assert.equal(k.choices.filter(c => c === k.answer).length, 1);
      assert.ok(k.hint.length > 5);
      kinds.add(k.kind);
    });
  }
  assert.equal([...kinds].sort().join(), 'letter,num,shape');
  assert.equal(JSON.stringify(P.generate(42)), JSON.stringify(P.generate(42)), 'to samo ziarno, te same zadania');
  assert.notEqual(P.generate(42).map(k => k.sig).join(), P.generate(43).map(k => k.sig).join());
});

test('generator: kolejne podejścia unikają zadań z poprzednich', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'actors', 'patterns_data.js'), 'utf8');
  const P = vm.runInNewContext(src + '\n;PatternData', {});
  const used = new Set();
  let repeats = 0;
  for (let i = 0; i < 6; i++) {
    for (const k of P.generate(100 + i * 7, used)) { if (used.has(k.sig)) repeats++; used.add(k.sig); }
  }
  assert.equal(repeats, 0);
});

test('generator: check wykrywa niejednoznaczne i błędne zadania', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'actors', 'patterns_data.js'), 'utf8');
  const P = vm.runInNewContext(src + '\n;PatternData', {});
  const ok = { kind: 'num', values: [2, 4, 8], shown: ['2', '4', '8'], ask: '?', answer: '16', choices: ['16', '12'], correct: 0, hint: 'x' };
  assert.equal(P.check(ok).length, 0);
  assert.ok(P.check({ ...ok, choices: ['16', '16'] }).length > 0);
  assert.ok(P.check({ ...ok, choices: ['16', '14'], values: [2, 4, 6], shown: ['2', '4', '6'] }).length > 0, 'zła reguła');
  assert.ok(P.check({ kind: 'shape', shown: ['q', 'o', 'q'], ask: '?', answer: 'o', choices: ['o', 's'], correct: 0, hint: 'x' }).length > 0, 'wzór za krótki');
});

test('tablica: wejście przez ↓, 2–3 platformy z odpowiedziami, jedna dobra, pod nimi jest grunt', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    const before = Game.state;
    press(); Engine.step(2);
    const o = pat.opts;
    return {
      before, state: Game.state, n: o.length, oks: o.filter(q => q.ok).length, choices: o.map(q => q.choice),
      under: o.map(q => [0, 1, 2].every(i => Game.level.solid(q.tx + i, pat.gy))),
      free: o.map(q => [0, 1, 2].every(i => Game.level.oneWay(q.tx + i, q.ty))),
      gap: o.every((q, i) => i === 0 || q.tx >= o[i - 1].tx + 3),
      reach: o.every(q => pat.gy * TS - q.ty * TS <= 36),
      phase: Patterns.phase,
    };
  });
  assert.equal(r.before, 'play');
  assert.equal(r.state, 'pattern');
  assert.equal(r.phase, 'ask');
  assert.ok(r.n === 2 || r.n === 3);
  assert.equal(r.oks, 1);
  assert.equal(new Set(r.choices).size, r.n);
  assert.ok(r.under.every(Boolean));
  assert.ok(r.free.every(Boolean));
  assert.ok(r.gap, 'platformy nie nachodzą na siebie');
  assert.ok(r.reach, 'platformy w zasięgu skoku');
  await g.shot('pattern-ask');
  assert.deepEqual(g.errors, []);
});

const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test('tablica: nic na nic nie nachodzi (HUD, pasek postępu, komunikaty, reguła, tablica, wartości odpowiedzi nad platformami)', async t => {
  for (const two of [false, true]) {
    const g = await setup(t, two);
    const r = await g.page.evaluate(() => {
      press(); Engine.step(2);
      Engine.step(120);
      const out = [];
      const snap = (name) => {
        const L = Patterns.layout(Game);
        const players = Game.players.map(p => ({ x: Math.round(p.x - Camera.x), y: Math.round(p.y - Camera.y), w: p.w, h: p.h }));
        out.push({ name, L, hudBottom: HUD_BAND_H, players, phase: Patterns.phase, hint: Patterns.hint });
      };
      snap('ask');
      toGround(); answer(false); Engine.step(1); snap('bad');
      Engine.step(60); toGround(); answer(false); Engine.step(10); snap('reveal');
      return out;
    });
    for (const s of r) {
      const tag = (two ? '2P ' : '1P ') + s.name;
      const { top, msg, rule, board, labels } = s.L;
      assert.ok(top.y >= s.hudBottom, tag + ': pasek postępu pod HUD-em (' + top.y + ' >= ' + s.hudBottom + ')');
      assert.ok(!hit(top, board), tag + ': pasek postępu a tablica');
      assert.ok(!hit(top, rule) && !hit(top, msg), tag + ': pasek postępu a dolne paski');
      assert.ok(!hit(msg, rule), tag + ': komunikat a reguła nie nachodzą na siebie');
      for (const l of labels) {
        assert.ok(!hit(l, board), tag + ': wartość odpowiedzi a tablica');
        assert.ok(!hit(l, top), tag + ': wartość odpowiedzi a pasek postępu');
        assert.ok(!hit(l, msg) && !hit(l, rule), tag + ': wartość odpowiedzi a dolne paski');
        for (const p of s.players) assert.ok(!hit(l, p), tag + ': wartość odpowiedzi a gracz');
      }
      assert.ok(rule.y + rule.h <= 216 && msg.y + msg.h <= 216, tag + ': paski mieszczą się na ekranie');
    }
    assert.equal(r[2].phase, 'reveal');
    await g.page.evaluate(() => { Engine.step(1); });
    await g.shot('pattern-layout-' + (two ? '2p' : '1p'));
    const drew = await g.page.evaluate(() => {
      const ctx = Engine.canvas.getContext('2d'), texts = [], orig = ctx.fillText;
      ctx.fillText = function (txt, ...a) { texts.push(String(txt)); return orig.call(this, txt, ...a); };
      Game.draw(ctx);
      ctx.fillText = orig;
      return texts;
    });
    assert.ok(drew.includes('Zobacz, jak to działa'), 'tytuł paska reguły');
    assert.ok(drew.some(x => /^Reguła: .*Odpowiedź: /.test(x)), 'reguła w jednym pasie: ' + drew.join('|'));
    assert.deepEqual(g.errors, []);
  }
});

test('tablica: zła platforma opada bez kary w tortach, po dwóch błędach reguła i rozwiązanie, potem następne zadanie', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    press(); Engine.step(2);
    const hp = Game.players[0].hp, out = {};
    answer(false); Engine.step(1);
    out.phase = Patterns.phase;
    Engine.step(40);
    const bad = pat.opts.find(q => q.state === 'gone');
    out.gone = !!bad && [0, 1, 2].every(i => !Game.level.oneWay(bad.tx + i, bad.ty));
    out.hp = Game.players[0].hp === hp;
    out.hint1 = Patterns.hint;
    Engine.step(50);
    out.back = Patterns.phase;
    toGround();
    answer(false); Engine.step(2);
    out.phase2 = Patterns.phase;
    out.hint2 = Patterns.hint;
    out.lit = pat.opts.filter(q => q.state === 'lit').length;
    out.idx = Patterns.idx;
    Engine.step(175);
    out.idx2 = Patterns.idx;
    out.phase3 = Patterns.phase;
    out.marks = Patterns.marks.slice();
    out.hp2 = Game.players[0].hp === hp && !Game.players[0].dead;
    return out;
  });
  assert.equal(r.phase, 'bad');
  assert.equal(r.gone, true);
  assert.equal(r.hp, true);
  assert.equal(r.hint1, '');
  assert.equal(r.back, 'ask');
  assert.equal(r.phase2, 'reveal');
  assert.match(r.hint2, /Reguła: .*Odpowiedź: /);
  assert.equal(r.lit, 1, 'poprawna platforma podświetlona');
  assert.equal(r.idx, 0);
  assert.equal(r.idx2, 1);
  assert.equal(r.phase3, 'ask');
  assert.deepEqual(r.marks, ['miss']);
  assert.equal(r.hp2, true);
  await g.page.evaluate(() => { toGround(); answer(false); Engine.step(55); toGround(); Engine.step(60); answer(false); Engine.step(10); });
  await g.shot('pattern-hint');
  assert.deepEqual(g.errors, []);
});

test('tablica: wygrana (5 z 5) daje 3 prezenty tylko raz, plansza znika, platformy znikają', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    const play = (goods) => {
      toGround(); press(); Engine.step(2);
      for (let i = 0; i < 5; i++) solve(i < goods);
    };
    play(5);
    const first = { phase: Patterns.phase, right: Patterns.right, state: Game.state, mini: Save.read().lv['beach-1'].mini.wzory };
    const gifts = Game.giftTotals().total;
    Engine.step(260);
    const afterEnd = Game.state;
    const tilesLeft = Patterns.thing.opts === null;
    play(5);
    const second = Save.read().lv['beach-1'].mini.wzory;
    return { first, gifts, afterEnd, second, tilesLeft, gifts2: Game.giftTotals().total };
  });
  assert.equal(r.first.phase, 'end');
  assert.equal(r.first.right, 5);
  assert.deepEqual(r.first.mini, { won: true, best: 5 });
  assert.equal(r.gifts, 3);
  assert.equal(r.afterEnd, 'play');
  assert.equal(r.tilesLeft, true);
  assert.deepEqual(r.second, { won: true, best: 5 });
  assert.equal(r.gifts2, 3, 'drugie przejście nie daje nowych prezentów');
  await g.page.evaluate(() => { Engine.step(260); toGround(); press(); Engine.step(2); for (let i = 0; i < 5; i++) solve(true); Engine.step(2); });
  await g.shot('pattern-win');
  assert.deepEqual(g.errors, []);
});

test('tablica: próg wygranej to 4 z 5 (jedno zadanie można stracić)', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    toGround(); press(); Engine.step(2);
    for (let i = 0; i < 5; i++) solve(i !== 2);
    return { phase: Patterns.phase, right: Patterns.right, mini: Save.read().lv['beach-1'].mini.wzory, gifts: Game.giftTotals().total, win: Patterns.WIN };
  });
  assert.equal(r.win, 4);
  assert.equal(r.right, 4);
  assert.equal(r.phase, 'end');
  assert.deepEqual(r.mini, { won: true, best: 4 });
  assert.equal(r.gifts, 3);
  assert.deepEqual(g.errors, []);
});

test('tablica: przegrana (3 z 5) to brak prezentów i „Spróbuj jeszcze raz!”, klawisz banana powtarza od nowa', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    toGround(); press(); Engine.step(2);
    for (let i = 0; i < 5; i++) solve(i < 3);
    const out = { phase: Patterns.phase, right: Patterns.right, state: Game.state, mini: Save.read().lv['beach-1'].mini.wzory, gifts: Game.giftTotals().total, hp: Game.players[0].hp };
    const keep = Game.players[0].hp;
    Engine.step(10);
    tap('KeyC');
    out.early = Patterns.phase;
    Engine.step(40);
    tap('KeyC');
    out.again = { phase: Patterns.phase, idx: Patterns.idx, right: Patterns.right, state: Game.state, marks: Patterns.marks.length };
    out.hpKept = Game.players[0].hp === keep;
    return out;
  });
  assert.equal(r.phase, 'retry');
  assert.equal(r.right, 3);
  assert.deepEqual(r.mini, { won: false, best: 3 });
  assert.equal(r.gifts, 0);
  assert.equal(r.early, 'retry', 'tuż po planszy klawisz jeszcze nie powtarza (nie ucieka przypadkowo)');
  assert.deepEqual(r.again, { phase: 'ask', idx: 0, right: 0, state: 'pattern', marks: 0 });
  assert.equal(r.hpKept, true, 'bez kary w tortach');
  await g.page.evaluate(() => { for (let i = 0; i < 5; i++) solve(false); Engine.step(3); });
  await g.shot('pattern-retry');
  assert.deepEqual(g.errors, []);
});

test('tablica: bez klawisza po przegranej gra sama wraca do poziomu po ok. 4 s, bez blokady i można wejść ponownie', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    toGround(); press(); Engine.step(2);
    for (let i = 0; i < 5; i++) solve(false);
    const out = { phase: Patterns.phase, win: Save.read().lv['beach-1'].mini.wzory };
    Engine.step(200);
    out.stillRetry = Patterns.phase;
    Engine.step(60);
    out.state = Game.state; out.opts = pat.opts; out.tiles = [140, 150, 154, 160].map(x => Game.level.get(x, pat.gy - 2));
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
  assert.deepEqual(r.tiles, ['.', '.', '.', '.']);
  assert.equal(r.reenter, 'pattern');
  assert.equal(r.gifts, 0);
  assert.deepEqual(g.errors, []);
});

test('tablica: nie ma wyjścia w środku (Esc to tylko pauza, nic nie kończy ani nie daje nagrody)', async t => {
  const g = await setup(t);
  await g.page.evaluate(() => { press(); Engine.step(2); answer(true); Engine.step(1); });
  await g.tap('Escape');
  const mid = await g.page.evaluate(() => ({ state: Game.state, phase: Patterns.phase, opts: !!pat.opts, mini: ((Save.read().lv || {})['beach-1'] || {}).mini }));
  assert.equal(mid.state, 'pattern');
  assert.equal(mid.phase, 'good');
  assert.equal(mid.opts, true);
  assert.equal(mid.mini, undefined);
  const frozen = await g.page.evaluate(() => { const t = Patterns.taskT, i = Patterns.idx; Engine.step(300); return { same: Patterns.idx === i, state: Game.state, paused: Game.paused }; });
  assert.equal(frozen.state, 'pattern');
  assert.equal(frozen.same, true, 'w pauzie zadanie stoi');
  await g.tap('Escape');
  const after = await g.page.evaluate(() => { Engine.step(100); return { state: Game.state, paused: Game.paused, idx: Patterns.idx, right: Patterns.right }; });
  assert.equal(after.paused, false);
  assert.equal(after.state, 'pattern');
  assert.equal(after.idx, 1);
  assert.equal(after.right, 1);
  const noExit = await g.page.evaluate(() => {
    const out = [];
    for (const k of ['Escape', 'Escape', 'Space', 'Enter', 'KeyV']) { window.tap(k); Engine.step(5); out.push(Game.state); }
    return out;
  });
  assert.deepEqual(noExit, ['pattern', 'pattern', 'pattern', 'pattern', 'pattern']);
  assert.deepEqual(g.errors, []);
});

test('tablica: kończy się sama w skończonym czasie, gdy nikt nic nie robi (bez nagrody, bez kary)', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    press(); Engine.step(2);
    const hp = Game.players.map(p => p.hp);
    let frames = 0, retryAt = -1;
    while (Game.state === 'pattern' && frames < 8000) {
      Engine.step(1); frames++;
      if (retryAt < 0 && Patterns.phase === 'retry') retryAt = frames;
    }
    return {
      frames, retryAt, state: Game.state, hp: Game.players.map((p, i) => p.hp === hp[i] && !p.dead),
      mini: Save.read().lv['beach-1'].mini.wzory, gifts: Game.giftTotals().total,
      opts: pat.opts,
    };
  });
  assert.equal(r.state, 'play');
  assert.ok(r.retryAt > 0 && r.retryAt <= 5 * (720 + 170 + 50) + 120, 'plansza wyniku po ' + r.retryAt + ' klatkach');
  assert.ok(r.frames <= 60 * 90, 'całość najwyżej 90 s: ' + r.frames);
  assert.ok(r.hp.every(Boolean));
  assert.deepEqual(r.mini, { won: false, best: 0 });
  assert.equal(r.gifts, 0);
  assert.equal(r.opts, null);
  assert.deepEqual(g.errors, []);
});

test('tablica: szybkie podejście trwa ok. minuty (5 dobrych odpowiedzi w mniej niż 40 s)', async t => {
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

test('tablica w 2P: współpraca, jeden gracz wystarcza do wejścia i wyboru, wynik wspólny', async t => {
  const g = await setup(t, true);
  const r = await g.page.evaluate(() => {
    press(); Engine.step(2);
    const state = Game.state;
    answer(true); Engine.step(1);
    const out = { state, phase: Patterns.phase, right: Patterns.right, players: Game.players.length };
    Engine.step(85);
    for (let i = 1; i < 5; i++) solve(true);
    out.mini = Save.read().lv['beach-1'].mini.wzory;
    out.inside = Game.players.every(p => Math.abs(p.x - pat.x) < 9 * TS);
    return out;
  });
  assert.equal(r.state, 'pattern');
  assert.equal(r.phase, 'good');
  assert.equal(r.right, 1);
  assert.equal(r.players, 2);
  assert.deepEqual(r.mini, { won: true, best: 5 });
  assert.ok(r.inside);
  await g.shot('pattern-2p');
  assert.deepEqual(g.errors, []);
});

test('tablica: wrogowie stoją na czas podgry i wracają po niej, gracze nie wychodzą poza płaski odcinek', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    const e = new Enemy('dachshund', pat.x + 60, pat.gy * TS - 30);
    Game.enemies.push(e);
    press(); Engine.step(2);
    const x0 = e.x;
    Engine.step(60);
    const frozen = e.x === x0;
    Game.players[0].x = (pat.tx - 30) * TS; Engine.step(2);
    const left = Game.players[0].x >= (pat.tx - 8) * TS;
    Game.players[0].x = (pat.tx + 30) * TS; Engine.step(2);
    const right = Game.players[0].x < (pat.tx + 8) * TS;
    return { frozen, left, right, listed: Game.enemies.includes(e) };
  });
  assert.equal(r.frozen, true);
  assert.equal(r.left, true);
  assert.equal(r.right, true);
  assert.equal(r.listed, true);
  assert.deepEqual(g.errors, []);
});

test('poziom beach-1: tablica na płaskim odcinku, końcówka z areną Kraba bez zmian i nadal osiągalna', async t => {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => { Game.start(LEVELS.findIndex(l => l.id === 'beach-1'), false); });
  const r = await g.page.evaluate(`(${ANALYZE.toString()})()`);
  const info = await g.page.evaluate(() => {
    const L = Game.level, d = L.things.find(x => x.type === 'pattern'), a = L.things.find(x => x.type === 'arena');
    const tx = Math.round(d.x / TS);
    let flat = true;
    for (let x = tx - 8; x <= tx + 8; x++) if (L.get(x, d.gy) !== 'G' || L.get(x, d.gy - 1) !== '.' || L.get(x, d.gy - 2) !== '.') flat = false;
    let spikes = false;
    for (let x = tx - 8; x <= tx + 8; x++) for (let y = d.gy - 4; y <= d.gy; y++) if (L.get(x, y) === '^') spikes = true;
    return { flat, spikes, count: L.things.filter(x => x.type === 'pattern').length, beforeArena: d.x < a.x - 30 * TS };
  });
  assert.deepEqual(r.errors, []);
  assert.equal(info.count, 1);
  assert.ok(info.flat, 'płaska ziemia pod tablicą i nad nią wolne miejsce');
  assert.equal(info.spikes, false);
  assert.ok(info.beforeArena, 'tablica w środku poziomu, nie w końcówce');
  assert.ok(r.reach.candle || r.reach.arena, 'poziom nadal da się przejść do areny');
  assert.deepEqual(g.errors, []);
});

test('tablica: na platformę da się wskoczyć zwykłym skokiem z ziemi (wszystkie 3 układy, bez teleportu na platformę)', async t => {
  const g = await setup(t);
  const r = await g.page.evaluate(() => {
    const out = [];
    for (const n of [2, 3]) {
      press(); Engine.step(2);
      while (pat.opts.length !== n && Patterns.idx < 4) { toGround(); answer(true); Engine.step(85); }
      if (pat.opts.length !== n) break;
      toGround();
      const o = pat.opts[0], p = Game.players[0];
      p.x = o.tx * TS + 20; p.y = pat.gy * TS - p.h; p.vx = p.vy = 0; Engine.step(2);
      Engine.virtualPress('KeyW'); Engine.step(30); Engine.virtualRelease('KeyW'); Engine.step(10);
      out.push({ n, phase: Patterns.phase });
      Engine.step(300);
      Game.state === 'pattern' && (Patterns.leave(Game));
      toGround();
    }
    return out;
  });
  assert.ok(r.length >= 1);
  for (const x of r) assert.ok(['good', 'bad', 'reveal'].includes(x.phase), 'skok z ziemi wybrał odpowiedź: ' + JSON.stringify(x));
  assert.deepEqual(g.errors, []);
});
