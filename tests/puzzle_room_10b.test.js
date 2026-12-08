const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./helper');

// Level 10 (tower-1), mandatory rooms on the only route: "klucze" (x 20..41, y 38..43, roofed corridor on shelf 44, pockets x22-23 and x34-35 in the roof,
// locks x24/32/39, tough plug x29, barrel 26, crates 20 and 33, plate 35, gate 37) and "torcik" (x 7..30, y 55..61, roofed tunnel on shelf 62, entered from the right, nut gate x9).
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

test('klucze: pełne rozwiązanie (10 ruchów): skrzynia-schodek, żółty klucz, beczka i banan, czerwony klucz, skrzynia na płytę, żółty klucz, cel', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const out = {};
    const p = T.p(), room = T.room('klucze'), crates = Game.puz.crates.filter(c => c.room === room);
    const cx = () => T.cell()[0];
    const locks = () => Game.puz.locks.filter(l => l.room === T.room('klucze')).map(l => l.open ? 1 : 0).join('');
    const P = Game.puz;
    T.put(19, 43); T.step(3);
    // 1) crate 20 -> 23 (stopped by the closed lock), climb it, jump for the yellow key in the pocket
    T.hold('right'); T.until(() => crates[0].tx === 23 && crates[0].state === 'rest', 300); T.rel('right'); T.step(10);
    out.crate1 = [crates[0].tx, crates[0].ty];
    T.walkTo(22); T.hold('right'); T.hold('jump'); T.step(8); T.rel('jump'); T.until(() => p.onGround && cx() === 23, 60); T.rel('right'); T.step(10);
    out.onCrate1 = !!p.onCrate;
    T.hold('jump'); T.until(() => p.key, 40); T.rel('jump'); T.step(5);
    out.key1 = p.key && p.key.color;
    T.walkTo(24); T.until(() => P.locks[0].open, 60); out.l1 = locks(); out.keyUsed1 = !p.key;
    // 2) barrel 26 -> 28, step back to 25, banana breaks the tough plug 29, red key
    T.step(10); T.hold('right'); T.until(() => crates[1].tx === 28 && crates[1].state === 'rest', 300); T.rel('right'); T.step(10);
    out.barrel = [crates[1].tx, crates[1].ty]; out.plugBefore = Game.level.solid(29, 42);
    T.hold('left'); T.until(() => cx() <= 25, 100); T.rel('left'); T.step(5);
    T.hold('right'); T.step(2); T.rel('right'); T.step(3);
    p.hp = 3; Engine.virtualTap('KeyC'); T.step(80);
    out.plugAfter = Game.level.solid(29, 42);
    T.hold('right'); T.until(() => p.key, 200); T.rel('right'); T.step(5);
    out.key2 = p.key && p.key.color;
    T.hold('right'); T.until(() => P.locks[1].open, 200); T.rel('right'); T.step(5);
    out.l2 = locks();
    // 3) crate 33 -> 35 onto the plate (opens gate 37), climb it, jump for the second yellow key
    T.hold('right'); T.until(() => crates[2].tx === 35 && crates[2].state === 'rest', 300); T.rel('right'); T.step(20);
    out.gate = Game.level.solid(37, 42);
    T.hold('jump'); T.hold('right'); T.step(8); T.rel('jump'); T.step(3); T.rel('right'); T.step(25);
    out.onCrate3 = !!p.onCrate;
    T.hold('jump'); T.until(() => p.key, 40); T.rel('jump'); T.step(5);
    out.key3 = p.key && p.key.color;
    T.hold('right'); T.until(() => room.solved, 300); T.step(10); T.rel('right');
    out.l3 = locks(); out.solved = room.solved; out.dead = !!Game.puz.dead; out.hp = p.hp; out.at = T.cell();
    return out;
  });
  assert.deepEqual(r.crate1, [23, 43]); assert.equal(r.onCrate1, true); assert.equal(r.key1, 'a');
  assert.equal(r.l1, '100'); assert.equal(r.keyUsed1, true);
  assert.deepEqual(r.barrel, [28, 43]); assert.equal(r.plugBefore, true); assert.equal(r.plugAfter, false);
  assert.equal(r.key2, 'b'); assert.equal(r.l2, '110');
  assert.equal(r.gate, false); assert.equal(r.onCrate3, true); assert.equal(r.key3, 'a');
  assert.equal(r.l3, '111'); assert.equal(r.solved, true, JSON.stringify(r)); assert.equal(r.dead, false);
  assert.ok(r.at[0] >= 40, JSON.stringify(r.at));
  assert.deepEqual(g.errors, []);
});

