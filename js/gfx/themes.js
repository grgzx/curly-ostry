// Wygląd elementów trasy (liany, kłody, kafel '=', ruchome platformy, wodospady) per świat.
// Wybór idzie po polu `theme` w TILESETS; same hitboxy i zachowanie są w world.js, level.js i entities.js.
const Themes = { vine: {}, log: {}, plat: {}, mplat: {}, fall: {}, spike: {} };

function themeKey(kind) {
  const ts = Game.level && TILESETS[Game.level.tileset];
  return (ts && ts.theme[kind]) || 'jungle';
}

Themes.vine.jungle = {
  cap() {},
  seg(ctx, x, y, i) {
    ctx.fillStyle = '#145018'; ctx.fillRect(x - 1, y, 3, 2);
    ctx.fillStyle = '#3fa34d'; ctx.fillRect(x, y, 1, 2);
    if (i % 6 === 3) {
      const side = (i / 6) % 2 ? 1 : -1;
      for (let k = 0; k < 6; k++) {
        const w = k === 0 || k === 5 ? 1 : 3;
        ctx.fillStyle = '#145018'; ctx.fillRect(x + side * (k + 1) - (w > 1 ? 1 : 0), y + k * 1.5 | 0, w, 2);
        if (w > 1) { ctx.fillStyle = k % 2 ? '#4cd23c' : '#7be85a'; ctx.fillRect(x + side * (k + 1), y + (k * 1.5 | 0), 1, 2); }
      }
    }
  },
};

Themes.vine.rope = {
  cap(ctx, x, y) {
    ctx.fillStyle = '#4a3410'; ctx.fillRect(x - 5, y - 4, 10, 4);
    ctx.fillStyle = '#c9a860'; ctx.fillRect(x - 4, y - 3, 8, 2);
    ctx.fillStyle = '#ffe9a0'; ctx.fillRect(x - 1, y - 3, 2, 2);
  },
  seg(ctx, x, y, i, n) {
    ctx.fillStyle = '#4a3410'; ctx.fillRect(x - 2, y, 4, 2);
    ctx.fillStyle = (i >> 1) % 2 ? '#e8d090' : '#b89850'; ctx.fillRect(x - 1, y, 2, 2);
    ctx.fillStyle = '#fff2c0'; ctx.fillRect(x - (i % 2), y, 1, 1);
    if (i % 9 === 4) { ctx.fillStyle = '#4a3410'; ctx.fillRect(x - 3, y, 6, 3); ctx.fillStyle = '#c9a860'; ctx.fillRect(x - 2, y + 1, 4, 1); }
    if (i === n) { ctx.fillStyle = '#4a3410'; ctx.fillRect(x - 3, y + 2, 6, 2); ctx.fillStyle = '#e8d090'; ctx.fillRect(x - 2, y + 2, 1, 2); ctx.fillRect(x + 1, y + 2, 1, 2); }
  },
};

Themes.vine.cable = {
  cap(ctx, x, y) {
    ctx.fillStyle = '#161a2c'; ctx.fillRect(x - 4, y - 4, 8, 4);
    ctx.fillStyle = '#8a93a8'; ctx.fillRect(x - 3, y - 3, 6, 2);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 1, y - 3, 2, 2);
  },
  seg(ctx, x, y, i) {
    ctx.fillStyle = '#161a2c'; ctx.fillRect(x - 1, y, 3, 2);
    ctx.fillStyle = i % 4 < 2 ? '#c0c8d8' : '#8a93a8'; ctx.fillRect(x, y, 1, 2);
    if (i % 8 === 4) {
      ctx.fillStyle = '#161a2c'; ctx.fillRect(x - 3, y, 7, 3);
      ctx.fillStyle = i % 16 === 4 ? '#ffd23f' : '#ff4fd8'; ctx.fillRect(x - 2, y + 1, 5, 1);
      ctx.fillStyle = '#4fe0ff'; ctx.fillRect(x - 1, y, 3, 1);
    }
  },
};

