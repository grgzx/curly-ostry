class BossGift {
  constructor(x, y, vx, vy, falling = false) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.w = 10; this.h = 10; this.dead = false; this.life = 90; this.bounces = 0; this.t = 0;
    this.falling = falling;
  }
  update(level) {
    this.t++;
    this.vy = Math.min(4, this.vy + 0.14);
    this.x += this.vx;
    if (level.solid(Math.floor((this.x + (this.vx > 0 ? 10 : 0)) / TS), Math.floor((this.y + 5) / TS))) { this.x -= this.vx; this.vx *= -1; }
    this.y += this.vy;
    if (level.solid(Math.floor((this.x + 5) / TS), Math.floor((this.y + 10) / TS)) && this.vy > 0) {
      this.y = Math.floor((this.y + 10) / TS) * TS - 10;
      if (this.falling) this.dead = true;
      else { this.vy = -3.1; this.bounces++; }
    }
    if (--this.life <= 0 || this.bounces > 0) this.dead = true;
  }
  draw(ctx) {
    const x = Math.round(this.x - Camera.x - 1), y = Math.round(this.y - Camera.y - 1);
    ctx.drawImage(Sprites.gift, 0, 0, 8, 8, x, y, 12, 12);
  }
}

class Boss {
  constructor() {
    this.w = 20; this.h = 44;
    this.x = 300; this.y = 176 - 44; this.vx = 0; this.vy = 0;
    this.dir = -1; this.onGround = false; this.drop = true;
    this.laughs = 0; this.state = 'walk'; this.t = 0; this.timer = 25;
    this.inv = 0; this.stun = 0; this.hop = 0;
    this.gifts = []; this.doneT = 0; this.ended = false; this.mega = null;
    this.waves = []; this.rain = []; this.safeColumns = []; this.lastAttack = null;
    this.window = 0; this.attacks = 0; this.firstWindow = true; this.reflectT = 0;
  }

  get phase() { return this.laughs >= 4 ? 3 : this.laughs >= 2 ? 2 : 1; }
  get over() { return this.state === 'done'; }

