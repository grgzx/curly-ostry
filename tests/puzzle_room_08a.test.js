const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Level 8: "Zapalnik" (main route, x 135-151, three plugs) and "Wysadzanie" (main route, x 236-250, three plugs): each plug needs its own barrel and a banana.
async function start(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'cave-1'), false);
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW' };
    window.T = {
      p: () => Game.players[0],
      room: id => Game.puz.rooms.find(r => r.id === id),
      barrels: id => T.room(id).crates.filter(c => c.kind === 'barrel'),
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; p.invuln = 0; },
      walk(dir, until, max) { T.hold(dir); for (let f = 0; f < (max || 300) && !until(); f++) T.step(1); T.rel(dir); T.step(2); },
      face(dir) { T.hold(dir); T.step(2); T.rel(dir); T.step(2); },
      throwBanana() { Engine.virtualTap('KeyC'); T.step(1); },
      cell: () => Math.floor(T.p().cx / TS),
      // push the barrel `i` of the room right until it rests at `to`, then step back to `back` and throw a banana at it
      blow(id, i, from, to, back) {
        const b = T.barrels(id)[i], p = T.p();
        T.put(from, p.y < 14 * TS ? 12 : 19);
        T.walk('right', () => b.tx === to && b.state === 'rest', 600);
        T.walk('left', () => T.cell() <= back, 200);
        T.face('right'); p.hp = 3; T.step(1);
        const hp = p.hp;
        T.throwBanana(); T.step(80);
        return { hp0: hp, hp: p.hp, left: T.barrels(id).length, cracks: T.room(id).blastCracks.filter(c => !c.broken).length };
      },
    };
    T.step(5);
  });
  return g;
}

const CFG = {
  zapalnik: { y: 12, barrels: [136, 142, 147], plugs: [140, 145, 150], push: [[135, 139, 136], [141, 144, 141], [146, 149, 146]], exit: 153 },
  wysadzanie: { y: 19, barrels: [237, 241, 246], plugs: [239, 244, 249], push: [[236, 238, 235], [240, 243, 240], [245, 248, 245]], exit: 252 },
};

test('Pokoje 6 i 7: dane, trzy beczki i trzy twarde zatyczki, checkpointy, brak wrogów, noDetect', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(CFG => {
    const L = Game.level, out = {};
    out.rooms = Object.keys(CFG).map(id => { const r = T.room(id); return { id, main: r.main, w: r.w, solved: r.solved, barrels: r.crates.map(c => [c.tx, c.ty]), plugs: [...new Set(r.blastCracks.map(c => c.tx))], tough: r.blastCracks.every(c => c.tough) }; });
    out.cps = L.things.filter(x => x.type === 'checkpoint').map(c => c.n);
    out.near = Object.keys(CFG).map(id => { const r = T.room(id); return r.x - Math.max(...L.things.filter(x => x.type === 'checkpoint' && Math.round(x.x / TS) < r.x).map(x => Math.round(x.x / TS))); });
    out.enemies = Object.keys(CFG).map(id => { const r = T.room(id); return L.things.filter(x => ENEMY_DEFS[x.type] && Math.round(x.x / TS) >= r.x && Math.round(x.x / TS) < r.x + r.w && Math.round(x.y / TS) >= r.y && Math.round(x.y / TS) < r.y + r.h).length; });
    out.noDetect = Object.keys(CFG).map(id => Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, T.room(id))));
    return out;
  }, CFG);
  assert.ok(r.rooms.every(x => x.main && x.w <= 24 && !x.solved && x.tough));
  for (const x of r.rooms) {
    assert.deepEqual(x.barrels, CFG[x.id].barrels.map(b => [b, CFG[x.id].y]), x.id);
    assert.deepEqual(x.plugs, CFG[x.id].plugs, x.id);
  }
  assert.deepEqual(r.cps, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.ok(r.near.every(d => d <= 12), 'checkpoint blisko: ' + r.near);
  assert.deepEqual(r.enemies, [0, 0]);
  assert.deepEqual(r.noDetect, [true, true]);
  assert.deepEqual(g.errors, []);
});