Themes.vine.root = {
  cap(ctx, x, y) {
    ctx.fillStyle = '#2a1808'; ctx.fillRect(x - 5, y - 4, 10, 4);
    ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x - 4, y - 3, 8, 3);
    ctx.fillStyle = '#b8843f'; ctx.fillRect(x - 4, y - 3, 3, 1);
    ctx.fillStyle = '#2a1808'; ctx.fillRect(x - 7, y - 1, 3, 2); ctx.fillRect(x + 4, y - 1, 3, 2);
  },
  seg(ctx, x, y, i) {
    const o = i % 12 < 3 ? 1 : 0;
    ctx.fillStyle = '#2a1808'; ctx.fillRect(x - 2 + o, y, 5, 2);
    ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x - 1 + o, y, 3, 2);
    ctx.fillStyle = '#c28c4a'; ctx.fillRect(x - 1 + o, y, 1, 2);
    if (i % 5 === 2) {
      const side = (i / 5) % 2 ? 1 : -1;
      ctx.fillStyle = '#6a4420';
      for (let k = 1; k <= 4; k++) ctx.fillRect(x + side * (2 + k) + o, y + k, 1, 1);
      ctx.fillStyle = '#b8843f'; ctx.fillRect(x + side * 3 + o, y + 1, 1, 1);
    }
  },
};

Themes.vine.ribbon = {
  cap(ctx, x, y) {
    ctx.fillStyle = '#7a3a5a'; ctx.fillRect(x - 6, y - 5, 5, 5); ctx.fillRect(x + 1, y - 5, 5, 5);
    ctx.fillStyle = '#ff9fc4'; ctx.fillRect(x - 5, y - 4, 3, 3); ctx.fillRect(x + 2, y - 4, 3, 3);
    ctx.fillStyle = '#ff4f90'; ctx.fillRect(x - 1, y - 4, 2, 4);
  },
  seg(ctx, x, y, i, n, t) {
    const sx = x + Math.round(Math.sin(i / 2.5 + t.x) * 1.5);
    ctx.fillStyle = '#7a3a5a'; ctx.fillRect(sx - 2, y, 5, 2);
    ctx.fillStyle = (i >> 2) % 2 ? '#ff9fc4' : '#ffd0e4'; ctx.fillRect(sx - 1, y, 3, 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(sx - 1, y, 1, 1);
    if (i % 6 === 3) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(sx + 3, y, 1, 1); ctx.fillStyle = '#4fc3ff'; ctx.fillRect(sx - 3, y + 1, 1, 1); }
  },
};

Themes.log.jungle = (ctx, px, py, first, last) => {
  ctx.fillStyle = '#3a2810'; ctx.fillRect(px, py, TS, 11);
  ctx.fillStyle = '#8b5a2b'; ctx.fillRect(px, py + 1, TS, 9);
  ctx.fillStyle = '#b8843f'; ctx.fillRect(px, py + 1, TS, 2);
  ctx.fillStyle = '#5a3a1a'; ctx.fillRect(px, py + 7, TS, 3);
  ctx.fillStyle = '#6a4420'; ctx.fillRect(px + 3, py + 4, 5, 1); ctx.fillRect(px + 10, py + 5, 4, 1);
  if (first) { ctx.fillStyle = '#e0c890'; ctx.fillRect(px, py + 1, 4, 9); ctx.fillStyle = '#b8945a'; ctx.fillRect(px + 1, py + 3, 2, 4); }
  if (last) { ctx.fillStyle = '#e0c890'; ctx.fillRect(px + TS - 4, py + 1, 4, 9); ctx.fillStyle = '#b8945a'; ctx.fillRect(px + TS - 3, py + 3, 2, 4); }
  ctx.fillStyle = '#4cd23c'; ctx.fillRect(px + 6, py - 1, 3, 1);
};

