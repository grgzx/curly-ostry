const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Level 10 (tower-1), mandatory rooms on the only route: "klucze" (x 20..41, y 38..43, roofed corridor on shelf 44, locks x25/31/37,
// decoy shaft x23) and "torcik" (x 7..30, y 55..61, roofed tunnel on shelf 62, entered from the right, nut gate x9).
async function start(t) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(() => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === 'tower-1'), false);
    Game.enemies.length = 0;
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW' };
    window.T = {
      p: () => Game.players[0],
      room: id => Game.puz.rooms.find(r => r.id === id),
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.invuln = 1e9; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; },
      cell: () => { const p = Game.players[0]; return [Math.floor(p.cx / TS), Math.floor((p.y + p.h - 1) / TS)]; },
      until(fn, max) { for (let f = 0; f < (max || 300) && !fn(); f++) T.step(1); return fn(); },
      walkTo(tx, max = 300) {
        const p = Game.players[0], d = tx * TS + 3 > p.x ? 'right' : 'left';
        T.hold(d);
        for (let f = 0, x0 = -1; f < max && T.cell()[0] !== tx; f++) { x0 = p.x; T.step(1); if (p.x === x0 && f > 5) break; }
        T.rel(d);
      },
      // run in one direction with jump pulses; returns the furthest cell reached
      brute(tx, ty, dir, frames, period) {
        T.put(tx, ty); T.hold(dir);
        let best = T.cell()[0];
        for (let f = 0; f < frames; f++) {
          if (f % period === 0) T.hold('jump'); else if (f % period === 10) T.rel('jump');
          Game.puz.dead = null; T.step(1);
          const c = T.cell()[0]; best = dir === 'right' ? Math.max(best, c) : Math.min(best, c);
        }
        T.rel(dir); T.rel('jump');
        return best;
      },
    };
    T.step(5);
  });
  return g;
}

test('dane: oba pokoje obowiązkowe, <= 24 szer., checkpoint blisko, bez wrogów/serc/kolców, noDetect, dach z lity', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const L = Game.level, out = {};
    for (const id of ['klucze', 'torcik']) {
      const room = T.room(id);
      const inRect = x => { const tx = Math.round(x.x / TS), ty = Math.round(x.y / TS); return tx >= room.x && tx < room.x + room.w && ty >= room.y && ty < room.y + room.h; };
      let hazards = 0;
      for (let x = room.x; x < room.x + room.w; x++) for (let y = room.y; y < room.y + room.h; y++) if (L.hazard(x, y)) hazards++;
      out[id] = {
        main: room.main, w: room.w, keyRoom: !!room.keyRoom, hazards,
        foreign: L.things.filter(x => (ENEMY_DEFS[x.type] || x.type === 'heart') && inRect(x)).length,
        noDetect: Puzzle.modules.some(m => m.noDetect && m.noDetect(Game, room)),
        gift: L.things.some(x => x.type === 'gift' && Math.round(x.x / TS) >= room.goal.x && Math.round(x.x / TS) < room.goal.x + room.goal.w && Math.round(x.y / TS) >= room.goal.y && Math.round(x.y / TS) < room.goal.y + room.goal.h),
      };
    }
    out.roofK = [19, 30, 41].map(x => L.solid(x, 37) && L.solid(x, 40));
    out.roofT = [9, 20, 30].map(x => L.solid(x, 54));
    out.cps = L.things.filter(x => x.type === 'checkpoint').map(c => [c.n, Math.round(c.x / TS), Math.round(c.y / TS)]).sort((a, b) => a[0] - b[0]);
    return out;
  });
  for (const id of ['klucze', 'torcik']) {
    assert.equal(r[id].main, true); assert.ok(r[id].w <= 24); assert.equal(r[id].foreign, 0); assert.equal(r[id].noDetect, true);
    assert.equal(r[id].hazards, 0); assert.equal(r[id].gift, true);
  }
  assert.equal(r.klucze.keyRoom, true);
  assert.deepEqual(r.roofK, [true, true, true]);
  assert.deepEqual(r.roofT, [true, true, true]);
  assert.deepEqual(r.cps.map(c => c[0]), r.cps.map((_, i) => i + 1), 'checkpointy kolejno');
  const cp = n => r.cps.find(c => c[0] === n);
  assert.ok(cp(4)[1] <= 20 && cp(4)[1] >= 8, 'checkpoint przed pokojem 13');
  assert.ok(cp(3)[1] - 30 <= 12 && cp(3)[1] > 30, 'checkpoint przed pokojem 15 (wejście z prawej)');
  assert.deepEqual(g.errors, []);
});

test('klucze: kolejność żółty, czerwony, żółty otwiera kraty, pokój rozwiązany i prezent osiągalny', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    T.put(19, 43);
    T.walkTo(21); T.step(2); T.walkTo(25); T.step(3);
    out.l1 = Game.puz.locks.map(l => l.open ? 1 : 0).join('');
    T.walkTo(28); T.step(2); T.walkTo(31); T.step(3);
    out.l2 = Game.puz.locks.map(l => l.open ? 1 : 0).join('');
    T.walkTo(34); T.step(2); T.walkTo(37); T.step(3); T.walkTo(40); T.step(5);
    out.l3 = Game.puz.locks.map(l => l.open ? 1 : 0).join('');
    out.solved = T.room('klucze').solved; out.dead = !!Game.puz.dead;
    return out;
  });
  assert.equal(r.l1, '0100'); assert.equal(r.l2, '0110'); assert.equal(r.l3, '0111');
  assert.equal(r.solved, true); assert.equal(r.dead, false);
  assert.deepEqual(g.errors, []);
});

