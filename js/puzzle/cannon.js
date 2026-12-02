// Puzzle module: cream cannon. Data: L.add('cannon', tx, ty, { dir: -1|1, period: 120, phase: 0 }).
// The cannon cell is a wall tile. Every `period` frames it shoots a ribbon along its row: the muzzle flashes for FLASH frames
// first. The ribbon head stops at walls and at any crate/barrel/boulder cell (P.crates); a player touching the ribbon is hurt.
// It only fires while a player is within RANGE tiles, and never after its room is solved.
const CANNON = { FLASH: 20, SPEED: 4, LEN: 40, RANGE: 26 };

(() => {
  function blocked(game, c, cell) {
    return game.level.solid(cell, c.ty) || !!Puzzle.crateAt(game, cell, c.ty);
  }

  function shoot(game, c) {
    c.ribbon = { head: c.dir > 0 ? (c.tx + 1) * TS : c.tx * TS, tail: c.dir > 0 ? (c.tx + 1) * TS : c.tx * TS, stopped: false };
    Audio_.play('throw');
  }

  function stepRibbon(game, c) {
    const r = c.ribbon;
    if (!r.stopped) {
      for (let i = 0; i < CANNON.SPEED; i++) {
        const nx = r.head + c.dir;
        const cell = Math.floor((c.dir > 0 ? nx - 1 : nx) / TS);
        if (blocked(game, c, cell)) {
          r.stopped = true;
          game.spawnFx('conf', r.head, c.ty * TS + 6);
          break;
        }
        r.head = nx;
      }
    }
    const len = Math.abs(r.head - r.tail);
    if (len > CANNON.LEN || r.stopped) r.tail += c.dir * CANNON.SPEED;
    if ((r.head - r.tail) * c.dir <= 0) { c.ribbon = null; return; }
    const x0 = Math.min(r.head, r.tail), x1 = Math.max(r.head, r.tail);
    const box = { x: x0, y: c.ty * TS + 4, w: x1 - x0, h: 8 };
    for (const p of game.players) if (!p.dead && aabb(p, box)) p.hurt(game, c.dir);
  }

  Puzzle.register({
    init(game, P) {
      P.cannons = [];
      for (const t of game.level.things) {
        if (t.type !== 'cannon') continue;
        const tx = Math.round(t.x / TS), ty = Math.round(t.y / TS), dir = t.dir || -1;
        game.level.set(tx, ty, '#');
        const room = Puzzle.roomAtCell(game, tx + dir, ty) || Puzzle.roomAtCell(game, tx, ty);
        P.cannons.push({ tx, ty, dir, period: t.period || 120, phase: t.phase || 0, ribbon: null, clock: 0, room });
      }
    },

    update(game, P) {
      for (const c of P.cannons) {
        if (c.ribbon) stepRibbon(game, c);
        const near = game.players.some(p => !p.dead && Math.abs(p.cx - c.tx * TS) < CANNON.RANGE * TS && Math.abs(p.y - c.ty * TS) < 12 * TS);
        if (!near || (c.room && c.room.solved)) { c.clock = 0; continue; }
        c.clock++;
        if ((c.clock + c.phase) % c.period === 0) shoot(game, c);
      }
    },

    reset(game, room) {
      for (const c of game.puz.cannons) if (c.room === room) c.ribbon = null;
    },

    noDetect(game, room) {
      return game.puz.cannons.some(c => c.room === room);
    },

    draw(ctx, game, P) {
      for (const c of P.cannons) {
        const left = (c.clock + c.phase) % c.period;
        const charge = c.period - left <= CANNON.FLASH && c.clock > 0 ? CANNON.FLASH - (c.period - left) + 1 : 0;
        PuzzleArt.cannon(ctx, c.tx * TS - Camera.x, c.ty * TS - Camera.y, c.dir, charge);
        if (c.ribbon) PuzzleArt.ribbon(ctx, Math.min(c.ribbon.head, c.ribbon.tail) - Camera.x, Math.max(c.ribbon.head, c.ribbon.tail) - Camera.x, c.ty * TS - Camera.y, game.time);
      }
    },
  });
})();