Themes.log.driftwood = (ctx, px, py, first, last) => {
  ctx.fillStyle = '#6a5a3a'; ctx.fillRect(px, py, TS, 11);
  ctx.fillStyle = '#cdbf9a'; ctx.fillRect(px, py + 1, TS, 9);
  ctx.fillStyle = '#ece2c4'; ctx.fillRect(px, py + 1, TS, 2);
  ctx.fillStyle = '#a89a78'; ctx.fillRect(px, py + 7, TS, 3);
  ctx.fillStyle = '#8a7a58'; ctx.fillRect(px + 2, py + 4, 6, 1); ctx.fillRect(px + 10, py + 5, 4, 1); ctx.fillRect(px + 5, py + 6, 3, 1);
  if (first) { ctx.fillStyle = '#efe6cc'; ctx.fillRect(px, py + 1, 4, 9); ctx.fillStyle = '#bfae88'; ctx.fillRect(px + 1, py + 3, 2, 4); }
  if (last) { ctx.fillStyle = '#efe6cc'; ctx.fillRect(px + TS - 4, py + 1, 4, 9); ctx.fillStyle = '#bfae88'; ctx.fillRect(px + TS - 3, py + 3, 2, 4); }
  ctx.fillStyle = '#b0a470'; ctx.fillRect(px + 6, py - 1, 3, 1);
};

Themes.log.girder = (ctx, px, py, first, last) => {
  ctx.fillStyle = '#161a2c'; ctx.fillRect(px, py, TS, 11);
  ctx.fillStyle = '#aab2c0'; ctx.fillRect(px, py + 1, TS, 3);
  ctx.fillStyle = '#e0e6f2'; ctx.fillRect(px, py + 1, TS, 1);
  ctx.fillStyle = '#5a6480'; ctx.fillRect(px, py + 4, TS, 4);
  ctx.fillStyle = '#161a2c'; ctx.fillRect(px + 3, py + 5, 3, 2); ctx.fillRect(px + 10, py + 5, 3, 2);
  ctx.fillStyle = '#8a93a8'; ctx.fillRect(px, py + 8, TS, 2);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(px + 2, py + 2, 1, 1); ctx.fillRect(px + 9, py + 2, 1, 1);
  if (first) { ctx.fillStyle = '#c0c8d8'; ctx.fillRect(px, py + 1, 2, 9); }
  if (last) { ctx.fillStyle = '#c0c8d8'; ctx.fillRect(px + TS - 2, py + 1, 2, 9); }
};

Themes.log.timber = (ctx, px, py, first, last) => {
  ctx.fillStyle = '#1a1030'; ctx.fillRect(px, py, TS, 11);
  ctx.fillStyle = '#7a5a3c'; ctx.fillRect(px, py + 1, TS, 9);
  ctx.fillStyle = '#a07e52'; ctx.fillRect(px, py + 1, TS, 2);
  ctx.fillStyle = '#4a3422'; ctx.fillRect(px, py + 7, TS, 3);
  ctx.fillStyle = '#5a4430'; ctx.fillRect(px + 4, py + 4, 4, 1); ctx.fillRect(px + 9, py + 5, 3, 1);
  ctx.fillStyle = '#3a3a4e'; ctx.fillRect(px + 12, py + 1, 2, 9);
  ctx.fillStyle = '#aab2c0'; ctx.fillRect(px + 12, py + 2, 1, 1); ctx.fillRect(px + 12, py + 7, 1, 1);
  if (first) { ctx.fillStyle = '#b89a6a'; ctx.fillRect(px, py + 1, 4, 9); ctx.fillStyle = '#8a6c42'; ctx.fillRect(px + 1, py + 3, 2, 4); }
  if (last) { ctx.fillStyle = '#b89a6a'; ctx.fillRect(px + TS - 4, py + 1, 4, 9); ctx.fillStyle = '#8a6c42'; ctx.fillRect(px + TS - 3, py + 3, 2, 4); }
  ctx.fillStyle = '#5a6a58'; ctx.fillRect(px + 5, py - 1, 3, 1);
};