for (const id of ['zapalnik', 'wysadzanie']) {
  test(id + ': trzy beczki po kolei (dosunięcie, cofnięcie o 3 kafle, banan), bez obrażeń, pokój rozwiązany, wyjście na podłogę', async t => {
    const g = await start(t);
    const c = CFG[id];
    const r = await g.page.evaluate(([id, c]) => {
      const out = { steps: [] }, p = T.p();
      let prev = T.room(id).blastCracks.length;
      for (let i = 0; i < 3; i++) {
        const [from, to, back] = c.push[i];
        const b = T.barrels(id)[0];
        T.put(from, c.y);
        T.walk('right', () => b.tx === to && b.state === 'rest', 600);
        const solved0 = T.room(id).solved;
        T.walk('left', () => T.cell() <= back, 200);
        T.face('right'); p.hp = 3; T.step(1);
        T.throwBanana(); T.step(90);
        const left = T.room(id).blastCracks.filter(q => !q.broken).length;
        out.steps.push({ i, barrel: b.tx, solved0, hp: p.hp, plugsLeft: left, barrels: T.barrels(id).length, dead: !!Game.puz.dead });
        prev = left;
      }
      T.walk('right', () => T.room(id).solved, 600);
      out.solved = T.room(id).solved;
      T.walk('right', () => T.cell() >= c.exit && p.onGround, 400);
      out.exit = [T.cell(), Math.floor((p.y + p.h - 1) / TS)];
      return out;
    }, [id, c]);
    r.steps.forEach((s, i) => {
      assert.equal(s.barrel, c.plugs[i] - 1, 'beczka przy zatyczce ' + i);
      assert.equal(s.hp, 3, 'bezpieczna odległość, krok ' + i);
      assert.equal(s.plugsLeft, 3 - (i + 1) > 0 ? (3 - (i + 1)) * (id === 'zapalnik' ? 3 : 3) : 0, 'zatyczka ' + i + ' pęka, kolejne stoją');
      assert.equal(s.barrels, 2 - i, 'tylko ta beczka znika');
      assert.equal(s.dead, false);
    });
    assert.equal(r.solved, true);
    assert.ok(r.exit[0] >= c.exit && r.exit[1] === 19, 'wyjście: ' + r.exit);
    await g.shot('puzzle-room-08a-' + id);
    assert.deepEqual(g.errors, []);
  });

  test(id + ': dwie beczki obok siebie (odstęp 2) wybuchają łańcuchem i druga jest stracona (R naprawia)', async t => {
    const g = await start(t);
    const c = CFG[id];
    const r = await g.page.evaluate(([id, c]) => {
      const [b0, b1] = T.barrels(id), p = T.p(), out = {};
      b1.tx = c.plugs[0] - 1; b1.x = b1.tx * TS; b1.rest = 30;
      b0.tx = c.plugs[0] - 3; b0.x = b0.tx * TS; b0.rest = 30;
      T.put(c.plugs[0] - 6, c.y); T.face('right'); T.throwBanana(); T.step(120);
      out.barrels = T.barrels(id).length;
      out.removed = Game.puz.blast.removed.length;
      out.dead = !!Game.puz.dead;
      return out;
    }, [id, c]);
    assert.equal(r.barrels, 1, 'łańcuch zabrał dwie beczki');
    assert.equal(r.removed, 2);
    assert.deepEqual(g.errors, []);
  });
}

// Brute force: from every standing cell before the barrier, hold right/left/none with periodic jumps (and grapple held):
// until the room is solved nobody gets past the barrier column.
const BREAKOUT = ([id, from, barrier, open]) => {
  const p = T.p(), room = T.room(id), L = Game.level, out = { runs: 0, leaks: [] };
  const starts = [];
  for (let x = from; x < barrier; x++) for (let y = 1; y < L.h - 1; y++) if (L.solid(x, y + 1) && !L.solid(x, y) && !L.solid(x, y - 1)) starts.push([x, y]);
  Game.enemies.length = 0;
  for (const [sx, sy] of starts) for (const dir of ['right', 'left', null]) for (const sp of [false, true]) for (const [J, P] of [[6, 40], [14, 40], [26, 50], [10, 22]]) {
    Puzzle.resetRoom(Game, room, false);
    for (const cr of room.blastCracks) if ((open || []).includes(cr.tx)) { cr.broken = true; Game.level.set(cr.tx, cr.ty, '.'); }
    T.put(sx, sy); p.invuln = 1e9; p.hp = 3;
    if (dir) T.hold(dir);
    if (sp) T.hold('KeyV');
    let bad = false;
    for (let f = 0; f < 140 && !bad; f++) {
      if (f % P === 0) T.hold('jump');
      if (f % P === J) T.rel('jump');
      T.step(1);
      if (!room.solved && p.x + p.w > barrier * TS) bad = true;
    }
    T.rel('right'); T.rel('left'); T.rel('jump'); T.rel('KeyV'); T.step(2);
    out.runs++;
    if (bad) out.leaks.push([sx, sy, dir, sp, J, P]);
  }
  return out;
};

test('Zapalnik: nie do ominięcia: skoki ze wszystkich miejsc przed pokojem nie przechodzą pierwszej zatyczki (140)', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(BREAKOUT, ['zapalnik', 116, 140]);
  assert.ok(r.runs > 300, 'za mało prób: ' + r.runs);
  assert.deepEqual(r.leaks.slice(0, 5), [], 'obejście: ' + r.leaks.length);
  assert.deepEqual(g.errors, []);
});

for (const [id, from, plugs] of [['zapalnik', 116, [140, 145, 150]], ['wysadzanie', 226, [239, 244, 249]]]) {
  plugs.forEach((plug, k) => {
    test(id + ': nie do ominięcia: skoki nie przechodzą zatyczki ' + plug + ' (poprzednie rozbite) przed rozwiązaniem', async t => {
      const g = await start(t);
      const r = await g.page.evaluate(BREAKOUT, [id, k ? plugs[k - 1] + 1 : from, plug, plugs.slice(0, k)]);
      assert.ok(r.runs > 50, 'za mało prób: ' + r.runs);
      assert.deepEqual(r.leaks.slice(0, 5), [], 'obejście: ' + r.leaks.length);
      assert.deepEqual(g.errors, []);
    });
  });
}

test('Zapalnik i Wysadzanie: R w pokoju przywraca początek (beczki, zatyczki) i zaułek nie blokuje', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(CFG => {
    const out = {};
    for (const id of Object.keys(CFG)) {
      const c = CFG[id], [b] = T.barrels(id);
      const tx0 = b.tx;
      T.put(c.push[0][0], c.y); T.walk('right', () => b.tx > tx0, 300);
      T.hold('KeyR'); T.step(60); T.rel('KeyR'); T.step(5);
      out[id] = { barrels: T.barrels(id).map(q => q.tx), tx0, cracks: T.room(id).blastCracks.filter(q => !q.broken).length, total: T.room(id).blastCracks.length, dead: !!Game.puz.dead };
    }
    return out;
  }, CFG);
  for (const id of Object.keys(CFG)) {
    assert.equal(r[id].cracks, r[id].total, id + ': zatyczki wracają');
    assert.deepEqual(r[id].barrels, CFG[id].barrels, id + ': beczki wracają');
    assert.equal(r[id].dead, false);
  }
  assert.deepEqual(g.errors, []);
});