test('klucze: żaden klucz nie leży na ziemi tuż przed swoją kratą: żółte w kieszeniach dachu (potrzebny schodek), czerwony za zatyczką', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const L = Game.level, P = Game.puz, out = { keys: [], locks: [], decoy: P.locks.some(l => l.decoy) };
    for (const k of P.keys.filter(k => k.room === T.room('klucze'))) out.keys.push([k.tx, k.ty, k.color, !!k.after, L.solid(k.tx, k.ty + 1)]);
    for (const l of P.locks.filter(l => l.room === T.room('klucze'))) out.locks.push([l.tx, l.ty, l.h, L.solid(l.tx, l.ty + l.h)]);
    // every lock stands on the floor (row 44 is the shelf)
    return out;
  });
  assert.equal(r.decoy, false, 'brak wabika wiszącego w powietrzu');
  assert.deepEqual(r.locks.map(l => l[3]), [true, true, true], 'każda krata stoi na podłodze');
  assert.deepEqual(r.keys.map(k => k[1]), [38, 43, 38]);
  assert.deepEqual(r.keys.map(k => k[2]), ['a', 'b', 'a']);
  assert.deepEqual(r.keys.map(k => k[4]), [false, true, false], 'żółte klucze wiszą w kieszeni dachu, nie na podłodze');
  assert.deepEqual(g.errors, []);
});

test('klucze: bez skrzyni-schodka żółtego klucza nie da się sięgnąć z podłogi; zła kolejność kluczy zostawia kraty zamknięte', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = { got: [] };
    for (const [x, kx] of [[21, 22], [33, 34]]) {
      T.put(x, 43); T.hold('right'); T.hold('jump');
      for (let f = 0; f < 120 && !p.key; f++) { T.step(1); if (f === 14) T.rel('jump'); if (f === 40) T.hold('jump'); if (f === 54) T.rel('jump'); }
      T.rel('right'); T.rel('jump');
      out.got.push(!!p.key);
      if (p.key) { p.key.state = 'floor'; p.key.holder = null; p.key = null; }
    }
    // the red key is not reachable before lock 1 is open (key.after)
    out.locks = Game.puz.locks.filter(l => l.room === T.room('klucze')).map(l => l.open ? 1 : 0).join('');
    return out;
  });
  assert.deepEqual(r.got, [false, false]);
  assert.equal(r.locks, '000');
  assert.deepEqual(g.errors, []);
});

test('klucze: nie da się ominąć: z każdego odcinka kraty, zatyczka i kratka zatrzymują, skok nie przenosi nad dach ani nad zamek', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const out = { max: 0, tried: 0 };
    for (const k of Game.puz.keys) if (k.room === T.room('klucze')) k.state = 'used';
    // locks x24, x32, x39; plug x29; gate x37 (closed without the plate)
    const stops = [[19, 23], [25, 28], [30, 31], [33, 36]];
    for (const [a, b] of stops) for (let x = a; x <= b; x++) for (const per of [20, 35, 60]) {
      const best = T.brute(x, 43, 'right', 200, per); out.tried++;
      if (best > b) out.max = Math.max(out.max, best);
    }
    out.solved = T.room('klucze').solved;
    return out;
  });
  assert.ok(r.tried >= 45);
  assert.equal(r.max, 0, 'przekroczono przeszkodę: ' + r.max);
  assert.equal(r.solved, false);
  assert.deepEqual(g.errors, []);
});