Themes.log.roll = (ctx, px, py, first, last) => {
  ctx.fillStyle = '#7a3a5a'; ctx.fillRect(px, py, TS, 11);
  ctx.fillStyle = '#e8b878'; ctx.fillRect(px, py + 1, TS, 9);
  ctx.fillStyle = '#8a4a3a'; ctx.fillRect(px, py + 1, TS, 3);
  ctx.fillStyle = '#b8884a'; ctx.fillRect(px, py + 8, TS, 2);
  ctx.fillStyle = '#fff6e0'; ctx.fillRect(px, py + 5, TS, 2);
  ctx.fillStyle = '#ff9fc4'; ctx.fillRect(px + 2, py + 2, 1, 1); ctx.fillStyle = '#ffd23f'; ctx.fillRect(px + 7, py + 1, 1, 1);
  ctx.fillStyle = '#4fc3ff'; ctx.fillRect(px + 12, py + 2, 1, 1);
  if (first) { ctx.fillStyle = '#fff6e0'; ctx.fillRect(px, py + 1, 4, 9); ctx.fillStyle = '#e8b878'; ctx.fillRect(px + 1, py + 3, 2, 1); ctx.fillRect(px + 2, py + 4, 1, 3); ctx.fillRect(px + 1, py + 7, 2, 1); }
  if (last) { ctx.fillStyle = '#fff6e0'; ctx.fillRect(px + TS - 4, py + 1, 4, 9); ctx.fillStyle = '#e8b878'; ctx.fillRect(px + TS - 3, py + 3, 2, 1); ctx.fillRect(px + TS - 3, py + 4, 1, 3); ctx.fillRect(px + TS - 3, py + 7, 2, 1); }
  ctx.fillStyle = '#ff4f90'; ctx.fillRect(px + 6, py - 1, 3, 1);
};

Themes.plat.jungle = (g) => {
  g.fillStyle = '#7a4a1a'; g.fillRect(0, 4, TS, 6);
  g.fillStyle = '#a8742f';
  for (let x = 0; x < TS; x += 4) g.fillRect(x, 5 + (x % 8 ? 1 : 0), 2, 2);
  g.fillStyle = '#5a3410';
  for (let x = 0; x < TS; x += 4) { g.fillRect(x, 10, 2, 1); g.fillRect(x + 2, 11, 2, 1); }
  g.fillStyle = '#4cd23c'; g.fillRect(0, 0, TS, 5);
  g.fillStyle = '#9af08a';
  for (let x = 0; x < TS; x += 4) g.fillRect(x, 0, 2, 5);
  g.fillStyle = '#1f7a2a'; g.fillRect(0, 4, TS, 1);
  g.fillStyle = '#145018'; g.fillRect(0, 5, TS, 1);
};

Themes.plat.boardwalk = (g, t) => {
  g.fillStyle = '#c89a58'; g.fillRect(0, 4, TS, 6);
  g.fillStyle = '#e0b878'; g.fillRect(0, 5, TS, 1);
  g.fillStyle = '#8a6030'; g.fillRect(0, 6, TS, 1); g.fillRect(7, 5, 1, 5);
  g.fillStyle = '#5a4018';
  g.fillRect(2, 8, 1, 1); g.fillRect(5, 8, 1, 1); g.fillRect(10, 8, 1, 1); g.fillRect(13, 8, 1, 1);
  g.fillStyle = '#8a6030'; g.fillRect(0, 10, TS, 1);
  g.fillStyle = '#5a4018';
  for (let x = 0; x < TS; x += 4) g.fillRect(x + 2, 11, 2, 1);
  g.fillStyle = t.grass; g.fillRect(0, 1, TS, 4);
  g.fillStyle = '#b8aa6a';
  for (let x = 1; x < TS; x += 4) g.fillRect(x, 0, 1, 2);
  g.fillStyle = t.grassDark; g.fillRect(0, 4, TS, 1);
  g.fillStyle = t.outline; g.fillRect(0, 5, TS, 1);
};

