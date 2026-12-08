// Rdzeń łamigłówek: skrzynie, płyty, kraty, pokoje, reset (R) i wykrywanie ślepego zaułka.
// Skrzynia jest kafelkowa (komórka tx, ty + piksele x, y do animacji), żeby pasowała do PuzzleSolver.
// Stan rozwiązanych pokoi trzyma Game.puzState (bez zapisu w save); reszta żyje w Game.puz.
// Dane poziomu: L.add('crate', tx, ty), L.add('plate', tx, ty, { color }), L.add('gate', tx, ty, { h, color }),
// L.add('puzzle', tx, ty, { id, w, h, goal: { x, y, w, h }, main }).
const PUZ = { PUSH_FRAMES: 20, PUSH_SPEED: 0.8, CONTACT: 6, RESET_HOLD: 40, STILL: 15, COUNTDOWN: 180, HINT_AFTER: 2400, HINT_SHOW: 420, HINT_EVERY: 3600, HINT_MARGIN: 5 };

const Puzzle = {
  init(game, keep) {
    const L = game.level;
    const st = game.puzState = keep || { solved: {}, resets: {} };
    const P = game.puz = { rooms: [], crates: [], plates: [], gates: [], smokes: [], dead: null, holdT: 0 };
    for (const t of L.things) {
      if (t.type !== 'puzzle') continue;
      const g = t.goal || { x: 0, y: 0, w: 0, h: 0 };
      P.rooms.push({
        id: t.id, main: !!t.main, x: Math.round(t.x / TS), y: Math.round(t.y / TS), w: t.w, h: t.h,
        goal: { x: g.x, y: g.y, w: g.w, h: g.h }, solved: !!st.solved[t.id],
        crates: [], plates: [], gates: [], memo: null,
      });
    }
    for (const t of L.things) {
      const tx = Math.round(t.x / TS), ty = Math.round(t.y / TS);
      if (t.type === 'crate' || t.type === 'barrel') P.crates.push({ kind: t.type, sx: tx, sy: ty, tx, ty, x: tx * TS, y: ty * TS, w: TS, h: TS, state: 'rest', dir: 0, t: 0, vy: 0, rest: 0, touchN: 0, touch: false, lift: 0, room: null, pusher: null });
      else if (t.type === 'plate') P.plates.push({ tx, ty, color: t.color || 'a', pressed: false, room: null });
      else if (t.type === 'gate') P.gates.push({ tx, ty, h: t.h || 1, color: t.color || 'a', closed: false, room: null });
    }
    const inRoom = (r, cx, cy) => cx >= r.x && cx < r.x + r.w && cy >= r.y && cy < r.y + r.h;
    const roomAt = (cx, cy) => P.rooms.find(r => inRoom(r, cx, cy)) || null;
    for (const c of P.crates) { c.room = roomAt(c.sx + 0.5, c.sy + 0.5); if (c.room) c.room.crates.push(c); }
    for (const p of P.plates) { p.room = roomAt(p.tx + 0.5, p.ty + 0.5); if (p.room) p.room.plates.push(p); }
    for (const g of P.gates) { g.room = roomAt(g.tx + 0.5, g.ty + g.h / 2); if (g.room) g.room.gates.push(g); }
    for (const r of P.rooms) {
      const snap = st.solved[r.id];
      if (snap) r.crates.forEach((c, i) => { if (snap.crates[i]) { c.tx = snap.crates[i][0]; c.ty = snap.crates[i][1]; c.x = c.tx * TS; c.y = c.ty * TS; } });
    }
    for (const m of this.modules) if (m.init) m.init(game, P, st);
    this.updatePlates(game);
    this.updateGates(game, true);
  },

  // Extension modules (lever, barrel/crack, boulder...) live in their own files and register here.
  // Optional hooks: init(game, P, st), update(game, P), draw(ctx, game, P), reset(game, room),
  // solved(game, room, snap) (fill snap to persist), dirty(game, room) (true = reset after respawn), noDetect(game, room) -> true disables the dead-end detector, hud(ctx, game, P) (screen-space overlay).
  modules: [],
  register(m) { this.modules.push(m); },
  roomAtCell(game, cx, cy) {
    return game.puz.rooms.find(r => cx >= r.x && cx < r.x + r.w && cy >= r.y && cy < r.y + r.h) || null;
  },

  active(game) { return game.puz && game.state === 'play' && !game.paused; },

  roomOf(game, p) {
    const cx = Math.floor(p.cx / TS), cy = Math.floor((p.y + p.h - 1) / TS);
    return game.puz.rooms.find(r => cx >= r.x && cx < r.x + r.w && cy >= r.y && cy < r.y + r.h) || null;
  },

  // komórka (x, y) zajęta przez skrzynię w spoczynku lub w przesuwie (spadająca nie liczy się)
  crateAt(game, x, y, except) {
    for (const c of game.puz.crates) {
      if (c === except) continue;
      if (c.tx === x && c.ty === y) return c;
      if (c.state === 'push' && c.tx + c.dir === x && c.ty === y) return c;
    }
    return null;
  },

  // crates (and barrels) float on water, so water is only a hazard for the rest (boulders)
  floats(c) { return !!c && (c.kind === 'crate' || c.kind === 'barrel'); },
  isHazard(L, x, y, c) { return L.hazard(x, y) || (L.water(x, y) && !this.floats(c)); },

  smoke(game, x, y) { game.puz.smokes.push({ x, y, age: 0 }); },

  updatePlates(game) {
    const P = game.puz;
    for (const pl of P.plates) {
      let on = false;
      for (const p of game.players) {
        if (p.dead || !p.onGround) continue;
        if (Math.floor(p.cx / TS) === pl.tx && Math.floor((p.y + p.h - 1) / TS) === pl.ty) { on = true; break; }
      }
      if (!on) for (const c of P.crates) if (c.state !== 'fall' && c.tx === pl.tx && c.ty === pl.ty) { on = true; break; }
      pl.pressed = on;
    }
  },

  // krata zamknięta, dopóki żadna płyta jej koloru (w tym samym pokoju) nie jest naciśnięta; nie zamyka się na kimś
  updateGates(game, force) {
    const P = game.puz, L = game.level;
    for (const g of P.gates) {
      const want = !P.plates.some(p => p.room === g.room && p.color === g.color && p.pressed);
      if (!force && want === g.closed) continue;
      if (want && !force) {
        const box = { x: g.tx * TS, y: g.ty * TS, w: TS, h: g.h * TS };
        const busy = game.players.some(p => !p.dead && aabb(p, box)) ||
          P.crates.some(c => aabb(c, box)) || game.enemies.some(e => !e.dead && aabb(e, box));
        if (busy) continue;
      }
      g.closed = want;
      for (let i = 0; i < g.h; i++) L.set(g.tx, g.ty + i, want ? 'D' : '.');
    }
  },
};

