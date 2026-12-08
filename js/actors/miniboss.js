// Układ areny w poziomie (kafle, A = kolumna obiektu 'arena'): A strefa wejścia, A+1 brama (kafle B
// po starcie walki), A+2 … A+22 podłoga walki, A+23 stała ściana, świeczka w A+21. Kamera: kolumny A+1 … A+24.
// Wspólna część mini bossów (strażnik świeczki na końcu poziomu): brama, kamera, pasek zdrowia,
// okno podatności z tarczą-kapeluszem, kopuła nad świeczką, serce, 2P. Zachowanie i rysunek
// konkretnego bossa to wpis MINIBOSSES[id] w osobnym pliku miniboss_<id>.js:
//   name, hp, w, h        nazwa na pasku, życia, hitbox
//   init(b)               ustawia b.x, b.y, b.dir (podłoga to b.gy; granice ruchu b.lo, b.hi; środek b.mid)
//   begin(b, game)        start walki (po przebudzeniu): ustawia pierwszy b.state
//   update(b, game)       co klatkę w walce; kończy się wywołaniem b.body(game)
//   draw(b, ctx)          ciało (nakładki rysuje MiniBoss)
//   head(b)               {x, y} czubek głowy w świecie (tam siada kapelusz)
//   harmless              (opcjonalnie) stany, w których dotyk z boku nie boli (ogłuszony); wskok zawsze boli
//   pause(b)              (opcjonalnie) klatki spokoju po trafieniu
//   banana(b, game, boom) (opcjonalnie) własna reguła trafienia: wołane dla każdego banana w walce, zanim zadziała
//                         domyślna (okno podatności); zwróć true, gdy banan jest obsłużony (b.hit(game) zdejmuje życie)
//   hint(b)               (opcjonalnie) {text, color} podpowiedź pod paskiem zdrowia zamiast domyślnej „Tarcza!/TERAZ!”
//   overlay(b, ctx, game) (opcjonalnie) nakładka rysowana na całym ekranie pod paskiem zdrowia (np. ciemność)
// Okno podatności otwiera b.window = klatki; zapowiedź ataku to b.warn(napis, klatki).

const MINIBOSSES = {};

class MiniBoss {
  constructor(t) {
    this.def = MINIBOSSES[t.boss];
    if (!this.def) throw new Error('Brak mini bossa: ' + t.boss);
    this.zx = t.x; this.ax = t.x + TS; this.gy = t.y + TS;
    this.gateCol = this.ax / TS; this.lo = this.ax + TS; this.hi = this.ax + 22 * TS; this.mid = (this.lo + this.hi) / 2;
    this.gateRows = this.gy / TS;
    this.w = this.def.w; this.h = this.def.h;
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.dir = -1;
    this.onGround = false; this.hitWall = false;
    this.hp = this.def.hp; this.hits = 0;
    this.mode = 'sleep'; this.mt = 0; this.state = 'sleep'; this.t = 0;
    this.window = 0; this.inv = 0; this.reflectT = 0; this.hurtT = 0;
    this.warnText = ''; this.warnT = 0;
    this.gateClosed = false; this.gateOpenT = 0; this.endT = 0;
    this.def.init(this);
    this.ostry = new OstryHelper(this.lo + 10, this.gy, this.lo, this.hi, t.boss);
  }

  get cx() { return this.x + this.w / 2; }
  get phase() { return this.hits >= Math.ceil(this.def.hp * 2 / 3) ? 3 : this.hits >= Math.ceil(this.def.hp / 3) ? 2 : 1; }
  get over() { return this.mode === 'dying' || this.mode === 'done'; }
  get active() { return this.mode === 'wake' || this.mode === 'fight' || this.mode === 'dying'; }

  go(state) { this.state = state; this.t = 0; }
  warn(text, frames) { this.warnText = text; this.warnT = frames; }
  helpers(game) { return game.enemies.filter(e => !e.dead && e.helper).length; }

