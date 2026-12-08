// Puzzle module: lever + bridge toggled by a boomerang hit (or a player pressing down on it).
// Data: L.add('lever', tx, ty, { id, target: '<bridge id>' }), L.add('bridge', tx, ty, { w, id }).
// The lever tile stands in the row where a player stands; the bridge is a row of one-way tiles ('F').
(() => {
  const LV = { COOL: 20, EXTEND: 4, RETRACT: 2, PAD: 20 };

  const boxOf = l => ({ x: l.tx * TS - LV.PAD, y: l.ty * TS + 2, w: TS + LV.PAD * 2, h: TS - 2 });
  const keyOf = (l, i) => l.id || 'lever' + i;

  const bridgeBusy = (game, b) => game.players.some(p => !p.dead &&
    p.x + p.w > b.tx * TS && p.x < (b.tx + b.w) * TS && p.y + p.h > (b.ty - 2) * TS && p.y < (b.ty + 1) * TS + 4);

  const setTiles = (game, b) => {
    for (let i = 0; i < b.w; i++) game.level.set(b.tx + i, b.ty, i < b.n ? 'F' : '.');
  };

  const flip = (game, l) => {
    const P = game.puz;
    const br = P.bridges.find(b => b.id === l.target);
    if (l.on && br && bridgeBusy(game, br)) return false;
    l.on = !l.on; l.cool = LV.COOL;
    Audio_.play(l.on ? 'checkpoint' : 'puff');
    game.spawnFx('conf', l.tx * TS, l.ty * TS);
    return true;
  };

  Puzzle.register({
    init(game, P, st) {
      P.levers = []; P.bridges = [];
      for (const t of game.level.things) {
        const tx = Math.round(t.x / TS), ty = Math.round(t.y / TS);
        if (t.type === 'lever') P.levers.push({ tx, ty, id: t.id, target: t.target, on: false, cool: 0, room: Puzzle.roomAtCell(game, tx, ty) });
        else if (t.type === 'bridge') P.bridges.push({ tx, ty, w: t.w || 6, id: t.id, n: 0, room: Puzzle.roomAtCell(game, tx, ty) });
      }
      P.levers.forEach((l, i) => {
        const snap = l.room && st.solved[l.room.id];
        if (snap && snap.levers && snap.levers[keyOf(l, i)]) l.on = true;
      });
      for (const b of P.bridges) {
        if (P.levers.some(l => l.target === b.id && l.on)) b.n = b.w;
        setTiles(game, b);
      }
    },

    update(game, P) {
      for (const l of P.levers) {
        if (l.cool > 0) l.cool--;
        if (l.cool > 0 || (l.room && l.room.solved)) continue;
        const box = boxOf(l);
        let hit = false;
        for (const b of game.boomerangs) {
          if (b.dead || b.back || !aabb(b, box)) continue;
          b.back = true; hit = true;
          break;
        }
        if (!hit) hit = game.players.some(p => !p.dead && aabb(p, box) && Engine.hit(p.id, 'down'));
        if (hit) flip(game, l);
      }
      for (const b of P.bridges) {
        const want = P.levers.some(l => l.target === b.id && l.on);
        const speed = want ? LV.EXTEND : LV.RETRACT;
        b.t = (b.t || 0) + 1;
        if (b.t % speed) continue;
        if (want && b.n < b.w) { b.n++; setTiles(game, b); }
        else if (!want && b.n > 0 && !bridgeBusy(game, b)) { b.n--; setTiles(game, b); }
      }
    },

    reset(game, room) {
      const P = game.puz;
      for (const l of P.levers) if (l.room === room) { l.on = false; l.cool = 0; }
      // retraction itself waits while someone stands on the bridge (see update)
    },

    // asks the core to reset the room after a respawn even if no crate moved
    dirty(game, room) {
      return game.puz.levers.some(l => l.room === room && l.on);
    },

    solved(game, room, snap) {
      const P = game.puz;
      snap.levers = {};
      P.levers.forEach((l, i) => { if (l.room === room) snap.levers[keyOf(l, i)] = l.on; });
    },

    noDetect(game, room) {
      const P = game.puz;
      const bridges = P.bridges.filter(b => b.room === room);
      return (P.levers.some(l => l.room === room) || bridges.length > 0) && !(bridges.length && bridges.every(b => b.n >= b.w));
    },

    draw(ctx, game, P) {
      for (const b of P.bridges) PuzzleArt.bridge(ctx, b.tx * TS - Camera.x, b.ty * TS - Camera.y, b.w, b.n);
      for (const l of P.levers) PuzzleArt.lever(ctx, l.tx * TS - Camera.x, l.ty * TS - Camera.y, l.on, game.time);
    },
  });
})();
