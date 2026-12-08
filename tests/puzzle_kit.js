// Shared helpers for the multi-move puzzle room tests (rooms 5-7): start a level, replay the solver path in the real game,
// walk to the goal, and probe for bypasses without touching any puzzle object.
const { launch } = require('./helper');

async function start(t, levelId, roomId, opts = {}) {
  const g = await launch();
  t.after(() => g.close());
  await g.page.evaluate(([levelId, roomId, two]) => {
    Engine.seed(5);
    Game.start(LEVELS.findIndex(l => l.id === levelId), !!two);
    const keys = { right: 'KeyD', left: 'KeyA', jump: 'KeyW', action: 'KeyC' };
    window.T = {
      p: () => Game.players[0],
      room: () => Game.puz.rooms.find(r => r.id === roomId),
      crates: () => Game.puz.crates.filter(c => c.room === T.room()),
      hold(k) { Engine.virtualPress(keys[k] || k); },
      rel(k) { Engine.virtualRelease(keys[k] || k); },
      step(n) { Engine.step(n); },
      put(tx, ty) { const p = Game.players[0]; p.x = tx * TS + 3; p.y = (ty + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true; p.invuln = 1e9; p.hp = 9; },
      walk(dir, until, max) { T.hold(dir); for (let f = 0; f < (max || 300) && !until(); f++) T.step(1); T.rel(dir); T.step(2); },
      throwBanana() { T.hold('action'); T.step(1); T.rel('action'); },
      strictModel() { return Puzzle.model(Game, T.room()); },
      allRest() { return T.crates().every(c => c.state === 'rest' && c.rest > 3); },
      solve(x, y, o) {
        const room = T.room();
        return PuzzleSolver.solve(Puzzle.model(Game, room), { crates: room.crates.map(c => [c.tx, c.ty]), player: { x, y } }, o || {});
      },
      // Replays a solver path: each move = teleport beside the crate, then push it one tile in the real game.
      replay(path) {
        const cs = T.crates(), p = T.p(), out = { pushed: 0, failed: null };
        for (const m of path) {
          const c = cs[m.crate], want = c.tx + m.dir;
          T.put(c.tx - m.dir, c.ty);
          if (T.p().x < 0) { out.failed = 'x'; break; }
          T.step(2);
          T.hold(m.dir > 0 ? 'right' : 'left');
          for (let f = 0; f < 200 && !(c.tx === want && c.state !== 'push'); f++) T.step(1);
          T.rel('right'); T.rel('left');
          for (let f = 0; f < 200 && !T.allRest(); f++) T.step(1);
          if (c.tx !== want) { out.failed = 'push ' + out.pushed + ' crate ' + m.crate + ' stuck at ' + c.tx + ',' + c.ty; break; }
          out.pushed++;
        }
        return out;
      },
      // Runs right from (x, y) with periodic jumps until the room is solved or the frames run out.
      runRight(x, y, frames) {
        const p = T.p();
        T.put(x, y); T.step(2); T.hold('right');
        let f = 0;
        for (; f < frames && !T.room().solved; f++) {
          if (f % 36 === 0) T.hold('jump');
          if (f % 36 === 14) T.rel('jump');
          T.step(1);
        }
        T.rel('right'); T.rel('jump');
        return { solved: T.room().solved, x: p.x / TS, f };
      },
    };
    T.step(5);
  }, [levelId, roomId, !!opts.two]);
  return g;
}

// Random-input bypass hunt: no crate, plate or lever is used. Returns the first escape or null.
const BYPASS = ([x0, x1, y0, y1, limitX, trials, seed0, noBalloon]) => {
  const room = T.room(), L = Game.level, out = { trials: 0, bypass: null, best: 0 };
  Game.enemies.length = 0;
  Game.puz.crates.length = 0; room.crates.length = 0;
  const K = [{ right: 'KeyD', left: 'KeyA', jump: 'KeyW', special: 'KeyV', down: 'KeyS', action: 'KeyC' }, { right: 'ArrowRight', left: 'ArrowLeft', jump: 'ArrowUp', special: 'Comma', down: 'ArrowDown', action: 'Period' }];
  const keys = ['right', 'left', 'jump', 'special', 'down', 'action'];
  let seed = seed0; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const stands = [];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) if (!L.solid(x, y) && !L.solid(x, y - 1) && (L.solid(x, y + 1) || L.oneWay(x, y + 1)) && !L.hazard(x, y) && !L.water(x, y)) stands.push([x, y]);
  Game.start(Game.levelIndex, true);
  const room2 = Game.puz.rooms.find(r => r.id === room.id);
  Game.puz.crates.length = 0; room2.crates.length = 0; Game.enemies.length = 0;
  for (let n = 0; n < trials && !out.bypass; n++) {
    const p = Game.players[n % 2], o = Game.players[1 - n % 2];
    const [sx, sy] = stands[Math.floor(rnd() * stands.length)];
    for (const q of Game.players) { q.dead = false; q.hook = null; q.fall = false; q.hp = 99; q.invuln = 1e9; q.dashT = 0; q.canDash = true; q.balloon = !noBalloon && n % 3 === 0; }
    p.x = sx * TS + 3; p.y = (sy + 1) * TS - p.h; p.vx = p.vy = 0; p.onGround = true;
    if (n % 5 >= 3) { p.y -= (1 + Math.floor(rnd() * 2)) * TS; p.onGround = false; p.vx = (rnd() - 0.3) * 3; }
    room2.solved = false;
    let st = {}, left = 0;
    for (let f = 0; f < 260; f++) {
      if (--left <= 0) {
        left = 1 + Math.floor(rnd() * 25);
        for (const k of keys) st[k] = rnd() < ({ right: 0.7, jump: 0.5, special: 0.35, left: 0.12, down: 0.03, action: 0.1 })[k];
      }
      for (const k of keys) { if (st[k]) Engine.virtualPress(K[n % 2][k]); else Engine.virtualRelease(K[n % 2][k]); }
      o.x = 2 * TS; o.y = 2 * TS; o.vx = o.vy = 0; o.hook = null; p.hp = 99; p.invuln = 1e9;
      Engine.step(1);
      out.best = Math.max(out.best, p.cx);
      if (p.cx > limitX * TS || room2.solved) { out.bypass = { n, sx, sy, x: p.x, y: p.y }; break; }
      if (p.fall) break;
    }
    for (const k of Object.values(K[n % 2])) Engine.virtualRelease(k);
    out.trials++;
  }
  return out;
};

module.exports = { start, BYPASS };
