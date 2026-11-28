const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { launch } = require('./helper');
const { ANALYZE } = require('./level_kit');

const source = name => fs.readFileSync(path.join(__dirname, '..', 'js', 'screens', name + '.js'), 'utf8');
const { data, logic } = vm.runInNewContext(source('coder_data') + '\n' + source('coder_logic') + '\n;({data: CoderData, logic: CoderLogic})');

for (const [i, board] of data.entries()) {
  test('programowanie: wzorcowy program rozwiązuje planszę ' + (i + 1), () => {
    const before = JSON.stringify(board);
    const result = logic.interpret(board, board.solution);
    assert.equal(result.won, true);
    assert.equal(result.error, '');
    assert.equal(result.state.x, board.goal.x);
    assert.equal(result.state.y, board.goal.y);
    assert.equal(JSON.stringify(board), before, 'interpreter nie zmienia danych ani programu');
    assert.equal(JSON.stringify(result), JSON.stringify(logic.interpret(board, board.solution)), 'powtarzalność');
    assert.ok(result.trace.length >= 3);
  });
}

test('programowanie: cztery plansze, proste i krótkie', () => {
  assert.equal(data.length, 4);
  assert.ok(data.some(b => b.solution.some(c => c.op === 'repeat')), 'jest plansza z pętlą');
  assert.ok(data.some(b => b.grid.some(r => r.includes('O'))), 'jest plansza z kamieniem');
  for (const b of data) assert.ok(b.solution.length <= 8);
});

test('programowanie: kolizje, obroty, skok, warunek i błędne programy', () => {
  assert.equal(logic.interpret(data[0], []).error, 'short');
  assert.equal(logic.interpret(data[0], ['left', 'left', 'step']).error, 'blocked', 'nie wychodzi poza siatkę');
  assert.equal(logic.interpret(data[2], ['step']).error, 'blocked', 'krok nie przechodzi przez kamień');
  assert.equal(logic.interpret(data[0], ['jump']).error, 'jump', 'skok wymaga kamienia');
  assert.equal(logic.interpret(data[2], ['jump']).state.x, 3);
  const blockedLanding = JSON.parse(JSON.stringify(data[2]));
  blockedLanding.grid[3] = '#.OO....#';
  assert.equal(logic.interpret(blockedLanding, ['jump']).error, 'blocked');
  assert.equal(logic.interpret(data[0], ['right']).state.dir, 2);
  assert.equal(logic.interpret(data[0], ['left']).state.dir, 0);
  assert.equal(logic.interpret(data[2], ['ifRock']).error, 'command', 'warunek „jeśli kamień” nie należy do puli');
  for (const program of [['end'], [{ op: 'repeat', n: 3 }], [{ op: 'repeat', n: 0 }, 'end']]) {
    assert.equal(logic.interpret(data[0], program).error, 'loop');
  }
  assert.equal(logic.interpret(data[0], ['oops']).error, 'command');
  assert.equal(logic.interpret(data[0], null).error, 'program');
  assert.equal(logic.interpret(data[0], Array(65).fill('left')).error, 'program');
  const nested = [{ op: 'repeat', n: 2 }, { op: 'repeat', n: 2 }, 'step', 'end', 'end'];
  assert.equal(logic.interpret(data[0], nested).won, true, 'zagnieżdżone pętle');
  const huge = [{ op: 'repeat', n: 9 }, { op: 'repeat', n: 9 }, { op: 'repeat', n: 9 }, 'left', 'end', 'end', 'end'];
  assert.equal(logic.interpret(data[0], huge).error, 'limit', 'limit wykonania chroni pętlę gry');
});

