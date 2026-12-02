// Puzzle module: paired warps. Data: L.add('warp', tx, ty, { pair: 'blue' }); two warps with the same pair link.
// A crate pushed into a warp reappears on the partner and slides one more tile in its direction (the push is refused
// while the partner cell is taken, so only one crate travels at a time). A player walking in is moved too (30 frame
// cooldown, and the warp must be left once before it works again).
(() => {
  const WP = { COOL: 30 };
  const COLOR = { blue: 'c', red: 'b', yellow: 'a' };

  const warpAt = (P, x, y) => P.warps.find(w => w.tx === x && w.ty === y) || null;

  function crateJump(game, P, c, w) {
    const to = w.partner;
    const dir = Math.sign(c.tx - c.wpTx);
    Puzzle.smoke(game, c.x + 8, c.y + 8);
    c.tx = to.tx; c.ty = to.ty; c.x = c.tx * TS; c.y = c.ty * TS;
    c.warpOn = true; c.rest = 0;
    Puzzle.smoke(game, c.x + 8, c.y + 8);
    Audio_.play('puff');
    if (dir && Puzzle.canPush(game, c, dir, null)) Puzzle.startPush(c, dir, null);
  }

  function playerJump(game, P, p, w) {
    const to = w.partner;
    Puzzle.smoke(game, p.cx, p.y + p.h - 4);
    p.x = to.tx * TS + (TS - p.w) / 2; p.y = (to.ty + 1) * TS - p.h; p.vx = 0; p.vy = 0;
    p.warpCd = WP.COOL; p.warpArmed = false;
    Puzzle.smoke(game, p.cx, p.y + p.h - 4);
    Audio_.play('puff');
  }

  Puzzle.register({
    init(game, P) {
      P.warps = [];
      for (const t of game.level.things) {
        if (t.type !== 'warp') continue;
        const tx = Math.round(t.x / TS), ty = Math.round(t.y / TS);
        P.warps.push({ tx, ty, pair: t.pair || 'blue', partner: null, room: Puzzle.roomAtCell(game, tx, ty) });
      }
      for (const w of P.warps) w.partner = P.warps.find(o => o !== w && o.pair === w.pair) || null;
      for (const c of P.crates) { c.wpTx = c.tx; c.wpTy = c.ty; c.warpOn = !!warpAt(P, c.tx, c.ty); }
    },

    update(game, P) {
      if (!P.warps.length) return;
      for (const c of P.crates) {
        const w = warpAt(P, c.tx, c.ty);
        if (!w) c.warpOn = false;
        else if (c.state === 'rest' && !c.warpOn && w.partner && !Puzzle.crateAt(game, w.partner.tx, w.partner.ty, c) && !Puzzle.playerIn(game, { x: w.partner.tx * TS, y: w.partner.ty * TS, w: TS, h: TS })) crateJump(game, P, c, w);
        if (c.state === 'rest') { c.wpTx = c.tx; c.wpTy = c.ty; }
      }
      for (const p of game.players) {
        if (p.dead) continue;
        if (p.warpCd > 0) p.warpCd--;
        const w = p.onGround && !p.hook ? warpAt(P, Math.floor(p.cx / TS), Math.floor((p.y + p.h - 1) / TS)) : null;
        if (!w) { if (p.onGround) p.warpArmed = true; continue; }
        if (p.warpCd > 0) p.warpArmed = false;
        if (p.warpArmed === false || !w.partner || Puzzle.crateAt(game, w.partner.tx, w.partner.ty)) continue;
        playerJump(game, P, p, w);
      }
    },

    blockPush(game, c, dir) {
      const P = game.puz, w = P.warps && warpAt(P, c.tx + dir, c.ty);
      return !!w && (!w.partner || !!Puzzle.crateAt(game, w.partner.tx, w.partner.ty, c));
    },

    reset(game, room) {
      const P = game.puz;
      for (const c of room.crates) { c.wpTx = c.tx; c.wpTy = c.ty; c.warpOn = !!warpAt(P, c.tx, c.ty); }
      for (const p of game.players) p.warpCd = 0;
    },

    noDetect(game, room) {
      return !!game.puz.warps && game.puz.warps.some(w => w.room === room);
    },

    draw(ctx, game, P) {
      for (const w of P.warps) PuzzleArt.warp(ctx, w.tx * TS - Camera.x, w.ty * TS - Camera.y, COLOR[w.pair] || 'a', game.time);
    },
  });
})();