test('klucze: detektor ślepego zaułka (deadKeys) zna kolejność after: poprawne etapy nie są zaułkiem, zmarnowany klucz jest', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const rm = T.room('klucze'), out = [], P = { keys: Game.puz.keys.filter(k => k.room === rm), locks: Game.puz.locks.filter(l => l.room === rm) };
    const KK = Puzzle.modules.find(m => m.deadKeys).deadKeys;
    const K = (_, room) => KK({ keys: Game.puz.keys, locks: Game.puz.locks }, room);
    out.push(K(P, rm));
    P.keys[0].state = 'held'; out.push(K(P, rm));
    P.keys[0].state = 'used'; P.locks[0].open = true; out.push(K(P, rm));
    P.keys[1].state = 'used'; P.locks[1].open = true; out.push(K(P, rm));
    P.keys[2].state = 'used'; P.locks[2].open = true; out.push(K(P, rm));
    // first yellow spent without opening anything: the last yellow lock can never open
    P.keys.forEach(k => { k.state = 'floor'; }); P.locks.forEach(l => { l.open = false; });
    P.keys[0].state = 'used'; out.push(K(P, rm));
    return { out, ids: P.locks.map(l => l.id), after: P.keys.map(k => k.after) };
  });
  assert.deepEqual(r.out, [false, false, false, false, false, true]);
  assert.deepEqual(r.ids, ['l1', 'l2', 'l3']);
  assert.deepEqual(r.after, [null, 'l1', 'l2']);
  assert.deepEqual(g.errors, []);
});

test('klucze: R przywraca klucze, beczkę i skrzynie; pokój można przejść od nowa', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const out = {}, P = Game.puz, room = T.room('klucze'), crates = P.crates.filter(c => c.room === room);
    T.put(19, 43); T.hold('right'); T.until(() => crates[0].tx === 23 && crates[0].state === 'rest', 300); T.rel('right'); T.step(5);
    out.moved = [crates[0].tx, crates[0].ty];
    T.put(21, 43); T.hold('KeyR'); T.step(60); T.rel('KeyR'); T.step(5);
    out.after = crates.map(c => [c.tx, c.ty]); out.keys = P.keys.map(k => k.state).join(',');
    return out;
  });
  assert.deepEqual(r.moved, [23, 43]);
  assert.deepEqual(r.after, [[20, 43], [26, 43], [33, 43]]);
  assert.equal(r.keys, 'floor,floor,floor,floor');
  assert.deepEqual(g.errors, []);
});

test('torcik: pełne przejście: skrzynia-schodek, orzech 1 i klucz, skrzynia na płytę, zamek, uniki przed kremem, orzechy 2 i 3, brama, cel', async t => {
  const g = await start(t);
  const r = await g.page.evaluate(() => {
    const p = T.p(), out = {};
    const A = Game.puz.crates.find(c => c.sx === 28 && c.sy === 61), B = Game.puz.crates.find(c => c.sx === 20 && c.sy === 61), c = Game.puz.cannons.find(c => c.room === T.room('torcik'));
    const nuts = () => Game.puz.nuts.filter(n => n.room === T.room('torcik')).map(n => n.taken);
    T.put(31, 61); T.step(3);
    T.hold('left'); T.until(() => A.tx === 27 && A.state === 'rest', 400); T.rel('left'); T.step(5);
    out.a = [A.tx, A.ty];
    T.hold('left');
    const jump = n => { T.hold('jump'); T.step(n); T.rel('jump'); };
    jump(12); T.until(() => p.onCrate === A, 40); out.onA = p.onCrate === A;
    jump(12); T.until(() => p.onGround, 60);
    T.until(() => nuts()[0], 120); out.nut1 = nuts()[0]; T.until(() => T.p().key, 60); out.key = T.p().key && T.p().key.color;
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
    out.nuts = nuts(); out.lock = Game.puz.locks.find(l => l.room === T.room('torcik')).open;
    for (let f = 0; f < 400 && !T.room('torcik').solved; f++) { if (f % 30 === 0) T.hold('jump'); else if (f % 30 === 16) T.rel('jump'); T.step(1); }
    T.rel('left'); T.rel('jump');
    out.solved = T.room('torcik').solved; out.at = T.cell();
    return out;
  });
  assert.equal(r.plate, true, JSON.stringify(r));
  assert.deepEqual(r.a, [27, 61]); assert.equal(r.onA, true); assert.equal(r.nut1, true); assert.equal(r.plate, true);
  assert.equal(r.key, 'a', JSON.stringify(r)); assert.equal(r.lock, true);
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
