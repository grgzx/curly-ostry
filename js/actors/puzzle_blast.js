// Puzzle module: barrels (pushable like crates, kind "barrel") and crack blocks (tile 'C').
// Registers itself with Puzzle.register (see the hook list in js/actors/puzzle.js).
// Level data: L.add('barrel', tx, ty), L.add('crack', tx, ty, { w, h, tough }).
// A plain crack breaks from a boomerang hit or a blast; a tough one only from a blast.
const BLAST = { RADIUS: 2, FUSE: 10, LIFE: 26, HURT_T: 8 };

const PuzzleBlast = {
  cell(c) { return { x: Math.floor((c.x + TS / 2) / TS), y: Math.floor((c.y + TS / 2) / TS) }; },

  roomBarrels(game, room) { return room.crates.filter(c => c.kind === 'barrel'); },

  init(game, P, st) {
    const L = game.level;
    const B = P.blast = { cracks: [], groups: [], removed: [], blasts: [] };
    for (const r of P.rooms) r.crates.forEach((c, i) => { c.oi = i; });
    for (const t of L.things) {
      if (t.type !== 'crack') continue;
      const g = { x0: Math.round(t.x / TS), y0: Math.round(t.y / TS), w: t.w || 1, h: t.h || 1, tough: !!t.tough, cells: [] };
      B.groups.push(g);
      for (let dy = 0; dy < g.h; dy++) for (let dx = 0; dx < g.w; dx++) {
        const cr = { tx: g.x0 + dx, ty: g.y0 + dy, tough: g.tough, g, room: Puzzle.roomAtCell(game, g.x0 + dx, g.y0 + dy), broken: false, v: (dx + dy) & 1 };
        B.cracks.push(cr); g.cells.push(cr);
        L.set(cr.tx, cr.ty, 'C');
      }
    }
    for (const r of P.rooms) {
      r.blastCracks = B.cracks.filter(c => c.room === r);
      const snap = st.solved[r.id];
      if (!snap) continue;
      for (const i of snap.broken || []) this.breakCrack(game, B.cracks[i], false);
      for (const oi of snap.gone || []) {
        const c = r.crates.find(q => q.oi === oi);
        if (c) this.removeBarrel(game, c);
      }
    }
  },

  breakCrack(game, cr, fx) {
    if (cr.broken) return;
    cr.broken = true;
    game.level.set(cr.tx, cr.ty, '.');
    if (!fx) return;
    const cols = ['#8f8696', '#b8b0be', '#5f576a', '#1a0f1f'];
    for (let i = 0; i < 7; i++) game.fx.push({ x: cr.tx * TS + 8, y: cr.ty * TS + 8, vx: (Engine.rand() - 0.5) * 3.2, vy: -Engine.rand() * 2.6, life: 30 + (i * 3), c: cols[i % 4], g: 0.15 });
    Puzzle.smoke(game, cr.tx * TS + 8, cr.ty * TS + 8);
  },

  removeBarrel(game, c) {
    const P = game.puz;
    P.crates = P.crates.filter(q => q !== c);
    if (c.room) c.room.crates = c.room.crates.filter(q => q !== c);
    P.blast.removed.push(c);
  },

  explode(game, c) {
    const B = game.puz.blast;
    const k = this.cell(c);
    this.removeBarrel(game, c);
    B.blasts.push({ x: c.x + TS / 2, y: c.y + TS / 2, tx: k.x, ty: k.y, age: 0 });
    for (const cr of B.cracks) {
      if (!cr.broken && Math.abs(cr.tx - k.x) <= BLAST.RADIUS && Math.abs(cr.ty - k.y) <= BLAST.RADIUS) this.breakCrack(game, cr, true);
    }
    const cols = ['#ff7a1a', '#ffd23f', '#fff6c8', '#6b6470'];
    for (let i = 0; i < 16; i++) game.fx.push({ x: c.x + 8, y: c.y + 8, vx: (Engine.rand() - 0.5) * 5, vy: (Engine.rand() - 0.7) * 4, life: 24 + (i % 4) * 5, c: cols[i % 4], g: 0.1 });
    Puzzle.smoke(game, c.x + 8, c.y + 4); Puzzle.smoke(game, c.x - 4, c.y + 10); Puzzle.smoke(game, c.x + 20, c.y + 10);
    game.shakeT = Math.max(game.shakeT, 8);
    Audio_.play('boom');
  },

  inRange(b, box) {
    const r = BLAST.RADIUS;
    return box.x < (b.tx + r + 1) * TS && box.x + box.w > (b.tx - r) * TS && box.y < (b.ty + r + 1) * TS && box.y + box.h > (b.ty - r) * TS;
  },

  update(game, P) {
    const B = P.blast;
    if (!B) return;
    for (const b of game.boomerangs) {
      if (b.dead || b.cSeen) continue;
      if (!b.back) {
        const hit = P.crates.find(c => c.kind === 'barrel' && !c.fuse && aabb(b, c));
        if (hit) { b.back = true; b.cSeen = true; this.explode(game, hit); }
        continue;
      }
      b.cSeen = true;
      const tx = Math.floor((b.x + (b.dir > 0 ? 8 : 0)) / TS), ty = Math.floor((b.y + 4) / TS);
      const cr = B.cracks.find(q => q.tx === tx && q.ty === ty && !q.broken);
      if (cr && !cr.tough) this.breakCrack(game, cr, true);
    }
    for (const c of P.crates.slice()) {
      if (c.kind !== 'barrel' || !c.fuse) continue;
      if (--c.fuse <= 0) this.explode(game, c);
    }
    for (const bl of B.blasts) {
      if (bl.age === 0) {
        for (const c of P.crates) {
          if (c.kind !== 'barrel' || c.fuse) continue;
          const k = this.cell(c);
          if (Math.abs(k.x - bl.tx) <= BLAST.RADIUS && Math.abs(k.y - bl.ty) <= BLAST.RADIUS) c.fuse = BLAST.FUSE;
        }
      }
      if (bl.age < BLAST.HURT_T) {
        for (const p of game.players) {
          if (!p.dead && this.inRange(bl, p)) p.hurt(game, p.cx < bl.x ? -1 : 1);
        }
      }
      bl.age++;
    }
    B.blasts = B.blasts.filter(bl => bl.age < BLAST.LIFE);
    this.checkDeadEnd(game, P, B);
  },

  // tough cracks left and no barrel left to break them: same countdown as the core dead-end detector
  checkDeadEnd(game, P, B) {
    if (P.dead || B.blasts.length) return;
    for (const r of P.rooms) {
      if (r.solved || !r.blastCracks || !r.blastCracks.some(c => c.tough && !c.broken)) continue;
      if (this.roomBarrels(game, r).length) continue;
      if (!Puzzle.playersIn(game, r).length || game.players.some(p => p.dead)) continue;
      P.dead = { room: r, t: 0 };
      return;
    }
  },

  draw(ctx, game, P) {
    const B = P.blast;
    if (!B) return;
    const t = game.time;
    const x0 = Math.floor(Camera.x / TS) - 1, x1 = x0 + Math.ceil(W / TS) + 2;
    for (const cr of B.cracks) {
      if (cr.broken || cr.tx < x0 || cr.tx > x1) continue;
      PuzzleArt.crack(ctx, cr.tx * TS - Camera.x, cr.ty * TS - Camera.y, cr.tough, cr.v);
    }
    for (const c of P.crates) {
      if (c.kind !== 'barrel') continue;
      const wob = c.fuse ? ((t >> 1) % 2) : 0;
      PuzzleArt.barrel(ctx, c.x - Camera.x + wob, c.y - Camera.y, !!c.fuse, t);
    }
    for (const bl of B.blasts) PuzzleArt.blast(ctx, bl.x - Camera.x, bl.y - Camera.y, 2.6 * TS, bl.age / BLAST.LIFE);
  },

  reset(game, room, withSmoke) {
    const P = game.puz, B = P.blast;
    if (!B) return;
    for (const c of B.removed.filter(q => q.room === room)) {
      B.removed = B.removed.filter(q => q !== c);
      room.crates.push(c); P.crates.push(c);
      c.tx = c.sx; c.ty = c.sy; c.x = c.tx * TS; c.y = c.ty * TS;
      c.state = 'rest'; c.vy = 0; c.rest = 0; c.touchN = 0; c.dir = 0; c.pusher = null;
      if (withSmoke) Puzzle.smoke(game, c.x + 8, c.y + 8);
      Puzzle.liftPlayers(game, c);
    }
    room.crates.sort((a, b) => a.oi - b.oi);
    for (const c of room.crates) c.fuse = 0;
    B.blasts = B.blasts.filter(bl => !(bl.tx >= room.x && bl.tx < room.x + room.w && bl.ty >= room.y && bl.ty < room.y + room.h));
    for (const cr of B.cracks) {
      if (cr.room !== room || !cr.broken) continue;
      cr.broken = false;
      game.level.set(cr.tx, cr.ty, 'C');
      if (withSmoke) Puzzle.smoke(game, cr.tx * TS + 8, cr.ty * TS + 8);
      const box = { x: cr.tx * TS, y: cr.ty * TS, w: TS, h: TS };
      for (const p of game.players) if (!p.dead && aabb(p, box)) { p.x = cr.g.x0 * TS - p.w - 1; p.vx = 0; }
    }
  },

  solved(game, room, snap) {
    const B = game.puz.blast;
    if (!B) return;
    const gone = B.removed.filter(c => c.room === room);
    snap.broken = [];
    B.cracks.forEach((cr, i) => { if (cr.room === room && cr.broken) snap.broken.push(i); });
    snap.gone = gone.map(c => c.oi);
    const all = room.crates.concat(gone).sort((a, b) => a.oi - b.oi);
    snap.crates = all.map(c => gone.includes(c) ? [c.sx, c.sy] : [c.tx, c.ty]);
  },

  noDetect(game, room) {
    const B = game.puz && game.puz.blast;
    if (!B) return false;
    return (room.blastCracks && room.blastCracks.length > 0) || room.crates.some(c => c.kind === 'barrel') || B.removed.some(c => c.room === room);
  },
};

Puzzle.register(PuzzleBlast);
