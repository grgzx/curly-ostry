// Nietoperz Król (poziom cave-1): ciemna arena (światło tylko wokół graczy, banana i pocisków), w mroku
// widać czerwone oczy bossa. Banan rani tylko wtedy, gdy nietoperz zapiszczy i „zaświeci” (echo go
// ujawnia, zielony kapelusz). Między piskami atakuje: nurkuje i sunie nisko do ściany, puszcza fale echa
// nisko i wysoko, w fazie 3 wypuszcza małe nietoperze (pociski). Po każdym ataku następuje pisk.
// Strop areny jest 128 px nad podłogą (poziom daje tam skałę od wiersza 0 do 11).
(() => {
  const CEIL = 128;
  const WINDOW = [0, 95, 80, 68];
  const PAUSE = [0, 50, 38, 28];
  const PISK = [0, 32, 30, 28];
  const AFTER = 16;
  const STUN = 30;
  const NEAR = 85;
  const TELE = [0, 32, 30, 26];
  const DESC = [0, 4.4, 4.8, 5.2];
  const SKIM = [0, 3.0, 3.4, 3.8];
  const RING = [0, 1.6, 1.9, 2.2];
  const SEQ = [null, ['L'], ['L', 'H'], ['H', 'L', 'H']];
  const HOLD = 40;

  class Ring {
    constructor(b, x, y, vx) {
      this.b = b; this.x = x - 7; this.y = y - 7; this.vx = vx; this.vy = 0;
      this.w = 14; this.h = 14; this.dead = false; this.t = 0;
    }
    update(level) {
      this.t++; this.x += this.vx;
      if (this.b.over || level.solid(Math.floor((this.x + 7) / TS), Math.floor((this.y + 7) / TS))) this.dead = true;
    }
    draw(ctx) {
      const x = Math.round(this.x + 7 - Camera.x), y = Math.round(this.y + 7 - Camera.y);
      const k = (this.t % 24) / 24;
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(191,232,255,' + (0.8 - k * 0.6) + ')';
      ctx.beginPath(); ctx.arc(x, y, 7 + k * 2, 0, 6.3); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.3); ctx.stroke();
      ctx.strokeStyle = this.t % 10 < 5 ? '#c79bff' : '#7fd6ff';
      ctx.beginPath(); ctx.arc(x, y, 3, 0, 6.3); ctx.stroke();
    }
  }

  class Mini {
    constructor(b, x, y, vx, vy) {
      this.b = b; this.x = x - 5; this.y = y - 3; this.vx = vx; this.vy = vy;
      this.w = 10; this.h = 7; this.dead = false; this.mini = true; this.t = 0;
    }
    update(level) {
      this.t++; this.x += this.vx; this.y += this.vy;
      if (this.b.over || this.t > 260 || level.solid(Math.floor((this.x + 5) / TS), Math.floor((this.y + 3) / TS))) this.dead = true;
    }
    draw(ctx) {
      const x = Math.round(this.x - Camera.x), y = Math.round(this.y - Camera.y), up = Math.floor(this.t / 5) % 2;
      ctx.fillStyle = '#6b4aa8';
      ctx.fillRect(x, y + (up ? 0 : 2), 4, 3); ctx.fillRect(x + 6, y + (up ? 0 : 2), 4, 3);
      ctx.fillStyle = '#3a2a5e'; ctx.fillRect(x + 3, y + 1, 4, 5);
      ctx.fillStyle = '#ff4a4a'; ctx.fillRect(x + 3, y + 2, 1, 1); ctx.fillRect(x + 6, y + 2, 1, 1);
    }
  }

  const perchY = b => b.gy - CEIL;
  const atPerch = b => Math.abs(b.y - perchY(b)) < 1.5;
  const minis = game => game.shots.filter(s => s.mini && !s.dead).length;
  const hanging = b => b.mode === 'sleep' || b.mode === 'wake' || (b.mode === 'fight' && b.state === 'idle' && atPerch(b));

  function fly(b, cx, y, sp) {
    const dx = cx - b.cx, dy = y - b.y, d = Math.hypot(dx, dy);
    b.vx = 0; b.vy = 0;
    if (Math.abs(dx) > 1) b.dir = dx > 0 ? 1 : -1;
    if (d <= sp) { b.x += dx; b.y = y; return true; }
    b.x += dx / d * sp; b.y += dy / d * sp;
    return false;
  }

  function lockTarget(b, game) {
    const p = b.nearest(game);
    b.tx = Math.max(b.lo + 24, Math.min(b.hi - 24, p ? p.cx : b.mid));
  }

  function hoverX(b, p) {
    const lo = b.lo + b.w / 2 + 4, hi = b.hi - b.w / 2 - 4, c = p ? p.cx : b.mid;
    let side = c < b.mid ? 1 : -1;
    let x = c + side * NEAR;
    if (x < lo || x > hi) { side = -side; x = c + side * NEAR; }
    return Math.max(lo, Math.min(hi, x));
  }

  function end(b) { b.go('idle'); b.needPisk = true; b.timer = AFTER; }

  function choose(b, game) {
    if (b.needPisk) {
      if (game.shots.some(o => !o.dead && game.players.some(p => !p.dead && Math.abs(o.x - p.cx) < 100))) { b.timer = 6; return; }
      b.needPisk = false; b.last = 'pisk'; b.hx = hoverX(b, b.nearest(game)); b.go('seek');
      return;
    }
    const opts = [['dive', 3], ['echo', 2]];
    if (b.phase >= 2) opts.push(['double', 2]);
    if (b.phase === 3 && minis(game) < 1) opts.push(['summon', 2]);
    const avail = opts.filter(o => o[0] !== b.last);
    const list = avail.length ? avail : opts;
    let r = Engine.rand() * list.reduce((n, o) => n + o[1], 0);
    const pick = list.find(o => (r -= o[1]) < 0) || list[0];
    begin(b, pick[0], game);
  }

  function begin(b, name, game) {
    b.last = name; b.next = name === 'double' ? 'dive' : name; b.runs = name === 'double' ? 2 : 1; b.again = false;
    if (b.next === 'echo') {
      const p = b.nearest(game);
      b.sideX = (p ? p.cx : b.mid) > b.mid ? b.lo : b.hi - b.w;
      b.go('side');
    } else tele(b, game);
  }

  function tele(b, game) {
    b.tele = TELE[b.phase];
    if (b.next === 'dive') lockTarget(b, game);
    b.go('tele');
    b.warn({ dive: b.runs > 1 ? 'DWA NURKI!' : 'NURKUJE!', echo: 'ECHO!', summon: 'ROJ!' }[b.next], b.tele);
    Audio_.play('checkpoint');
  }

  function fire(b, game) {
    b.dir = b.sideX === b.lo ? 1 : -1;
    game.shots.push(new Ring(b, b.cx + b.dir * (b.w / 2 + 4), b.y + b.h / 2, b.dir * RING[b.phase]));
    Audio_.play('shield');
  }

  function swarm(b, game) {
    const p = b.nearest(game);
    const tx = p ? p.cx : b.mid, ty = p ? p.y + 10 : b.gy - 10;
    const a = Math.atan2(ty - (b.y + b.h), tx - b.cx);
    for (const o of [0, 0.32]) game.shots.push(new Mini(b, b.cx, b.y + b.h, Math.cos(a + o * (p && p.cx < b.cx ? -1 : 1)) * 1.3, Math.sin(a + o * (p && p.cx < b.cx ? -1 : 1)) * 1.3));
    Audio_.play('laugh');
  }

  function wall(b, game) {
    Audio_.play('stomp'); game.shakeT = 12;
    game.spawnFx('pop', b.cx + b.dir * 24, b.y + 8);
    if (b.runs > 1) {
      b.runs--; b.again = true; b.go('idle'); b.timer = 0;
    } else {
      b.vx = 0; b.vy = 0;
      b.go('stun');
    }
  }

  let layer = null;

  function light(c, x, y, r, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(0.55, 'rgba(0,0,0,' + a * 0.8 + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(Math.round(x - r), Math.round(y - r), r * 2, r * 2);
  }

  // Ciemność z dziurami światła wokół graczy, banana i pocisków; boss świeci tylko po piśnięciu.
  function dark(b, ctx, game) {
    if (!layer) { layer = document.createElement('canvas'); layer.width = W; layer.height = H; }
    const c = layer.getContext('2d');
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(4,2,14,0.93)'; c.fillRect(0, HUD_BAND_H + 1, W, H);
    c.globalCompositeOperation = 'destination-out';
    for (const p of game.players) if (!p.dead) light(c, p.cx - Camera.x, p.cy - Camera.y, 50, 1);
    for (const o of game.boomerangs) light(c, o.x + 4 - Camera.x, o.y + 4 - Camera.y, 22, 0.9);
    for (const s of game.shots) if (!s.dead && s.b === b) light(c, s.x + s.w / 2 - Camera.x, s.y + s.h / 2 - Camera.y, s.mini ? 16 : 24, 0.9);
    const bx = b.cx - Camera.x, by = b.y + b.h / 2 - Camera.y;
    let ring = 0;
    if (b.state === 'pisk') { ring = b.t / PISK[b.phase]; light(c, bx, by, 14 + ring * 60, 0.3 + ring * 0.4); }
    else if (b.window > 0) light(c, bx, by, 46, Math.min(1, b.window / 12));
    else light(c, bx, by, 28, 0.4);
    ctx.globalAlpha = Math.min(1, b.mt / 40);
    ctx.drawImage(layer, 0, 0);
    ctx.globalAlpha = 1;
    if (ring > 0) {
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(191,232,255,' + (1 - ring) * 0.9 + ')';
      ctx.beginPath(); ctx.arc(bx, by, 6 + ring * 70, 0, 6.3); ctx.stroke();
      ctx.strokeStyle = 'rgba(199,155,255,' + (1 - ring) * 0.7 + ')';
      ctx.beginPath(); ctx.arc(bx, by, 2 + ring * 48, 0, 6.3); ctx.stroke();
    }
    if (b.warnT > 0) drawText(ctx, '! ' + b.warnText, Math.max(54, Math.min(W - 54, b.cx - Camera.x)), Math.max(44, (hanging(b) ? b.y + b.h + 10 : b.y - 4) - 24 - Camera.y), 8, b.warnT % 10 < 5 ? '#fff' : '#ffd23f', 'center');
    if (b.window <= 0) {
      const ey = hanging(b) ? b.y + 14 : b.y + 4;
      ctx.fillStyle = '#ff4a4a';
      ctx.fillRect(Math.round(b.cx - 4 - Camera.x), Math.round(ey - Camera.y), 2, 2);
      ctx.fillRect(Math.round(b.cx + 2 - Camera.x), Math.round(ey - Camera.y), 2, 2);
    }
  }

  MINIBOSSES.nietoperz = {
    name: 'Nietoperz Król', hp: 5, w: 40, h: 16, harmless: ['stun', 'seek', 'pisk', 'lit'],

    init(b) {
      b.x = b.mid - b.w / 2; b.y = perchY(b); b.dir = -1; b.last = null; b.again = false; b.needPisk = true;
      const base = b.body;
      b.body = function (game) {
        if (this.mode === 'wake') { this.vx = 0; this.vy = 0; this.onGround = false; return; }
        base.call(this, game);
      };
    },

    begin(b) { b.go('idle'); b.timer = 50; b.needPisk = true; },

    pause: b => PAUSE[b.phase],

    update(b, game) {
      const ph = b.phase;
      b.hitWall = false;
      if (b.state === 'idle') {
        if (!(b.needPisk && !b.again) && !atPerch(b)) { fly(b, b.cx, perchY(b), 3.2); return; }
        if (b.again) {
          b.again = false; b.next = 'dive'; tele(b, game); b.tele = 24; b.warnT = 24;
          return;
        }
        if (--b.timer <= 0) choose(b, game);
      } else if (b.state === 'side') {
        if (fly(b, b.sideX + b.w / 2, perchY(b), 4.2) || b.t > 90) tele(b, game);
      } else if (b.state === 'tele') {
        if (b.t >= b.tele) {
          if (b.next === 'dive') { b.startX = b.cx; b.go('dive'); Audio_.play('dash'); }
          else if (b.next === 'echo') { b.eh = SEQ[ph].slice(); b.fired = false; b.go('echo'); }
          else { swarm(b, game); b.go('summon'); }
        }
      } else if (b.state === 'echo') {
        if (!b.fired) {
          const ty = b.gy - b.h - (b.eh[0] === 'H' ? 34 : 0);
          if (fly(b, b.cx, ty, 3.6)) { b.fired = true; b.t = 0; b.warn(b.eh[0] === 'H' ? 'WYSOKO!' : 'NISKO!', HOLD); }
        } else if (b.t >= HOLD) {
          fire(b, game); b.eh.shift(); b.fired = false;
          if (!b.eh.length) end(b);
        }
      } else if (b.state === 'dive') {
        if (fly(b, b.tx, b.gy - b.h, DESC[ph])) {
          const d = b.tx - b.startX;
          b.sdir = Math.abs(d) > 8 ? Math.sign(d) : (b.tx < b.mid ? 1 : -1);
          b.dir = b.sdir; b.go('skim'); Audio_.play('dash');
        }
      } else if (b.state === 'skim') {
        b.x += b.sdir * SKIM[ph]; b.y = b.gy - b.h;
        if (b.x <= b.lo + 0.5 || b.x + b.w >= b.hi - 0.5) { b.x = Math.max(b.lo, Math.min(b.hi - b.w, b.x)); wall(b, game); }
      } else if (b.state === 'stun') {
        b.vx = 0; b.body(game);
        if (b.t >= STUN) end(b);
      } else if (b.state === 'summon') {
        if (b.t >= 55) end(b);
      } else if (b.state === 'seek') {
        const p = b.nearest(game);
        const there = fly(b, b.hx, b.gy - b.h - 4, 4.4);
        if (p) b.dir = p.cx > b.cx ? 1 : -1;
        if (there || b.t > 150) {
          b.go('pisk'); b.warn('PISK!', PISK[ph]); Audio_.play('shield');
        }
      } else if (b.state === 'pisk') {
        if (b.t >= PISK[ph]) { b.window = WINDOW[ph]; b.go('lit'); Audio_.play('ding'); }
      } else if (b.state === 'lit') {
        if (b.window <= 0) { b.go('idle'); b.timer = PAUSE[ph]; }
      }
    },

    hint(b) {
      if (b.window > 0) return { text: 'Świeci! Rzuć banan!', color: '#7fff9a' };
      if (b.state === 'pisk') return { text: 'Pisk! Zaraz się zaświeci', color: '#ffd23f' };
      return { text: 'Banan trafia, gdy świeci', color: '#bfe8ff' };
    },

    overlay(b, ctx, game) {
      dark(b, ctx, game);
    },

    head: b => ({ x: b.cx, y: hanging(b) ? b.y + b.h + 10 : b.y - 4 }),

    draw(b, ctx) {
      const lying = b.mode === 'dying' || b.mode === 'done';
      const hang = hanging(b) && !lying;
      const cx = Math.round(b.cx - Camera.x), top = Math.round(b.y - Camera.y);
      const fl = Math.floor(Engine.frame / 6) % 2;
      const stun = b.state === 'stun' || lying;
      const spread = b.state === 'tele' || b.state === 'summon' || b.state === 'side' || b.state === 'pisk';
      let sh = 0;
      if (b.state === 'tele') sh = b.t % 4 < 2 ? 1 : -1;
      if (b.state === 'hurt') sh = b.t % 4 < 2 ? 2 : -2;
      const x = cx + sh;
      const ink = '#1a1030', mid = '#4b3478', lite = '#6b4aa8', ear = '#c79bff';
      ctx.save();
      if (lying) { ctx.translate(0, top * 2 + b.h); ctx.scale(1, -1); }
      if (hang) {
        ctx.fillStyle = ink; ctx.fillRect(x - 5, top - 4, 10, 4);
        ctx.fillStyle = mid; ctx.fillRect(x - 8, top, 16, 14);
        ctx.fillRect(x - 12, top + 2, 4, 11); ctx.fillRect(x + 8, top + 2, 4, 11);
        ctx.fillStyle = lite; ctx.fillRect(x - 6, top + 2, 4, 10); ctx.fillRect(x + 2, top + 2, 4, 10);
        ctx.fillStyle = ink; ctx.fillRect(x - 13, top + 11, 26, 2);
        ctx.fillStyle = mid; ctx.fillRect(x - 6, top + 12, 12, 6);
        ctx.fillStyle = ear; ctx.fillRect(x - 6, top + 17, 2, 3); ctx.fillRect(x + 4, top + 17, 2, 3);
        ctx.fillStyle = b.mode === 'sleep' ? ink : '#ff4a4a';
        ctx.fillRect(x - 4, top + 14, 2, 2); ctx.fillRect(x + 2, top + 14, 2, 2);
        if (b.mode !== 'sleep') { ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, top + 17, 1, 2); ctx.fillRect(x + 2, top + 17, 1, 2); }
      } else {
        const wy = stun ? 6 : spread ? 2 : (fl ? 0 : 6);
        const wd = stun ? 5 : spread ? 0 : (fl ? -3 : 3);
        ctx.fillStyle = ink;
        ctx.fillRect(x - 20, top + wy + wd, 14, 5); ctx.fillRect(x + 6, top + wy + wd, 14, 5);
        ctx.fillStyle = mid;
        ctx.fillRect(x - 19, top + wy + wd + 1, 13, 5); ctx.fillRect(x + 6, top + wy + wd + 1, 13, 5);
        ctx.fillStyle = lite; ctx.fillRect(x - 17, top + wy + wd + 1, 8, 2); ctx.fillRect(x + 9, top + wy + wd + 1, 8, 2);
        ctx.fillStyle = ink; ctx.fillRect(x - 7, top + 1, 14, 14);
        ctx.fillStyle = mid; ctx.fillRect(x - 6, top + 2, 12, 12);
        ctx.fillStyle = lite; ctx.fillRect(x - 4, top + 8, 8, 5);
        ctx.fillStyle = ear; ctx.fillRect(x - 6, top - 2, 3, 4); ctx.fillRect(x + 3, top - 2, 3, 4);
        ctx.fillStyle = '#ff4a4a'; ctx.fillRect(x - 4, top + 4, 2, 2); ctx.fillRect(x + 2, top + 4, 2, 2);
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, top + 9, 1, 2); ctx.fillRect(x + 2, top + 9, 1, 2);
        if (b.state === 'tele' || b.state === 'summon' || b.state === 'pisk') { ctx.fillStyle = ink; ctx.fillRect(x - 2, top + 8, 4, 3); }
      }
      ctx.restore();
      if (b.mode === 'sleep') {
        const o = Math.floor(Engine.frame / 30) % 2;
        drawText(ctx, 'z Z', cx + 14, Math.round(top + 24 - o), 8, '#fff', 'center');
      }
      if (b.state === 'stun' && b.mode === 'fight') {
        for (let i = 0; i < 3; i++) {
          const a = Engine.frame * 0.15 + i * 2.1;
          ctx.fillStyle = '#ffd23f';
          ctx.fillRect(Math.round(x + Math.cos(a) * 12), Math.round(top - 6 + Math.sin(a) * 3), 2, 2);
        }
      }
      if (b.mode === 'dying' && b.mt % 8 < 4) drawText(ctx, '* *', cx, Math.round(top - 12), 8, '#ffd23f', 'center');
    },
  };
})();
