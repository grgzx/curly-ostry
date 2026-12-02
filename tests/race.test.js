const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');

function loadRace() {
  const dir = path.join(__dirname, '..', 'js', 'screens');
  let seed = 1;
  const sandbox = { Engine: { rand: () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, hit: () => false, held: () => false, keyHit: () => false }, Audio_: { play() {} }, W: 384, H: 216 };
  vm.createContext(sandbox);
  for (const f of ['race_data.js', 'race.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8').replace(/^const /gm, 'var '), sandbox, { filename: f });
  return vm.runInContext('Race', sandbox);
}

test('wyścig: czysta logika toru, okrążeń i bota bez przeglądarki', () => {
  const R = loadRace();
  const tr = R.track;
  assert.ok(tr.len > 700 && tr.len < 1200, 'długość pętli: ' + tr.len);
  const p0 = R.posAt(tr, 0, 0), pEnd = R.posAt(tr, tr.len, 0);
  assert.ok(Math.hypot(p0.x - pEnd.x, p0.y - pEnd.y) < 0.01, 'tor jest zamkniętą pętlą');
  const right = R.posAt(tr, 100, 8), mid = R.posAt(tr, 100, 0);
  const nr = R.nearestOnTrack(tr, right.x, right.y);
  assert.ok(Math.abs(nr.lat - 8) < 1.5, 'odsunięcie w prawo to dodatnie lat: ' + nr.lat);
  assert.ok(nr.d < 9 && nr.d > 7, 'odległość od osi: ' + nr.d);
  assert.ok(Math.abs(R.nearestOnTrack(tr, mid.x, mid.y).lat) < 0.5);

  assert.equal(R.lapOf(-30, tr.len, 2), 1, 'przed linią startu to jeszcze 1. okrążenie');
  assert.equal(R.lapOf(tr.len - 1, tr.len, 2), 1);
  assert.equal(R.lapOf(tr.len + 1, tr.len, 2), 2);
  assert.equal(R.lapOf(1.5 * tr.len, tr.len, 2), 2);
  assert.equal(R.lapOf(9 * tr.len, tr.len, 2), 2, 'licznik nie przekracza liczby okrążeń');
  assert.ok(R.arcDelta(tr, 2, 4) > 0 && R.arcDelta(tr, 4, 2) < 0, 'postęp w przód dodatni, w tył ujemny');
  assert.ok(R.arcDelta(tr, tr.n - 1, 1) > 0, 'przejście przez linię startu liczy się w przód');

  assert.ok(R.rubberBand(200) < R.rubberBand(0) && R.rubberBand(0) < R.rubberBand(-200), 'gumka: z przewagą wolniej, z tyłu szybciej');
  assert.ok(R.rubberBand(1e6) >= 0.7 && R.rubberBand(-1e6) <= 1.1, 'gumka ma granice');
  assert.ok(R.BOT_V * R.rubberBand(-1e6) < 0.85, 'bot nawet z gumką jest wolniejszy od dobrego gracza (ok. 0,9)');

  const b = { x: 0, y: 0, a: 0, vx: 0, vy: 0, air: 0, spin: 0, boost: 0 };
  for (let i = 0; i < 300; i++) R.stepBike(b, { gas: true, left: false, right: false, brake: false }, 'track');
  const vTrack = Math.hypot(b.vx, b.vy);
  const s = { x: 0, y: 0, a: 0, vx: 0, vy: 0, air: 0, spin: 0, boost: 0 };
  for (let i = 0; i < 300; i++) R.stepBike(s, { gas: true, left: false, right: false, brake: false }, 'sand');
  assert.ok(vTrack > 0.6, 'gaz rozpędza rower: ' + vTrack);
  assert.ok(Math.hypot(s.vx, s.vy) < vTrack * 0.6, 'piasek wyraźnie zwalnia');
  const a0 = b.a;
  for (let i = 0; i < 20; i++) R.stepBike(b, { gas: true, left: false, right: true, brake: false }, 'track');
  assert.ok(b.a > a0, 'prawo skręca zgodnie z ruchem wskazówek zegara');
  for (let i = 0; i < 60; i++) R.stepBike(b, { gas: false, left: false, right: false, brake: true }, 'track');
  assert.ok(Math.hypot(b.vx, b.vy) < 0.05, 'hamulec zatrzymuje');
  const sp = { x: 0, y: 0, a: 0, vx: 1, vy: 0, air: 0, spin: 10, boost: 0 };
  R.stepBike(sp, { gas: true, left: false, right: false, brake: false }, 'track');
  assert.ok(sp.a > 0.2 && sp.spin === 9, 'skórka obraca rower i ignoruje sterowanie');
});