Themes.plat.grate = (g) => {
  g.fillStyle = '#aab2c0'; g.fillRect(0, 0, TS, 4);
  g.fillStyle = '#e0e6f2'; g.fillRect(0, 0, TS, 1);
  g.fillStyle = '#5a6480'; g.fillRect(0, 3, TS, 1);
  g.fillStyle = '#161a2c'; g.fillRect(0, 4, TS, 1);
  g.fillStyle = '#ffd23f'; g.fillRect(7, 1, 2, 1);
  for (let x = 0; x < TS; x++) {
    const y = 5 + Math.floor(Math.abs((x % 8) - 4) * 1.25);
    g.fillStyle = '#8a93a8'; g.fillRect(x, y, 1, 2);
  }
  g.fillStyle = '#5a6480'; g.fillRect(0, 5, 1, 5); g.fillRect(8, 5, 1, 5);
  g.fillStyle = '#5a6480'; g.fillRect(0, 10, TS, 2);
  g.fillStyle = '#161a2c'; g.fillRect(0, 11, TS, 1);
};

Themes.plat.shelf = (g) => {
  g.fillStyle = '#5a4a7a'; g.fillRect(0, 5, TS, 5);
  g.fillStyle = '#b8a8d8'; g.fillRect(0, 0, TS, 2);
  g.fillStyle = '#8a7aaa'; g.fillRect(0, 2, TS, 3);
  g.fillStyle = '#9a8aba';
  for (let x = 0; x < TS; x += 5) g.fillRect(x + 1, 3, 2, 1);
  g.fillStyle = '#5a6a58'; g.fillRect(3, 0, 3, 1); g.fillRect(11, 0, 2, 1);
  g.fillStyle = '#1a1030'; g.fillRect(0, 5, TS, 1);
  g.fillStyle = '#6a5a8a';
  for (let x = 2; x < TS; x += 6) g.fillRect(x, 6, 3, 1);
  g.fillStyle = '#4a3a66';
  for (let x = 0; x < TS; x += 5) { g.fillRect(x, 10, 3, 2); g.fillRect(x + 1, 12, 1, 1); }
};

Themes.plat.wafer = (g) => {
  g.fillStyle = '#e8b060'; g.fillRect(0, 5, TS, 7);
  g.fillStyle = '#b8782c';
  g.fillRect(0, 7, TS, 1); g.fillRect(0, 10, TS, 1);
  for (let x = 0; x < TS; x += 4) g.fillRect(x, 6, 1, 6);
  g.fillStyle = '#f6d08c';
  for (let x = 1; x < TS; x += 4) { g.fillRect(x, 8, 2, 1); }
  g.fillStyle = '#8a5a1c'; g.fillRect(0, 11, TS, 1);
  g.fillStyle = '#fff6f0'; g.fillRect(0, 0, TS, 5);
  g.fillStyle = '#ffffff';
  for (let x = 0; x < TS; x += 4) g.fillRect(x, 0, 2, 4);
  g.fillStyle = '#f6c9d9'; g.fillRect(0, 4, TS, 1);
  g.fillStyle = '#7a3a5a'; g.fillRect(0, 5, TS, 1);
};

Themes.mplat.jungle = (ctx, x, y, w) => {
  ctx.fillStyle = '#3a2810'; ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x + 1, y + 1, w - 2, 8);
  ctx.fillStyle = '#b8843f'; ctx.fillRect(x + 1, y + 1, w - 2, 2);
  ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x + 1, y + 6, w - 2, 3);
  ctx.fillStyle = '#6a4420';
  for (let i = 6; i < w - 8; i += 9) ctx.fillRect(x + i, y + 4, 5, 1);
  ctx.fillStyle = '#e0c890'; ctx.fillRect(x, y + 1, 4, 8); ctx.fillRect(x + w - 4, y + 1, 4, 8);
  ctx.fillStyle = '#b8945a'; ctx.fillRect(x + 1, y + 3, 2, 4); ctx.fillRect(x + w - 3, y + 3, 2, 4);
  ctx.fillStyle = '#3a2810'; ctx.fillRect(x, y, 4, 1); ctx.fillRect(x, y + 9, 4, 1);
  ctx.fillRect(x + w - 4, y, 4, 1); ctx.fillRect(x + w - 4, y + 9, 4, 1);
  ctx.fillStyle = '#4cd23c';
  for (let i = 8; i < w - 8; i += 14) ctx.fillRect(x + i, y - 1, 3, 1);
};