// Sterowanie wyłącznie klawiszami gry, bez ustawiania programu i wyników.
function controls() {
  window.coderKey = code => { Engine.virtualPress(code); Engine.step(1); Engine.virtualRelease(code); Engine.step(1); };
  window.coderChoose = (command, p2 = false) => {
    const target = Coder.palette().findIndex(c => JSON.stringify(c) === JSON.stringify(command));
    if (target < 0) throw new Error('Brak polecenia: ' + JSON.stringify(command));
    for (let n = 0; Coder.snapshot.selected !== target && n < 20; n++) coderKey(p2 ? 'ArrowRight' : 'KeyD');
    coderKey(p2 ? 'Period' : 'KeyC');
  };
  window.coderSolve = (fail = [], p2 = false) => {
    for (let i = 0; i < CoderData.length; i++) {
      if (fail.includes(i)) {
        // trzy puste uruchomienia: po trzecim gra pokazuje wzorcowy program i idzie dalej
        for (let n = 0; n < 3; n++) {
          coderKey(p2 ? 'ArrowUp' : 'KeyW'); coderKey(p2 ? 'Period' : 'KeyC');
          let k = 0; while (Coder.snapshot.phase === 'run' && k++ < 1000) Engine.step(1);
        }
        let k = 0; while (Coder.snapshot.phase !== 'edit' && Coder.snapshot.phase !== 'end' && k++ < 2000) Engine.step(1);
        if (k >= 2000) throw new Error('Pokaz nie zakończył planszy');
      } else {
        for (const c of CoderData[i].solution) coderChoose(c, p2);
        coderKey(p2 ? 'ArrowUp' : 'KeyW'); coderKey(p2 ? 'Period' : 'KeyC');
        let n = 0;
        while (Coder.snapshot.phase !== 'edit' && Coder.snapshot.phase !== 'end' && n++ < 1000) Engine.step(1);
        if (n >= 1000) throw new Error('Program nie zakończył planszy');
      }
    }
    return { snapshot: Coder.snapshot, saved: Save.read().lv['jungle-3'].mini.coder, gifts: Game.miniGifts('jungle-3') };
  };
}

async function setup(t, two = false) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(two => {
    Engine.seed(3108);
    Game.start(LEVELS.findIndex(l => l.id === 'jungle-3'), two);
    Game.enemies.forEach(e => e.dead = true);
    const b = Game.level.things.find(t => t.type === 'codeboard');
    for (const p of Game.players) { p.x = b.x + 4; p.y = b.y + 12; p.vx = 0; p.vy = 0; }
    Camera.x = b.x - 160; Camera.y = b.y - 100;
  }, two);
  await g.page.evaluate(controls);
  return g;
}

test('programowanie: tablica, wejście S i ↓, wspólny edytor 2P, Esc nie wychodzi', async t => {
  const g = await setup(t, true);
  await g.shot('coder-tablica');
  await g.page.evaluate(() => coderKey('ArrowDown'));
  assert.equal((await g.state()).state, 'coder');
  await g.shot('coder-edytor-2p');
  const before = await g.page.evaluate(() => ({ time: Game.time, enemies: Game.enemies.map(e => [e.x, e.y]), players: Game.players.map(p => [p.x, p.y, p.hp]) }));
  const editor = await g.page.evaluate(() => {
    coderKey('KeyC'); coderKey('Period');
    const added = Coder.snapshot.program.length;
    coderKey('ArrowDown');
    const deleted = Coder.snapshot.program.length;
    coderKey('KeyS');
    Engine.step(120);
    return { added, deleted, remaining: Coder.snapshot.program.length, time: Game.time, enemies: Game.enemies.map(e => [e.x, e.y]), players: Game.players.map(p => [p.x, p.y, p.hp]) };
  });
  assert.equal(editor.added, 2);
  assert.equal(editor.deleted, 1);
  assert.equal(editor.remaining, 0);
  assert.deepEqual({ time: editor.time, enemies: editor.enemies, players: editor.players }, before, 'poziom stoi podczas podgry');
  assert.deepEqual(g.errors, []);
});

test('programowanie: nie ma wyjścia w środku (Esc nic nie zmienia, także w trakcie i na końcu)', async t => {
  const g = await setup(t);
  await g.page.evaluate(() => coderKey('KeyS'));
  const snap = () => g.page.evaluate(() => JSON.stringify([Game.state, Game.paused, Coder.snapshot]));
  const before = await snap();
  await g.page.evaluate(() => coderKey('Escape'));
  assert.equal(await snap(), before, 'Esc w edytorze');
  await g.page.evaluate(() => { for (const c of CoderData[0].solution) coderChoose(c); coderKey('KeyW'); coderKey('KeyC'); Engine.step(30); coderKey('Escape'); });
  const run = await g.page.evaluate(() => [Game.state, Game.paused, Coder.snapshot.phase]);
  assert.deepEqual(run, ['coder', false, 'run']);
  const end = await g.page.evaluate(() => { Engine.step(2000); return coderSolve([0, 1, 2, 3]); });
  assert.equal(end.snapshot.phase, 'end');
  await g.page.evaluate(() => coderKey('Escape'));
  assert.equal((await g.state()).state, 'coder');
  assert.equal(await g.page.evaluate(() => Game.paused), false);
  assert.deepEqual(g.errors, []);
});