test('wyścig: sam bot przejeżdża dwa okrążenia w 35–50 s bez zderzeń i bez wypadania poza tor', () => {
  const R = loadRace();
  const tr = R.track, world = R.world;
  const p = R.posAt(tr, tr.len - 30, 0);
  const b = { x: p.x, y: p.y, a: p.a, idx: p.i, prog: -30, vx: 0, vy: 0, air: 0, spin: 0, boost: 0, rc: 0 };
  let lane = 0, t = 0, hits = 0, offTrack = 0;
  for (; t < 8000 && b.prog < 2 * tr.len; t++) {
    lane = R.botLane(tr, world, b.prog, lane);
    const ctl = R.botControl(tr, b, { target: R.BOT_V, lane });
    const nr = R.nearestOnTrack(tr, b.x, b.y, b.idx);
    const sand = nr.d > R.halfW;
    if (sand) offTrack++;
    const pud = world.puddles.some(q => Math.hypot(b.x - q.x, b.y - q.y) < q.r);
    R.stepBike(b, ctl, b.air > 0 ? 'air' : pud ? 'puddle' : sand ? 'sand' : 'track');
    for (const o of world.solids) if (Math.hypot(b.x - o.x, b.y - o.y) < o.r + 4.5) hits++;
    for (const r of world.ramps) if (!b.rc && Math.hypot(b.x - r.x, b.y - r.y) < r.r) { b.air = 26; b.boost = 70; b.rc = 56; }
    if (b.rc) b.rc--;
    const n2 = R.nearestOnTrack(tr, b.x, b.y, b.idx);
    b.prog += R.arcDelta(tr, b.idx, n2.i); b.idx = n2.i;
  }
  assert.ok(b.prog >= 2 * tr.len, 'bot ukończył wyścig');
  assert.ok(t / 60 > 35 && t / 60 < 50, 'czas bota ' + (t / 60).toFixed(1) + ' s');
  assert.equal(hits, 0, 'bot omija parasole, wydmy i palmy');
  assert.ok(offTrack < 200, 'bot trzyma się toru, klatek na piasku: ' + offTrack);
});

async function enter(g, two) {
  await g.tap(two ? 'Digit2' : 'Digit1'); await g.tap('Space');
  await g.page.evaluate(two => {
    Game.start(LEVELS.findIndex(l => l.id === 'beach-2'), two);
    Engine.seed(11);
    Game.enemies.forEach(e => e.dead = true);
  }, two);
}

test('wypożyczalnia: ↓ / S wchodzi do wyścigu, w 1P jest bot, Esc nic nie zmienia', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await enter(g, false);
  await g.page.evaluate(() => {
    const s = Game.level.things.find(q => q.type === 'bikeshop');
    const p = Game.players[0];
    p.x = s.x + 10; p.y = s.y + 12; p.vx = 0; p.vy = 0;
    Camera.x = s.x - W / 2 + 20; Camera.y = 12 * 16;
  });
  await g.shot('race-shop');
  await g.tap('KeyS');
  await g.wait(100);
  const st = await g.page.evaluate(() => ({ state: Game.state, bikes: Race.bikes.map(b => ({ id: b.id, bot: b.bot })), ready: Race.ready }));
  assert.equal(st.state, 'race');
  assert.deepEqual(st.bikes, [{ id: 'p1', bot: false }, { id: 'bot', bot: true }], 'w 1P Curly kontra bot');
  assert.ok(st.ready > 0, 'plansza „Gotowi?” przed startem');
  await g.shot('race-ready');
  await g.step(300);
  await g.shot('race-start');
  const before = await g.page.evaluate(() => ({ t: Race.t, ready: Race.ready }));
  await g.page.evaluate(() => { Game.miniT = Game.SKIP_T; }); await g.tap('Escape');
  await g.step(20);
  const after = await g.page.evaluate(() => ({
    state: Game.state, paused: Game.paused, t: Race.t, mini: ((Save.read().lv || {})['beach-2'] || {}).mini, gifts: Game.miniGifts('beach-2'), hp: Game.players.map(p => p.hp),
  }));
  assert.equal(after.state, 'play', 'Esc wychodzi z wyścigu');
  assert.ok(!after.paused);
  assert.equal(after.mini, undefined, 'nic nie zapisane przed końcem');
  assert.equal(after.gifts, 0);
  assert.deepEqual(after.hp, [3], 'kawałki tortu nietknięte');
  await g.page.evaluate(() => { Game.state = 'race'; Race.start(Game); Game.miniT = Game.SKIP_T; Engine.virtualPress('Escape'); Race.update(Game); Engine.virtualRelease('Escape'); });
  assert.equal(await g.page.evaluate(() => Game.state), 'play', 'Esc działa też na planszy „Gotowi?”');
  assert.deepEqual(g.errors, []);
});