Themes.mplat.raft = (ctx, x, y, w) => {
  ctx.fillStyle = '#4a3a10'; ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = '#d8c060'; ctx.fillRect(x + 1, y + 1, w - 2, 3); ctx.fillRect(x + 1, y + 5, w - 2, 3);
  ctx.fillStyle = '#f0e088'; ctx.fillRect(x + 1, y + 1, w - 2, 1); ctx.fillRect(x + 1, y + 5, w - 2, 1);
  ctx.fillStyle = '#8a7a28'; ctx.fillRect(x + 1, y + 3, w - 2, 1); ctx.fillRect(x + 1, y + 7, w - 2, 1);
  for (let i = 9; i < w - 4; i += 12) { ctx.fillRect(x + i, y + 1, 1, 3); ctx.fillRect(x + i + 5, y + 5, 1, 3); }
  ctx.fillRect(x + 1, y + 8, w - 2, 1);
  for (const lx of [x + 5, x + w - 8]) {
    ctx.fillStyle = '#e8d8a8'; ctx.fillRect(lx, y, 3, 10);
    ctx.fillStyle = '#8a6a30';
    for (let k = 1; k < 10; k += 3) ctx.fillRect(lx, y + k, 3, 1);
  }
  ctx.fillStyle = '#b0a470';
  for (let i = 8; i < w - 8; i += 14) ctx.fillRect(x + i, y - 1, 2, 1);
};

Themes.mplat.lift = (ctx, x, y, w) => {
  ctx.fillStyle = '#161a2c'; ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = '#c0c8d8'; ctx.fillRect(x + 1, y + 1, w - 2, 2);
  ctx.fillStyle = '#5a6480'; ctx.fillRect(x + 1, y + 3, w - 2, 5);
  for (let r = 0; r < 4; r++) for (let c = 1; c < w - 1; c++) {
    ctx.fillStyle = ((c + r) >> 2) % 2 ? '#1a1a22' : '#ffd23f';
    ctx.fillRect(x + c, y + 4 + r, 1, 1);
  }
  ctx.fillStyle = '#2a3050'; ctx.fillRect(x + 1, y + 8, w - 2, 1);
  ctx.fillStyle = '#4fe0ff';
  for (let i = 6; i < w - 6; i += 12) ctx.fillRect(x + i, y + 8, 2, 1);
  ctx.fillStyle = '#ff4fd8'; ctx.fillRect(x + 1, y + 1, 1, 1); ctx.fillRect(x + w - 2, y + 1, 1, 1);
};

Themes.mplat.gondola = (ctx, x, y, w) => {
  const top = y - 9, mid = x + (w >> 1);
  ctx.fillStyle = '#aab2c0';
  for (let k = 0; k < 9; k++) {
    const f = k / 8;
    ctx.fillRect(Math.round(x + 3 + (mid - x - 3) * f), y - 1 - k, 1, 1);
    ctx.fillRect(Math.round(x + w - 4 + (mid - x - w + 4) * f), y - 1 - k, 1, 1);
  }
  ctx.fillStyle = '#161a2c'; ctx.fillRect(mid - 2, top - 2, 5, 4);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(mid - 1, top - 1, 3, 2);
  ctx.fillStyle = '#161a2c'; ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = '#ff4fd8'; ctx.fillRect(x + 1, y + 1, w - 2, 2);
  ctx.fillStyle = '#ffa0ee'; ctx.fillRect(x + 1, y + 1, w - 2, 1);
  ctx.fillStyle = '#2a2050'; ctx.fillRect(x + 1, y + 3, w - 2, 4);
  for (let i = 4; i < w - 6; i += 8) { ctx.fillStyle = (i >> 3) % 2 ? '#4fe0ff' : '#ffe86a'; ctx.fillRect(x + i, y + 4, 4, 2); }
  ctx.fillStyle = '#7a2a8a'; ctx.fillRect(x + 1, y + 7, w - 2, 2);
  ctx.fillStyle = '#4fe0ff'; ctx.fillRect(x + 2, y + 8, 1, 1); ctx.fillRect(x + w - 3, y + 8, 1, 1);
};

