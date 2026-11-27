finalizeLevels();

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
  checkpointX: null,
  flash: 0,
  paused: false,
  doneT: 0,
  boss: null,
  shakeT: 0,

  spawnFx(kind, x, y) {
    if (kind === 'pop') {
      for (let i = 0; i < 6; i++) this.fx.push({ x, y, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2, life: 25, c: '#ff7fb0' });
    } else {
      const cols = ['#ff7fb0', '#ffd23f', '#7fd6ff', '#3fa34d', '#ffffff'];
      for (let i = 0; i < 12; i++) this.fx.push({ x, y, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 3 - 1, life: 40, c: cols[i % 5], g: 0.12 });
    }
  },

  begin(twoPlayers, index = 0) {
    if (Save.read().introSeen) return this.start(index, twoPlayers);
    this.state = 'intro';
    Intro.start(() => {
      Save.update(s => { s.introSeen = true; });
      this.start(index, twoPlayers);
    });
  },

  hasProgress() {
    const s = Save.read();
    return Object.values(s.lv || {}).some(v => v.done) || (s.maxHp || 3) > 3;
  },

  continueIndex() {
    const lv = Save.read().lv || {};
    const i = LEVELS.findIndex(l => !(lv[l.id] && lv[l.id].done));
    return i < 0 ? LEVELS.length - 1 : i;
  },

  updateTitle() {
    const m = this.menu;
    if (this.confirmReset) {
      if (Engine.keyHit('KeyT') || Engine.keyHit('KeyY') || Engine.keyHit('Enter') || Engine.keyHit('Space')) {
        this.resetProgress();
        m.step = 'players'; m.sel = 0; m.newGame = true; m.moved = true;
      } else if (Engine.keyHit('KeyN') || Engine.keyHit('Escape')) this.confirmReset = false;
      return;
    }
    const can = this.hasProgress();
    if (m.step === 'main' && !m.moved) m.sel = can ? 0 : 1;
    const up = Engine.keyHit('ArrowUp') || Engine.keyHit('KeyW');
    const down = Engine.keyHit('ArrowDown') || Engine.keyHit('KeyS');
    if (up || down) {
      m.sel = 1 - m.sel; m.moved = true;
      if (m.step === 'main' && m.sel === 0 && !can) m.sel = 1;
      Audio_.play('checkpoint');
    }
    const ok = Engine.keyHit('Enter') || Engine.keyHit('Space');
    const idx = () => m.newGame || !can ? 0 : this.continueIndex();
    if (Engine.keyHit('Digit1') || Engine.keyHit('Digit2')) { this.begin(Engine.keyHit('Digit2'), can ? this.continueIndex() : 0); return; }
    if (m.step === 'main') {
      if (!ok) return;
      if (m.sel === 0) { m.newGame = false; m.step = 'players'; m.sel = 0; m.moved = true; }
      else if (can) this.confirmReset = true;
      else { m.newGame = true; m.step = 'players'; m.sel = 0; m.moved = true; }
    } else {
      if (Engine.keyHit('Escape')) { m.step = 'main'; m.sel = can ? 0 : 1; m.moved = false; return; }
      if (ok) this.begin(m.sel === 1, idx());
    }
  },

  start(i, twoPlayers) {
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
    this.time = 0; this.deadT = 0; this.gifts = 0; this.result = null;
    this.checkpointX = null;
    this.enemies = []; this.shots = []; this.boomerangs = []; this.fx = [];
    const s = this.level.start;
    this.players = [new Player('p1', 'curly', s.x * TS, s.y * TS)];
    if (twoPlayers) this.players.push(new Player('p2', 'prosty', s.x * TS + 16, s.y * TS));
    this.platforms = [];
    this.boss = this.level.boss ? new Boss() : null;
    this.shakeT = 0;
    for (const t of this.level.things) {
      if (ENEMY_DEFS[t.type]) this.enemies.push(new Enemy(t.type, t.x, t.y));
      if (t.type === 'mplat') this.platforms.push(new MovingPlatform(t));
      t.taken = false; t.used = false;
      if (t.type === 'slot2' && !twoPlayers) t.taken = true;
    }
    Camera.x = 0; Camera.y = 0;
    this.state = 'play';
    this.paused = false;
  },

  retry() {
    const keep = { cx: this.checkpointX, cy: this.checkpointY, gifts: this.gifts, time: this.time, taken: this.level.things.map(t => t.taken) };
    this.start(this.levelIndex, this.twoPlayers);
    if (keep.cx === null) return;
    this.checkpointX = keep.cx; this.checkpointY = keep.cy;
    this.gifts = keep.gifts; this.time = keep.time;
    this.level.things.forEach((t, i) => { if (keep.taken[i]) t.taken = true; });
    for (const p of this.players) { p.x = keep.cx; p.y = keep.cy; p.invuln = 120; }
    Camera.x = Math.max(0, Math.min(this.level.w * TS - W, keep.cx - W / 2));
    Camera.y = Math.max(0, Math.min(this.level.h * TS - H, keep.cy - H / 2));
  },

  respawn(p, fromFall) {
    const partner = !fromFall && this.players.find(q => q !== p && !q.dead && q.onGround);
    let x, y;
    if (partner) { x = partner.x; y = partner.y - 8; }
    else if (fromFall && p.safeX !== undefined) { x = p.safeX; y = p.safeY - 4; }
    else if (this.checkpointX !== null) { x = this.checkpointX; y = this.checkpointY; }
    else { x = this.level.start.x * TS; y = this.level.start.y * TS; }
    p.x = x; p.y = y; p.vx = 0; p.vy = 0;
    if (p.dead) p.hp = Game.maxHp;
    p.dead = false; p.invuln = 120; p.hook = null;
    p.h = 20; p.ducking = false; p.fall = false; p.boom = null;
    Audio_.play('respawn');
  },

  update() {
    Audio_.music(this.state === 'play' && !this.paused);
    if (this.state === 'title') {
      this.updateTitle();
      return;
    }
    if (this.state === 'intro') { Intro.update(); return; }
    if (this.state === 'slots') { Slots.update(); return; }
    if (this.state === 'finale') { Finale.update(); return; }
    if (this.state === 'done') {
      if (--this.doneT <= 0) {
        if (Engine.keyHit('Space') || Engine.keyHit('Enter')) {
          if (this.levelIndex + 1 < LEVELS.length) this.start(this.levelIndex + 1, this.twoPlayers);
          else this.state = 'title';
        } else if (Engine.keyHit('Escape')) this.state = 'title';
      }
      return;
    }
    if (this.state === 'gameover') {
      if (--this.overT <= 0) {
        if (Engine.keyHit('Space') || Engine.keyHit('Enter')) this.retry();
        else if (Engine.keyHit('Escape')) this.state = 'title';
      }
      return;
    }
    if (Engine.keyHit('Escape')) this.paused = !this.paused;
    if (Engine.keyHit('KeyM')) Audio_.toggleMute();
    if (this.paused) {
      if (Engine.keyHit('KeyQ')) { this.paused = false; this.state = 'title'; }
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
      this.ridePlatforms(p);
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

    if (this.players.every(p => p.dead)) {
      if (++this.deadT > 70) { this.state = 'gameover'; this.overT = 40; }
    } else this.deadT = 0;

    for (const e of this.enemies) if (!e.dead) e.update(L, this);
    for (const b of this.boomerangs) b.update(L);
    for (const s of this.shots) s.update(L);
    this.boomerangs = this.boomerangs.filter(b => !b.dead);
    this.shots = this.shots.filter(s => !s.dead);

    this.checkCombat();
    if (this.boss) { this.boss.update(this); this.boss.interact(this); }
    if (this.shakeT > 0) this.shakeT--;

    for (const f of this.fx) { f.x += f.vx; f.y += f.vy; f.vy += f.g || 0.05; f.life--; }
    this.fx = this.fx.filter(f => f.life > 0);

    const alive = this.players.filter(p => !p.dead);
    updateCamera(L, alive);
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
      if (t.taken || ENEMY_DEFS[t.type]) continue;
      if (t.type === 'slot1' || t.type === 'slot2') { this.checkSlot(p, t); continue; }
      const box = { x: t.x, y: t.y, w: 12, h: 14 };
      if (!aabb(p, box)) continue;
      if (t.type === 'heart') { if (p.hp < Game.maxHp) { t.taken = true; p.hp++; Audio_.play('heart'); } }
      else if (t.type === 'cake') {
        t.taken = true; Audio_.play('candle');
        if (Game.maxHp < MAX_HP) {
          Game.maxHp++;
          for (const q of this.players) if (!q.dead) q.hp = Game.maxHp;
          this.saveProgress();
        }
        this.spawnFx('conf', t.x, t.y);
      }
      else if (t.type === 'gift') { t.taken = true; this.gifts++; Audio_.play('gift'); this.spawnFx('conf', t.x, t.y); }
      else if (t.type === 'balloon') { if (!p.balloon) { t.taken = true; p.balloon = true; Audio_.play('heart'); } }
      else if (t.type === 'checkpoint') { t.taken = true; this.checkpointX = t.x; this.checkpointY = t.y - 8; Audio_.play('checkpoint'); this.spawnFx('conf', t.x, t.y); }
      else if (t.type === 'candle') {
        t.taken = true; Audio_.play('candle'); this.spawnFx('conf', t.x, t.y);
        this.state = 'done'; this.doneT = 90;
        this.saveProgress();
        this.recordTime();
      }
    }
  },

  checkSlot(p, t) {
    if (t.used || !aabb(p, { x: t.x - 6, y: t.y, w: 36, h: 32 })) return;
    t.nearT = 2;
    if (!Engine.hit(p.id, 'down')) return;
    for (const q of this.level.things) if (q.type === 'slot1' || q.type === 'slot2') q.used = true;
    Audio_.play('spin');
    this.state = 'slots';
    Slots.start(this.players, o => this.finishSlots(o));
  },

  finishSlots(o) {
    for (const p of this.players) {
      if (o.winners.includes(p.id)) { p.hp = this.maxHp; p.dead = false; }
    }
    if (o.gift) { this.gifts++; Audio_.play('gift'); }
    this.state = 'play';
  },

  beatBoss() {
    this.saveProgress();
    this.recordTime();
    const s = Save.read();
    let total = this.gifts;
    for (const [id, v] of Object.entries(s.lv || {})) if (id !== this.level.id) total += v.gifts || 0;
    this.state = 'finale';
    Finale.start(total, () => { this.state = 'title'; });
  },

  resetProgress() {
    const mute = Audio_.isMuted();
    Save.reset();
    if (mute) Save.update(s => { s.mute = true; });
    this.maxHp = 3;
    this.confirmReset = false;
    Audio_.play('respawn');
  },

  saveProgress() {
    Save.update(s => {
      const lv = s.lv = s.lv || {};
      const prev = lv[this.level.id] || {};
      s.maxHp = this.maxHp;
      lv[this.level.id] = Object.assign(prev, { done: true, gifts: Math.max(this.gifts, prev.gifts || 0) });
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

  killEnemy(e) {
    e.dead = true;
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
    if (this.state === 'intro') return Intro.draw(ctx);
    if (this.state === 'slots') return Slots.draw(ctx);
    if (this.state === 'finale') return Finale.draw(ctx);
    if (this.state === 'title') return this.drawTitle(ctx);
    const L = this.level;
    ctx.save();
    if (this.shakeT > 0) ctx.translate(Math.round((Math.random() - 0.5) * 4), Math.round((Math.random() - 0.5) * 4));
    drawBackground(ctx, L);
    drawTiles(ctx, L);
    for (const m of this.platforms) m.draw(ctx);
    for (const t of L.things) {
      if (t.taken || ENEMY_DEFS[t.type]) continue;
      if (t.type === 'vine') { drawVine(ctx, t, this.players, Date.now() / 10); continue; }
      if (t.type === 'slot1' || t.type === 'slot2') {
        ctx.globalAlpha = t.used ? 0.45 : 1;
        drawSprite(ctx, Sprites[t.type], t.x, t.y);
        ctx.globalAlpha = 1;
        if (!t.used && t.nearT > 0) { t.nearT--; drawText(ctx, '↓ / S - zagraj', Math.round(t.x + 12 - Camera.x), Math.round(t.y - 12 - Camera.y), 8, '#ffd23f', 'center'); }
        continue;
      }
      const img = Sprites[t.type];
      if (t.type === 'checkpoint') { this.drawSign(ctx, t); continue; }
      if (!img) continue;
      const bob = t.type === 'banana' || t.type === 'heart' ? Math.round(Math.sin(Date.now() / 200 + t.x) * 1.5) : 0;
      drawSprite(ctx, img, t.x + 2, t.y + 3 + bob);
    }
    for (const e of this.enemies) if (!e.dead) e.draw(ctx);
    if (this.boss) this.boss.draw(ctx);
    for (const b of this.boomerangs) b.draw(ctx);
    for (const s of this.shots) s.draw(ctx);
    for (const p of this.players) { p.drawTail(ctx); p.draw(ctx); }
    for (const f of this.fx) {
      ctx.fillStyle = f.c;
      ctx.fillRect(Math.round(f.x - Camera.x), Math.round(f.y - Camera.y), 2, 2);
    }
    ctx.restore();
    drawHUD(ctx, this.players, this.time);
    if (this.boss) this.boss.drawHUD(ctx);
    drawText(ctx, 'Prezenty: ' + this.gifts, 4, 16, 8, '#ffd23f');
    if (Audio_.isMuted()) drawText(ctx, 'MUTE', W - 30, H - 12, 8, '#ff7fb0');
    if (this.paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W, H);
      drawText(ctx, 'PAUZA', W / 2, H / 2 - 6, 16, '#fff', 'center');
      drawText(ctx, 'Esc - wróć do gry', W / 2, H / 2 + 14, 8, '#ccc', 'center');
      drawText(ctx, 'Q - wyjdź do menu (postęp poziomu przepada)', W / 2, H / 2 + 28, 8, '#ff7fb0', 'center');
      drawText(ctx, 'M - dźwięk', W / 2, H / 2 + 42, 8, '#ccc', 'center');
    }
    if (this.state === 'gameover') {
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, W, H);
      drawText(ctx, 'GAME OVER', W / 2, 70, 24, '#ff5a5a', 'center');
      drawText(ctx, 'Czas: ' + this.fmtTime(Math.round(this.time * 1000 / 60)), W / 2, 104, 8, '#fff', 'center');
      if (this.overT <= 0) {
        drawText(ctx, this.checkpointX !== null ? 'Spacja - od ostatniego checkpointu' : 'Spacja - jeszcze raz', W / 2, 128, 8, '#ffd23f', 'center');
        drawText(ctx, 'Esc - menu', W / 2, 142, 8, '#ccc', 'center');
      }
    }
    if (this.state === 'done') {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
      drawText(ctx, 'Świeczka odzyskana!', W / 2, 40, 16, '#ffd23f', 'center');
      const r = this.result;
      if (r) {
        drawText(ctx, 'Czas: ' + this.fmtTime(r.ms) + (r.ms === r.best ? '  NOWY REKORD!' : ''), W / 2, 74, 8, r.ms === r.best ? '#7fff9a' : '#fff', 'center');
        drawText(ctx, 'Rekord: ' + this.fmtTime(r.best) + '   Prezenty: ' + this.gifts, W / 2, 90, 8, '#fff', 'center');
        drawText(ctx, 'Ostatnie wyniki:', W / 2, 110, 8, '#aaa', 'center');
        r.history.slice().reverse().forEach((ms, i) => drawText(ctx, (i + 1) + '. ' + this.fmtTime(ms), W / 2, 124 + i * 10, 8, i === 0 ? '#fff' : '#aaa', 'center'));
      }
      if (this.doneT <= 0) {
        const more = this.levelIndex + 1 < LEVELS.length;
        drawText(ctx, more ? 'Spacja - następny poziom   Esc - menu' : 'Spacja - wróć do menu', W / 2, H - 14, 8, '#ccc', 'center');
      }
    }
  },

  drawSign(ctx, t) {
    const x = Math.round(t.x + 6 - Camera.x), y = Math.round(t.y - Camera.y);
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x, y + 6, 2, 10);
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 4, y, 10, 8);
    ctx.fillStyle = '#e0392b'; ctx.fillRect(x - 3, y + 1, 8, 6);
    drawText(ctx, String(t.n || 1), x + 1, y, 7, '#fff', 'center');
  },

  drawTitle(ctx) {
    const now = Date.now();
    if (!this.bgCache.jungle) this.bgCache.jungle = buildBackground('jungle');
    Camera.x = now / 35;
    drawJungleBackground(ctx, this.bgCache.jungle);
    drawTitleTrunk(ctx, -6, 34);
    drawTitleTrunk(ctx, W - 28, 34);
    drawTitleWater(ctx, now);
    drawTitleLogo(ctx, now);
    const t = now / 300;
    ctx.drawImage(Sprites.curly[(Math.floor(t) % 2 ? 'run1' : 'run2') + 'R'], 46, 28, 20, 24);
    ctx.drawImage(Sprites.prosty.standL, W - 66, 28, 20, 24);
    const m = this.menu, can = this.hasProgress();
    const rows = m.step === 'main'
      ? [{ t: 'Kontynuuj grę', off: !can }, { t: 'Nowa gra' }]
      : [{ t: 'Jeden gracz' }, { t: 'Dwóch graczy' }];
    if (!this.confirmReset) rows.forEach((r, i) => {
      const y = 132 + i * 14, sel = i === m.sel && !r.off;
      const col = r.off ? '#777' : sel ? '#ffd23f' : '#fff';
      if (sel) {
        const bob = Math.floor(now / 250) % 2;
        drawText(ctx, '>', W / 2 - 62 + bob, y, 8, col, 'center');
        drawText(ctx, '<', W / 2 + 62 - bob, y, 8, col, 'center');
      }
      drawText(ctx, r.t, W / 2, y, 8, col, 'center');
    });
    const save = Save.read();
    const done = Object.values(save.lv || {}).filter(v => v.done).length;
    let info = 'Esc - wstecz';
    if (m.step === 'main') {
      info = can ? 'Postęp: poziomy ' + done + '/' + LEVEL_ORDER.length + ', tort ' + (save.maxHp || 3) + '/5' : 'Brak zapisu - zacznij nową grę';
    } else if (!m.newGame && can) info = 'Poziom ' + (this.continueIndex() + 1) + ': ' + LEVELS[this.continueIndex()].name;
    if (!this.confirmReset) drawText(ctx, info, W / 2, 164, 8, '#ffd23f', 'center');
    if (!this.confirmReset) drawText(ctx, 'W S / strzałki - wybór, Enter - zatwierdź', W / 2, 176, 8, '#ff7fb0', 'center');
    drawText(ctx, 'P1: A D W S, lewy Shift - banan, ` - huśtawka', W / 2, H - 24, 8, '#fff', 'center');
    drawText(ctx, 'P2: strzałki, . - banan, / - huśtawka i dash', W / 2, H - 12, 8, '#fff', 'center');
    if (this.confirmReset) {
      ctx.fillStyle = 'rgba(0,0,0,0.92)'; ctx.fillRect(40, 70, W - 80, 76);
      drawText(ctx, 'Skasować cały postęp?', W / 2, 84, 16, '#fff', 'center');
      drawText(ctx, 'T / Enter - tak, zacznij nową grę', W / 2, 112, 8, '#ff7fb0', 'center');
      drawText(ctx, 'N / Esc - nie, wróć', W / 2, 126, 8, '#ccc', 'center');
    }
  },
};

buildSprites();
Engine.start(() => Game.update(), ctx => Game.draw(ctx));