test('klucze: żółty klucz na pułapkowej kłódce (szyb x23) = ślepy zaułek; R przywraca pokój', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    T.put(19, 43); T.walkTo(21); T.step(2); T.walkTo(23); T.step(2);
    T.hold('jump'); T.step(14); T.rel('jump'); T.step(60);
    out.decoy = Game.puz.locks[0].open; out.dead = !!Game.puz.dead;
    return out;
  });
  assert.equal(r.decoy, true); assert.equal(r.dead, true);
  assert.deepEqual(g.errors, []);
});

test('klucze: nie da się ominąć: z każdego odcinka kraty zatrzymują, skok nie przenosi nad dach ani nad kratę', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const out = { max: 0 };
    for (const k of Game.puz.keys) k.state = 'used';
    const stops = [[19, 24], [26, 30], [32, 36]];
    for (const [a, b] of stops) for (let x = a; x <= b; x += 2) for (const per of [20, 35, 60]) {
      const best = T.brute(x, 43, 'right', 200, per);
      if (best > b) out.max = Math.max(out.max, best);
    }
    out.solved = T.room('klucze').solved;
    return out;
  });
  assert.equal(r.max, 0, 'przekroczono kratę: ' + r.max);
  assert.equal(r.solved, false);
  assert.deepEqual(g.errors, []);
});

test('torcik: pełne przejście: skrzynia-schodek, orzech 1, skrzynia na płytę, uniki przed kremem, orzechy 2 i 3, brama, cel', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    const A = Game.puz.crates.find(c => c.sx === 28), B = Game.puz.crates.find(c => c.sx === 20), c = Game.puz.cannons.find(c => c.room === T.room('torcik'));
    const nuts = () => Game.puz.nuts.filter(n => n.room === T.room('torcik')).map(n => n.taken);
    T.put(31, 61); T.step(3);
    T.hold('left'); T.until(() => A.tx === 27 && A.state === 'rest', 400); T.rel('left'); T.step(5);
    out.a = [A.tx, A.ty];
    T.hold('left');
    const jump = n => { T.hold('jump'); T.step(n); T.rel('jump'); };
    jump(12); T.until(() => p.onCrate === A, 40); out.onA = p.onCrate === A;
    jump(12); T.until(() => p.onGround, 60);
    T.until(() => nuts()[0], 120); out.nut1 = nuts()[0];
    T.until(() => p.x <= 24 * 16 - 6, 200);
    T.until(() => p.onGround && p.y > 61 * 16 + 16 - p.h - 4, 120); T.rel('left'); T.step(3);
    T.hold('left'); T.until(() => B.tx === 18 && B.state === 'rest', 400); T.rel('left'); T.step(25);
    out.plate = T.room('torcik').plates[0].pressed;
    T.hold('left');
    for (let f = 0; f < 1500 && !nuts().every(Boolean); f++) {
      const rb = c.ribbon; let j = false;
      if (p.onCrate === B || (p.onGround && p.x > 16 * 16 && p.x < 20 * 16)) j = true;
      if (rb && p.onGround && p.x < 17 * 16) { const d = rb.head - p.cx; if (d > -4 && d < 48) j = true; }
      if (p.onGround && p.vx === 0 && p.x < 17 * 16) j = true;
      if (j) T.hold('jump'); else T.rel('jump');
      T.step(1);
    }
    T.rel('jump');
    out.nuts = nuts();
    for (let f = 0; f < 400 && !T.room('torcik').solved; f++) { if (f % 30 === 0) T.hold('jump'); else if (f % 30 === 16) T.rel('jump'); T.step(1); }
    T.rel('left'); T.rel('jump');
    out.solved = T.room('torcik').solved; out.at = T.cell();
    return out;
  });
  assert.equal(r.plate, true, JSON.stringify(r));
  assert.deepEqual(r.a, [27, 61]); assert.equal(r.onA, true); assert.equal(r.nut1, true); assert.equal(r.plate, true);
  assert.deepEqual(r.nuts, [true, true, true]);
  assert.equal(r.solved, true, JSON.stringify(r));
  assert.ok(r.at[0] <= 9, JSON.stringify(r.at));
  assert.deepEqual(g.errors, []);
});

test('torcik: nie da się ominąć: bez rozwiązania nie wejdziesz na blok bez schodka, nie przejdziesz bramy ani górą', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    let min = 99;
    Game.puz.crates.length = 0;
    // block x24..26 (from the right), gate x16, nut gate x9 (behind the cannon x10): no crates, no nuts, nothing solved
    for (const [a, b, stop] of [[27, 30, 27], [17, 23, 17], [11, 15, 10]]) for (let x = a; x <= b; x += 2) for (const per of [20, 35, 60]) {
      const best = T.brute(x, 61, 'left', 200, per);
      if (best < stop) min = Math.min(min, best);
    }
    return { min, solved: T.room('torcik').solved, nuts: Game.puz.nuts.filter(n => n.room === T.room('torcik')).map(n => n.taken) };
  });
  assert.equal(r.min, 99, 'min ' + 'przekroczono przeszkodę: ' + r.min);
  assert.equal(r.solved, false);
  assert.deepEqual(g.errors, []);
});
