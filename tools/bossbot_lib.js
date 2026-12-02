// Część wspólna bossbot.js: tablica bossów i bot działający w stronie (jedno wywołanie page.evaluate na bossa).
// Bot jest zwykłą funkcją bez zależności, bo Playwright przesyła ją do przeglądarki jako tekst.

const BOSSES = [
  ['jamnik', 'jungle-1'], ['papuga', 'jungle-3'], ['krab', 'beach-1'], ['rekin', 'cave-2'], ['klaun', 'city-2'],
  ['zabi', 'beach-2'], ['goryl', 'jungle-2'], ['nietoperz', 'cave-1'], ['cukiernik', 'tower-1'], ['kocur', 'city-1'],
  ['boss', 'boss'],
];

function resolve(arg) {
  const hit = BOSSES.find(([name, level]) => name === arg || level === arg);
  return hit ? { name: hit[0], level: hit[1] } : null;
}

function fightInPage({ level, name, runs, bot, seed0, limit }) {
  Audio_.music = () => {}; Audio_.play = () => {};
  const idx = LEVELS.findIndex(l => l.id === level);
  const KEY = { left: 'KeyA', right: 'KeyD', jump: 'KeyW', act: 'KeyC' };
  const G_OF = { coco: 0.12, balls: 0.18, bubbles: 0.08, proj: 0.12, drops: 0.12 };
  const errBefore = Engine.stats.errors;

  function one(run) {
    for (const k of Object.values(KEY)) Engine.virtualRelease(k);
    Engine.seed(seed0 + run);
    Game.start(idx, false);
    const m = Game.miniboss, p = Game.players[0];
    const foe = () => Game.miniboss || Game.boss;
    if (m) {
      p.x = m.lo + 60; p.y = m.gy - p.h; p.vx = p.vy = 0;
      Camera.x = m.lo - 100; Camera.y = m.gy - 176;
    } else p.x = 130;
    Engine.step(1);
    p.invuln = 0;
    const floor = m ? m.gy : 176, lo = m ? m.lo : 16, hi = m ? m.hi : W - 16;
    let jumpHeld = false, f = 0, lost = 0, prevHp = p.hp, res = 'limit';

    const rect = o => ({ x: o.x, y: o.y, w: o.w, h: o.h });

    function hazards() {
      const out = [];
      const add = (x, y, w, h, vx = 0, vy = 0, g = 0, delay = 0) => out.push({ x, y, w, h, vx, vy, g, delay });
      for (const e of Game.enemies) if (!e.dead) add(e.x, e.y, e.w, e.h, e.vx || 0);
      for (const s of Game.shots) if (!s.dead) add(s.x, s.y, s.w, s.h, s.vx || 0, s.vy || 0);
      if (m) {
        if (m.mode !== 'fight') return out;
        const harmless = m.state === 'hurt' || (m.def.harmless && m.def.harmless.includes(m.state));
        if (!harmless) add(m.x, m.y, m.w, m.h, m.vx, m.vy, m.onGround ? 0 : GRAV);
        else if (name === 'rekin' || name === 'krab') add(m.x, m.y - 40, m.w, 36);
        if (name === 'rekin' && (m.state === 'tele' || m.state === 'spitTele')) add(m.targetX - m.w / 2 - 8, m.gy - 70, m.w + 16, 70, 0, 0, 0, Math.max(0, 42 - m.t));
        if (m.warnT > 0 && !harmless) add(m.x - 60, m.y, m.w + 120, m.h);
        for (const key of ['coco', 'balls', 'bubbles', 'proj', 'drops', 'feathers', 'piles', 'waves']) {
          for (const o of m[key] || []) {
            if (o.dead || typeof o.x !== 'number') continue;
            if (key === 'waves' && o.w === undefined) add(o.x - 6, m.gy - 8, 12, 8, (o.dir || o.d || 1) * (o.v || 1.6));
            else add(o.x, o.y, o.w || 8, o.h || 8, o.vx || 0, o.vy || 0, G_OF[key] || 0);
          }
        }
        for (const key of ['pin', 'bomb']) {
          const o = m[key];
          if (!o || o.dead) continue;
          add(o.x, o.y, o.w || 14, o.h || 14, o.vx || 0, o.vy || 0);
          if (key === 'bomb' && o.landed) add(o.x - 37, m.gy - 40, 88, 40);
        }
        for (const t of m.traps || []) add(t.x, m.gy - 20, TS, 20);
        for (const r of m.rainMarks || []) add(r.x - 8, m.gy - 40, 16, 40);
        for (const c of m.columns || []) if (typeof c === 'number') add(c - 8, m.gy - 170, 16, 170);
      } else {
        const b = Game.boss;
        if (b.state !== 'laugh' && b.state !== 'done') add(b.x, b.y, b.w, b.h, b.vx, b.vy, b.onGround ? 0 : GRAV);
        for (const g of b.gifts) add(g.x, g.y, g.w, g.h, g.vx, g.vy, 0.14);
        for (const w of b.waves) add(w.x, w.y, w.w, w.h, w.vx);
        for (const r of b.rain) add(r.column * TS + 3, -12, 10, 10, 0, 2, 0, r.wait);
      }
      return out;
    }

    function targets() {
      const b = foe();
      if (!m) return b.window > 0 && b.state !== 'laugh' ? [rect(b)] : [];
      if (m.mode !== 'fight' || m.state === 'hurt') return [];
      const body = () => rect(m);
      if (m.window > 0 && name !== 'papuga' && name !== 'zabi') return [body()];
      if (name === 'klaun') {
        return m.bal.filter(q => q.alive && q.growT <= 0 && !(q.depth < 0 && Math.abs(q.x - m.cx) < 17))
          .map(q => ({ x: q.x - 6, y: q.y - 8, w: 12, h: 16 }));
      }
      if (name === 'cukiernik') {
        const first = m.cakes.reduce((n, c) => Math.min(n, c.n), 99);
        return m.cakes.filter(c => m.phase < 3 || c.n === first)
          .map(c => ({ x: c.x, y: m.gy - 54 - (c.ap || 0), w: 16, h: 14 }));
      }
      if (name === 'papuga' && m.state === 'pass') return [{ x: m.x, y: m.y - 14, w: m.w, h: m.h + 24 }];
      if (name === 'zabi' && m.state === 'jump' && m.gy - (m.y + m.h) >= 22) return [{ x: m.x, y: m.y, w: m.w, h: m.h + 30 }];
      return [];
    }

    function goalAndTarget() {
      const T = targets();
      let best = null, bd = 1e9;
      for (const t of T) { const d = Math.abs(t.x + t.w / 2 - p.cx); if (d < bd) { bd = d; best = t; } }
      const clampX = x => Math.max(lo + 4, Math.min(hi - p.w - 4, x));
      if (best) {
        const tc = best.x + best.w / 2;
        let side = tc >= p.cx ? 1 : -1;
        const gap = Math.abs(tc - p.cx) - best.w / 2 - 5;
        const spot = sd => tc - sd * (best.w / 2 + 45) - p.w / 2;
        if (Math.abs(clampX(spot(side)) - spot(side)) > 12 && Math.abs(clampX(spot(-side)) - spot(-side)) < 12) side = -side;
        let want = clampX(spot(side));
        if (name === 'kocur') {
          const walls = [0, 1, 2].map(i => lo + (4 + i * 5) * TS + 8);
          const pLo = walls.filter(w => w < tc).reduce((n, w) => Math.max(n, w + 10), lo);
          const pHi = walls.filter(w => w > tc).reduce((n, w) => Math.min(n, w - 10), hi);
          want = Math.max(pLo + 2, Math.min(pHi - p.w - 2, tc - side * 36 - p.w / 2));
        }
        if (p.onGround && p.y < floor - p.h - 4 && best.y > p.y + 14) want = p.x + side * 40;
        const sameSide = (tc - p.cx) * side > 0;
        return { goal: sameSide && gap > 20 && gap < 70 && name !== 'kocur' ? p.x : want, target: best, side, gap, sameSide };
      }
      const b = foe();
      if (m && name === 'krab') return { goal: clampX(m.cx - m.face * 60 - p.w / 2) };
      const side = b.x + b.w / 2 >= p.cx ? 1 : -1;
      const keep = name === 'kocur' ? 80 : 0;
      const free = x => Math.max(lo + keep, Math.min(hi - p.w - keep, x));
      return { goal: free(clampX(b.x + b.w / 2 - side * (70 + b.w / 2) - p.w / 2)) };
    }

    function plan(hz, gt) {
      const N = name === 'rekin' || name === 'krab' ? 48 : 28, floorY = floor - p.h;
      const L = Game.level;
      const under = (x, y) => [x + 1, x + p.w - 2].some(cx => {
        const tx = Math.floor(cx / TS), ty = Math.floor((y + p.h) / TS);
        return L.solid(tx, ty) || L.oneWay(tx, ty);
      });
      let best = null;
      const aligned = gt.target && gt.target.y < p.y + 12 && gt.target.y + gt.target.h > p.y + 4;
      const wantJump = gt.target && !aligned && gt.target.y + gt.target.h <= p.y + 4 && p.onGround && gt.gap < 100;
      for (const d of [0, -1, 1]) for (const j of p.onGround ? [false, true] : [false]) {
        let x = p.x, y = p.y, vx = p.vx, vy = p.vy, ground = p.onGround, cost = 0;
        for (let t = 1; t <= N; t++) {
          if (t === 1 && j) { vy = JUMP_V; ground = false; }
          if (d) vx += d * (ground ? 0.25 : 0.18); else vx *= ground ? 0.78 : 0.95;
          vx = Math.max(-RUN, Math.min(RUN, vx));
          x = Math.max(lo, Math.min(hi - p.w, x + vx));
          if (ground && y < floorY - 1 && !under(x, y)) ground = false;
          if (!ground) {
            vy = Math.min(MAXFALL, vy + GRAV); const oy = y; y += vy;
            if (y >= floorY && vy >= 0) { y = floorY; ground = true; vy = 0; }
            else if (vy > 0 && y < floorY - 1 && under(x, y) && Math.floor((y + p.h) / TS) > Math.floor((oy + p.h) / TS)) { y = Math.floor((y + p.h) / TS) * TS - p.h; ground = true; vy = 0; }
          }
          if (p.invuln > t) continue;
          for (const h of hz) {
            const tt = t - h.delay;
            if (tt < 0) continue;
            const hx = h.x + h.vx * tt, hy = h.y + h.vy * tt + 0.5 * h.g * tt * tt;
            if (x + p.w > hx - 2 && x < hx + h.w + 2 && y + p.h > hy - 2 && y < hy + h.h + 2) { cost += 100 * (1.5 - t / N); break; }
          }
        }
        cost += 0.03 * Math.abs(x - gt.goal) + (j ? 0.5 : 0);
        if (gt.target && gt.target.y > p.y + 14) cost += 0.05 * Math.max(0, floorY - y);
        if (wantJump && j) cost -= 2;
        if (gt.side && (d || p.facing) !== gt.side) cost += 0.6;
        if (!best || cost < best.cost) best = { d, j, cost };
      }
      return { best, aligned };
    }

    function control() {
      if (bot === 'none') {
        if (!p.boom) Engine.virtualTap(KEY.act);
        return;
      }
      const gt = goalAndTarget();
      const { best, aligned } = plan(hazards(), gt);
      if (jumpHeld && (p.onGround || p.vy >= 0)) { Engine.virtualRelease(KEY.jump); jumpHeld = false; }
      const blocked = name === 'kocur' && best.d && p.onGround && Math.abs(p.vx) < 0.3 && p.x > lo + 3 && p.x < hi - p.w - 3;
      if ((best.j || blocked) && p.onGround && !jumpHeld) { Engine.virtualPress(KEY.jump); jumpHeld = true; }
      const inRange = gt.target && aligned && gt.sameSide && gt.gap <= 78 && gt.gap >= -12 && !p.boom && !p.ducking;
      const turn = inRange && p.facing !== gt.side && best.cost < 50 ? gt.side : best.d;
      if (turn < 0) Engine.virtualPress(KEY.left); else Engine.virtualRelease(KEY.left);
      if (turn > 0) Engine.virtualPress(KEY.right); else Engine.virtualRelease(KEY.right);
      if (inRange && p.facing === gt.side) Engine.virtualTap(KEY.act);
    }

    while (f < limit) {
      if (foe().over) { res = 'win'; break; }
      if (p.dead || Game.state !== 'play') { res = 'lose'; break; }
      control();
      Engine.step(1); f++;
      if (p.hp < prevHp) lost += prevHp - p.hp;
      prevHp = p.hp;
    }
    for (const k of Object.values(KEY)) Engine.virtualRelease(k);
    return { res, frames: f, lost };
  }

  const results = [];
  for (let i = 0; i < runs; i++) results.push(one(i));
  return { results, engineErrors: Engine.stats.errors - errBefore };
}

module.exports = { BOSSES, resolve, fightInPage };
