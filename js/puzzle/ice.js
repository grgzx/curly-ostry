// Puzzle module: ice tiles ('i') and floating crates.
// Level data: L.add('ice', tx, ty, { w, h }) fills a rectangle with tile 'i' (solid, drawn here).
// A crate or barrel pushed so that it rests on an 'i' cell keeps sliding in the push direction (one tile per ICE.SLIDE frames)
// until a wall, another crate, a player or the room edge stops it; hazards still send it home. Players are not affected.
// Crates also float: a crate whose cell has water directly below it rests there (flush with land crates). A banana hitting a floating crate pushes it one tile
// along the surface (only into water) and turns back. Dead-end detection is off in rooms with ice or water.
(() => {
  const ICE = { SLIDE: 8, BANANA: 12 };

  const floating = (game, c) => game.level.water(c.tx, c.ty + 1) && !game.level.solid(c.tx, c.ty + 1);

  function roomHas(game, room) {
    if (room.iceNo === undefined) {
      const L = game.level;
      room.iceNo = false;
      for (let y = room.y; y <= room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) {
        const ch = L.get(x, y);
        if (ch === 'i' || ch === '~') room.iceNo = true;
      }
    }
    return room.iceNo;
  }

  function canMove(game, c, dir, needWater) {
    const L = game.level, nx = c.tx + dir;
    if (L.solid(nx, c.ty) || Puzzle.crateAt(game, nx, c.ty, c) || Puzzle.crateAt(game, c.tx, c.ty - 1, c)) return false;
    if (needWater && !L.water(nx, c.ty + 1)) return false;
    if (c.room && !(nx >= c.room.x && nx < c.room.x + c.room.w)) return false;
    return !Puzzle.playerIn(game, { x: nx * TS, y: c.ty * TS, w: TS, h: TS });
  }

  function begin(c, dir, frames) {
    Puzzle.startPush(c, dir, null);
    c.pf = frames;
  }

  Puzzle.register({
    init(game) {
      const L = game.level;
      for (const t of L.things) {
        if (t.type !== 'ice') continue;
        const tx = Math.round(t.x / TS), ty = Math.round(t.y / TS);
        for (let y = ty; y < ty + (t.h || 1); y++) for (let x = tx; x < tx + (t.w || 1); x++) L.set(x, y, 'i');
      }
    },

    update(game, P) {
      const L = game.level;
      for (const c of P.crates) {
        if (c.kind !== 'crate' && c.kind !== 'barrel') continue;
        if (c.state === 'push') { c.lastDir = c.dir; c.px = c.tx; c.was = 'push'; continue; }
        const justStopped = c.was === 'push' && c.state === 'rest' && c.tx === c.px + c.lastDir;
        c.was = c.state;
        if (!justStopped) continue;
        c.pf = 0;
        if (L.get(c.tx, c.ty + 1) === 'i' && c.lastDir && !floating(game, c) && canMove(game, c, c.lastDir, false)) begin(c, c.lastDir, ICE.SLIDE);
      }
      for (const b of game.boomerangs) {
        if (b.dead || b.back) continue;
        for (const c of P.crates) {
          if (c.state !== 'rest' || !floating(game, c)) continue;
          if (!aabb(b, { x: c.x, y: c.y - 16, w: TS, h: 24 })) continue;
          b.back = true;
          if (canMove(game, c, b.dir, true)) begin(c, b.dir, ICE.BANANA);
          break;
        }
      }
    },

    draw(ctx, game, P) {
      const L = game.level;
      const x0 = Math.floor(Camera.x / TS), x1 = x0 + Math.ceil(W / TS) + 1;
      const y0 = Math.floor(Camera.y / TS), y1 = y0 + Math.ceil(H / TS) + 1;
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        if (L.get(tx, ty) === 'i') PuzzleArt.ice(ctx, tx * TS - Camera.x, ty * TS - Camera.y, tx * 5 + ty, L.get(tx, ty - 1) !== 'i');
      }
      for (const c of P.crates) if (floating(game, c)) PuzzleArt.ripple(ctx, c.x - Camera.x, c.y - Camera.y, game.time);
    },

    reset(game, room) {
      for (const c of room.crates) { c.pf = 0; c.was = 'rest'; c.lastDir = 0; }
    },

    noDetect(game, room) { return roomHas(game, room); },
  });
})();