test('programowanie: trzy nieudane uruchomienia pokazują wzorzec i idą dalej, bez utraty tortu', async t => {
  const g = await setup(t);
  await g.page.evaluate(() => {
    coderKey('KeyS'); coderKey('KeyC');
    for (let i = 0; i < 2; i++) { coderKey('KeyW'); coderKey('KeyC'); Engine.step(60); }
  });
  const failed = await g.page.evaluate(() => ({ ...Coder.snapshot, hp: Game.players[0].hp }));
  assert.equal(failed.phase, 'edit');
  assert.equal(failed.wrongRun, 2);
  assert.deepEqual(failed.program, ['step']);
  assert.deepEqual(failed.monkey, { x: 1, y: 3, dir: 1 });
  assert.equal(failed.hp, 3);
  await g.shot('coder-podpowiedz');
  await g.page.evaluate(() => { coderKey('KeyW'); coderKey('KeyC'); Engine.step(60); });
  const demo = await g.page.evaluate(() => Coder.snapshot);
  assert.equal(demo.phase, 'run', 'trzecia porażka włącza pokaz wzorcowego programu');
  assert.equal(JSON.stringify(demo.program), JSON.stringify(data[0].solution));
  await g.shot('coder-pokaz');
  await g.page.evaluate(() => { for (let n = 0; n < 600 && Coder.snapshot.idx === 0; n++) Engine.step(1); });
  const next = await g.page.evaluate(() => Coder.snapshot);
  assert.equal(next.idx, 1);
  assert.equal(next.score, 0);
  assert.deepEqual(next.marks, [false]);
  assert.deepEqual(next.program, []);
  assert.equal(await g.page.evaluate(() => Game.miniGifts('jungle-3')), 0);
  assert.deepEqual(g.errors, []);
});

test('programowanie: wygrana 4/4 w 2P, nagroda tylko raz i trwały rekord', async t => {
  const g = await setup(t, true);
  await g.page.evaluate(() => coderKey('KeyS'));
  const first = await g.page.evaluate(() => coderSolve([1], true));
  assert.deepEqual(first.saved, { won: true, best: 3 });
  assert.equal(first.snapshot.result.first, true);
  assert.equal(first.gifts, 3);
  await g.shot('coder-wygrana');
  const second = await g.page.evaluate(() => {
    Engine.step(220); coderKey('KeyS');
    return coderSolve([], false);
  });
  assert.deepEqual(second.saved, { won: true, best: 4 });
  assert.equal(second.snapshot.result.first, false);
  assert.equal(second.gifts, 3);
  await g.page.reload();
  assert.deepEqual(await g.page.evaluate(() => Save.read().lv['jungle-3'].mini.coder), { won: true, best: 4 });
  assert.deepEqual(g.errors, []);
});

test('programowanie: 2/4 to przegrana bez kary, banan powtarza, a bez klawisza gra wraca do poziomu', async t => {
  const g = await setup(t);
  await g.page.evaluate(() => coderKey('KeyS'));
  const lost = await g.page.evaluate(() => coderSolve([0, 1]));
  assert.deepEqual(lost.saved, { won: false, best: 2 });
  assert.equal(lost.snapshot.phase, 'end');
  assert.equal(lost.gifts, 0);
  await g.shot('coder-przegrana');
  const retry = await g.page.evaluate(() => { Engine.step(30); coderKey('KeyC'); return Coder.snapshot; });
  assert.equal(retry.phase, 'edit');
  assert.equal(retry.idx, 0);
  assert.equal(retry.score, 0);
  assert.equal(retry.result, null);
  const won = await g.page.evaluate(() => coderSolve([]));
  assert.deepEqual(won.saved, { won: true, best: 4 });
  assert.equal(won.gifts, 3, 'nagroda za wygraną w powtórce');
  const hp = await g.page.evaluate(() => Game.players.map(p => p.hp));
  assert.deepEqual(hp, [3]);
  assert.deepEqual(g.errors, []);
});