Object.assign(Puzzle, {
  supported(game, x, y, except) {
    return game.level.solid(x, y + 1) || !!this.crateAt(game, x, y + 1, except) || (this.floats(except) && game.level.water(x, y + 1));
  },

  playerIn(game, box, except) {
    return game.players.some(p => p !== except && !p.dead && aabb(p, box));
  },

  canPush(game, c, dir, pusher) {
    const L = game.level, nx = c.tx + dir;
    if (c.kind === 'boulder') return false;
    if (this.modules.some(m => m.blockPush && m.blockPush(game, c, dir))) return false;
    if (L.solid(nx, c.ty) || this.isHazard(L, nx, c.ty, c)) return false;
    if (this.floats(c) && L.water(c.tx, c.ty + 1) && !L.water(nx, c.ty + 1)) return false;
    if (this.crateAt(game, nx, c.ty, c) || this.crateAt(game, c.tx, c.ty - 1, c)) return false;
    if (c.room && !(nx >= c.room.x && nx < c.room.x + c.room.w)) return false;
    const box = { x: nx * TS, y: c.ty * TS, w: TS, h: TS };
    return !this.playerIn(game, box, pusher);
  },

  startPush(c, dir, pusher) { c.state = 'push'; c.dir = dir; c.t = 0; c.pusher = pusher; c.touchN = 0; },

  // skrzynia wraca na miejsce startowe z obłoczkiem dymu
  sendHome(game, c) {
    this.smoke(game, c.x + 8, c.y + 8);
    c.tx = c.sx; c.ty = c.sy; c.x = c.tx * TS; c.y = c.ty * TS;
    c.state = 'rest'; c.vy = 0; c.rest = 0; c.touchN = 0; c.dir = 0;
    this.smoke(game, c.x + 8, c.y + 8);
    this.liftPlayers(game, c);
  },

  liftPlayers(game, c) {
    for (const p of game.players) {
      if (p.dead || !aabb(p, c)) continue;
      p.y = c.y - p.h; p.vy = 0;
    }
  },

  updateCrate(game, c) {
    const L = game.level;
    if (c.state === 'mag') return;
    if (c.state === 'push') {
      const dx = (c.pf ? TS / c.pf : PUZ.PUSH_SPEED) * c.dir;
      c.x += dx; c.t++;
      for (const p of game.players) if (p.onCrate === c && !p.dead) p.x += dx;
      if (c.t >= (c.pf || PUZ.PUSH_FRAMES)) {
        c.tx += c.dir; c.x = c.tx * TS; c.state = 'rest'; c.rest = 0; c.dir = 0; c.pusher = null;
        if (this.isHazard(L, c.tx, c.ty, c)) return this.sendHome(game, c);
      }
      return;
    }
    if (c.state === 'fall') {
      c.vy = Math.min(MAXFALL, c.vy + GRAV);
      let y = c.y + c.vy;
      while (y >= (c.ty + 1) * TS) {
        if (this.isHazard(L, c.tx, c.ty + 1, c) || c.ty + 1 >= L.h) return this.sendHome(game, c);
        c.ty++;
        if (this.supported(game, c.tx, c.ty, c)) {
          y = c.ty * TS; c.state = 'rest'; c.vy = 0; c.rest = 0;
          break;
        }
      }
      for (const p of game.players) if (p.onCrate === c && !p.dead) p.y += y - c.y;
      c.y = y;
      return;
    }
    c.rest++;
    if (!this.supported(game, c.tx, c.ty, c)) { c.state = 'fall'; c.vy = 0; c.rest = 0; return; }
    if (this.isHazard(L, c.tx, c.ty, c)) return this.sendHome(game, c);
    if (c.touch === game.time && c.touchPlayer) {
      if (++c.touchN >= PUZ.CONTACT && this.canPush(game, c, c.touchDir, c.touchPlayer)) this.startPush(c, c.touchDir, c.touchPlayer);
    } else c.touchN = 0;
  },

  // po p.update i ridePlatforms: skrzynie są lite dla gracza (góra, boki, spód)
  collide(game, p) {
    const P = game.puz;
    if (!P || p.dead || game.state !== 'play') return;
    p.onCrate = null;
    if (p.hook) return;
    for (const c of P.crates) {
      if (!aabb(p, c)) continue;
      const feet = p.y + p.h, prevTop = p.prevFeet - p.h;
      if (p.vy >= 0 && p.prevFeet <= c.y + 4 + (c.state === 'fall' ? c.vy : 0)) {
        p.y = c.y - p.h; p.vy = 0; p.onGround = true; p.onCrate = c;
        continue;
      }
      if (c.state === 'fall' && prevTop < c.y + TS - 2) { p.y = c.y - p.h; p.vy = 0; p.onGround = true; p.onCrate = c; continue; }
      if (p.vy < 0 && prevTop >= c.y + TS - 3) { p.y = c.y + TS; p.vy = 0; continue; }
      const toRight = p.cx < c.x + TS / 2;
      p.x = toRight ? c.x - p.w : c.x + TS;
      if (toRight ? p.vx > 0 : p.vx < 0) p.vx = 0;
      if (p.onGround && Math.abs(feet - (c.y + TS)) <= 2 && c.state === 'rest') {
        const dir = toRight ? 1 : -1;
        if (Engine.held(p.id, dir > 0 ? 'right' : 'left')) {
          c.touch = game.time; c.touchPlayer = p; c.touchDir = dir;
        }
      }
    }
  },
});

