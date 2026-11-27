const Game = {
  maxHp: 3,
  confirmReset: false,
  state: 'title',
  level: null,
  levelIndex: 0,
  players: [],
  enemies: [],
  shots: [],
  boomerangs: [],
  fx: [],
  bananas: 0,
  gifts: 0,
  checkpointX: null,
  flash: 0,
  paused: false,
  doneT: 0,

  spawnFx(kind, x, y) {
    if (kind === 'pop') {
      for (let i = 0; i < 6; i++) this.fx.push({ x, y, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2, life: 25, c: '#ff7fb0' });
    } else {
      const cols = ['#ff7fb0', '#ffd23f', '#7fd6ff', '#3fa34d', '#ffffff'];
      for (let i = 0; i < 12; i++) this.fx.push({ x, y, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 3 - 1, life: 40, c: cols[i % 5], g: 0.12 });
    }
  },

  start(i, twoPlayers) {
    this.maxHp = Math.max(3, Math.min(MAX_HP, Save.read().maxHp || 3));
    Engine.setSolo(!twoPlayers);
    this.levelIndex = i;
    this.level = loadLevel(i);
    Sprites.tiles = buildTiles(this.level.tileset);
    this.twoPlayers = twoPlayers;
    this.bananas = 0; this.gifts = 0;
    this.checkpointX = null;
    this.enemies = []; this.shots = []; this.boomerangs = []; this.fx = [];
    const s = this.level.start;
    this.players = [new Player('p1', 'curly', s.x * TS, s.y * TS)];
    if (twoPlayers) this.players.push(new Player('p2', 'prosty', s.x * TS + 16, s.y * TS));
    for (const t of this.level.things) {
      if (ENEMY_DEFS[t.type]) this.enemies.push(new Enemy(t.type, t.x, t.y));
      t.taken = false;
    }
    Camera.x = 0; Camera.y = 0;
    this.state = 'play';
    this.paused = false;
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
    if (this.state === 'title') {
      if (this.confirmReset) {
        if (Engine.keyHit('KeyT') || Engine.keyHit('KeyY') || Engine.keyHit('Enter')) this.resetProgress();
        else if (Engine.keyHit('KeyN') || Engine.keyHit('Escape')) this.confirmReset = false;
        return;
      }
      if (Engine.keyHit('KeyR')) { this.confirmReset = true; return; }
      if (Engine.keyHit('Digit1') || Engine.keyHit('Space') || Engine.keyHit('Enter')) this.start(0, false);
      if (Engine.keyHit('Digit2')) this.start(0, true);
      return;
    }
    if (this.state === 'done') {
      if (--this.doneT <= 0 && (Engine.keyHit('Space') || Engine.keyHit('Enter'))) this.state = 'title';
      return;
    }
    if (Engine.keyHit('Escape')) this.paused = !this.paused;
    if (Engine.keyHit('KeyM')) Audio_.toggleMute();
    if (this.paused) return;

    const L = this.level;
    for (const p of this.players) {
      if (p.dead) {
        if (--p.respawnT <= 0) this.respawn(p);
        continue;
      }
      p.update(L, this);
      if (p.fall) {
        p.fall = false;
        p.hp = Math.max(1, p.hp - 1);
        this.respawn(p, true);
      }
      this.checkHazards(p);
      this.checkThings(p);
    }

    for (const e of this.enemies) if (!e.dead) e.update(L, this);
    for (const b of this.boomerangs) b.update(L);
    for (const s of this.shots) s.update(L);
    this.boomerangs = this.boomerangs.filter(b => !b.dead);
    this.shots = this.shots.filter(s => !s.dead);

    this.checkCombat();

    for (const f of this.fx) { f.x += f.vx; f.y += f.vy; f.vy += f.g || 0.05; f.life--; }
    this.fx = this.fx.filter(f => f.life > 0);

    const alive = this.players.filter(p => !p.dead);
    updateCamera(L, alive);
    this.tetherPlayers(alive);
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
        const top = ty * TS + TS - 4;
        if (p.y + p.h > top) p.hurt(this, 0);
      }
    }
  },

  checkThings(p) {
    for (const t of this.level.things) {
      if (t.taken || ENEMY_DEFS[t.type]) continue;
      const box = { x: t.x, y: t.y, w: 12, h: 14 };
      if (!aabb(p, box)) continue;
      if (t.type === 'banana') { t.taken = true; this.bananas++; Audio_.play('banana'); if (this.bananas % 100 === 0) this.spawnFx('conf', p.cx, p.y); }
      else if (t.type === 'heart') { if (p.hp < Game.maxHp) { t.taken = true; p.hp++; Audio_.play('heart'); } }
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
      }
    }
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
      const key = 'l' + this.levelIndex;
      const prev = s[key] || {};
      s.maxHp = this.maxHp;
      s[key] = { done: true, gifts: Math.max(this.gifts, prev.gifts || 0), bananas: Math.max(this.bananas, prev.bananas || 0) };
    });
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
        const falling = p.vy > 0.5 && (p.y + p.h) - e.y < 10;
        if (falling && e.stompable) {
          this.killEnemy(e);
          p.vy = Engine.held(p.id, 'jump') ? -4.6 : -3;
          p.jumpCut = false;
        } else if (p.dashT > 0 && e.stompable) {
          this.killEnemy(e);
        } else {
          p.hurt(this, p.cx < e.x + e.w / 2 ? -1 : 1);
        }
      }
    }
    for (const s of this.shots) {
      for (const p of this.players) {
        if (!p.dead && aabb(p, s)) { if (p.hurt(this, 0)) s.dead = true; }
      }
    }
  },

  draw(ctx) {
    if (this.state === 'title') return this.drawTitle(ctx);
    const L = this.level;
    drawBackground(ctx, L);
    drawTiles(ctx, L);
    for (const t of L.things) {
      if (t.taken || ENEMY_DEFS[t.type]) continue;
      const img = Sprites[t.type];
      if (t.type === 'checkpoint') { this.drawSign(ctx, t); continue; }
      if (!img) continue;
      const bob = t.type === 'banana' || t.type === 'heart' ? Math.round(Math.sin(Date.now() / 200 + t.x) * 1.5) : 0;
      drawSprite(ctx, img, t.x + 2, t.y + 3 + bob);
    }
    for (const e of this.enemies) if (!e.dead) e.draw(ctx);
    for (const b of this.boomerangs) b.draw(ctx);
    for (const s of this.shots) s.draw(ctx);
    for (const p of this.players) { p.drawTail(ctx); p.draw(ctx); }
    for (const f of this.fx) {
      ctx.fillStyle = f.c;
      ctx.fillRect(Math.round(f.x - Camera.x), Math.round(f.y - Camera.y), 2, 2);
    }
    drawHUD(ctx, this.players, this.bananas);
    drawText(ctx, 'Prezenty: ' + this.gifts, 4, 16, 8, '#ffd23f');
    if (Audio_.isMuted()) drawText(ctx, 'MUTE', W - 30, H - 12, 8, '#ff7fb0');
    if (this.paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W, H);
      drawText(ctx, 'PAUZA', W / 2, H / 2 - 6, 16, '#fff', 'center');
      drawText(ctx, 'Esc - wróć   M - dźwięk', W / 2, H / 2 + 14, 8, '#ccc', 'center');
    }
    if (this.state === 'done') {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H);
      drawText(ctx, 'Świeczka odzyskana!', W / 2, 70, 16, '#ffd23f', 'center');
      drawText(ctx, 'Banany: ' + this.bananas + '   Prezenty: ' + this.gifts, W / 2, 100, 8, '#fff', 'center');
      if (this.doneT <= 0) drawText(ctx, 'Spacja - wróć do menu', W / 2, 130, 8, '#ccc', 'center');
    }
  },

  drawSign(ctx, t) {
    const x = Math.round(t.x + 6 - Camera.x), y = Math.round(t.y - Camera.y);
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x, y + 6, 2, 10);
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 4, y, 10, 8);
    ctx.fillStyle = '#e0392b'; ctx.fillRect(x - 3, y + 1, 8, 6);
    drawText(ctx, '1', x + 1, y, 7, '#fff', 'center');
  },

  drawTitle(ctx) {
    ctx.fillStyle = '#2a1a5a'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#5a2a7a'; ctx.fillRect(0, 120, W, 96);
    const t = Date.now() / 300;
    const img = Sprites.curly[(Math.floor(t) % 2 ? 'run1' : 'run2') + 'R'];
    ctx.drawImage(img, 60, 150, 32, 48);
    ctx.drawImage(Sprites.prosty.standL, W - 92, 150, 32, 48);
    drawText(ctx, 'CURLY MONKEY', W / 2, 24, 24, '#ffd23f', 'center');
    drawText(ctx, 'Akcja u Ostrego', W / 2, 54, 16, '#ff7fb0', 'center');
    drawText(ctx, '1 / Spacja - jeden gracz', W / 2, 100, 8, '#fff', 'center');
    drawText(ctx, '2 - dwóch graczy', W / 2, 114, 8, '#fff', 'center');
    const save = Save.read();
    const done = Object.keys(save).filter(k => /^l\d+$/.test(k) && save[k].done).length;
    drawText(ctx, done || save.maxHp > 3 ? 'Postęp: poziomy ' + done + '/11, tort ' + (save.maxHp || 3) + '/5' : 'Nowa gra', W / 2, 130, 8, '#ffd23f', 'center');
    drawText(ctx, 'R - zacznij od nowa', W / 2, 142, 8, '#ff7fb0', 'center');
    drawText(ctx, 'P1: A D W S, Spacja, Shift, T    P2: strzałki, Enter, prawy Shift', W / 2, H - 14, 8, '#ccc', 'center');
    if (this.confirmReset) {
      ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(40, 70, W - 80, 76);
      drawText(ctx, 'Skasować cały postęp?', W / 2, 84, 16, '#fff', 'center');
      drawText(ctx, 'T / Enter - tak, zacznij od nowa', W / 2, 112, 8, '#ff7fb0', 'center');
      drawText(ctx, 'N / Esc - nie, wróć', W / 2, 126, 8, '#ccc', 'center');
    }
  },
};

buildSprites();
Engine.start(() => Game.update(), ctx => Game.draw(ctx));