test('wyścig 1P: wygrana z botem daje 5 prezentów tylko raz, przegrana nie daje nic i da się ją powtórzyć', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await enter(g, false);
  const r = await g.page.evaluate(() => {
    const out = {};
    Game.state = 'race';
    Race.start(Game);
    Engine.step(1);
    Race.bikes[0].prog = 2 * Race.track.len + 1;
    for (let i = 0; i < 250 + 5; i++) Race.update(Game);
    out.first = Race.firstPrize; out.winner = Race.winner && Race.winner.id; out.end = Race.end; out.finished = Race.finished;
    out.save1 = Save.read().lv['beach-2'].mini.rowery;
    Race.start(Game);
    Race.bikes[0].prog = 2 * Race.track.len + 1;
    for (let i = 0; i < 250 + 5; i++) Race.update(Game);
    out.second = Race.firstPrize;
    out.save2 = Save.read().lv['beach-2'].mini.rowery;
    out.gifts = Game.miniGifts('beach-2');
    return out;
  });
  assert.equal(r.finished, true);
  assert.equal(r.winner, 'p1');
  assert.equal(r.first, true, 'pierwsza wygrana daje prezenty');
  assert.equal(r.save1.won, true);
  assert.ok(r.save1.best > 0);
  assert.equal(r.second, false, 'druga wygrana nie daje prezentów');
  assert.equal(r.gifts, 5, 'nagroda liczona raz');
  assert.equal(r.save2.won, true);
  await g.page.evaluate(() => { Race.start(Game); Race.bikes[0].prog = 2 * Race.track.len + 1; for (let i = 0; i < 256; i++) Race.update(Game); Game.state = 'race'; });
  await g.shot('race-win');
  await g.shot('race-lost-or-won');
  assert.deepEqual(g.errors, []);

  const lost = await g.page.evaluate(() => {
    localStorage.clear();
    Save.update(s => { s.lv = {}; });
    Race.start(Game);
    for (let i = 0; i < 250; i++) Race.update(Game);
    Race.bikes[1].prog = 2 * Race.track.len + 1;
    Race.update(Game);
    return { end: Race.end, win: Race.winner.id, save: Save.read().lv['beach-2'].mini.rowery, gifts: Game.miniGifts('beach-2'), first: Race.firstPrize };
  });
  assert.equal(lost.win, 'bot');
  assert.ok(lost.end < 0, 'przegrana czeka na banan albo koniec odliczania');
  assert.deepEqual(lost.save, { won: false, best: 0 }, 'bez wygranej i prezentów');
  assert.equal(lost.gifts, 0);
  assert.equal(lost.first, false);
  const early = await g.page.evaluate(() => {
    Engine.virtualPress('KeyC'); Race.update(Game); Engine.virtualRelease('KeyC');
    return { finished: Race.finished };
  });
  assert.ok(early.finished, 'tuż po przegranej banan jest zablokowany (żeby nie przeskoczyć planszy)');
  const again = await g.page.evaluate(() => {
    for (let i = 0; i < Race.RETRY_LOCK + 2; i++) Race.update(Game);
    Engine.virtualPress('KeyC'); Race.update(Game); Engine.virtualRelease('KeyC');
    return { ready: Race.ready, end: Race.end, finished: Race.finished, t: Race.t, state: Game.state };
  });
  assert.ok(again.ready > 0 && again.end === 0 && !again.finished && again.t === 0, 'banan zaczyna od nowa');
  assert.equal(again.state, 'race');
  const back = await g.page.evaluate(() => {
    Game.state = 'race';
    Race.bikes[1].prog = 2 * Race.track.len + 1;
    Engine.step(260);
    const st = { finished: Race.finished, retry: Race.retry };
    Engine.step(Race.RETRY_T + 5);
    return { ...st, state: Game.state, gifts: Game.miniGifts('beach-2'), hp: Game.players.map(p => p.hp) };
  });
  assert.ok(back.finished && back.retry > 0);
  assert.equal(back.state, 'play', 'po ok. 4 s bez klawisza wraca do poziomu');
  assert.equal(back.gifts, 0, 'przegrana bez prezentów');
  assert.deepEqual(back.hp, [3], 'bez kary w tortach');
  assert.deepEqual(g.errors, []);
});

