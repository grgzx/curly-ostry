// Puzzle module: nuts (Robbo screws). Data: L.add('nut', tx, ty), L.add('nutgate', tx, ty, { h: 3 }).
// The nutgate opens for good when every nut of its room (or of the whole level, outside rooms) is collected.
// Reset (R / dead end) brings the nuts back and closes the gate while the room is unsolved.
(() => {
  const nutBox = n => ({ x: n.tx * TS + 2, y: n.ty * TS + 2, w: 12, h: 13 });
  const setGate = (game, g) => { for (let i = 0; i < g.h; i++) game.level.set(g.tx, g.ty + i, g.open || g.wait ? '.' : 'D'); };
  const mine = (P, g) => P.nuts.filter(n => n.room === g.room);
  const gotAll = (P, g) => { const m = mine(P, g); return m.filter(n => n.taken).length >= Math.min(g.need || m.length, m.length); };
  const busy = (game, g) => {
    const box = { x: g.tx * TS, y: g.ty * TS, w: TS, h: g.h * TS };
    return game.players.some(p => !p.dead && aabb(p, box)) || game.puz.crates.some(c => aabb(c, box));
  };

  Puzzle.register({
    init(game, P, st) {
      P.nuts = []; P.nutgates = [];
      for (const t of game.level.things) {
        const tx = Math.round(t.x / TS), ty = Math.round(t.y / TS);
        const room = Puzzle.roomAtCell(game, tx, ty + (t.type === 'nutgate' ? 1 : 0));
        if (t.type === 'nut') P.nuts.push({ tx, ty, taken: false, room });
        else if (t.type === 'nutgate') P.nutgates.push({ tx, ty, h: t.h || 3, need: t.need || 0, open: false, wait: false, room });
      }
      for (const r of P.rooms) {
        const snap = st.solved[r.id];
        if (!snap || !snap.nuts) continue;
        for (const n of P.nuts) if (n.room === r) n.taken = true;
      }
      for (const g of P.nutgates) { g.open = gotAll(P, g); setGate(game, g); }
    },

    update(game, P) {
      for (const n of P.nuts) {
        if (n.taken) continue;
        if (game.players.some(p => !p.dead && aabb(p, nutBox(n)))) {
          n.taken = true; Audio_.play('heart'); game.spawnFx('conf', n.tx * TS, n.ty * TS);
        }
      }
      for (const g of P.nutgates) {
        if (g.wait && !busy(game, g)) { g.wait = false; setGate(game, g); }
        if (g.open || !gotAll(P, g)) continue;
        g.open = true; g.wait = false; setGate(game, g); Audio_.play('checkpoint');
      }
    },

    reset(game, room) {
      const P = game.puz;
      for (const n of P.nuts) if (n.room === room) n.taken = false;
      for (const g of P.nutgates) if (g.room === room) { g.open = false; g.wait = busy(game, g); setGate(game, g); }
    },

    dirty(game, room) {
      return game.puz.nuts.some(n => n.room === room && n.taken);
    },

    solved(game, room, snap) {
      snap.nuts = game.puz.nuts.some(n => n.room === room);
    },

    noDetect(game, room) {
      const P = game.puz;
      return P.nuts.some(n => n.room === room) || P.nutgates.some(g => g.room === room);
    },

    hud(ctx, game, P) {
      for (const r of P.rooms) {
        const total = P.nuts.filter(n => n.room === r).length;
        if (!total || !Puzzle.playersIn(game, r).length) continue;
        const got = P.nuts.filter(n => n.room === r && n.taken).length;
        drawText(ctx, 'orzechy ' + got + '/' + total, 4, 28, 8, got >= total ? '#7dff9a' : '#ffd9a0');
      }
    },

    draw(ctx, game, P) {
      for (const g of P.nutgates) PuzzleArt.nutgate(ctx, g.tx * TS - Camera.x, g.ty * TS - Camera.y, g.h, g.open, game.time);
      for (const n of P.nuts) if (!n.taken) PuzzleArt.nut(ctx, n.tx * TS - Camera.x, n.ty * TS - Camera.y, game.time);
    },
  });
})();