Object.assign(Puzzle, {
  inGoal(room, p) {
    const g = room.goal;
    return p.x + p.w > g.x * TS && p.x < (g.x + g.w) * TS && p.y + p.h > g.y * TS && p.y < (g.y + g.h) * TS;
  },

  playersIn(game, room) {
    return game.players.filter(p => !p.dead && p.cx >= room.x * TS && p.cx < (room.x + room.w) * TS &&
      p.y + p.h - 1 >= room.y * TS && p.y + p.h - 1 < (room.y + room.h) * TS);
  },

  solve(game, room) {
    room.solved = true;
    const snap = { crates: room.crates.map(c => [c.tx, c.ty]) };
    for (const m of this.modules) if (m.solved) m.solved(game, room, snap);
    game.puzState.solved[room.id] = snap;
    if (game.puz.dead && game.puz.dead.room === room) game.puz.dead = null;
    if (game.puz.holdRoom === room) { game.puz.holdT = 0; game.puz.holdRoom = null; }
    Audio_.play('ding');
  },

  // pokój nierozwiązany wraca do początku: skrzynie na miejsce, kraty zgodnie z płytami
  resetRoom(game, room, withSmoke) {
    for (const c of room.crates) {
      if (withSmoke && (c.tx !== c.sx || c.ty !== c.sy || c.state !== 'rest')) { this.smoke(game, c.x + 8, c.y + 8); this.smoke(game, c.sx * TS + 8, c.sy * TS + 8); }
      c.tx = c.sx; c.ty = c.sy; c.x = c.tx * TS; c.y = c.ty * TS;
      c.state = 'rest'; c.vy = 0; c.rest = 0; c.touchN = 0; c.dir = 0; c.pusher = null;
    }
    for (const p of game.players) if (!p.dead) for (const c of room.crates) if (aabb(p, c)) { p.y = c.y - p.h; p.vy = 0; }
    for (const m of this.modules) if (m.reset) m.reset(game, room, withSmoke);
    this.updatePlates(game);
    this.updateGates(game, false);
    game.puz.holdT = 0;
  },

  // model dla PuzzleSolver: kraty osobno, solid bez znaków 'D'
  model(game, room) {
    const L = game.level;
    const bridges = game.puz.bridges.filter(b => b.room === room && b.n >= b.w);
    return {
      solid: (x, y) => (L.solid(x, y) && L.get(x, y) !== 'D') || bridges.some(b => y === b.ty && x >= b.tx && x < b.tx + b.w),
      hazard: (x, y) => L.hazard(x, y) || L.water(x, y),
      bounds: { x0: room.x, y0: room.y, x1: room.x + room.w - 1, y1: room.y + room.h - 1 },
      goal: { x0: room.goal.x, y0: room.goal.y, x1: room.goal.x + room.goal.w - 1, y1: room.goal.y + room.goal.h - 1 },
      warps: (game.puz.warps || []).filter(w => w.room === room && w.partner && w.partner.room === room && (w.tx < w.partner.tx || (w.tx === w.partner.tx && w.ty < w.partner.ty))).map(w => [[w.tx, w.ty], [w.partner.tx, w.partner.ty]]),
      plates: room.plates.map(p => ({ x: p.tx, y: p.ty, color: p.color })),
      gates: room.gates.map(g => ({ color: g.color, cells: Array.from({ length: g.h }, (_, i) => [g.tx, g.ty + i]) })),
    };
  },

  // true = pewny ślepy zaułek (solver przeszedł całą przestrzeń i nie znalazł wyjścia dla żadnego gracza)
  deadEnd(game, room, ps) {
    if (this.modules.some(m => m.noDetect && m.noDetect(game, room))) return false;
    const key = room.crates.map(c => c.tx + ',' + c.ty).join(';') + '|' + ps.map(p => Math.floor(p.cx / TS) + ',' + Math.floor((p.y + p.h - 1) / TS)).join(';');
    if (!room.memo) room.memo = new Map();
    if (room.memo.has(key)) return room.memo.get(key);
    const model = this.model(game, room);
    let dead = true;
    for (const p of ps) {
      const r = PuzzleSolver.solve(model, {
        crates: room.crates.map(c => [c.tx, c.ty]),
        player: { x: Math.floor(p.cx / TS), y: Math.floor((p.y + p.h - 1) / TS) },
      }, { lenient: true, maxStates: 200000 });
      if (r.solvable !== false) { dead = false; break; }
    }
    room.memo.set(key, dead);
    return dead;
  },

  update(game) {
    const P = game.puz;
    if (!P || game.state !== 'play' || game.paused) return;
    for (const s of P.smokes) s.age++;
    P.smokes = P.smokes.filter(s => s.age < 30);
    for (const c of P.crates) this.updateCrate(game, c);
    for (const m of this.modules) if (m.update) m.update(game, P);
    this.updatePlates(game);
    this.updateGates(game, false);

    for (const r of P.rooms) {
      if (r.solved) continue;
      if (game.players.some(p => !p.dead && this.inGoal(r, p))) this.solve(game, r);
    }
    this.updateReset(game);
    this.updateDead(game);
    this.updateHint(game);
  },

  // Player stands in the room or within HINT_MARGIN tiles of it (before the entrance)
  nearRoom(game, room) {
    const m = PUZ.HINT_MARGIN;
    return game.players.some(p => !p.dead && p.cx >= (room.x - m) * TS && p.cx < (room.x + room.w + m) * TS &&
      p.y + p.h - 1 >= (room.y - m) * TS && p.y + p.h - 1 < (room.y + room.h + m) * TS);
  },

  // After a long stay near an unsolved room the game reminds about the R key (once per HINT_EVERY frames of presence).
  // Rooms where the player has already used R are skipped.
  updateHint(game) {
    const P = game.puz;
    if (P.hint > 0) P.hint--;
    for (const r of P.rooms) {
      if (r.solved || game.puzState.resets[r.id] || !this.nearRoom(game, r)) continue;
      r.stayT = (r.stayT || 0) + 1;
      if (r.stayT >= PUZ.HINT_AFTER) { r.stayT = PUZ.HINT_AFTER - PUZ.HINT_EVERY; P.hint = PUZ.HINT_SHOW; }
    }
  },

  // Touch UI: the R button is shown while a player is in an unsolved room
  canReset(game) {
    const P = game.puz;
    return !!P && game.state === 'play' && P.rooms.some(r => !r.solved && this.playersIn(game, r).length);
  },

  updateReset(game) {
    const P = game.puz;
    let room = null;
    if (Engine.keyDown('KeyR')) for (const r of P.rooms) if (!r.solved && this.playersIn(game, r).length) { room = r; break; }
    if (!room) { P.holdT = 0; P.holdRoom = null; return; }
    if (P.holdRoom !== room) { P.holdRoom = room; P.holdT = 0; }
    if (++P.holdT >= PUZ.RESET_HOLD) {
      this.resetRoom(game, room, true);
      if (P.dead && P.dead.room === room) P.dead = null;
      P.holdT = 0; P.holdRoom = null;
      game.puzState.resets[room.id] = (game.puzState.resets[room.id] || 0) + 1;
      Audio_.play('respawn');
    }
  },

  updateDead(game) {
    const P = game.puz;
    if (P.dead) {
      const room = P.dead.room, ps = this.playersIn(game, room);
      if (room.solved || !ps.length || game.players.some(p => p.dead)) { P.dead = null; return; }
      if (++P.dead.t >= PUZ.COUNTDOWN) this.teleportAll(game, room);
      return;
    }
    for (const room of P.rooms) {
      if (room.solved) continue;
      const ps = this.playersIn(game, room);
      if (!ps.length || !ps.every(p => p.onGround)) continue;
      if (room.crates.some(c => c.state !== 'rest' || c.rest < PUZ.STILL)) continue;
      if (this.deadEnd(game, room, ps)) { P.dead = { room, t: 0 }; return; }
    }
  },

  teleportAll(game, room) {
    const P = game.puz;
    const L = game.level;
    const x = game.checkpointX !== null ? game.checkpointX : L.start.x * TS;
    const y = game.checkpointX !== null ? game.checkpointY : L.start.y * TS;
    for (const p of game.players) {
      if (p.dead) continue;
      this.smoke(game, p.cx, p.y + p.h - 4);
      p.x = x + (p.id === 'p2' ? 14 : 0); p.y = y; p.vx = 0; p.vy = 0; p.hook = null;
      p.invuln = Math.max(p.invuln, 60);
      this.smoke(game, p.cx, p.y + p.h - 4);
    }
    this.resetRoom(game, room, true);
    game.respawns++;
    P.dead = null;
    game.puzState.resets[room.id] = (game.puzState.resets[room.id] || 0) + 1;
    Camera.x = Math.max(0, Math.min(L.w * TS - W, x - W / 2));
    Camera.y = Math.max(0, Math.min(L.h * TS - H, y - H / 2));
    Audio_.play('respawn');
  },

  // śmierć gracza w pokoju: zwykły respawn i pokój od początku (bez przenoszenia)
  onRespawn(game) {
    const P = game.puz;
    if (!P) return;
    P.dead = null;
    for (const r of P.rooms) if (!r.solved && !this.playersIn(game, r).length) {
      if (r.crates.some(c => c.tx !== c.sx || c.ty !== c.sy) || this.modules.some(m => m.dirty && m.dirty(game, r))) this.resetRoom(game, r, true);
    }
  },

  draw(ctx, game) {
    const P = game.puz;
    if (!P) return;
    const t = game.time;
    for (const pl of P.plates) PuzzleArt.plate(ctx, pl.tx * TS - Camera.x, pl.ty * TS - Camera.y, pl.pressed, pl.color);
    for (const g of P.gates) PuzzleArt.gate(ctx, g.tx * TS - Camera.x, g.ty * TS - Camera.y, g.h, !g.closed, g.color, t);
    for (const c of P.crates) if (c.kind === 'crate' && !c.iron) PuzzleArt.crate(ctx, c.x - Camera.x, c.y - Camera.y, { sliding: c.state === 'push' });
    for (const m of this.modules) if (m.draw) m.draw(ctx, game, P);
    for (const s of P.smokes) PuzzleArt.smoke(ctx, s.x - Camera.x, s.y - Camera.y, s.age);
  },

  drawHud(ctx, game) {
    const P = game.puz;
    if (!P || game.state !== 'play') return;
    if (P.dead) PuzzleArt.banner(ctx, ['To był ślepy zaułek!', 'Za chwilę zaczynamy od nowa'], '#f2a31b', P.dead.t / PUZ.COUNTDOWN);
    if (P.hint > 0 && !P.dead && !(P.holdT > 0)) {
      const touch = typeof TouchUI !== 'undefined' && TouchUI.active;
      PuzzleArt.banner(ctx, ['Zacięło się?', touch ? 'Przytrzymaj przycisk R: pokój od nowa' : 'Przytrzymaj klawisz R: pokój od nowa'], '#3b8ae8');
    }
    if (P.holdT > 0 && P.holdRoom) {
      const p = this.playersIn(game, P.holdRoom)[0];
      if (p) PuzzleArt.progress(ctx, p.cx - 10 - Camera.x, p.y - 8 - Camera.y, 20, P.holdT / PUZ.RESET_HOLD, '#3b8ae8');
    }
    for (const m of this.modules) if (m.hud) m.hud(ctx, game, P);
  },
});
