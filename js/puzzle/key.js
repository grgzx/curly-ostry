// Puzzle module: keys and locks. Data: L.add('key', tx, ty, { color, after? }), L.add('lock', tx, ty, { color, h, id?, after?, decoy? }).
// A player picks up one key at a time (it floats above the head); touching a lock of the same color opens it for good and
// uses the key. `after` names the lock id that must be open before the key/lock can be reached ('id' option on locks).
// Rooms flagged { keyRoom: true } on the 'puzzle' thing get an abstract dead-end search (see deadKeys) instead of the solver:
// dead end = some required lock (not flagged decoy) can no longer be opened by the keys that remain.
(() => {
  const KY = { PAD: 3 };

  const keyBox = k => ({ x: k.tx * TS + 1, y: k.ty * TS + 1, w: 14, h: 14 });
  const lockBox = l => ({ x: l.tx * TS - KY.PAD, y: l.ty * TS, w: TS + KY.PAD * 2, h: l.h * TS });
  const lockSet = (game, l) => { for (let i = 0; i < l.h; i++) game.level.set(l.tx, l.ty + i, l.open ? '.' : 'D'); };

  // abstract state search: can every required (non-decoy) lock still be opened? Players carry up to `cap` keys in total.
  function deadKeys(P, room, cap = 1) {
    const keys = P.keys.filter(k => k.room === room), locks = P.locks.filter(l => l.room === room);
    const need = locks.map((l, i) => i).filter(i => !locks[i].decoy);
    if (!need.length) return false;
    const held0 = keys.map((k, i) => i).filter(i => keys[i].state === 'held');
    const taken0 = keys.map(k => k.state === 'used' || k.state === 'held');
    const seen = new Set();
    const stack = [{ open: locks.map(l => l.open), held: held0, taken: taken0 }];
    const reach = (st, a) => !a || locks.some((l, i) => l.id === a && st.open[i]);
    while (stack.length) {
      const st = stack.pop();
      const sig = st.open.map(Number).join('') + '|' + st.held.join(',') + '|' + st.taken.map(Number).join('');
      if (seen.has(sig)) continue;
      seen.add(sig);
      if (need.every(i => st.open[i])) return false;
      if (st.held.length < cap) {
        keys.forEach((k, i) => { if (!st.taken[i] && reach(st, k.after)) stack.push({ open: st.open, held: [...st.held, i].sort(), taken: st.taken.map((v, j) => v || j === i) }); });
      }
      for (const h of st.held) {
        locks.forEach((l, i) => {
          if (st.open[i] || l.color !== keys[h].color || !reach(st, l.after)) return;
          stack.push({ open: st.open.map((v, j) => v || j === i), held: st.held.filter(x => x !== h), taken: st.taken });
        });
      }
    }
    return true;
  }

  function dropKey(game, k) {
    if (k.holder) k.holder.key = null;
    k.holder = null; k.state = 'floor';
  }

  Puzzle.register({
    init(game, P, st) {
      P.keys = []; P.locks = [];
      for (const t of game.level.things) {
        const tx = Math.round(t.x / TS), ty = Math.round(t.y / TS);
        if (t.type === 'key') P.keys.push({ tx, ty, color: t.color || 'a', after: t.after || null, state: 'floor', holder: null, room: Puzzle.roomAtCell(game, tx, ty) });
        else if (t.type === 'lock') P.locks.push({ tx, ty, h: t.h || 3, color: t.color || 'a', id: t.id || null, after: t.after || null, decoy: !!t.decoy, open: false, room: Puzzle.roomAtCell(game, tx, ty) });
        else if (t.type === 'puzzle' && t.keyRoom) { const r = P.rooms.find(q => q.id === t.id); if (r) r.keyRoom = true; }
      }
      for (const r of P.rooms) {
        const snap = st.solved[r.id];
        if (!snap || !snap.locks) continue;
        P.locks.filter(l => l.room === r).forEach((l, i) => { l.open = !!snap.locks[i]; });
        P.keys.filter(k => k.room === r).forEach((k, i) => { if (snap.keys[i] === 'used') k.state = 'used'; });
      }
      for (const l of P.locks) lockSet(game, l);
    },

    update(game, P) {
      for (const k of P.keys) {
        if (k.state === 'held' && (!k.holder || k.holder.dead)) dropKey(game, k);
        else if (k.state === 'held' && k.room && k.room.solved && k.room.keyRoom) { k.holder.key = null; k.holder = null; k.state = 'used'; }
      }
      for (const p of game.players) {
        if (p.dead) continue;
        if (!p.key) {
          for (const k of P.keys) {
            if (k.state !== 'floor' || !aabb(p, keyBox(k))) continue;
            if (k.room && k.room.solved && k.room.keyRoom) continue;
            k.state = 'held'; k.holder = p; p.key = k; Audio_.play('gift');
            game.spawnFx('conf', k.tx * TS, k.ty * TS);
            break;
          }
        } else {
          const k = p.key;
          for (const l of P.locks) {
            if (l.open || l.color !== k.color || !aabb(p, lockBox(l))) continue;
            l.open = true; lockSet(game, l);
            k.state = 'used'; k.holder = null; p.key = null;
            Audio_.play('candle'); game.spawnFx('conf', l.tx * TS, (l.ty + 1) * TS);
            break;
          }
        }
      }
      if (P.dead) return;
      for (const r of P.rooms) {
        if (!r.keyRoom || r.solved) continue;
        const ps = Puzzle.playersIn(game, r);
        if (!ps.length || !ps.every(p => p.onGround) || game.players.some(p => p.dead)) continue;
        if (deadKeys(P, r, game.players.filter(p => !p.dead).length || 1)) { P.dead = { room: r, t: 0 }; return; }
      }
    },

    reset(game, room) {
      const P = game.puz;
      for (const k of P.keys) {
        if (k.room !== room) continue;
        if (k.holder) k.holder.key = null;
        k.holder = null; k.state = 'floor';
      }
      for (const l of P.locks) {
        if (l.room !== room) continue;
        const was = l.open;
        l.open = false; lockSet(game, l);
        if (!was) continue;
        const box = { x: l.tx * TS, y: l.ty * TS, w: TS, h: l.h * TS };
        for (const p of game.players) if (!p.dead && aabb(p, box)) { p.x = p.cx < box.x + TS / 2 ? box.x - p.w - 1 : box.x + TS + 1; p.vx = 0; }
      }
    },

    dirty(game, room) {
      const P = game.puz;
      return P.keys.some(k => k.room === room && k.state !== 'floor') || P.locks.some(l => l.room === room && l.open);
    },

    solved(game, room, snap) {
      const P = game.puz;
      snap.locks = P.locks.filter(l => l.room === room).map(l => l.open);
      snap.keys = P.keys.filter(k => k.room === room).map(k => k.state === 'used' ? 'used' : 'floor');
    },

    noDetect(game, room) {
      const P = game.puz;
      return P.keys.some(k => k.room === room) || P.locks.some(l => l.room === room);
    },

    draw(ctx, game, P) {
      const t = game.time;
      for (const l of P.locks) PuzzleArt.lock(ctx, l.tx * TS - Camera.x, l.ty * TS - Camera.y, l.h, l.open, l.color, t);
      for (const k of P.keys) {
        if (k.state === 'floor' && !(k.room && k.room.solved && k.room.keyRoom)) PuzzleArt.key(ctx, k.tx * TS - Camera.x, k.ty * TS - Camera.y, k.color, t);
        else if (k.state === 'held' && k.holder) PuzzleArt.key(ctx, k.holder.cx - 8 - Camera.x, k.holder.y - 14 - Camera.y, k.color, 0);
      }
    },

    deadKeys,
  });
})();