test('wyścig 2P: Curly kontra Prosty, sterowanie rozdzielone, wspólna pula prezentów', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await enter(g, true);
  const init = await g.page.evaluate(() => {
    Race.start(Game); Game.state = 'race';
    return Race.bikes.map(b => ({ id: b.id, bot: b.bot, kind: b.kind }));
  });
  assert.deepEqual(init, [{ id: 'p1', bot: false, kind: 'curly' }, { id: 'p2', bot: false, kind: 'prosty' }]);
  const ctrl = await g.page.evaluate(() => {
    Engine.step(250);
    const r = { a1: Race.bikes[0].a, a2: Race.bikes[1].a };
    Engine.virtualPress('KeyD'); Engine.virtualPress('KeyW'); Engine.step(40); Engine.virtualRelease('KeyD'); Engine.virtualRelease('KeyW');
    r.b1 = Race.bikes[0].a; r.b2 = Race.bikes[1].a; r.v1 = Math.hypot(Race.bikes[0].vx, Race.bikes[0].vy); r.v2 = Math.hypot(Race.bikes[1].vx, Race.bikes[1].vy);
    Engine.virtualPress('ArrowLeft'); Engine.virtualPress('ArrowUp'); Engine.step(40); Engine.virtualRelease('ArrowLeft'); Engine.virtualRelease('ArrowUp');
    r.c2 = Race.bikes[1].a; r.w2 = Math.hypot(Race.bikes[1].vx, Race.bikes[1].vy);
    return r;
  });
  assert.ok(ctrl.b1 > ctrl.a1, 'D skręca rower P1 w prawo');
  assert.equal(ctrl.b2, ctrl.a2, 'klawisze P1 nie ruszają P2');
  assert.ok(ctrl.v1 > 0.3, 'W to gaz P1');
  assert.ok(ctrl.v2 < 0.1, 'P2 stoi, bo nie dostał gazu');
  assert.ok(ctrl.c2 < ctrl.b2, 'strzałka w lewo skręca P2');
  assert.ok(ctrl.w2 > 0.3, 'strzałka w górę to gaz P2');
  await g.shot('race-2p');
  const res = await g.page.evaluate(() => {
    Race.start(Game);
    Engine.step(250);
    Race.bikes[1].prog = 2 * Race.track.len + 1;
    Engine.step(2);
    return { winner: Race.winner && Race.winner.id, first: Race.firstPrize, end: Race.end, save: Save.read().lv['beach-2'].mini.rowery, gifts: Game.miniGifts('beach-2') };
  });
  assert.equal(res.winner, 'p2', 'wygrać może też Prosty');
  assert.equal(res.first, true, 'w 2P wygrana któregokolwiek daje wspólną pulę');
  assert.equal(res.save.won, true);
  assert.equal(res.gifts, 5);
  await g.shot('race-2p-win');
  assert.deepEqual(g.errors, []);
});

