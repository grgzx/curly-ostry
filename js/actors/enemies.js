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

// ai wybiera zachowanie z ENEMY_AI; wariant wroga to osobny wpis z własnymi parametrami.
const ENEMY_DEFS = {
  dachshund: { sprite: 'dachshund', sprite2: 'dachshund2', w: 28, h: 14, ox: -2, oy: 3, stomp: true, speed: 0.45, ai: 'walker' },
  jrt:       { sprite: 'jrt', w: 14, h: 11, ox: -1, oy: 0, stomp: true, speed: 1.2, ai: 'chaser' },
  frog:      { sprite: 'frog', w: 12, h: 12, ox: -2, oy: -1, stomp: true, speed: 0, ai: 'hopper' },
  hedgehog:  { sprite: 'hedgehog', w: 14, h: 11, ox: -1, oy: 0, stomp: false, speed: 0.3, ai: 'walker' },
  parrot:    { sprite: 'parrot', w: 12, h: 10, ox: -2, oy: -3, stomp: false, speed: 0.7, fly: true, ai: 'flyer' },
};

function walkBody(e, level, canTurn) {
  e.hitWall = false;
  moveBody(e, level);
  if (canTurn(e, level)) e.dir *= -1;
  if (e.y > level.h * TS + 40) e.dead = true;
}

const ENEMY_AI = {
  walker(e, level, game, near) {
    e.vy = Math.min(MAXFALL, e.vy + GRAV);
    e.vx = e.dir * e.def.speed;
    walkBody(e, level, e => e.hitWall || (e.onGround && e.edgeAhead(level)));
  },
  chaser(e, level, game, near) {
    e.vy = Math.min(MAXFALL, e.vy + GRAV);
    if (near && near.d < 140) e.dir = near.p.cx > e.x ? 1 : -1;
    if (e.onGround) {
      e.vx = e.dir * e.def.speed;
      if (e.t % 70 === 0) e.vy = -3.6;
    }
    walkBody(e, level, e => e.onGround && (e.hitWall || e.edgeAhead(level)));
  },
  hopper(e, level, game, near) {
    e.vy = Math.min(MAXFALL, e.vy + GRAV);
    if (e.onGround) {
      e.vx = 0;
      if (e.t % 80 === 0) {
        if (near) e.dir = near.p.cx > e.x ? 1 : -1;
        e.vy = -4.2; e.vx = e.dir * 1.1;
      }
    }
    walkBody(e, level, e => e.onGround && e.hitWall);
  },
  flyer(e, level, game, near) {
    e.x += e.dir * e.def.speed;
    e.y = e.baseY + Math.sin(e.t * 0.05) * 18;
    if (e.t % 240 === 0) e.dir *= -1;
    if (near && near.d < 70 && e.t % 100 === 0) {
      game.shots.push(new Shot(e.x + e.w / 2 - 3, e.y + e.h, 0, 0.5));
    }
  },
};

class Enemy {
  constructor(type, tx, ty) {
    const d = ENEMY_DEFS[type];
    this.type = type; this.def = d;
    this.w = d.w; this.h = d.h;
    this.x = tx; this.y = ty + TS - d.h;
    this.baseY = this.y;
    this.vx = 0; this.vy = 0; this.dir = -1;
    this.t = Math.floor(Engine.rand() * 100);
    this.dead = false; this.onGround = false;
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
    ENEMY_AI[this.def.ai](this, level, game, this.nearest(game));
  }

  draw(ctx) {
    let img = Sprites[this.def.sprite];
    if (this.def.sprite2 && Math.floor(this.x / 5) % 2) img = Sprites[this.def.sprite2];
    if (this.dir < 0) img = flipped(img);
    ctx.drawImage(img, Math.round(this.x + this.def.ox - Camera.x), Math.round(this.y + this.def.oy - Camera.y));
  }
}