  nearest(game) {
    let best = null, bd = 1e9;
    for (const p of game.players) {
      if (p.dead) continue;
      const d = Math.hypot(p.cx - (this.x + this.w / 2), p.cy - (this.y + this.h / 2));
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  laugh(game) {
    this.laughs++; this.inv = 20; this.window = 0; this.attacks = 0; this.mega = null;
    Audio_.play('laugh');
    game.spawnFx('conf', this.x + 10, this.y);
    if (this.laughs === 2 || this.laughs === 4) {
      game.level.things.push({ type: 'heart', x: (2 + Math.floor(Engine.rand() * 20)) * TS, y: 16, bossDrop: true, taken: false });
    }
    if (this.laughs >= 5) { this.state = 'done'; this.doneT = 170; this.vx = 0; this.gifts = []; this.waves = []; this.rain = []; }
    else { this.state = 'laugh'; this.stun = 24; this.vx = 0; }
  }

  chooseAttack() {
    const choices = [['throw', 4], ['mega', 3]];
    if (this.phase >= 2) choices.push(['rain', 4]);
    if (this.phase === 3) choices.push(['summon', 2]);
    const available = choices.filter(([name]) => name !== this.lastAttack);
    let r = Engine.rand() * available.reduce((n, c) => n + c[1], 0);
    const chosen = available.find(c => (r -= c[1]) < 0) || available[0];
    this.beginAttack(chosen[0]);
  }

  beginAttack(name) {
    this.state = name; this.lastAttack = name; this.t = 0; this.vx = 0; this.window = 0;
    Audio_.play('checkpoint');
  }

  rest(source) {
    this.window = 0;
    this.attacks++;
    if ((source === 'mega' || source === 'throw') && (this.firstWindow || this.attacks >= [0, 5, 6, 7][this.phase])) {
      this.window = this.phase === 1 ? 70 : this.phase === 2 ? (source === 'throw' ? 40 : 50) : (source === 'throw' ? 30 : 36);
      this.firstWindow = false;
      this.state = 'recover'; this.vx = 0;
      Audio_.play('banana');
    } else {
      this.state = 'walk'; this.timer = [0, 60, 45, 30][this.phase]; this.hop = 0;
    }
  }

  planRain(game) {
    this.safeColumns = game.players.filter(p => !p.dead).map(p => Math.max(1, Math.min(22, Math.floor(p.cx / TS))));
    const columns = [];
    for (let c = 1; c <= 22; c++) if (!this.safeColumns.some(s => Math.abs(s - c) <= 1)) columns.push(c);
    const count = 5 + Math.floor(Engine.rand() * 4);
    this.rain = [];
    for (let i = 0; i < count; i++) {
      const c = columns.splice(Math.floor(Engine.rand() * columns.length), 1)[0];
      this.rain.push({ column: c, wait: 40 });
    }
  }

  summon(game) {
    const count = Math.min(2 - game.enemies.filter(e => !e.dead && e.type === 'rolldog').length, 1 + Math.floor(Engine.rand() * 2));
    for (let i = 0; i < count; i++) {
      const x = i === 0 ? 0 : W - 28;
      const e = new Enemy('rolldog', x, 160); e.dir = i === 0 ? 1 : -1;
      game.enemies.push(e);
    }
  }

  update(game) {
    const L = game.level;
    this.t++;
    if (this.reflectT > 0) this.reflectT--;
    if (this.window > 0) this.window--;
    for (const item of L.things) if (item.bossDrop && !item.taken) item.y = Math.min(160, item.y + 2);
    if (this.inv > 0) this.inv--;
    for (const g of this.gifts) g.update(L);
    this.gifts = this.gifts.filter(g => !g.dead);
    for (const r of this.rain) if (--r.wait === 0) this.gifts.push(new BossGift(r.column * TS + 3, -12, 0, 2, true));
    this.rain = this.rain.filter(r => r.wait > 0);
    for (const wave of this.waves) { wave.x += wave.vx; wave.life--; }
    this.waves = this.waves.filter(wave => wave.life > 0 && wave.x > 0 && wave.x < W);

    if (this.state === 'done') {
      this.vx = 0;
      this.vy = Math.min(MAXFALL, this.vy + GRAV);
      moveBody(this, L);
      if (--this.doneT <= 0 && !this.ended) { this.ended = true; game.beatBoss(); }
      return;
    }

    const p = this.nearest(game);
    this.vy = Math.min(MAXFALL, this.vy + GRAV);

    if (this.state === 'laugh') {
      this.vx = 0;
      if (--this.stun <= 0) this.chooseAttack();
    } else if (this.state === 'recover') {
      this.vx = 0;
      if (this.window <= 0) { this.state = 'walk'; this.timer = [0, 60, 45, 30][this.phase]; }
    } else if (this.state === 'walk') {
      if (p && this.onGround) this.dir = p.cx > this.x + this.w / 2 ? 1 : -1;
      if (this.onGround) {
        this.vx = 0;
      }
      if (--this.timer <= 0 && this.onGround) this.chooseAttack();
    } else if (this.state === 'throw') {
      if (this.onGround) this.vx = 0;
      if (p) this.dir = p.cx > this.x + this.w / 2 ? 1 : -1;
      if (this.t === 1) this.aim = p ? { cx: p.cx, cy: p.cy, vx: p.vx } : null;
      if (this.t === 32) this.throwGifts(game, this.aim);
      if (this.t > 104) this.rest('throw');
    } else if (this.state === 'rain') {
      this.vx = 0;
      if (this.t === 1) this.planRain(game);
      if (this.t > 110) this.rest('rain');
    } else if (this.state === 'summon') {
      this.vx = 0;
      if (this.t === 40) this.summon(game);
      if (this.t > 70) this.rest('summon');
    } else if (this.state === 'mega') {
      if (this.t < 32) { this.vx = 0; if (p) this.dir = p.cx > this.x + this.w / 2 ? 1 : -1; }
      else if (this.t === 32) {
        if (this.phase === 3) this.planRain(game);
        this.vy = this.phase === 3 ? -6.5 : -7.4;
        const air = 2 * -this.vy / GRAV;
        const goal = p ? Math.max(70, Math.min(W - 70, p.cx)) : (this.dir > 0 ? W - 70 : 70);
        this.vx = Math.max(-4.2, Math.min(4.2, (goal - (this.x + this.w / 2)) / air));
        Audio_.play('dash');
      } else if (this.t > 36 && this.onGround) {
        this.vx = 0; this.rest('mega');
        if (this.phase >= 2) for (const dir of [-1, 1]) this.waves.push({ x: this.x + 4, y: 170, w: 14, h: 6, vx: dir * (this.phase === 3 ? 2.8 : 2.2), life: 180 });
        Audio_.play('stomp');
        game.spawnFx('pop', this.x + 10, this.y + this.h);
        game.shakeT = 14;
      }
    }

    moveBody(this, L);
    if (this.x > W - this.w - 16) { this.x = W - this.w - 16; this.vx = Math.min(this.vx, 0); }
    if (this.x < 16) { this.x = 16; this.vx = Math.max(this.vx, 0); }
  }

  throwGifts(game, p) {
    const cx = this.x + this.w / 2, y = this.y + 14;
    const fast = this.phase >= 2;
    if (this.phase === 3) {
      const dx = p ? p.cx + p.vx * 12 - cx : this.dir * 60, dy = p ? p.cy - y : 0;
      const angle = Math.atan2(dy, dx);
      for (const spread of [-0.3, 0, 0.3]) this.gifts.push(new BossGift(cx - 5, y, Math.cos(angle + spread) * 2.8, Math.sin(angle + spread) * 2.8 - 0.8));
      Audio_.play('throw'); return;
    }
    this.gifts.push(new BossGift(cx - 5, y, this.dir * (fast ? 2.1 : 1.6), -2.6));
    if (fast) {
      this.gifts.push(new BossGift(cx - 5, y, this.dir * 2.5, -1.8));
    }
    Audio_.play('throw');
  }

  interact(game) {
    if (this.state === 'done') return;
    const box = { x: this.x, y: this.y, w: this.w, h: this.h };
    for (const b of game.boomerangs) {
      if (aabb(b, box) && !b.bossReflected) {
        b.back = true;
        if (this.inv <= 0 && this.window > 0 && this.state !== 'laugh') { this.laugh(game); return; }
        b.bossReflected = true; this.reflectT = 12;
        Audio_.play('shield');
        for (let i = 0; i < 6; i++) game.fx.push({ x: b.x + 4, y: b.y + 4, vx: (i - 2.5) * 0.6, vy: -1.5 + i % 2, life: 16, c: '#ffd23f' });
      }
    }
    for (const p of game.players) {
      if (p.dead) continue;
      if (aabb(p, box)) {
        const above = p.vy > 0 && (p.prevFeet === undefined || p.prevFeet <= this.y + 14) && p.y + p.h <= this.y + 22;
        if (above && this.phase >= 2) {
          p.hurt(game, p.cx < this.x + this.w / 2 ? -1 : 1);
          p.vy = -4.8; p.hook = null; p.onGround = false; p.jumpCut = false;
        } else if (above && this.inv <= 0 && this.window > 0 && this.state !== 'laugh') {
          p.vy = -4.8; p.hook = null; p.onGround = false; p.jumpCut = false;
          this.laugh(game);
          return;
        }
        if (this.state !== 'laugh') p.hurt(game, p.cx < this.x + this.w / 2 ? -1 : 1);
      }
    }
    for (const g of this.gifts) {
      for (const b of game.boomerangs) if (aabb(b, g)) g.dead = true;
      if (g.dead) continue;
      for (const p of game.players) if (!p.dead && aabb(p, g)) { if (p.hurt(game, g.vx > 0 ? 1 : -1)) g.dead = true; }
    }
    for (const wave of this.waves) for (const p of game.players) if (!p.dead && aabb(p, wave)) p.hurt(game, Math.sign(wave.vx));
  }

  draw(ctx) {
    const img = Intro.ostrySprite();
    const laughing = this.state === 'laugh' || this.state === 'done';
    const shake = laughing ? (Math.floor(this.t / 3) % 2 ? 1 : -1) : 0;
    let px = Math.round(this.x - 6 - Camera.x) + shake, py = Math.round(this.y + this.h - 48 - Camera.y);
    const sq = this.state === 'done' ? 0.75 : (this.state === 'mega' && this.t < 26 ? 0.85 : 1);
    ctx.save();
    if (this.dir > 0) { ctx.translate(px + 32, 0); ctx.scale(-1, 1); px = 0; }
    if (sq < 1) ctx.drawImage(img, px, py + Math.round(48 * (1 - sq)), 32, Math.round(48 * sq));
    else ctx.drawImage(img, px, py, 32, 48);
    ctx.restore();
    if (!laughing) {
      const hx = Math.round(this.x - Camera.x), hy = Math.round(this.y - Camera.y);
      ctx.fillStyle = this.window > 0 ? '#7fff9a' : '#7fd6ff';
      ctx.fillRect(hx - 3, hy - 1, 26, 4);
      if (this.window > 0) {
        drawText(ctx, '* ! *', hx + 10, Math.max(48, hy - 16), 10, this.window % 10 < 5 ? '#fff' : '#ffd23f', 'center');
      } else {
        ctx.strokeStyle = this.reflectT > 0 ? '#fff' : '#7fd6ff';
        ctx.strokeRect(hx - 4, hy - 4, this.w + 8, this.h + 8);
      }
    }
    if (this.phase >= 2) {
      const hx = Math.round(this.x - Camera.x), hy = Math.round(this.y - Camera.y);
      ctx.fillStyle = this.window > 0 ? '#7fff9a' : '#ffd23f';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(hx + i * 7 - 2, hy + 3);
        ctx.lineTo(hx + i * 7 + 2, hy - 7); ctx.lineTo(hx + i * 7 + 6, hy + 3); ctx.fill();
      }
      ctx.fillStyle = '#ff7fb0'; ctx.fillRect(hx - 2, hy + 2, 24, 3);
    }
    if (this.inv > 0 && this.state !== 'done' && Math.floor(this.inv / 5) % 2) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(Math.round(this.x - Camera.x), Math.round(this.y - Camera.y), this.w, this.h);
    }
    if (laughing) {
      drawText(ctx, Math.floor(this.t / 6) % 2 ? 'HA HA HA!' : 'HE HE HE!', Math.round(this.x + 10 - Camera.x), Math.round(this.y - 14 - Camera.y), 8, '#ffd23f', 'center');
      if (this.state === 'done') {
        ctx.fillStyle = '#7fd6ff';
        const ty = Math.round(this.y + 12 - Camera.y);
        ctx.fillRect(Math.round(this.x + 3 - Camera.x), ty + (this.t % 10), 2, 3);
        ctx.fillRect(Math.round(this.x + 15 - Camera.x), ty + ((this.t + 5) % 10), 2, 3);
      }
    }
    if (['throw', 'mega', 'rain', 'summon'].includes(this.state) && this.t < (this.state === 'summon' ? 40 : 32)) {
      const warning = { throw: 'PREZENTY!', mega: this.phase >= 2 ? 'SKOK + FALA!' : 'SKOK!', rain: 'DESZCZ!', summon: 'JAMNIKI!' };
      drawText(ctx, '! ' + warning[this.state], Math.max(54, Math.min(W - 54, this.x + 10 - Camera.x)), Math.max(48, this.y - 18 - Camera.y), 8, this.t % 10 < 5 ? '#fff' : '#ffd23f', 'center');
      if (this.t % 10 < 5) {
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.fillRect(Math.round(this.x - Camera.x), Math.round(this.y - Camera.y), this.w, this.h);
      }
    }
    for (const g of this.gifts) g.draw(ctx);
    for (const r of this.rain) {
      ctx.fillStyle = Math.floor(r.wait / 5) % 2 ? '#ff7fb0' : '#ffd23f';
      ctx.fillRect(r.column * TS - Camera.x, 173 - Camera.y, TS, 3);
      drawText(ctx, '!', r.column * TS + 8 - Camera.x, 150 - Camera.y, 10, '#ffd23f', 'center');
    }
    for (const wave of this.waves) {
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(Math.round(wave.x - Camera.x), wave.y - Camera.y, wave.w, wave.h);
      ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(wave.x + 3 - Camera.x), wave.y - 2 - Camera.y, 8, 3);
    }
  }

  drawHUD(ctx) {
    drawText(ctx, 'Rozśmiesz Ostrego bananem!', W / 2, 16, 8, '#ffd23f', 'center');
    drawText(ctx, this.window > 0 ? 'TERAZ! BANAN!' : 'Tarcza! Unikaj ataków', W / 2, 47, 8, this.window > 0 ? '#7fff9a' : '#7fd6ff', 'center');
    for (let i = 0; i < 5; i++) {
      const x = W / 2 - 42 + i * 18;
      ctx.fillStyle = i < this.laughs ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(x + 6, 36, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1a0f1f';
      if (i < this.laughs) { ctx.fillRect(x + 3, 34, 2, 2); ctx.fillRect(x + 8, 34, 2, 2); ctx.fillRect(x + 4, 38, 5, 2); }
    }
  }
}