test('wyścig: skórka od banana obraca przeciwnika, rampa daje skok i przyspieszenie, podpowiedź po dwóch wpadkach', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await enter(g, true);
  const r = await g.page.evaluate(() => {
    Race.start(Game); Game.state = 'race';
    Engine.step(250);
    const [a, c] = Race.bikes, out = {};
    const p = Race.posAt(Race.track, 400, 0);
    c.x = p.x; c.y = p.y; c.a = p.a; c.vx = 0; c.vy = 0; c.idx = p.i;
    a.x = p.x - 40; a.y = p.y;
    Engine.virtualPress('KeyC'); Engine.step(1); Engine.virtualRelease('KeyC');
    out.skins = Race.skins.length; out.stock = a.stock;
    Engine.step(30);
    const sk = Race.skins[0];
    out.ownerImmune = a.spin === 0;
    c.x = sk.x; c.y = sk.y;
    Engine.step(2);
    out.spin = c.spin;
    out.skinsAfter = Race.skins.length;
    const ramp = Race.world.ramps[0];
    c.spin = 0; c.air = 0; c.boost = 0; c.rampCd = 0;
    c.x = ramp.x; c.y = ramp.y; c.a = ramp.a; c.vx = Math.cos(ramp.a); c.vy = Math.sin(ramp.a);
    Engine.step(1);
    out.air = c.air; out.boost = c.boost;
    return out;
  });
  assert.equal(r.skins, 1, 'klawisz banana zostawia skórkę');
  assert.equal(r.stock, 1, 'skórek jest ograniczona liczba');
  assert.ok(r.ownerImmune, 'właściciel nie ślizga się na własnej skórce zaraz po rzuceniu');
  assert.ok(r.spin > 0, 'przeciwnik wpada na skórkę i się obraca');
  assert.equal(r.skinsAfter, 0, 'skórka znika po trafieniu');
  assert.ok(r.air > 0 && r.boost > 0, 'rampa: skok i przyspieszenie');
  const hint = await g.page.evaluate(() => {
    Race.start(Game);
    Engine.step(250);
    const b = Race.bikes[0], o = Race.world.solids[0];
    const before = Race.hintT;
    for (let i = 0; i < 2; i++) { b.vx = 0.9; b.vy = 0; b.x = o.x - o.r - 6; b.y = o.y; b.a = 0; b.air = 0; Engine.virtualPress('KeyW'); Engine.step(8); Engine.virtualRelease('KeyW'); }
    return { before, after: Race.hintT };
  });
  assert.equal(hint.before, 0);
  assert.ok(hint.after > 0, 'po dwóch wpadkach z rzędu jest podpowiedź');
  assert.deepEqual(g.errors, []);
});

test('wyścig: pełny przebieg 1P: stojący gracz przegrywa, bot kończy w 35–55 s, bez błędów', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await enter(g, false);
  const r = await g.page.evaluate(() => {
    Race.start(Game); Game.state = 'race';
    Engine.step(250);
    let t = 0;
    while (!Race.finished && t < 6000) { Engine.step(1); t++; }
    return { t, finished: Race.finished, winner: Race.winner && Race.winner.id, save: ((Save.read().lv || {})['beach-2'] || {}).mini };
  });
  assert.ok(r.finished, 'wyścig kończy się, gdy bot jedzie sam');
  assert.equal(r.winner, 'bot', 'stojący gracz przegrywa z botem');
  assert.ok(r.t / 60 > 35 && r.t / 60 < 55, 'czas wyścigu bota: ' + (r.t / 60).toFixed(1) + ' s');
  assert.deepEqual(r.save.rowery, { won: false, best: 0 });
  await g.shot('race-bot-wins');
  assert.deepEqual(g.errors, []);
});

test('wyścig: kończy się sam w skończonym czasie, także gdy nikt nie steruje (1P i 2P)', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  for (const two of [false, true]) {
    await enter(g, two);
    const r = await g.page.evaluate(() => {
      Race.start(Game); Game.state = 'race';
      let n = 0, finishedAt = -1;
      const cap = Race.READY + Race.LIMIT + Race.RETRY_T + 400;
      while (Game.state === 'race' && n < cap) { Engine.step(1); n++; if (finishedAt < 0 && Race.finished) finishedAt = n; }
      return { n, cap, finishedAt, state: Game.state, why: Race.endWhy, winner: Race.winner && Race.winner.id, gifts: Game.miniGifts('beach-2'), hp: Game.players.map(p => p.hp) };
    });
    assert.equal(r.state, 'play', 'wraca do poziomu sam: ' + JSON.stringify(r));
    assert.ok(r.n < r.cap && r.n / 60 < 110, 'czas do powrotu: ' + (r.n / 60).toFixed(1) + ' s');
    assert.ok(r.finishedAt > 0 && r.finishedAt / 60 < 95, 'koniec wyścigu: ' + (r.finishedAt / 60).toFixed(1) + ' s');
    assert.equal(r.gifts, 0, 'bez sterowania nikt nie wygrywa (1P: bot, 2P: limit czasu)');
    assert.deepEqual(r.hp, two ? [3, 3] : [3]);
    await g.page.evaluate(() => { localStorage.clear(); Save.update(s => { s.lv = {}; }); });
  }
  assert.deepEqual(g.errors, []);
});

