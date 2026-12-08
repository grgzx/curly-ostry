// December event: snow, Santa's sleigh dropping coins, a lit tree. No effect on physics or tiles; Santa's coins go straight to the wallet.
const Xmas = (() => {
  const MIN_WAIT = 18000, MAX_WAIT = 28800, DURATION = 3600, RAMP = 240, FADE = 240;
  const SANTA_FROM = 420, SANTA_LEN = 720, COIN_FALL = 50, MAX_FLAKES = 110;
  const st = { clock: 0, due: null, active: false, t: 0, events: 0, drops: [], dropped: 0, goldIdx: 0, tree: null, treeTry: 0, earned: 0 };

  const alive = game => game.players.filter(p => !p.dead);

  // True while the event must not start (and is cut short): boss fights, mini boss arena, puzzle rooms, minigames on the map.
  function blocked(game) {
    if (game.boss && !game.boss.over) return true;
    const ps = alive(game), m = game.miniboss;
    if (m && m.mode !== 'done' && ps.some(p => p.x + p.w > m.zx - 6 * TS && p.x < m.hi + TS && p.y + p.h > m.gy - 12 * TS && p.y < m.gy + 6 * TS)) return true;
    const rooms = (game.puz && game.puz.rooms) || [];
    if (ps.some(p => {
      const cx = Math.floor(p.cx / TS), cy = Math.floor((p.y + p.h - 1) / TS);
      return rooms.some(r => cx >= r.x && cx < r.x + r.w && cy >= r.y && cy < r.y + r.h);
    })) return true;
    const n = game.level.neon, g = game.level.math;
    return !!((n && (n.active || n.panel > 0)) || (g && g.active));
  }

  // Row of the nearest walkable surface in column tx (closest to row0), with `free` empty tiles above it.
  function groundRow(L, tx, row0, free) {
    if (tx < 0 || tx >= L.w) return null;
    for (let k = 0; k <= 4; k++) {
      for (const ty of k ? [row0 + k, row0 - k] : [row0]) {
        if (!(L.solid(tx, ty) || L.oneWay(tx, ty))) continue;
        let ok = !L.hazard(tx, ty - 1) && !L.water(tx, ty - 1);
        for (let i = 1; i <= free; i++) if (L.solid(tx, ty - i)) ok = false;
        if (ok) return ty;
      }
    }
    return null;
  }

  function placeTree(game) {
    const p = alive(game)[0];
    if (!p) return;
    const L = game.level, row0 = Math.floor((p.y + p.h) / TS), base = Math.floor(p.cx / TS);
    for (let dx = 5; dx <= 12; dx++) {
      const a = groundRow(L, base + dx, row0, 3), b = groundRow(L, base + dx + 1, row0, 3);
      if (a !== null && a === b) { st.tree = { x: (base + dx) * TS, y: a * TS }; return; }
    }
  }

  function dropCoin(game, sx, sy, gold) {
    const p = alive(game)[0];
    if (!p) return;
    const L = game.level, row0 = Math.floor((p.y + p.h) / TS), wx = Camera.x + sx, base = Math.floor(wx / TS);
    let spot = { x: p.cx - 5, y: p.y + p.h - 12 };
    search: for (let d = 0; d <= 8; d++) {
      for (const s of d ? [1, -1] : [1]) {
        const ty = groundRow(L, base + s * d, row0, 1);
        if (ty !== null) { spot = { x: (base + s * d) * TS + 3 - (gold ? 2 : 0), y: ty * TS - (gold ? 16 : 12) }; break search; }
      }
    }
    game.xmasCoins.push({ x: wx - 5, y: Camera.y + sy + 8, x0: wx - 5, y0: Camera.y + sy + 8, x1: spot.x, y1: spot.y, t: 0, v: gold ? 5 : 1, gold });
    Audio_.play('bells');
  }

  function award(game, v) {
    Wallet.add(v);
    st.earned += v;
  }

  function updateCoins(game) {
    const ps = alive(game);
    for (const c of game.xmasCoins) {
      if (c.t < COIN_FALL) {
        c.t++;
        const f = c.t / COIN_FALL;
        c.x = c.x0 + (c.x1 - c.x0) * f; c.y = c.y0 + (c.y1 - c.y0) * f * f;
        continue;
      }
      const box = { x: c.x, y: c.y, w: c.gold ? 14 : 10, h: c.gold ? 14 : 10 };
      if (ps.some(p => aabb(p, box))) {
        c.got = true;
        award(game, c.v);
        Audio_.play(c.gold ? 'gift' : 'ding');
        if (c.gold) game.spawnFx('conf', c.x + 6, c.y);
      }
    }
    game.xmasCoins = game.xmasCoins.filter(c => !c.got);
  }

  function santaPos() {
    const t0 = st.t - SANTA_FROM;
    if (!st.active || t0 < 0 || t0 > SANTA_LEN) return null;
    const f = t0 / SANTA_LEN;
    return { x: -90 + f * (W + 180), y: 38 + Math.sin(f * Math.PI) * 14 + Math.sin(t0 / 22) * 3, t0 };
  }

  function start() {
    Audio_.play('bells');
    st.active = true; st.t = 0; st.dropped = 0; st.tree = null; st.treeTry = 0;
    const n = 3 + Math.floor(Engine.rand() * 3);
    st.goldIdx = Math.floor(Engine.rand() * n);
    st.drops = Array.from({ length: n }, (_, i) => Math.round(W * 0.38 + i * (W * 0.52 / (n - 1))));
  }

  function end() {
    if (st.active) st.events++;
    st.active = false; st.t = 0; st.clock = 0; st.due = null; st.tree = null;
  }

  function intensity() {
    return st.active ? Math.max(0, Math.min(1, st.t / RAMP, (DURATION - st.t) / FADE)) : 0;
  }

  const api = {
    forceMonth: null,
    st,
    month() { return api.forceMonth !== null ? api.forceMonth : new Date().getMonth(); },
    enabled() { return api.month() === 11; },
    active() { return st.active; },
    intensity,
    force() { st.clock = MIN_WAIT; st.due = MIN_WAIT; },
    blocked,
    MIN_WAIT, MAX_WAIT, DURATION,

    // 'xmas' while the event music should play, otherwise null (level music).
    musicWorld(game) {
      return st.active && game.state === 'play' && !game.paused && !blocked(game) ? 'xmas' : null;
    },

    update(game) {
      if (!game.level) return;
      if (game.xmasLevel !== game.level) {
        game.xmasLevel = game.level; game.xmasCoins = [];
        if (st.active) end();
      }
      if (!api.enabled()) { if (st.active) end(); return; }
      if (game.state !== 'play' || game.paused) return;
      if (game.xmasCoins.length) updateCoins(game);
      const stop = blocked(game);
      if (!st.active) {
        if (stop) return;
        st.clock++;
        if (st.clock < MIN_WAIT) return;
        // Rolled only once the minimum wait has passed, so the random stream is untouched before that.
        if (st.due === null) st.due = MIN_WAIT + Math.floor(Engine.rand() * (MAX_WAIT - MIN_WAIT + 1));
        if (st.clock >= st.due) start();
        return;
      }
      if (stop && st.t < DURATION - FADE) st.t = DURATION - Math.min(FADE, st.t * FADE / RAMP);
      st.t++;
      if (st.t >= DURATION) return end();
      if (!st.tree && st.t >= 90 && st.t < DURATION / 2 && st.t % 15 === 0) { st.treeTry++; placeTree(game); }
      const s = santaPos();
      if (s) {
        if (s.t0 % 70 === 1) Audio_.play('bells');
        if (st.dropped < st.drops.length && s.x >= st.drops[st.dropped]) {
          dropCoin(game, s.x, s.y, st.dropped === st.goldIdx);
          st.dropped++;
        }
      }
    },

    drawWorld(ctx, game) {
      for (const c of game.xmasCoins || []) drawCoin(ctx, c);
      if (st.active && game.state === 'play' && st.tree) drawTree(ctx, st.tree, Math.min(1, intensity() * 2));
    },

    drawOverlay(ctx, game) {
      if (!st.active || game.state !== 'play') return;
      const a = intensity();
      if (a <= 0) return;
      const s = santaPos();
      if (s) { ctx.globalAlpha = a; drawSanta(ctx, Math.round(s.x), Math.round(s.y), s.t0); ctx.globalAlpha = 1; }
      drawSnow(ctx, a);
    },
  };

  function drawCoin(ctx, c) {
    const r = c.gold ? 7 : 5, x = Math.round(c.x - Camera.x) + r, rest = c.t >= COIN_FALL;
    const y = Math.round(c.y - Camera.y) + r + (rest ? Math.round(Math.sin((Engine.frame + c.x) / 12)) : 0);
    const w = Math.max(1.5, r * Math.abs(Math.cos((Engine.frame + c.x) / 9)));
    ctx.fillStyle = c.gold ? '#a86a00' : '#b8760f';
    ctx.beginPath(); ctx.ellipse(x, y, w + 1, r + 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.gold ? '#ffe66b' : '#ffd23f';
    ctx.beginPath(); ctx.ellipse(x, y, w, r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6b0'; ctx.fillRect(x - Math.round(w / 2), y - r + 2, 1, 3);
    if (c.gold && (Engine.frame >> 3) % 3 === 0) { ctx.fillStyle = '#fff'; ctx.fillRect(x + r, y - r, 1, 3); ctx.fillRect(x + r - 1, y - r + 1, 3, 1); }
  }

  function tri(ctx, cx, top, w, h, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx + w / 2, top + h); ctx.lineTo(cx - w / 2, top + h); ctx.fill();
  }

  const LIGHTS = [[-4, -16], [5, -20], [-8, -26], [3, -30], [-2, -35], [8, -12], [-10, -10], [0, -24], [6, -28]];
  const LIGHT_COLORS = ['#ff4a4a', '#ffd23f', '#4fc3ff', '#7fff9a'];

  function drawTree(ctx, tr, alpha) {
    const x = Math.round(tr.x + TS - Camera.x), y = Math.round(tr.y - Camera.y);
    if (x < -30 || x > W + 30) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#6a4420'; ctx.fillRect(x - 2, y - 5, 5, 5);
    tri(ctx, x, y - 24, 26, 20, '#1f7a2a');
    tri(ctx, x, y - 34, 20, 16, '#2f9a3a');
    tri(ctx, x, y - 42, 14, 13, '#3fb34d');
    ctx.fillStyle = (st.t >> 3) % 2 ? '#ffd23f' : '#fff6b0'; ctx.fillRect(x - 2, y - 46, 5, 5); ctx.fillRect(x - 1, y - 48, 3, 9);
    LIGHTS.forEach(([lx, ly], i) => {
      if ((((st.t >> 4) + i) % 3) === 0) return;
      ctx.fillStyle = LIGHT_COLORS[(i + (st.t >> 5)) % 4];
      ctx.fillRect(x + lx, y + ly, 2, 2);
    });
    ctx.fillStyle = '#c0302f'; ctx.fillRect(x - 12, y - 4, 7, 4); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 9, y - 4, 1, 4);
    ctx.fillStyle = '#4fc3ff'; ctx.fillRect(x + 6, y - 6, 6, 6); ctx.fillStyle = '#fff'; ctx.fillRect(x + 8, y - 6, 2, 6);
    ctx.globalAlpha = 1;
  }

  function drawDeer(ctx, x, y, t, lead) {
    const ph = (t >> 3) & 1;
    ctx.fillStyle = '#3a2410';
    ctx.fillRect(x + 9 + (ph ? 2 : -1), y + 7, 2, 4); ctx.fillRect(x + 7 + (ph ? -1 : 2), y + 7, 2, 4);
    ctx.fillRect(x + 1 + (ph ? -1 : 2), y + 7, 2, 4); ctx.fillRect(x + 3 + (ph ? 2 : -1), y + 7, 2, 4);
    ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x, y + 1, 12, 6);
    ctx.fillStyle = '#b8843f'; ctx.fillRect(x + 1, y + 5, 10, 2);
    ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x + 10, y - 3, 4, 6); ctx.fillRect(x + 12, y - 4, 5, 5);
    ctx.fillStyle = '#000'; ctx.fillRect(x + 14, y - 3, 1, 1);
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 2, y + 1, 2, 2);
    ctx.fillStyle = '#e8d8a8'; ctx.fillRect(x + 12, y - 9, 1, 5); ctx.fillRect(x + 15, y - 8, 1, 4);
    ctx.fillRect(x + 10, y - 8, 3, 1); ctx.fillRect(x + 15, y - 9, 3, 1);
    if (lead) {
      ctx.fillStyle = 'rgba(255,60,60,' + (0.25 + 0.2 * Math.abs(Math.sin(t / 8))) + ')';
      ctx.beginPath(); ctx.arc(x + 17, y - 1, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff3030'; ctx.fillRect(x + 16, y - 2, 2, 2);
    }
  }

  function drawSanta(ctx, x, y, t) {
    ctx.fillStyle = '#fff6b0';
    for (let i = 0; i < 5; i++) {
      if (((t >> 2) + i) % 3 === 0) continue;
      ctx.fillRect(x - 6 - i * 7, y + 3 + Math.round(Math.sin(t / 6 + i) * 3), 1 + (i % 2), 1 + (i % 2));
    }
    ctx.fillStyle = '#6a4420'; ctx.fillRect(x + 26, y + 3, 10, 1); ctx.fillRect(x + 48, y + 3, 12, 1);
    drawDeer(ctx, x + 34, y - 1, t, false);
    drawDeer(ctx, x + 58, y - 1, t + 4, true);
    ctx.fillStyle = '#d9b25a'; ctx.fillRect(x + 1, y + 10, 24, 2); ctx.fillRect(x + 24, y + 7, 2, 4);
    ctx.fillStyle = '#a02525'; ctx.fillRect(x, y, 3, 9);
    ctx.fillStyle = '#c0302f'; ctx.fillRect(x + 2, y + 3, 22, 7);
    ctx.fillStyle = '#ff6b5a'; ctx.fillRect(x + 2, y + 3, 22, 1);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 3, y + 8, 20, 1);
    ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x + 3, y - 5, 8, 8);
    ctx.fillStyle = '#6a4420'; ctx.fillRect(x + 5, y - 6, 4, 2);
    ctx.fillStyle = '#4fc3ff'; ctx.fillRect(x + 4, y - 7, 3, 2);
    ctx.fillStyle = '#e03a3a'; ctx.fillRect(x + 13, y - 3, 7, 7);
    ctx.fillStyle = '#222'; ctx.fillRect(x + 13, y + 1, 7, 1);
    ctx.fillStyle = '#e03a3a'; ctx.fillRect(x + 19, y - 1, 5, 2);
    ctx.fillStyle = '#f2c9a0'; ctx.fillRect(x + 15, y - 8, 5, 5);
    ctx.fillStyle = '#fff'; ctx.fillRect(x + 15, y - 5, 5, 3);
    ctx.fillStyle = '#e03a3a'; ctx.fillRect(x + 14, y - 11, 6, 3);
    ctx.fillStyle = '#fff'; ctx.fillRect(x + 14, y - 9, 7, 1); ctx.fillRect(x + 12, y - 12, 2, 2);
  }

  function drawSnow(ctx, a) {
    const n = Math.floor(MAX_FLAKES * a);
    for (let i = 0; i < n; i++) {
      const sp = 0.4 + (i % 5) * 0.18, big = i % 7 === 0 ? 2 : 1;
      const x = (((i * 67 + Math.sin(st.t / 50 + i) * 12 - Camera.x * (0.15 + (i % 3) * 0.1)) % W) + W) % W;
      const y = (i * 41 + st.t * sp) % (H + 6) - 3;
      ctx.fillStyle = i % 4 ? '#fff' : '#d6ecff';
      ctx.fillRect(Math.round(x), Math.round(y), big, big);
    }
  }

  return api;
})();
