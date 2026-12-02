// Puzzle module: magnet + iron crates.
// Level data: L.add('magnet', tx, ty, { dir: 'down'|'left'|'right', range: 8, on: false, lever: '<lever id>' }),
// L.add('crate', tx, ty, { iron: true }). The magnet is a solid block; dir is the side its pull line extends to.
// While on, it pulls iron crates standing in that line (up to range tiles, no wall between) toward itself,
// one tile per MAG.FRAMES frames. Crate state 'mag' is skipped by the core (see updateCrate): a pulled crate floats
// over spikes and pits, and only goes home (core code) if it ends its pull on a hazard.
// The magnet is switched by a banana hit on the block itself, or follows the lever with id == opts.lever.
const MAG = { FRAMES: 10, RANGE: 8, COOL: 20, HIT_PAD: 6 };

(() => {
  const VEC = { left: [-1, 0], right: [1, 0], down: [0, 1] };
  const cellBox = (x, y) => ({ x: x * TS, y: y * TS, w: TS, h: TS });

  function cellFree(game, c, x, y) {
    const box = cellBox(x, y);
    return !game.level.solid(x, y) && !Puzzle.crateAt(game, x, y, c) && !game.players.some(p => !p.dead && aabb(p, box));
  }

  // would the riders (players standing on c) end up inside a wall after moving by (dx, dy) tiles?
  function ridersBlocked(game, c, dx, dy) {
    const L = game.level;
    for (const p of game.players) {
      if (p.dead || p.onCrate !== c) continue;
      const x0 = Math.floor((p.x + dx * TS) / TS), x1 = Math.floor((p.x + p.w - 0.01 + dx * TS) / TS);
      const y0 = Math.floor((p.y + dy * TS) / TS), y1 = Math.floor((p.y + p.h - 0.01 + dy * TS) / TS);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (L.solid(x, y)) return true;
    }
    return false;
  }

  // the magnet that pulls crate c right now: { m, k, dx, dy } (k = distance in tiles) or null
  function pullOf(game, M, c) {
    const L = game.level;
    let best = null;
    for (const m of M.list) {
      if (!m.on) continue;
      const v = VEC[m.dir], ox = c.tx - m.tx, oy = c.ty - m.ty;
      const k = ox * v[0] + oy * v[1];
      if (k < 1 || k > m.range || ox * v[1] || oy * v[0] || (best && best.k <= k)) continue;
      let clear = true;
      for (let j = 1; j < k && clear; j++) if (L.solid(m.tx + v[0] * j, m.ty + v[1] * j)) clear = false;
      if (clear) best = { m, k, dx: -v[0], dy: -v[1] };
    }
    return best;
  }

  function begin(game, c, pl) {
    const tx = c.tx + pl.dx, ty = c.ty + pl.dy;
    if (!cellFree(game, c, tx, ty) || ridersBlocked(game, c, pl.dx, pl.dy)) return false;
    if (c.state !== 'mag') Audio_.play('grapple');
    c.state = 'mag'; c.mag = { from: [c.tx, c.ty], dx: pl.dx, dy: pl.dy, t: 0, m: pl.m };
    c.tx = tx; c.ty = ty; c.rest = 0; c.vy = 0; c.touchN = 0;
    return true;
  }

  function sparks(game, x, y) {
    for (let i = 0; i < 5; i++) {
      game.fx.push({ x, y, vx: (Engine.rand() - 0.5) * 2.2, vy: (Engine.rand() - 0.5) * 2.2, life: 14 + Math.floor(Engine.rand() * 6), c: i % 2 ? '#9fd8ff' : '#fff', g: 0.02 });
    }
  }

  function release(c) { c.state = 'rest'; c.mag = null; c.held = null; c.rest = 0; c.vy = 0; }

  function stepCrate(game, M, c) {
    if (!c.mag) {
      // hanging on the magnet (it is above the crate): stays while the pole is on
      const pl = pullOf(game, M, c);
      if (!pl || pl.k !== 1) release(c);
      return;
    }
    const q = c.mag;
    q.t++;
    const f = Math.min(1, q.t / MAG.FRAMES), nx = (q.from[0] + q.dx * f) * TS, ny = (q.from[1] + q.dy * f) * TS;
    for (const p of game.players) if (p.onCrate === c && !p.dead) { p.x += nx - c.x; p.y += ny - c.y; }
    c.x = nx; c.y = ny;
    if (q.t < MAG.FRAMES) return;
    c.x = c.tx * TS; c.y = c.ty * TS; c.mag = null;
    const pl = pullOf(game, M, c);
    if (pl && pl.k > 1 && begin(game, c, pl)) return;
    if (pl && pl.k === 1 && !Puzzle.supported(game, c.tx, c.ty, c)) { c.held = pl.m; sparks(game, c.x + 8, c.y + 8); return; }
    release(c);
    if (pl) { sparks(game, c.x + 8, c.y + 8); Audio_.play('slotstop'); }
  }

  Puzzle.register({
    init(game, P, st) {
      const L = game.level;
      const M = P.magnet = { list: [], crates: [] };
      for (const t of L.things) {
        const tx = Math.round(t.x / TS), ty = Math.round(t.y / TS);
        if (t.type === 'magnet') {
          L.set(tx, ty, '#');
          M.list.push({ tx, ty, dir: VEC[t.dir] ? t.dir : 'down', range: t.range || MAG.RANGE, on: !!t.on, on0: !!t.on, lever: t.lever || null, cool: 0, room: Puzzle.roomAtCell(game, tx, ty), reach: 0 });
        } else if (t.type === 'crate' && t.iron) {
          const c = P.crates.find(q => q.kind === 'crate' && q.sx === tx && q.sy === ty);
          if (c) { c.iron = true; c.mag = null; c.held = null; M.crates.push(c); }
        }
      }
      for (const r of P.rooms) {
        const snap = st.solved[r.id];
        if (!snap || !snap.magnets) continue;
        const mine = M.list.filter(m => m.room === r);
        snap.magnets.forEach((on, i) => { if (mine[i]) mine[i].on = on; });
      }
    },

    update(game, P) {
      const M = P.magnet;
      if (!M) return;
      for (const m of M.list) {
        if (m.cool > 0) m.cool--;
        const lv = m.lever && P.levers && P.levers.find(l => l.id === m.lever);
        if (lv) { m.on = lv.on; continue; }
        if (m.cool > 0 || (m.room && m.room.solved)) continue;
        const box = { x: m.tx * TS - MAG.HIT_PAD, y: m.ty * TS - MAG.HIT_PAD, w: TS + MAG.HIT_PAD * 2, h: TS + MAG.HIT_PAD * 2 };
        const b = game.boomerangs.find(q => !q.dead && !q.back && aabb(q, box));
        if (!b) continue;
        b.back = true; m.on = !m.on; m.cool = MAG.COOL;
        Audio_.play(m.on ? 'checkpoint' : 'puff');
        game.spawnFx('conf', m.tx * TS, m.ty * TS);
      }
      for (const c of M.crates) {
        if (c.state === 'mag') { stepCrate(game, M, c); continue; }
        if (c.state !== 'rest') continue;
        const pl = pullOf(game, M, c);
        if (pl && pl.k > 1) begin(game, c, pl);
      }
    },

    draw(ctx, game, P) {
      const M = P.magnet;
      if (!M) return;
      for (const m of M.list) {
        const v = VEC[m.dir], x = m.tx * TS - Camera.x, y = m.ty * TS - Camera.y;
        let gap = 0;
        if (m.on) {
          const c = M.crates.map(q => ({ q, k: (q.tx - m.tx) * v[0] + (q.ty - m.ty) * v[1] })).filter(o => o.k >= 1 && o.k <= m.range && !((o.q.tx - m.tx) * v[1]) && !((o.q.ty - m.ty) * v[0])).sort((a, b) => a.k - b.k)[0];
          if (c) gap = c.k - 1;
        }
        if (gap > 0) PuzzleArt.magnetBeam(ctx, x + v[0] * TS, y + v[1] * TS, m.dir, gap, game.time);
        PuzzleArt.magnet(ctx, x, y, m.dir, m.on, game.time);
      }
      for (const c of M.crates) PuzzleArt.ironCrate(ctx, c.x - Camera.x, c.y - Camera.y, c.state === 'mag', game.time);
    },

    reset(game, room) {
      const M = game.puz.magnet;
      if (!M) return;
      for (const c of M.crates) if (c.room === room) { c.mag = null; c.held = null; }
      for (const m of M.list) if (m.room === room) { m.cool = 0; if (!m.lever) m.on = m.on0; }
    },

    // asks the core to reset the room after a respawn even if no crate moved
    dirty(game, room) {
      const M = game.puz.magnet;
      return !!M && M.list.some(m => m.room === room && m.on !== m.on0);
    },

    solved(game, room, snap) {
      const M = game.puz.magnet;
      if (!M) return;
      snap.magnets = M.list.filter(m => m.room === room).map(m => m.on);
    },

    noDetect(game, room) {
      const M = game.puz.magnet;
      return !!M && (M.list.some(m => m.room === room) || M.crates.some(c => c.room === room));
    },
  });
})();