test('wyścig 2P: limit 90 s bez mety kończy się przegraną bez nagrody, a nagroda pada tylko raz', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await enter(g, true);
  const r = await g.page.evaluate(() => {
    Race.start(Game); Game.state = 'race';
    Engine.step(Race.READY + 5);
    Race.bikes[0].prog = 0.5 * Race.track.len; Race.bikes[1].prog = 0.4 * Race.track.len;
    const t0 = Race.t;
    Engine.step(Race.LIMIT - t0 + 2);
    const out = { finished: Race.finished, why: Race.endWhy, end: Race.end, gifts: Game.miniGifts('beach-2'), save: Save.read().lv['beach-2'].mini.rowery };
    Race.start(Game); Race.bikes[0].prog = 2 * Race.track.len + 1; Engine.step(Race.READY + 3);
    out.firstWin = Race.firstPrize;
    Race.start(Game); Race.bikes[1].prog = 2 * Race.track.len + 1; Engine.step(Race.READY + 3);
    out.secondWin = Race.firstPrize; out.giftsAfter = Game.miniGifts('beach-2');
    return out;
  });
  assert.equal(r.finished, true);
  assert.equal(r.why, 'time');
  assert.ok(r.end < 0, 'brak zwycięzcy to przegrana');
  assert.equal(r.gifts, 0);
  assert.equal(r.save.won, false);
  assert.equal(r.firstWin, true, 'pierwsza wygrana daje prezenty');
  assert.equal(r.secondWin, false, 'kolejna już nie');
  assert.equal(r.giftsAfter, 5, 'nagroda raz');
  assert.deepEqual(g.errors, []);
});

test('poziom beach-2 z wypożyczalnią: struktura, płaski grunt pod budką, koniec poziomu bez zmian', async (t) => {
  const g = await launch();
  t.after(() => g.close());
  await g.tap('Digit1'); await g.tap('Space');
  await g.page.evaluate(() => { Game.start(LEVELS.findIndex(l => l.id === 'beach-2'), false); });
  const info = await g.page.evaluate(`(${ANALYZE.toString()})()`);
  assert.equal(info.counts.bikeshop, 1, 'jedna wypożyczalnia');
  assert.equal(info.counts.arena, 1, 'arena mini bossa zostaje');
  assert.deepEqual(info.errors, []);
  assert.ok(info.reach.bikeshop, 'wypożyczalnia osiągalna');
  const near = await g.page.evaluate(() => {
    const L = Game.level, s = L.things.find(q => q.type === 'bikeshop');
    const a = L.things.find(q => q.type === 'arena');
    const from = Math.floor((s.x - 6) / 16), to = Math.floor((s.x + 38) / 16);
    const gy = Math.round(s.y / 16) + 2;
    let flat = true;
    for (let x = from - 2; x <= to + 2; x++) if (L.get(x, gy) !== 'G' || L.get(x, gy - 1) !== '.' || L.get(x, gy - 2) !== '.' || L.get(x, gy - 3) !== '.') flat = false;
    const noSpikes = !L.things.some(q => q.type !== 'bikeshop' && Math.abs(q.x - s.x) < 40 && q.type === 'spikes');
    return { flat, tile: Math.round(s.x / 16), arena: Math.round(a.x / 16), noSpikes };
  });
  assert.ok(near.flat, 'budka stoi na płaskim, wolnym odcinku');
  assert.ok(near.arena - near.tile > 100, 'wypożyczalnia jest w środku poziomu, daleko od areny');
  assert.deepEqual(g.errors, []);
});