Themes.mplat.slab = (ctx, x, y, w) => {
  ctx.fillStyle = '#1a1030'; ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = '#6a5a8a'; ctx.fillRect(x + 1, y + 1, w - 2, 8);
  ctx.fillStyle = '#b8a8d8'; ctx.fillRect(x + 1, y + 1, w - 2, 2);
  ctx.fillStyle = '#4a3a66'; ctx.fillRect(x + 1, y + 6, w - 2, 3);
  ctx.fillStyle = '#8a7aaa';
  for (let i = 8; i < w - 8; i += 11) ctx.fillRect(x + i, y + 4, 4, 1);
  ctx.fillStyle = '#1a1030';
  for (let i = 10; i < w - 6; i += 17) { ctx.fillRect(x + i, y + 3, 1, 3); ctx.fillRect(x + i + 1, y + 6, 1, 2); }
  ctx.fillStyle = '#3a3a4e'; ctx.fillRect(x, y + 1, 3, 8); ctx.fillRect(x + w - 3, y + 1, 3, 8);
  ctx.fillStyle = '#aab2c0'; ctx.fillRect(x + 1, y + 2, 1, 1); ctx.fillRect(x + w - 2, y + 2, 1, 1); ctx.fillRect(x + 1, y + 7, 1, 1); ctx.fillRect(x + w - 2, y + 7, 1, 1);
  ctx.fillStyle = '#5a6a58'; ctx.fillRect(x + 7, y - 1, 3, 1);
};

Themes.mplat.saucer = (ctx, x, y, w) => {
  ctx.fillStyle = '#7a3a5a'; ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = '#fff6f0'; ctx.fillRect(x + 1, y + 1, w - 2, 3);
  ctx.fillStyle = '#f6c9d9'; ctx.fillRect(x + 1, y + 4, w - 2, 3);
  ctx.fillStyle = '#d9a0b8'; ctx.fillRect(x + 1, y + 7, w - 2, 2);
  ctx.fillStyle = '#ffd23f';
  for (let i = 4; i < w - 4; i += 8) ctx.fillRect(x + i, y + 5, 2, 1);
  ctx.fillStyle = '#ffffff';
  for (let i = 4; i < w - 6; i += 8) ctx.fillRect(x + i, y - 1, 4, 1);
  ctx.fillStyle = '#ff4f90'; ctx.fillRect(x + (w >> 1), y - 2, 2, 2);
};

// Kolce rysują się tym samym kaflem '^' (16 × 9 px, hitbox w game.js); motyw zmienia tylko obrazek. Brak motywu = klasyczne kolce.
Themes.spike.stars = () => {
  const star = [
    '...oo...',
    '..owwo..',
    '..owyo..',
    'oowwyyoo',
    'owwyyyyo',
    '.oyyyyo.',
    '.oyooyo.',
    'oyo..oyo',
    'oo....oo',
  ];
  return makeSprite(star.map(r => r + r), 16, 9, { o: '#14141e', w: '#fff4b8', y: '#ffd23f' });
};

const FALL_PAL = {
  jungle: { base: '#2f6be0', f0: '#ffffff', f1: '#9fd0ff', f2: '#3f86f0', dot: '#1f4ab8', edge: '#1f3a9c' },
  neon: { base: '#1a2a5a', f0: '#4fe8e8', f1: '#2f9ad0', f2: '#2a4a8a', dot: '#ff4fd8', edge: '#0d0b2a' },
  cave: { base: '#16264a', f0: '#9fc4e8', f1: '#5f8fc8', f2: '#2c4f8a', dot: '#0d1830', edge: '#0d0b2a' },
  cream: { base: '#f6c9d9', f0: '#ffffff', f1: '#fff6f0', f2: '#ffe0ec', dot: '#d9a0b8', edge: '#7a3a5a' },
};
for (const k of Object.keys(FALL_PAL)) Themes.fall[k] = FALL_PAL[k];