  nearest(game) {
    let best = null, bd = 1e9;
    for (const p of game.players) {
      if (p.dead) continue;
      const d = Math.hypot(p.cx - this.cx, p.cy - (this.y + this.h / 2));
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  body(game) {
    this.vy = Math.min(MAXFALL, this.vy + GRAV);
    this.hitWall = false; this.drop = true;
    moveBody(this, game.level);
  }

  setGate(game, closed) {
    const L = game.level;
    for (let y = 0; y < this.gateRows; y++) L.set(this.gateCol, y, closed ? 'B' : '.');
    this.gateClosed = closed;
  }

  start(game) {
    if (this.mode !== 'sleep') return;
    this.mode = 'wake'; this.mt = 0;
    game.players.forEach((p, i) => {
      if (!p.dead && p.x < this.lo) { p.x = this.lo + 4 + i * 14; p.vx = 0; p.hook = null; }
    });
    for (const e of game.enemies) {
      if (!e.dead && e.x + e.w > this.zx && e.x < this.hi) { e.dead = true; game.spawnFx('pop', e.x + e.w / 2, e.y); }
    }
    this.setGate(game, true);
    game.shakeT = 12;
    Audio_.play('stomp');
    Audio_.play('laugh');
  }

  hit(game) {
    this.hits++; this.hp--; this.window = 0; this.inv = 30; this.warnT = 0;
    Audio_.play('boom');
    game.spawnFx('conf', this.cx, this.y);
    if (this.hits === 2 && this.hp > 0) {
      game.level.things.push({ type: 'heart', x: this.ax + (2 + Math.floor(Engine.rand() * 20)) * TS, y: this.gy - 170, miniDrop: true, taken: false });
    }
    if (this.hp <= 0) {
      this.mode = 'dying'; this.mt = 0; this.vx = 0;
      for (const e of game.enemies) if (e.helper && !e.dead) game.killEnemy(e);
      game.dropCoins(this.cx, this.y + this.h / 2, 5);
      Audio_.play('laugh');
    } else {
      this.state = 'hurt'; this.hurtT = 36; this.vx = 0;
    }
  }

  finish(game) {
    const L = game.level;
    this.mode = 'done'; this.endT = 0;
    this.setGate(game, false);
    this.gateOpenT = 30;
    L.candleLocked = false; L.domeBreak = 40;
    const candle = L.things.find(t => t.type === 'candle');
    if (candle) {
      const gx = candle.x + 6, gy = candle.y + TS - 14;
      for (let i = 0; i < 16; i++) game.fx.push({ x: gx, y: gy, vx: (Engine.rand() - 0.5) * 5, vy: -Engine.rand() * 3 - 0.5, life: 45, c: i % 2 ? '#bfe8ff' : '#ffffff', g: 0.12 });
      game.spawnFx('conf', gx, gy);
    }
    game.shakeT = 14;
    Audio_.play('boom');
    Audio_.play('ding');
  }

  update(game) {
    const L = game.level;
    if (this.reflectT > 0) this.reflectT--;
    if (this.window > 0) this.window--;
    if (this.inv > 0) this.inv--;
    if (this.warnT > 0) this.warnT--;
    if (this.gateOpenT > 0) this.gateOpenT--;
    if (L.domeBreak > 0) L.domeBreak--;
    for (const it of L.things) if (it.miniDrop && !it.taken) it.y = Math.min(this.gy - 14, it.y + 2);
    if (this.mode !== 'sleep') this.ostry.update(game, this);
    if (this.mode === 'done') { this.endT++; return; }
    if (this.mode === 'sleep') {
      // The trigger also needs the player on the arena's rows: the tower has rooms under the arena at the same x.
      if (game.players.some(p => !p.dead && p.x + p.w > this.zx + 2 && p.y + p.h > this.gy - 10 * TS && p.y + p.h < this.gy + 4 * TS)) this.start(game);
      return;
    }
    this.mt++; this.t++;
    if (this.mode === 'wake') {
      this.vx = 0; this.body(game);
      if (this.mt >= 50) { this.mode = 'fight'; this.mt = 0; this.def.begin(this, game); }
    } else if (this.mode === 'dying') {
      this.vx = 0; this.body(game);
      if (this.mt === 6) game.spawnFx('conf', this.cx, this.y);
      if (this.mt === 50) this.finish(game);
    } else if (this.state === 'hurt') {
      this.vx = 0; this.body(game);
      if (--this.hurtT <= 0) { this.go('idle'); this.timer = this.def.pause ? this.def.pause(this) : 60; }
    } else {
      this.def.update(this, game);
    }
    if (this.x < this.lo) { this.x = this.lo; this.vx = Math.max(0, this.vx); }
    if (this.x + this.w > this.hi) { this.x = this.hi - this.w; this.vx = Math.min(0, this.vx); }
  }

  interact(game) {
    if (this.mode === 'sleep' || this.mode === 'done' || this.mode === 'dying') return;
    const box = { x: this.x, y: this.y, w: this.w, h: this.h };
    for (const b of game.boomerangs) {
      if (this.mode === 'fight' && this.def.banana && this.def.banana(this, game, b)) continue;
      if (!aabb(b, box) || b.bossReflected) continue;
      b.back = true;
      if (this.mode === 'fight' && this.inv <= 0 && this.window > 0 && this.state !== 'hurt') { this.hit(game); return; }
      b.bossReflected = true; this.reflectT = 12;
      Audio_.play('shield');
      for (let i = 0; i < 6; i++) game.fx.push({ x: b.x + 4, y: b.y + 4, vx: (i - 2.5) * 0.6, vy: -1.5 + i % 2, life: 16, c: '#ffd23f' });
    }
    if (this.mode !== 'fight' || this.state === 'hurt') return;
    for (const p of game.players) {
      if (p.dead || !aabb(p, box)) continue;
      const above = p.vy > 0 && (p.prevFeet === undefined || p.prevFeet <= this.y + 8) && p.y + p.h <= this.y + 14;
      if (!above && this.def.harmless && this.def.harmless.includes(this.state)) continue;
      p.hurt(game, p.cx < this.cx ? -1 : 1);
      if (above) { p.vy = -4.8; p.hook = null; p.onGround = false; p.jumpCut = false; }
    }
  }

  lockCamera() {
    Camera.x += (this.ax - Camera.x) * 0.12;
    Camera.y += (this.gy - 176 - Camera.y) * 0.1;
  }

  drawHat(ctx) {
    const h = this.def.head(this);
    const x = Math.round(h.x - Camera.x), y = Math.round(h.y - Camera.y);
    const open = this.window > 0;
    ctx.fillStyle = open ? '#3fa34d' : '#7fd6ff';
    ctx.fillRect(x - 5, y - 7, 10, 7);
    ctx.fillStyle = open ? '#1f7a2a' : '#3b6fe0';
    ctx.fillRect(x - 5, y - 3, 10, 2);
    ctx.fillStyle = open ? '#7fff9a' : '#ffffff';
    ctx.fillRect(x - 9, y - 1, 18, 2);
    if (open) {
      for (let i = 0; i < 3; i++) {
        const a = Engine.frame * 0.12 + i * 2.1;
        const sx = Math.round(x + Math.cos(a) * 11), sy = Math.round(y - 11 + Math.sin(a) * 3);
        ctx.fillStyle = '#ffd23f';
        ctx.fillRect(sx - 1, sy, 3, 1); ctx.fillRect(sx, sy - 1, 1, 3);
      }
    } else {
      ctx.strokeStyle = this.reflectT > 0 ? '#fff' : '#7fd6ff';
      ctx.strokeRect(Math.round(this.x - Camera.x) - 3, Math.round(this.y - Camera.y) - 3, this.w + 6, this.h + 6);
    }
  }

  draw(ctx) {
    this.ostry.draw(ctx, this);
    this.def.draw(this, ctx);
    if (this.mode === 'wake' || (this.mode === 'fight' && this.state !== 'hurt')) this.drawHat(ctx);
    if (this.inv > 0 && this.mode === 'fight' && Math.floor(this.inv / 5) % 2) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(Math.round(this.x - Camera.x), Math.round(this.y - Camera.y), this.w, this.h);
    }
    if (this.warnT > 0 && this.mode === 'fight') {
      const h = this.def.head(this);
      drawText(ctx, '! ' + this.warnText, Math.max(54, Math.min(W - 54, h.x - Camera.x)), Math.max(44, h.y - 24 - Camera.y), 8, this.warnT % 10 < 5 ? '#fff' : '#ffd23f', 'center');
    }
    if (this.mode === 'wake') drawText(ctx, 'GRRR!', Math.round(this.cx - Camera.x), Math.max(44, Math.round(this.y - 24 - Camera.y)), 8, this.mt % 10 < 5 ? '#fff' : '#ff7fb0', 'center');
  }

  drawHUD(ctx, game) {
    if (this.def.overlay && this.mode === 'fight') this.def.overlay(this, ctx, game);
    this.ostry.draw(ctx, this, true);
    this.ostry.drawBubble(ctx);
    const showEnd = this.mode === 'dying' || (this.mode === 'done' && this.endT < 150);
    if (!this.active && !showEnd) return;
    drawText(ctx, this.def.name, W / 2, 14, 8, '#ffd23f', 'center');
    const bw = 120, seg = (bw - 2) / this.def.hp;
    ctx.fillStyle = '#000'; ctx.fillRect(W / 2 - bw / 2 - 1, 24, bw + 2, 9);
    ctx.fillStyle = '#fff'; ctx.fillRect(W / 2 - bw / 2, 25, bw, 7);
    ctx.fillStyle = '#3a1a1f'; ctx.fillRect(W / 2 - bw / 2 + 1, 26, bw - 2, 5);
    ctx.fillStyle = '#e0392b';
    for (let i = 0; i < this.hp; i++) ctx.fillRect(Math.round(W / 2 - bw / 2 + 1 + i * seg), 26, Math.floor(seg) - 1, 5);
    if (this.mode === 'fight') {
      const open = this.window > 0, h = this.def.hint && this.def.hint(this);
      if (h) drawText(ctx, h.text, W / 2, 36, 8, h.color || '#7fd6ff', 'center');
      else drawText(ctx, open ? 'TERAZ! BANAN!' : 'Tarcza! Unikaj ataków', W / 2, 36, 8, open ? '#7fff9a' : '#7fd6ff', 'center');
    }
    if (showEnd) drawText(ctx, 'Pokonany!', W / 2, 64, 16, '#7fff9a', 'center');
  }
}

function drawDome(ctx, t, game) {
  const L = game.level, f = Engine.frame;
  const cx = Math.round(t.x + 6 - Camera.x), base = Math.round(t.y + TS - Camera.y);
  if (L.candleLocked) {
    ctx.fillStyle = '#8a8fa8'; ctx.fillRect(cx - 14, base - 3, 28, 3);
    ctx.fillStyle = '#c4c8dc'; ctx.fillRect(cx - 14, base - 3, 28, 1);
    ctx.beginPath(); ctx.moveTo(cx - 12, base - 3); ctx.quadraticCurveTo(cx - 12, base - 34, cx, base - 34); ctx.quadraticCurveTo(cx + 12, base - 34, cx + 12, base - 3); ctx.closePath();
    ctx.fillStyle = 'rgba(160,215,255,0.32)'; ctx.fill();
    ctx.strokeStyle = 'rgba(235,248,255,0.9)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.moveTo(cx - 8, base - 12); ctx.quadraticCurveTo(cx - 9, base - 24, cx - 3, base - 29); ctx.stroke();
    const g = (f % 120) / 120;
    if (g < 0.35) {
      const gx = Math.round(cx - 9 + g * 40), gy = Math.round(base - 28 + g * 30);
      ctx.fillStyle = '#fff'; ctx.fillRect(gx - 2, gy, 5, 1); ctx.fillRect(gx, gy - 2, 1, 5);
    }
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(cx - 4, base - 12, 8, 6);
    ctx.fillStyle = '#b8860b'; ctx.fillRect(cx - 4, base - 8, 8, 2); ctx.fillRect(cx - 1, base - 10, 2, 3);
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, base - 14, 3, Math.PI, 0); ctx.stroke();
    ctx.lineWidth = 1;
  } else if (L.domeBreak > 0) {
    const k = 40 - L.domeBreak;
    ctx.globalAlpha = L.domeBreak / 40;
    ctx.fillStyle = 'rgba(190,230,255,0.85)';
    for (let i = 0; i < 8; i++) {
      const a = i * 0.8 - 0.4, r = 4 + k * 0.7;
      ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(base - 14 - Math.sin(a) * r + k * k * 0.015), 4, 3);
    }
    ctx.globalAlpha = 1;
  }
}
