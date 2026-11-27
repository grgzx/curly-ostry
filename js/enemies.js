const flipCache = new Map();
function flipped(img) {
  if (!flipCache.has(img)) flipCache.set(img, flipSprite(img));
  return flipCache.get(img);
}

class Shot {
  constructor(x, y, vx, vy) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.w = 6; this.h = 6; this.dead = false; this.life = 300;
  }
  update(level) {
    this.vy = Math.min(3, this.vy + 0.08);
    this.x += this.vx; this.y += this.vy;
    if (--this.life <= 0 || level.solid(Math.floor((this.x + 3) / TS), Math.floor((this.y + 3) / TS))) this.dead = true;
  }
  draw(ctx) {
    const x = Math.round(this.x - Camera.x), y = Math.round(this.y - Camera.y);
    ctx.fillStyle = '#1f3f9c'; ctx.fillRect(x + 1, y, 4, 6); ctx.fillRect(x, y + 1, 6, 4);
    ctx.fillStyle = '#7fd6ff'; ctx.fillRect(x + 1, y + 1, 2, 2);
  }
}

const ENEMY_DEFS = {
  dachshund: { sprite: 'dachshund', w: 28, h: 14, ox: -2, oy: -2, stomp: true, speed: 0.45 },
  jrt:       { sprite: 'jrt', w: 14, h: 11, ox: -1, oy: -5, stomp: true, speed: 1.2 },
  frog:      { sprite: 'frog', w: 12, h: 12, ox: -2, oy: -4, stomp: true, speed: 0 },
  hedgehog:  { sprite: 'hedgehog', w: 14, h: 11, ox: -1, oy: -5, stomp: false, speed: 0.3 },
  parrot:    { sprite: 'parrot', w: 12, h: 10, ox: -2, oy: -3, stomp: false, speed: 0.7, fly: true },
};

class Enemy {
  constructor(type, tx, ty) {
    const d = ENEMY_DEFS[type];
    this.type = type; this.def = d;
    this.w = d.w; this.h = d.h;
    this.x = tx; this.y = ty + TS - d.h;
    this.baseY = this.y;
    this.vx = 0; this.vy = 0; this.dir = -1;
    this.t = Math.floor(Math.random() * 100);
    this.dead = false; this.onGround = false;
    this.stompable = d.stomp;
  }

  nearest(game) {
    let best = null, bd = 1e9;
    for (const p of game.players) {
      if (p.dead) continue;
      const d = Math.abs(p.cx - (this.x + this.w / 2));
      if (d < bd) { bd = d; best = p; }
    }
    return best ? { p: best, d: bd } : null;
  }

  edgeAhead(level) {
    const fx = this.dir > 0 ? this.x + this.w + 2 : this.x - 2;
    const fy = this.y + this.h + 2;
    const tx = Math.floor(fx / TS), ty = Math.floor(fy / TS);
    return !(level.solid(tx, ty) || level.oneWay(tx, ty));
  }

  update(level, game) {
    this.t++;
    const d = this.def;
    const near = this.nearest(game);
    if (d.fly) return this.updateParrot(level, game, near);

    this.vy = Math.min(MAXFALL, this.vy + GRAV);
    if (this.type === 'dachshund' || this.type === 'hedgehog') {
      this.vx = this.dir * d.speed;
    } else if (this.type === 'jrt') {
      if (near && near.d < 140) this.dir = near.p.cx > this.x ? 1 : -1;
      if (this.onGround) {
        this.vx = this.dir * d.speed;
        if (this.t % 70 === 0) this.vy = -3.6;
      }
    } else if (this.type === 'frog') {
      if (this.onGround) {
        this.vx = 0;
        if (this.t % 80 === 0) {
          if (near) this.dir = near.p.cx > this.x ? 1 : -1;
          this.vy = -4.2; this.vx = this.dir * 1.1;
        }
      }
    }
    this.hitWall = false;
    moveBody(this, level);
    if (this.type !== 'frog' && this.type !== 'jrt' || this.onGround) {
      if (this.hitWall || (this.onGround && this.type !== 'frog' && this.edgeAhead(level))) this.dir *= -1;
    }
    if (this.y > level.h * TS + 40) this.dead = true;
  }

  updateParrot(level, game, near) {
    this.x += this.dir * this.def.speed;
    this.y = this.baseY + Math.sin(this.t * 0.05) * 18;
    if (this.t % 240 === 0) this.dir *= -1;
    if (near && near.d < 70 && this.t % 100 === 0) {
      game.shots.push(new Shot(this.x + this.w / 2 - 3, this.y + this.h, 0, 0.5));
    }
  }

  draw(ctx) {
    let img = Sprites[this.def.sprite];
    if (this.dir < 0) img = flipped(img);
    const bob = this.type === 'parrot' ? 0 : 0;
    ctx.drawImage(img, Math.round(this.x + this.def.ox - Camera.x), Math.round(this.y + this.def.oy - Camera.y) + bob);
  }
}