test('programowanie: bez klawisza po przegranej wraca do poziomu, a pusta gra kończy się sama', async t => {
  const g = await setup(t);
  await g.page.evaluate(() => coderKey('KeyS'));
  const all = await g.page.evaluate(() => coderSolve([0, 1, 2, 3]));
  assert.equal(all.snapshot.result.score, 0);
  assert.equal(all.snapshot.result.won, false);
  assert.equal(all.gifts, 0);
  const back = await g.page.evaluate(() => {
    for (let n = 0; n < 400 && Game.state === 'coder'; n++) Engine.step(1);
    return { state: Game.state, mini: Save.read().lv['jungle-3'].mini.coder, hp: Game.players.map(p => p.hp) };
  });
  assert.equal(back.state, 'play');
  assert.deepEqual(back.mini, { won: false, best: 0 });
  assert.deepEqual(back.hp, [3]);
  assert.deepEqual(g.errors, []);
});

test('programowanie: bez wejścia graczy podgra kończy się w skończonym czasie (bot)', async t => {
  const g = await setup(t);
  await g.page.evaluate(() => coderKey('KeyS'));
  const r = await g.page.evaluate(() => {
    // Bot układa wzorcowy program na planszy 1 i potem już nic nie robi: kolejne plansze nie mogą zawiesić gry.
    let frames = 0;
    for (const c of CoderData[0].solution) coderChoose(c);
    coderKey('KeyW'); coderKey('KeyC');
    while (Game.state === 'coder' && frames < 6000) {
      if (Coder.snapshot.phase === 'edit' && Coder.snapshot.program.length === 0 && Coder.snapshot.idx > 0) {
        coderKey('KeyW'); coderKey('KeyC'); frames += 4;
      } else { Engine.step(1); frames++; }
    }
    return { state: Game.state, frames, score: Save.read().lv['jungle-3'].mini.coder };
  });
  assert.equal(r.state, 'play');
  assert.ok(r.frames < 6000);
  assert.equal(r.score.won, false);
  assert.deepEqual(g.errors, []);
});

test('programowanie: edycja pętli i jej animowane wykonanie', async t => {
  const g = await setup(t);
  await g.page.evaluate(() => {
    coderKey('KeyS');
    for (let i = 0; i < 3; i++) { for (let n = 0; n < 3; n++) { coderKey('KeyW'); coderKey('KeyC'); for (let k = 0; k < 600 && Coder.snapshot.phase === 'run'; k++) Engine.step(1); } for (let k = 0; k < 600 && Coder.snapshot.idx === i; k++) Engine.step(1); }
    for (const c of CoderData[3].solution) coderChoose(c);
  });
  await g.shot('coder-petla');
  const loop = await g.page.evaluate(() => {
    coderKey('KeyW'); coderKey('KeyC'); Engine.step(55);
    return Coder.snapshot;
  });
  assert.equal(loop.idx, 3);
  assert.equal(loop.phase, 'run');
  assert.equal(loop.monkey.x, 3);
  assert.equal(loop.monkey.y, 4);
  await g.shot('coder-petla-wykonanie');
  assert.deepEqual(g.errors, []);
});

test('programowanie: jungle-3 zachowuje wykonalność poziomu, dyktando i arenę', async t => {
  const g = await setup(t);
  const info = await g.page.evaluate(ANALYZE);
  assert.deepEqual(info.errors, []);
  assert.ok(info.reach.candle);
  for (let n = 1; n <= info.counts.checkpoint; n++) assert.ok(info.reach['checkpoint' + n]);
  const places = await g.page.evaluate(() => Object.fromEntries(['codeboard', 'dictation', 'arena'].map(type => {
    const q = Game.level.things.find(t => t.type === type); return [type, [q.x / TS, q.y / TS]];
  })));
  assert.deepEqual(places, { codeboard: [20, 26], dictation: [124, 21], arena: [250, 27] });
  assert.deepEqual(g.errors, []);
});
