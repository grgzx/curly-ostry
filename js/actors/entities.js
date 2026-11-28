const GRAV = 0.25, MAXFALL = 5, RUN = 1.5, JUMP_V = -4.7;
const GRAPPLE_RANGE = 96;

class Player {
  constructor(id, kind, x, y) {
    this.id = id; this.kind = kind;
    this.x = x; this.y = y; this.w = 10; this.h = 20;
    this.vx = 0; this.vy = 0; this.facing = 1;
    this.hp = Game.maxHp; this.invuln = 0; this.dead = false; this.respawnT = 0;
    this.onGround = false; this.coyote = 0; this.jumpBuf = 0; this.jumpCut = false;
    this.ducking = false; this.anim = 0;
    this.balloon = false;
    this.boom = null;
    this.hook = null; this.theta = 0; this.omega = 0; this.len = 0;
    this.dashT = 0; this.canDash = true;
    this.tauntT = 0;
  }

  get sprites() { return this.kind === 'curly' ? Sprites.curly : Sprites.prosty; }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }

  setDuck(level, want) {
    if (want && !this.ducking && this.onGround) {
      this.ducking = true; this.y += 8; this.h = 12;
    } else if (!want && this.ducking) {
      const old = { y: this.y, h: this.h };
      const ny = this.y - 8;
      const blocked = level.solid(Math.floor(this.x / TS), Math.floor(ny / TS)) ||
        level.solid(Math.floor((this.x + this.w - 1) / TS), Math.floor(ny / TS));
      if (!blocked) { this.ducking = false; this.y = ny; this.h = 20; } else { this.y = old.y; }
    }
  }

  findHook(level, vinesOnly) {
    let best = null, bd = GRAPPLE_RANGE;
    for (const t of level.things) {
      if (t.type !== 'vine' && (t.type !== 'hook' || vinesOnly)) continue;
      const hx = t.x + 4, hy = t.y + 4;
      const d = Math.hypot(hx - this.cx, hy - this.cy);
      if (hy > this.cy + 4) continue;
      if (d < bd) { bd = d; best = { x: hx, y: hy, d, ref: t }; }
    }
    return best;
  }

  attach(h) {
    this.hook = h;
    this.len = Math.max(24, h.d);
    this.theta = Math.atan2(this.cx - h.x, this.cy - h.y);
    this.omega = (this.vx * Math.cos(this.theta) - this.vy * Math.sin(this.theta)) / this.len;
    if (Math.abs(this.omega) < 0.01) this.omega = 0.02 * this.facing;
    Audio_.play('grapple');
  }

  release(boost) {
    const L = this.len;
    this.vx = L * this.omega * Math.cos(this.theta) * (boost || 1.15);
    this.vy = L * this.omega * -Math.sin(this.theta) * (boost || 1.15);
    this.vy = Math.max(-6, Math.min(this.vy, 3));
    this.vx = Math.max(-5, Math.min(5, this.vx));
    this.hook = null;
    this.jumpCut = true;
  }

  update(level, game) {
    if (this.dead) return;
    const id = this.id;
    if (this.invuln > 0) this.invuln--;
    if (this.tauntT > 0) this.tauntT--;
    if (Engine.hit(id, 'taunt')) this.tauntT = 50;

    if (this.hook) { this.updateSwing(level); return; }

    const L = Engine.held(id, 'left'), R = Engine.held(id, 'right');
    const dir = (R ? 1 : 0) - (L ? 1 : 0);
    const down = Engine.held(id, 'down');
    this.setDuck(level, down && this.onGround);

    const maxSp = this.ducking ? 0.6 : RUN;
    if (this.dashT > 0) {
      this.dashT--;
      this.vy = 0;
    } else {
      if (dir) {
        this.vx += dir * (this.onGround ? 0.25 : 0.18);
        this.facing = dir;
      } else {
        this.vx *= this.onGround ? 0.78 : 0.95;
        if (Math.abs(this.vx) < 0.05) this.vx = 0;
      }
      if (Math.abs(this.vx) > maxSp) this.vx -= Math.sign(this.vx) * Math.min(0.2, Math.abs(this.vx) - maxSp);
      this.vy = Math.min(MAXFALL, this.vy + GRAV);
    }

    if (this.onGround) { this.coyote = 6; this.canDash = true; } else if (this.coyote > 0) this.coyote--;
    if (Engine.hit(id, 'jump')) this.jumpBuf = 6; else if (this.jumpBuf > 0) this.jumpBuf--;

    if (this.jumpBuf > 0) {
      if (this.coyote > 0 && !this.ducking) {
        this.vy = JUMP_V; this.coyote = 0; this.jumpBuf = 0; this.jumpCut = false;
        Audio_.play('jump');
      } else if (this.balloon && !this.onGround) {
        this.vy = -4.2; this.balloon = false; this.jumpBuf = 0; this.jumpCut = false;
        game.spawnFx('pop', this.cx, this.y - 6);
        Audio_.play('jump');
      }
    }
    if (!Engine.held(id, 'jump') && this.vy < -2 && !this.jumpCut) { this.vy *= 0.5; this.jumpCut = true; }

    if (Engine.hit(id, 'action') && !this.boom && !this.ducking) {
      this.boom = new Boomerang(this);
      game.boomerangs.push(this.boom);
      Audio_.play('throw');
    }
    if (Engine.held(id, 'special') && !this.onGround) {
      const h = this.findHook(level, this.kind !== 'curly');
      if (h) this.attach(h);
    }
    if (this.kind !== 'curly' && !this.hook && Engine.hit(id, 'special') && this.canDash && this.dashT <= 0) {
      this.dashT = 10; this.vx = 4.2 * this.facing; this.canDash = false;
      Audio_.play('dash');
    }

    this.drop = down && Engine.hit(id, 'jump');
    moveBody(this, level);
    this.drop = false;
    if (this.onGround && !this.ducking) {
      const ty = Math.floor((this.y + this.h) / TS);
      if (level.solid(Math.floor(this.x / TS), ty) && level.solid(Math.floor((this.x + this.w - 1) / TS), ty)) {
        this.safeX = this.x; this.safeY = this.y;
      }
    }
    if (this.y > level.h * TS + 40) this.fall = true;
    this.anim += Math.abs(this.vx) * 0.12;
  }

  updateSwing(level) {
    const id = this.id;
    const dir = (Engine.held(id, 'right') ? 1 : 0) - (Engine.held(id, 'left') ? 1 : 0);
    this.omega += -(0.32 / this.len) * Math.sin(this.theta) + dir * 0.0014;
    this.omega *= 0.9985;
    this.theta += this.omega;
    this.theta = Math.max(-2.4, Math.min(2.4, this.theta));
    this.vx = this.len * this.omega * Math.cos(this.theta);
    this.vy = -this.len * this.omega * Math.sin(this.theta);
    const nx = this.hook.x + this.len * Math.sin(this.theta);
    const ny = this.hook.y + this.len * Math.cos(this.theta);
    const px = this.x, py = this.y;
    this.x = nx - this.w / 2; this.y = ny - this.h / 2;
    if (Math.abs(this.omega) > 0.001) this.facing = this.omega > 0 ? 1 : -1;
    const hitSolid = this.bodyInSolid(level);
    if (hitSolid) { this.x = px; this.y = py; }
    if (Engine.hit(id, 'jump')) { this.release(1.2); this.vy = Math.min(this.vy, -2.5); this.jumpCut = true; Audio_.play('jump'); }
    else if (!Engine.held(id, 'special') || hitSolid) this.release(1.15);
    this.anim = 0;
  }

  bodyInSolid(level) {
    const x0 = Math.floor(this.x / TS), x1 = Math.floor((this.x + this.w - 0.01) / TS);
    const y0 = Math.floor(this.y / TS), y1 = Math.floor((this.y + this.h - 0.01) / TS);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (level.solid(tx, ty)) return true;
    return false;
  }

  hurt(game, fromDir) {
    if (this.invuln > 0 || this.dead) return false;
    this.hp--;
    this.invuln = 90;
    this.hook = null;
    this.vy = -3; this.vx = (fromDir || -this.facing) * 1.8;
    Audio_.play('hurt');
    if (this.hp <= 0) { this.dead = true; this.respawnT = 120; }
    return true;
  }

  draw(ctx) {
    if (this.dead) return;
    if (this.invuln > 0 && Math.floor(this.invuln / 4) % 2) return;
    const side = this.facing > 0 ? 'R' : 'L';
    let f = 'stand';
    if (this.hook || !this.onGround) f = 'jump';
    else if (Math.abs(this.vx) > 0.3) f = ['run1', 'run2', 'run3', 'run2'][Math.floor(this.anim) % 4];
    const img = this.sprites[f + side];
    const px = Math.round(this.x - 5 - Camera.x), py = Math.round(this.y - 3 - Camera.y);
    if (this.ducking) ctx.drawImage(img, 0, 0, 20, 24, px, Math.round(this.y + this.h - 16 - Camera.y), 20, 16);
    else if (this.tauntT > 0) ctx.drawImage(img, px, py + Math.floor(Math.sin(this.tauntT * 0.6) * 2));
    else ctx.drawImage(img, px, py);
    if (this.balloon) ctx.drawImage(Sprites.balloon, px + 6, py - 6);
  }

  drawTail(ctx) {
    if (!this.hook || this.dead || this.hook.ref.type === 'vine') return;
    ctx.strokeStyle = '#9c1f26'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(Math.round(this.hook.x - Camera.x), Math.round(this.hook.y - Camera.y));
    ctx.lineTo(Math.round(this.cx - Camera.x), Math.round(this.y + 4 - Camera.y));
    ctx.stroke();
  }
}

class Boomerang {
  constructor(owner) {
    this.owner = owner;
    this.x = owner.cx - 4; this.y = owner.y + 4;
    this.dir = owner.facing; this.back = false; this.dist = 0; this.dead = false; this.t = 0;
    this.w = 8; this.h = 8;
  }
  update(level) {
    const sp = 3.6;
    this.t++;
    if (!this.back) {
      this.x += this.dir * sp; this.dist += sp;
      const tx = Math.floor((this.x + (this.dir > 0 ? 8 : 0)) / TS), ty = Math.floor((this.y + 4) / TS);
      if (this.dist > 90 || level.solid(tx, ty)) this.back = true;
    } else {
      const o = this.owner;
      const dx = o.cx - 4 - this.x, dy = o.cy - 4 - this.y;
      const d = Math.hypot(dx, dy) || 1;
      this.x += dx / d * sp * 1.1; this.y += dy / d * sp * 1.1;
      if (d < 8 || o.dead) { this.dead = true; o.boom = null; Audio_.play('catch'); }
    }
  }
  draw(ctx) {
    const f = Sprites.boomerang[Math.floor(this.t / 3) % 3];
    ctx.drawImage(f, Math.round(this.x - Camera.x), Math.round(this.y - Camera.y));
  }
}
