// Puzzle module: boulders and diggable dirt.
// Registers itself with Puzzle.register (see the hook list in js/puzzle/puzzle.js).
// Level data: L.add('dirt', tx, ty, { w, h }) fills a rectangle with tile 'd'; L.add('boulder', tx, ty).
// Boulders are entries of P.crates with kind 'boulder' (gravity, plates, gates and player lift come from the crate code);
// Puzzle.canPush refuses them. Dug dirt comes back only on room reset (R). The dead-end detector is off in rooms with
// dirt or boulders (the solver cannot model them), so a boulder blocking the only path is cured by R.
const BOULDER = { SIDE_FRAMES: 10, DOWN_FRAMES: 12 };

(() => {
  const crumbCols = ['#7a5230', '#5a3a1a', '#9a6b40'];

  function crumbs(game, x, y, n) {
    for (let i = 0; i < n; i++) {
      game.fx.push({ x: x + (Engine.rand() - 0.5) * 10, y: y + (Engine.rand() - 0.5) * 10, vx: (Engine.rand() - 0.5) * 2, vy: -Engine.rand() * 1.6, life: 22 + Math.floor(Engine.rand() * 10), c: crumbCols[i % 3], g: 0.15 });
    }
  }

  function dig(game, B, cell) {
    game.level.set(cell.x, cell.y, '.');
    cell.dug = true;
    crumbs(game, cell.x * TS + 8, cell.y * TS + 8, 9);
    Audio_.play('slotstop');
  }

  function cellAt(B, x, y) { return B.cells.find(c => c.x === x && c.y === y && !c.dug) || null; }

  function digTarget(game, B, p) {
    const L = game.level;
    const dir = (Engine.held(p.id, 'right') ? 1 : 0) - (Engine.held(p.id, 'left') ? 1 : 0);
    if (dir) {
      const col = Math.floor(dir > 0 ? (p.x + p.w + 0.5) / TS : (p.x - 0.5) / TS);
      for (let y = Math.floor((p.y + p.h - 1) / TS); y >= Math.floor(p.y / TS); y--) {
        if (L.get(col, y) === 'd') return { cell: cellAt(B, col, y), need: BOULDER.SIDE_FRAMES };
      }
    } else if (Engine.held(p.id, 'down') && !p.onCrate) {
      const x = Math.floor(p.cx / TS), y = Math.floor((p.y + p.h) / TS);
      if (L.get(x, y) === 'd') return { cell: cellAt(B, x, y), need: BOULDER.DOWN_FRAMES };
    }
    return null;
  }

  // after a reset the dirt can come back inside a player: move the player to the nearest free standing spot
  function evict(game, room) {
    const L = game.level, P = game.puz;
    const free = (tx, ty) => !L.solid(tx, ty) && !L.solid(tx, ty - 1) && !L.hazard(tx, ty) && !L.water(tx, ty) &&
      (L.solid(tx, ty + 1) || !!Puzzle.crateAt(game, tx, ty + 1)) && !Puzzle.crateAt(game, tx, ty) && !Puzzle.crateAt(game, tx, ty - 1);
    for (const p of game.players) {
      if (p.dead) continue;
      const x0 = Math.floor(p.x / TS), x1 = Math.floor((p.x + p.w - 0.01) / TS);
      const y0 = Math.floor(p.y / TS), y1 = Math.floor((p.y + p.h - 0.01) / TS);
      let inside = false;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (L.get(x, y) === 'd') inside = true;
      if (!inside) continue;
      const cx = Math.floor(p.cx / TS), cy = Math.floor((p.y + p.h - 1) / TS);
      let best = null, bd = 1e9;
      for (let ty = room.y; ty < room.y + room.h; ty++) {
        for (let tx = room.x; tx < room.x + room.w; tx++) {
          const d = Math.abs(tx - cx) + Math.abs(ty - cy) * 1.5;
          if (d < bd && free(tx, ty)) { bd = d; best = [tx, ty]; }
        }
      }
      if (!best) continue;
      p.ducking = false; p.h = 20;
      p.x = best[0] * TS + 3; p.y = (best[1] + 1) * TS - p.h; p.vx = p.vy = 0;
      Puzzle.smoke(game, p.cx, p.y + p.h - 4);
    }
  }

  Puzzle.register({
    init(game, P, st) {
      const L = game.level;
      const B = P.boulder = { cells: [], list: [], dig: {} };
      for (const t of L.things) {
        const tx = Math.round(t.x / TS), ty = Math.round(t.y / TS);
        if (t.type === 'dirt') {
          for (let y = ty; y < ty + (t.h || 1); y++) for (let x = tx; x < tx + (t.w || 1); x++) {
            L.set(x, y, 'd');
            B.cells.push({ x, y, dug: false, room: Puzzle.roomAtCell(game, x, y) });
          }
        } else if (t.type === 'boulder') {
          const c = { kind: 'boulder', sx: tx, sy: ty, tx, ty, x: tx * TS, y: ty * TS, w: TS, h: TS, state: 'rest', dir: 0, t: 0, vy: 0, rest: 0, touchN: 0, touch: false, lift: 0, room: null, pusher: null, was: 'rest' };
          c.room = Puzzle.roomAtCell(game, tx, ty);
          P.crates.push(c); B.list.push(c);
          if (c.room) c.room.crates.push(c);
        }
      }
      for (const r of P.rooms) {
        const snap = st.solved[r.id];
        if (!snap) continue;
        const mine = B.list.filter(c => c.room === r);
        (snap.boulders || []).forEach((q, i) => { const c = mine[i]; if (c) { c.tx = q[0]; c.ty = q[1]; c.x = c.tx * TS; c.y = c.ty * TS; } });
        for (const q of snap.dug || []) {
          const cell = cellAt(B, q[0], q[1]);
          if (cell) { cell.dug = true; L.set(cell.x, cell.y, '.'); }
        }
      }
    },

    update(game, P) {
      const B = P.boulder;
      if (!B) return;
      for (const p of game.players) {
        const d = B.dig[p.id] || (B.dig[p.id] = { key: '', n: 0 });
        const tg = (!p.dead && !p.hook && p.onGround) ? digTarget(game, B, p) : null;
        if (!tg || !tg.cell) { d.key = ''; d.n = 0; continue; }
        const key = tg.cell.x + ',' + tg.cell.y;
        if (d.key !== key) { d.key = key; d.n = 0; }
        d.n++;
        if (d.n % 4 === 0) crumbs(game, tg.cell.x * TS + 8, tg.cell.y * TS + 8, 1);
        if (d.n >= tg.need) { dig(game, B, tg.cell); d.key = ''; d.n = 0; }
      }
      for (const c of B.list) {
        if (c.was === 'fall' && c.state === 'rest') {
          crumbs(game, c.x + 8, c.y + 15, 6);
          Audio_.play('slotstop');
        }
        c.was = c.state;
      }
    },

    draw(ctx, game, P) {
      const B = P.boulder, L = game.level;
      if (!B) return;
      const x0 = Math.floor(Camera.x / TS), x1 = x0 + Math.ceil(W / TS) + 1;
      const y0 = Math.floor(Camera.y / TS), y1 = y0 + Math.ceil(H / TS) + 1;
      for (let ty = y0; ty <= y1; ty++) {
        for (let tx = x0; tx <= x1; tx++) {
          if (L.get(tx, ty) !== 'd') continue;
          PuzzleArt.dirt(ctx, tx * TS - Camera.x, ty * TS - Camera.y, tx * 7 + ty * 3, {
            top: !L.solid(tx, ty - 1), bottom: !L.solid(tx, ty + 1), left: !L.solid(tx - 1, ty), right: !L.solid(tx + 1, ty),
          });
        }
      }
      for (const c of B.list) PuzzleArt.boulder(ctx, c.x - Camera.x, c.y - Camera.y, c.state === 'fall');
    },

    reset(game, room) {
      const B = game.puz.boulder;
      if (!B) return;
      for (const cell of B.cells) {
        if (cell.room !== room || !cell.dug) continue;
        cell.dug = false;
        game.level.set(cell.x, cell.y, 'd');
      }
      for (const c of B.list) if (c.room === room) c.was = 'rest';
      B.dig = {};
      evict(game, room);
    },

    solved(game, room, snap) {
      const B = game.puz.boulder;
      if (!B) return;
      snap.dug = B.cells.filter(c => c.room === room && c.dug).map(c => [c.x, c.y]);
      snap.boulders = B.list.filter(c => c.room === room).map(c => [c.tx, c.ty]);
    },

    noDetect(game, room) {
      const B = game.puz.boulder;
      return !!B && (B.list.some(c => c.room === room) || B.cells.some(c => c.room === room));
    },
  });
})();
