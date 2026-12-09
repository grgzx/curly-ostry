finalizeLevels();

// Podgry wycofane ze starych zapisów: ich wygrana nie liczy się do prezentów.
const RETIRED_MINIS = ['asteroids'];
const MINI_STATES = ['slots', 'coder', 'range', 'race', 'invaders', 'atlas', 'fractions', 'dictation', 'pattern'];

const Game = {
  maxHp: 3,
  confirmReset: false,
  menu: { step: 'main', sel: 0, newGame: false },
  state: 'title',
  level: null,
  levelIndex: 0,
  players: [],
  enemies: [],
  shots: [],
  boomerangs: [],
  fx: [],
  platforms: [],
  bg: null,
  bgCache: {},
  time: 0,
  deadT: 0,
  overT: 0,
  result: null,
  gifts: 0,
  coins: 0,
  respawns: 0,
  coinResult: null,
  checkpointX: null,
  paused: false,
  miniT: 0,
  SKIP_T: 480,
  doneT: 0,
  boss: null,
  miniboss: null,
  shakeT: 0,
  shakeX: 0,
  shakeY: 0,

  spawnFx(kind, x, y) {
    if (kind === 'pop') {
      for (let i = 0; i < 6; i++) this.fx.push({ x, y, vx: (Engine.rand() - 0.5) * 3, vy: -Engine.rand() * 2, life: 25, c: '#ff7fb0' });
    } else {
      const cols = ['#ff7fb0', '#ffd23f', '#7fd6ff', '#3fa34d', '#ffffff'];
      for (let i = 0; i < 12; i++) this.fx.push({ x, y, vx: (Engine.rand() - 0.5) * 4, vy: -Engine.rand() * 3 - 1, life: 40, c: cols[i % 5], g: 0.12 });
    }
  },

  begin(twoPlayers, replayIntro = false) {
    this.twoPlayers = twoPlayers;
    Engine.setSolo(!twoPlayers);
    Track.syncUser();
    Track.event('game_begin', () => ({ players: twoPlayers ? 2 : 1, has_progress: this.hasProgress(), replay_intro: replayIntro }));
    if (Save.read().introSeen && !replayIntro) return CakeMap.open(this);
    this.state = 'intro';
    Intro.start(() => {
      Save.update(s => { s.introSeen = true; });
      CakeMap.open(this);
    });
  },

  hasProgress() {
    const s = Save.read();
    return Object.values(s.lv || {}).some(v => v.done) || (s.maxHp || 3) > 3;
  },

  start(i, twoPlayers, keepPuz) {
    this.maxHp = Math.max(3, Math.min(MAX_HP, Save.read().maxHp || 3));
    Engine.setSolo(!twoPlayers);
    this.levelIndex = i;
    this.level = loadLevel(i);
    Sprites.tiles = buildTiles(this.level.tileset);
    const ts = this.level.bg;
    if (!(ts in this.bgCache)) this.bgCache[ts] = buildBackground(ts);
    this.bg = this.bgCache[ts];
    this.bgKey = ts;
    this.twoPlayers = twoPlayers;
    this.hard = !!Save.read().hard;
    this.time = 0; this.deadT = 0; this.gifts = 0; this.coins = 0; this.coinDrops = new Set(); this.respawns = 0; this.coinResult = null; this.cakeGot = false; this.result = null;
    this.checkpointX = null;
    this.enemies = []; this.shots = []; this.boomerangs = []; this.fx = [];
    const s = this.level.start;
    this.players = [new Player('p1', 'curly', s.x * TS, s.y * TS)];
    if (twoPlayers) this.players.push(new Player('p2', 'prosty', s.x * TS + 16, s.y * TS));
    this.platforms = [];
    this.boss = this.level.boss ? new Boss() : null;
    this.miniboss = null;
    this.shakeT = 0;
    for (const t of this.level.things) {
      if (ENEMY_DEFS[t.type]) { const en = new Enemy(t.type, t.x, t.y); en.spawnKey = t.type + ':' + t.x + ',' + t.y; this.enemies.push(en); }
      t.taken = false; t.used = false;
      const def = THINGS[t.type];
      if (def && def.init) def.init(this, t);
    }
    Puzzle.init(this, keepPuz);
    Camera.x = 0; Camera.y = 0;
    this.state = 'play';
    this.paused = false;
    if (!this.retrying) Track.level('level_start', this);
  },

  retry() {
    Track.level('level_retry', this, () => ({ checkpoint: !this.hard && this.checkpointX !== null, hard: !!this.hard }));
    this.retrying = true;
    try { this.retryStart(); } finally { this.retrying = false; }
  },

  retryStart() {
    // Hard mode: no checkpoint restart after game over, the level starts from the beginning.
    const keep = { maxHp: this.maxHp, cakeGot: this.cakeGot, cx: this.hard ? null : this.checkpointX, cy: this.checkpointY, gifts: this.gifts, coins: this.coins, coinDrops: this.coinDrops, respawns: this.respawns, time: this.time, taken: this.level.things.map(t => t.taken) };
    this.start(this.levelIndex, this.twoPlayers, keep.cx === null ? null : this.puzState);
    if (keep.cx === null) return;
    this.maxHp = keep.maxHp; this.cakeGot = keep.cakeGot;
    for (const p of this.players) p.hp = this.maxHp;
    this.checkpointX = keep.cx; this.checkpointY = keep.cy;
    this.gifts = keep.gifts; this.coins = keep.coins; this.coinDrops = keep.coinDrops; this.respawns = keep.respawns + 1; this.time = keep.time;
    this.level.things.forEach((t, i) => { if (keep.taken[i]) t.taken = true; });
    for (const p of this.players) { p.x = keep.cx; p.y = keep.cy; p.invuln = 120; }
    Camera.x = Math.max(0, Math.min(this.level.w * TS - W, keep.cx - W / 2));
    Camera.y = Math.max(0, Math.min(this.level.h * TS - H, keep.cy - H / 2));
  },

  respawn(p, fromFall) {
    const partner = !fromFall && this.players.find(q => q !== p && !q.dead && q.onGround);
    let x, y;
    if (partner) { x = partner.x; y = partner.y - 8; }
    else if (this.miniboss && this.miniboss.gateClosed) { x = this.miniboss.lo + 8; y = this.miniboss.gy - 40; }
    else if (fromFall && p.safeX !== undefined) { x = p.safeX; y = p.safeY - 4; }
    else if (this.checkpointX !== null) { x = this.checkpointX; y = this.checkpointY; }
    else { x = this.level.start.x * TS; y = this.level.start.y * TS; }
    this.respawns++;
    p.x = x; p.y = y; p.vx = 0; p.vy = 0;
    if (p.dead) p.hp = Game.maxHp;
    p.dead = false; p.invuln = 120; p.hook = null;
    p.h = 20; p.ducking = false; p.fall = false; p.boom = null;
    Audio_.play('respawn');
    Puzzle.onRespawn(this);
  },

  musicInput() {
    const alive = this.players.filter(p => !p.dead);
    const enemies = [];
    if (alive.length) {
      for (const e of this.enemies) {
        if (e.dead) continue;
        let d = 1e9;
        for (const p of alive) d = Math.min(d, Math.hypot(p.cx - (e.x + e.w / 2), p.cy - (e.y + e.h / 2)));
        enemies.push({ type: e.type, d });
      }
    }
    return {
      world: Xmas.musicWorld(this) || this.level.tileset, enemies,
      boss: !!(this.boss && !this.boss.over),
      mini: !!(this.miniboss && this.miniboss.active && !this.miniboss.over),
    };
  },

  update() {
    const playing = (this.state === 'play' || this.state === 'dictation' || this.state === 'pattern') && !this.paused;
    Audio_.music(playing);
    if (playing) Audio_.adapt(this.musicInput());
    this.miniT = MINI_STATES.includes(this.state) ? this.miniT + 1 : 0;
    Xmas.update(this);
    STATES[this.state].update(this);
  },

  // Podgrę można pominąć Esc dopiero po 8 sekundach (bez nagrody i bez kary)
  canSkip() { return this.miniT >= this.SKIP_T; },

  updatePlay() {
    if (Engine.keyHit('Escape') && this.state === 'play' && !Neon.skip(this) && !MathGates.skip(this) && !Neon.escape(this)) this.paused = !this.paused;
    if (Engine.keyHit('KeyM')) Audio_.toggleMute();
    if (this.paused) {
      if (Engine.keyHit('KeyQ')) {
        Track.level('level_quit', this, () => ({ time_s: Math.round(this.time / 60), x_tile: Math.round(this.players[0].x / TS) }));
        this.paused = false; this.state = 'title';
      }
      return;
    }

    const L = this.level;
    this.time++;
    for (const m of this.platforms) m.update();
    for (const p of this.players) {
      if (p.dead) {
        if (this.players.some(q => !q.dead) && --p.respawnT <= 0) this.respawn(p);
        continue;
      }
      if (p.riding) { p.x += p.riding.dx; p.y += p.riding.dy; p.riding = null; }
      p.prevFeet = p.y + p.h;
      p.update(L, this);
      for (const t of L.things) {
        const def = THINGS[t.type];
        if (!t.taken && def && def.collide) def.collide(this, p, t);
      }
      this.ridePlatforms(p);
      Puzzle.collide(this, p);
      if (p.fall) {
        p.fall = false;
        p.hp--;
        Audio_.play('hurt');
        if (p.hp <= 0) { p.hp = 0; p.dead = true; p.respawnT = 120; p.hook = null; }
        else this.respawn(p, true);
      }
      this.checkHazards(p);
      this.checkThings(p);
    }

    Puzzle.update(this);

    if (this.players.every(p => p.dead)) {
      if (++this.deadT > 70) {
        this.state = 'gameover'; this.overT = 40;
        Track.level('level_fail', this, () => ({ time_s: Math.round(this.time / 60), gifts: this.gifts, x_tile: Math.round(this.players[0].x / TS) }));
      }
    } else this.deadT = 0;

    for (const e of this.enemies) if (!e.dead) e.update(L, this);
    for (const b of this.boomerangs) b.update(L);
    for (const s of this.shots) s.update(L);
    this.boomerangs = this.boomerangs.filter(b => !b.dead);
    this.shots = this.shots.filter(s => !s.dead);

    this.checkCombat();
    for (const t of L.things) {
      const def = THINGS[t.type];
      if (!t.taken && def && def.update) def.update(this, t);
    }
    if (this.boss) { this.boss.update(this); this.boss.interact(this); }
    if (this.miniboss) { this.miniboss.update(this); this.miniboss.interact(this); }
    if (this.shakeT > 0) {
      this.shakeT--;
      this.shakeX = Math.round((Engine.rand() - 0.5) * 4); this.shakeY = Math.round((Engine.rand() - 0.5) * 4);
    }

    for (const f of this.fx) { f.x += f.vx; f.y += f.vy; f.vy += f.g || 0.05; f.life--; }
    this.fx = this.fx.filter(f => f.life > 0);

    const alive = this.players.filter(p => !p.dead);
    if (this.miniboss && this.miniboss.active) this.miniboss.lockCamera();
    else updateCamera(L, alive);
    this.tetherPlayers(alive);
  },

  ridePlatforms(p) {
    if (p.hook || p.vy < 0) return;
    const feet = p.y + p.h;
    for (const m of this.platforms) {
      if (p.x + p.w > m.x && p.x < m.x + m.w && feet >= m.y && p.prevFeet <= m.y + 3 && feet <= m.y + 10) {
        p.y = m.y - p.h; p.vy = 0; p.onGround = true; p.riding = m;
        return;
      }
    }
  },

  tetherPlayers(alive) {
    if (alive.length < 2) return;
    const left = Camera.x + 4, right = Camera.x + W - 14;
    for (const p of alive) {
      if (p.x < left) { p.x = left; if (p.vx < 0) p.vx = 0; }
      if (p.x > right) { p.x = right; if (p.vx > 0) p.vx = 0; }
    }
  },

  checkHazards(p) {
    const L = this.level;
    const x0 = Math.floor(p.x / TS), x1 = Math.floor((p.x + p.w - 1) / TS);
    const y0 = Math.floor(p.y / TS), y1 = Math.floor((p.y + p.h - 1) / TS);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (L.hazard(tx, ty)) {
        const top = ty * TS + TS - 6;
        if (p.y + p.h > top) p.hurt(this, 0);
      }
    }
  },

  checkThings(p) {
    for (const t of this.level.things) {
      const def = THINGS[t.type];
      if (t.taken || !def || !def.onTouch) continue;
      const box = (def.box || THING_BOX)(t);
      if (!aabb(p, box)) continue;
      const before = this.state;
      def.onTouch(this, p, t);
      if (before === 'play' && this.state !== 'play') this.miniEntry = { right: box.x + box.w, y: p.y + p.h };
    }
  },

  // Po wyjściu z podgry obie małpy stają po prawej stronie wejścia, na twardym gruncie.
  exitMini() {
    this.state = 'play';
    const e = this.miniEntry, lv = this.level;
    if (!e || !lv) return;
    const feet = Math.floor(e.y / TS);
    const fits = (x, y, p) => {
      for (let tx = Math.floor(x / TS); tx <= Math.floor((x + p.w - 1) / TS); tx++) {
        for (let ty = Math.floor(y / TS); ty <= Math.floor((y + p.h - 1) / TS); ty++) if (lv.solid(tx, ty) || lv.hazard(tx, ty)) return false;
        const g = Math.floor((y + p.h) / TS);
        if (!(lv.solid(tx, g) || lv.oneWay(tx, g))) return false;
      }
      return true;
    };
    for (let dx = 4; dx <= 96; dx += 4) {
      for (const dy of [0, -TS, TS, 2 * TS, -2 * TS, 3 * TS, 4 * TS]) {
        const spots = this.players.map((p, i) => ({ x: e.right + dx + i * 14, y: Math.floor((feet * TS + dy) / TS) * TS - p.h }));
        if (!this.players.every((p, i) => fits(spots[i].x, spots[i].y, p))) continue;
        this.players.forEach((p, i) => { p.x = spots[i].x; p.y = spots[i].y; p.vx = 0; p.vy = 0; p.hook = null; });
        return;
      }
    }
  },

  finishSlots(o) {
    for (const p of this.players) {
      if (o.winners.includes(p.id)) { p.hp = this.maxHp; p.dead = false; }
    }
    if (o.gift) { this.gifts++; Audio_.play('gift'); }
    this.state = 'play';
  },

  MINI_PRIZE: 5,

  miniWonNames(levelId) {
    const m = ((Save.read().lv || {})[levelId] || {}).mini || {};
    return Object.keys(m).filter(k => m[k].won && !RETIRED_MINIS.includes(k));
  },

  miniGifts(levelId) {
    return this.miniWonNames(levelId).length * this.MINI_PRIZE;
  },

  // Zapisuje wynik podgry. Zwraca true tylko za pierwszą wygraną (wtedy dostajecie MINI_PRIZE prezentów).
  awardMini(name, score, won) {
    let first = false;
    Save.update(s => {
      const lv = s.lv = s.lv || {};
      const e = lv[this.level.id] = lv[this.level.id] || {};
      const r = (e.mini = e.mini || {})[name] = (e.mini || {})[name] || { won: false, best: 0 };
      if (score > r.best) r.best = score;
      if (won && !r.won) { r.won = true; first = true; }
    });
    Track.level('minigame_end', this, { minigame: name, score, won: !!won, first_win: first });
    if (first) {
      Audio_.play('gift');
      const p = this.players[0];
      if (p) this.spawnFx('conf', p.cx, p.y);
    }
    return first;
  },

  // Prezenty z całego zapisu: z poziomów i z podgier (lista wygranych podgier do finału).
  giftTotals() {
    const lv = Save.read().lv || {};
    let levels = this.gifts, minis = [];
    for (const [id, v] of Object.entries(lv)) {
      if (id !== this.level.id) levels += v.gifts || 0;
      for (const name of this.miniWonNames(id)) minis.push(name);
    }
    return { levels, minis, total: levels + minis.length * this.MINI_PRIZE };
  },

  beatBoss() {
    this.saveProgress();
    this.recordTime();
    const g = this.giftTotals();
    Track.level('game_finished', this, () => ({ time_s: Math.round(this.time / 60), gifts_total: g.total }));
    this.state = 'finale';
    Finale.start(g.total, () => { this.state = 'title'; }, g);
  },

  resetProgress() {
    const mute = Audio_.isMuted();
    const keep = Save.read();
    Save.reset();
    const kept = ['coins', 'coinsEarned', 'skins', 'look', 'hard'].filter(k => keep[k] !== undefined);
    if (mute || kept.length) Save.update(s => {
      if (mute) s.mute = true;
      for (const k of kept) s[k] = keep[k];
    });
    this.maxHp = 3;
    this.confirmReset = false;
    Audio_.play('respawn');
  },

  saveProgress() {
    Save.update(s => {
      const lv = s.lv = s.lv || {};
      const prev = lv[this.level.id] || {};
      s.maxHp = this.maxHp;
      lv[this.level.id] = Object.assign(prev, { done: true, gifts: Math.max(this.gifts, prev.gifts || 0), cake: !!(prev.cake || this.cakeGot) });
    });
  },

  recordTime() {
    const ms = Math.round(this.time * 1000 / 60);
    let best = ms, history = [];
    Save.update(s => {
      const lv = s.lv = s.lv || {};
      const prev = lv[this.level.id] || {};
      history = (prev.history || []).concat(ms).slice(-5);
      best = Math.min(ms, prev.best || ms);
      lv[this.level.id] = Object.assign(prev, { done: true, best, history });
    });
    this.result = { ms, best, history };
  },

  fmtTime(ms) {
    const s = Math.floor(ms / 1000), c = Math.floor((ms % 1000) / 10);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '.' + String(c).padStart(2, '0');
  },

  // Coins pop out of a defeated enemy and fall to the ground (level 11 has none).
  dropCoins(x, y, n) {
    if (this.level.boss) return;
    for (let i = 0; i < n; i++) {
      const spread = n > 1 ? (i - (n - 1) / 2) * 0.8 : (Engine.rand() - 0.5) * 1.2;
      this.level.things.push({ type: 'coin', x: x - 8, y: y - 8, vx: spread, vy: -2.6 - (i % 2) * 0.8, drop: true, grace: 14, taken: false });
    }
  },

  settleCoins() {
    const alive = this.players.filter(p => !p.dead);
    const minHp = Math.min(...(alive.length ? alive : this.players).map(p => p.hp));
    const bonus = Wallet.levelBonus(minHp, this.respawns);
    const r = Wallet.settle(this.level.id, this.coins, bonus);
    this.coinResult = { collected: this.coins, bonus, total: r.total, earned: r.earned, balance: Wallet.balance() };
    if (bonus > 0) Audio_.play('coinbonus');
  },

  killEnemy(e) {
    e.dead = true;
    if (!e.helper && !this.level.boss && !(this.coinDrops && this.coinDrops.has(e.spawnKey))) {
      if (e.spawnKey) this.coinDrops.add(e.spawnKey);
      if (Engine.rand() < 1 / 3) this.dropCoins(e.x + e.w / 2, e.y + e.h / 2, 1);
    }
    this.spawnFx('conf', e.x + e.w / 2, e.y);
    Audio_.play('stomp');
  },

  checkCombat() {
    for (const e of this.enemies) {
      if (e.dead) continue;
      for (const b of this.boomerangs) if (aabb(b, e)) this.killEnemy(e);
      if (e.dead) continue;
      for (const p of this.players) {
        if (p.dead || !aabb(p, e)) continue;
        p.hurt(this, p.cx < e.x + e.w / 2 ? -1 : 1);
      }
    }
    for (const s of this.shots) {
      for (const p of this.players) {
        if (!p.dead && aabb(p, s)) { if (p.hurt(this, 0)) s.dead = true; }
      }
    }
  },

  draw(ctx) {
    STATES[this.state].draw(this, ctx);
    if (MINI_STATES.includes(this.state) && this.canSkip()) drawText(ctx, 'Esc - pomiń podgrę', W - 4, H - 10, 7, '#c9c0e0', 'right');
  },

  drawScene(ctx) {
    const L = this.level;
    ctx.save();
    if (this.shakeT > 0) ctx.translate(this.shakeX, this.shakeY);
    drawBackground(ctx, L);
    drawTiles(ctx, L);
    for (const m of this.platforms) m.draw(ctx);
    for (const t of L.things) {
      const def = THINGS[t.type];
      if (!t.taken && def && def.draw) def.draw(ctx, t, this);
    }
    Puzzle.draw(ctx, this);
    Xmas.drawWorld(ctx, this);
    for (const e of this.enemies) if (!e.dead) e.draw(ctx);
    if (this.boss) this.boss.draw(ctx);
    if (this.miniboss) this.miniboss.draw(ctx);
    for (const b of this.boomerangs) b.draw(ctx);
    for (const s of this.shots) s.draw(ctx);
    for (const p of this.players) { p.drawTail(ctx); p.draw(ctx); }
    for (const f of this.fx) {
      ctx.fillStyle = f.c;
      ctx.fillRect(Math.round(f.x - Camera.x), Math.round(f.y - Camera.y), 2, 2);
    }
    ctx.restore();
    Xmas.drawOverlay(ctx, this);
    drawHUD(ctx, this.players, this.time);
    if (this.boss) this.boss.drawHUD(ctx);
    const candles = Object.values(Save.read().lv || {}).filter(v => v.done).length;
    drawText(ctx, 'Poziom ' + (this.levelIndex + 1) + '/' + LEVELS.length + '  Świeczki ' + candles + '/' + LEVELS.length, W - 4, 16, 8, '#ffeaa8', 'right');
    if (this.miniboss) this.miniboss.drawHUD(ctx, this);
    drawText(ctx, 'Prezenty: ' + (this.gifts + this.miniGifts(this.level.id)), 4, 16, 8, '#ffd23f');
    if (!this.level.boss) drawCoinHUD(ctx, this.coins, 84, 16);
    MathGates.drawHUD(ctx, this);
    Neon.drawHUD(ctx, this);
    Puzzle.drawHud(ctx, this);
    if (Audio_.isMuted() && (!TouchUI.active || this.paused)) drawText(ctx, 'MUTE', W - 30, H - 12, 8, '#ff7fb0');
    if (this.paused) this.drawPause(ctx);
  },
};

Object.assign(Game, TitleScreen);
buildSprites();
Engine.onLoseFocus(() => { if (Game.state === 'play') Game.paused = true; });
Engine.start(() => Game.update(), ctx => { Game.draw(ctx); TouchUI.draw(ctx, Game); });
