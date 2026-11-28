const Intro = (() => {
  const SCENES = [
    { lines: ['Dzień urodzin Ostrego!', 'Na gości czeka już tort z 11 świeczkami.'], draw: sceneTable },
    { lines: ['Nagle wpada King Kong, porywa tort i ucieka!', 'Biedny Ostry został z pustym stołem.'], draw: sceneGrab },
    { lines: ['Kong wspina się na szczyt Wieży Torciakowej,', 'a świeczki rozsypały się po 11 światach.'], draw: sceneTower },
    { lines: ['Curly i Prosty pomogą Ostremu!', 'Odzyskajcie tort i wszystkie świeczki!'], draw: sceneChase },
  ];

  const OSTRY_ROWS = [
    '......yy........',
    '.....kyyk.......',
    '.....kmmk.......',
    '....kmmwmk......',
    '...kmwmmmmk.....',
    '..kmmmmwmmmk....',
    '..kkkkkkkkkk....',
    '..khhhhhhhhk....',
    '.khhhhhhhhhhk...',
    '.khooooooohhk...',
    '.kooeooeooook...',
    '.kooooooooook...',
    '..koooommoook...',
    '...kooooook.....',
    '...kkbbbbkk.....',
    '..kbbbbbbbbk....',
    '.kobbbbbbbbok...',
    '.kobbbbbbbbok...',
    '..kkbbbbbbkk....',
    '...kbbkkbbk.....',
    '...kBBk.kBBk....',
    '...kBBk.kBBk....',
    '..kkkkk.kkkkk...',
  ];

  const ostryCache = {};
  function ostryPose(face = 'normal', body = 'stand') {
    const key = face + '/' + body;
    if (ostryCache[key]) return ostryCache[key];
    const rows = OSTRY_ROWS.map(r => r.padEnd(16, '.').split(''));
    const set = (x, y, c) => { rows[y][x] = c; };
    if (face === 'happy') {
      for (const x of [4, 7]) { set(x, 9, 'e'); set(x, 10, 'o'); }
      for (let x = 4; x <= 8; x++) set(x, 11, 'e');
      set(5, 12, 'R'); set(6, 12, 'R'); set(7, 12, 'R'); set(4, 12, 'o'); set(8, 12, 'o');
      set(3, 11, 'm'); set(9, 11, 'm');
    } else if (face === 'angry') {
      for (let y = 9; y <= 13; y++) for (let x = 2; x <= 11; x++) if (rows[y][x] === 'o') rows[y][x] = 'r';
      set(3, 9, 'k'); set(4, 9, 'k'); set(7, 9, 'k'); set(8, 9, 'k');
      set(4, 10, 'e'); set(7, 10, 'e');
      for (let x = 4; x <= 8; x++) set(x, 12, 'k');
      set(3, 13, 'k'); set(9, 13, 'k');
    }
    if (body === 'up') {
      set(2, 16, 'b'); set(2, 17, 'b'); set(11, 16, 'b'); set(11, 17, 'b');
      set(1, 15, 'o'); set(0, 14, 'o'); set(0, 13, 'o'); set(0, 12, 'o');
      set(12, 15, 'o'); set(13, 14, 'o'); set(13, 13, 'o'); set(13, 12, 'o');
    } else if (body === 'fist') {
      set(2, 16, 'b'); set(2, 17, 'b'); set(11, 16, 'b'); set(11, 17, 'b');
      set(1, 15, 'o'); set(0, 14, 'o'); set(0, 13, 'o'); set(1, 13, 'o');
      set(12, 15, 'o'); set(13, 14, 'o'); set(13, 13, 'o'); set(12, 13, 'o');
    } else if (body.startsWith('run')) {
      const legs = {
        run1: ['..kbbkkkkbbk....', '.kBBk....kBBk...', 'kBBk......kBBk..', 'kkkk......kkkkk.'],
        run2: ['...kbbbbbbk.....', '...kBBBBBBk.....', '...kBBBBBBk.....', '..kkkkkkkkkk....'],
        run3: ['...kbbkkbbk.....', '....kBBkkBBk....', '.....kBBBBk.....', '....kkkkkkkk....'],
      }[body];
      for (let k = 0; k < 4; k++) rows[19 + k] = legs[k].padEnd(16, '.').split('');
      const up = body === 'run1';
      set(2, 16, 'b'); set(2, 17, 'b'); set(11, 16, 'b'); set(11, 17, 'b');
      if (up) { set(1, 15, 'o'); set(0, 14, 'o'); set(12, 17, 'o'); set(12, 18, 'o'); }
      else if (body === 'run3') { set(12, 15, 'o'); set(13, 14, 'o'); set(1, 17, 'o'); set(1, 18, 'o'); }
      else { set(1, 17, 'o'); set(12, 17, 'o'); }
    }
    ostryCache[key] = makeSprite(rows.map(r => r.join('')), 16, 24);
    return ostryCache[key];
  }
  function ostrySprite() { return ostryPose('normal', 'stand'); }

  let kong = null;
  function kongSprite() {
    if (kong) return kong;
    const c = document.createElement('canvas');
    c.width = 32; c.height = 48;
    const g = c.getContext('2d');
    const r = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const FUR = '#3d2b1f', DARK = '#26190f', LIGHT = '#5c4331', SKIN = '#c9a07a';
    r(DARK, 8, 1, 16, 14); r(FUR, 9, 2, 14, 12);
    r(DARK, 6, 6, 3, 5); r(DARK, 23, 6, 3, 5); r(SKIN, 7, 7, 2, 3); r(SKIN, 23, 7, 2, 3);
    r(SKIN, 11, 6, 10, 8); r(DARK, 11, 5, 10, 2);
    r('#fff', 12, 8, 3, 2); r('#fff', 17, 8, 3, 2); r('#111', 13, 8, 2, 2); r('#111', 17, 8, 2, 2);
    r(DARK, 15, 10, 1, 2); r('#7a4a3a', 12, 12, 8, 2); r('#fff', 13, 12, 1, 1); r('#fff', 15, 12, 1, 1); r('#fff', 17, 12, 1, 1); r('#fff', 19, 12, 1, 1);
    r(DARK, 3, 15, 26, 21); r(FUR, 4, 16, 24, 19);
    r(LIGHT, 10, 17, 12, 14); r(SKIN, 12, 19, 8, 9); r(DARK, 15, 19, 2, 9);
    r(DARK, 0, 17, 6, 22); r(FUR, 1, 18, 4, 20); r(DARK, 26, 17, 6, 22); r(FUR, 27, 18, 4, 20);
    r(SKIN, 0, 38, 6, 5); r(SKIN, 26, 38, 6, 5);
    r(DARK, 8, 35, 7, 12); r(FUR, 9, 36, 5, 10); r(DARK, 17, 35, 7, 12); r(FUR, 18, 36, 5, 10);
    r(DARK, 6, 45, 10, 3); r(DARK, 16, 45, 10, 3);
    kong = c;
    return kong;
  }

  function sky(ctx, top, bottom) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  function cake(ctx, x, y, scale, candles) {
    const w = 64 * scale, h = 22 * scale;
    ctx.fillStyle = '#5a3410'; ctx.fillRect(x - 2, y + h - 2, w + 4, 6);
    ctx.fillStyle = '#f6c9d9'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#ff7fb0'; ctx.fillRect(x, y, w, 6 * scale);
    for (let i = 0; i < w; i += 6) ctx.fillRect(x + i, y + 6 * scale, 3, 3 * scale);
    ctx.fillStyle = '#7a3a5a'; ctx.fillRect(x, y + h - 3, w, 3);
    for (let i = 0; i < candles; i++) {
      const cx = x + 4 + Math.round(i * (w - 10) / Math.max(1, candles - 1));
      ctx.fillStyle = i % 2 ? '#7fd6ff' : '#ffd23f'; ctx.fillRect(cx, y - 10, 3, 10);
      ctx.fillStyle = Math.floor(Date.now() / 120 + i) % 2 ? '#ff9f2a' : '#ffd23f'; ctx.fillRect(cx, y - 14, 3, 4);
    }
  }

  function sceneTable(ctx, t) {
    sky(ctx, '#2a1a5a', '#5a2a7a');
    ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 12; i++) ctx.fillRect(10 + i * 32, 8 + (i % 2) * 6, 3, 3);
    ctx.fillStyle = '#7a4a1a'; ctx.fillRect(0, 130, W, 40);
    ctx.fillStyle = '#9a6a2a'; ctx.fillRect(0, 130, W, 4);
    cake(ctx, 160, 108, 1, Math.min(11, Math.floor(t / 6)));
    ctx.drawImage(Sprites.curly.standR, 70, 108, 40, 48);
    ctx.drawImage(Sprites.prosty.standL, 280, 108, 40, 48);
    const hop = Math.round(Math.abs(Math.sin(t * 0.22)) * 7);
    ctx.drawImage(ostryPose('happy', Math.floor(t / 14) % 2 ? 'up' : 'stand'), 122, 112 - hop, 32, 48);
    if (t > 12) for (let k = 0; k < 3; k++) {
      const tw = (t * 0.1 + k * 2.1) % 6;
      if (tw < 3) drawText(ctx, '♪', 112 + k * 28, 96 - hop - Math.round(tw * 6), 8, '#ffd23f', 'center');
    }
  }

  function sceneGrab(ctx, t) {
    sky(ctx, '#2a1a5a', '#5a2a7a');
    ctx.fillStyle = '#7a4a1a'; ctx.fillRect(0, 130, W, 40);
    ctx.fillStyle = '#9a6a2a'; ctx.fillRect(0, 130, W, 4);
    const kx = t < 30 ? W + 20 - t * 5.2 : t < 44 ? 224 : 224 + (t - 44) * 4;
    if (t < 44) cake(ctx, 160, 108, 1, 11);
    else cake(ctx, 190 + (t - 44) * 4, 100, 1, 11);
    ctx.drawImage(Sprites.curly.standR, 70, 108, 40, 48);
    ctx.drawImage(Sprites.prosty.standL, 280, 108, 40, 48);
    const mad = t > 44;
    const shake = mad ? Math.round(Math.sin(t * 1.6) * 2) : 0;
    const jump = mad ? Math.round(Math.abs(Math.sin(t * 0.5)) * 5) : 0;
    ctx.drawImage(mad ? ostryPose('angry', 'fist') : ostryPose('happy', 'stand'), 122 + shake, 112 - jump, 32, 48);
    ctx.drawImage(kongSprite(), Math.round(kx), 84, 48, 72);
    if (mad) for (let k = 0; k < 3; k++) {
      const tw = (t * 0.12 + k * 1.7) % 4;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.8 - tw * 0.2).toFixed(2) + ')';
      ctx.fillRect(126 + k * 12 + Math.round(Math.sin(t * 0.3 + k) * 2), 108 - jump - Math.round(tw * 6), 4, 4);
    }
    if (t > 44) drawText(ctx, '#!?', 138 + shake, 94 - jump, 16, '#ff5050', 'center');
  }

  const WORLDS = [
    [24, 112, '#3fa34d'], [62, 88, '#3fa34d'], [100, 114, '#3fa34d'],
    [138, 84, '#f2d98a'], [172, 110, '#f2d98a'],
    [206, 80, '#8d5bd1'], [240, 108, '#8d5bd1'],
    [272, 76, '#7a808c'], [300, 106, '#7a808c'],
    [330, 86, '#ff9fc4'], [356, 66, '#ff9fc4'],
  ];
  const ARRIVE = i => 12 + i * 24;
  const FALL = 20;

  function planet(ctx, x, y, r, col) {
    for (let dy = -r; dy <= r; dy++) {
      const hw = Math.floor(Math.sqrt(r * r - dy * dy));
      ctx.fillStyle = col; ctx.fillRect(x - hw, y + dy, hw * 2 + 1, 1);
      if (dy > r / 3) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - hw, y + dy, hw * 2 + 1, 1); }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x - Math.floor(r / 2), y - Math.floor(r / 2), 3, 2);
  }

  function sceneTower(ctx, t) {
    sky(ctx, '#150c24', '#3a1a5a');
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 40; i++) {
      if ((i + Math.floor(t / 20)) % 7 === 0) continue;
      ctx.fillRect((i * 97) % W, (i * 53) % 150, 1, 1);
    }
    ctx.fillStyle = '#6a4a9a';
    for (let i = 0; i < WORLDS.length - 1; i++) {
      const [x0, y0] = WORLDS[i], [x1, y1] = WORLDS[i + 1];
      const n = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 4);
      for (let k = 1; k < n; k++) ctx.fillRect(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), 1, 1);
    }
    WORLDS.forEach(([x, y, col], i) => {
      const last = i === WORLDS.length - 1;
      const r = last ? 12 : 9;
      if (last) {
        ctx.fillStyle = '#f6c9d9'; ctx.fillRect(x - 5, y - r - 10, 10, 12);
        ctx.fillStyle = '#ff7fb0'; ctx.fillRect(x - 7, y - r - 13, 14, 4);
        ctx.fillStyle = '#d9a0b8'; ctx.fillRect(x - 5, y - r - 5, 10, 1);
      }
      planet(ctx, x, y, r, col);
      drawText(ctx, String(i + 1), x, y + r + 3, 8, '#aaa', 'center');
      const landed = t >= ARRIVE(i) + FALL;
      const falling = t >= ARRIVE(i) && !landed;
      if (landed || falling) {
        const k = falling ? (t - ARRIVE(i)) / FALL : 1;
        const top = y - r - 8;
        const cy = Math.round(-10 + (top + 10) * k * k);
        ctx.drawImage(Sprites.candle, x - 4, cy, 8, 8);
      }
    });
    const prog = Math.max(0, Math.min(WORLDS.length - 1, (t - 12) / 24));
    const i0 = Math.min(WORLDS.length - 2, Math.floor(prog)), f = prog - i0;
    const ox = WORLDS[i0][0] + (WORLDS[i0 + 1][0] - WORLDS[i0][0]) * f;
    const oy = WORLDS[i0][1] + (WORLDS[i0 + 1][1] - WORLDS[i0][1]) * f - 14 - Math.round(Math.abs(Math.sin(t * 0.25)) * 4);
    ctx.drawImage(kongSprite(), Math.round(ox - 8), Math.round(oy - 24), 16, 24);
    ctx.drawImage(Sprites.cake, Math.round(ox + 5), Math.round(oy - 16), 8, 8);
  }

  function sceneChase(ctx, t) {
    sky(ctx, '#1f3fe0', '#7fd6ff');
    ctx.fillStyle = '#1f5a3a'; ctx.fillRect(0, 120, W, 60);
    ctx.fillStyle = '#4cd23c'; ctx.fillRect(0, 150, W, 6);
    ctx.fillStyle = '#9a8460'; ctx.fillRect(0, 156, W, 60);
    const x = Math.min(100 + t * 1.6, 176);
    const stride = Math.floor(t / 5) % 4;
    const f = ['run1', 'run2', 'run3', 'run2'][stride];
    ctx.fillStyle = '#7a6a48';
    for (let i = 0; i < 12; i++) ctx.fillRect(((i * 40 - t * 4) % (W + 40) + W + 40) % (W + 40) - 20, 162 + (i % 3) * 10, 14, 2);
    ctx.fillStyle = '#2f7a3a';
    for (let i = 0; i < 6; i++) ctx.fillRect(((i * 80 - t * 2) % (W + 80) + W + 80) % (W + 80) - 40, 132, 30, 18);
    const bob = stride % 2 ? 0 : 2;
    ctx.drawImage(Sprites.curly[f + 'R'], x, 108 - bob, 40, 48);
    ctx.drawImage(Sprites.prosty[f + 'R'], x - 40, 108 - bob, 40, 48);
    ctx.drawImage(ostryPose('angry', f), x - 84, 108 - bob, 32, 48);
    ctx.drawImage(kongSprite(), x + 112, 84 - bob, 48, 72);
    ctx.drawImage(Sprites.cake, x + 128, 122 - bob, 24, 24);
    if (t > 40) drawText(ctx, 'ODDAWAJ TORT!', x - 60, 78 - bob, 8, '#ff5050', 'center');
  }

  let scene = 0, t = 0, typed = 0, onDone = null, active = false;

  function total() { return SCENES[scene].lines.join('').length; }

  function start(cb) { scene = 0; t = 0; typed = 0; onDone = cb; active = true; }
  function finish() { active = false; if (onDone) onDone(); }

  function update() {
    if (!active) return;
    t++;
    if (t % 2 === 0 && typed < total()) typed++;
    if (Engine.keyHit('Escape')) return finish();
    if (Engine.keyHit('Space') || Engine.keyHit('Enter')) {
      if (typed < total()) typed = total();
      else if (scene + 1 < SCENES.length) { scene++; t = 0; typed = 0; }
      else finish();
    }
  }

  function draw(ctx) {
    SCENES[scene].draw(ctx, t);
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(0, H - 56, W, 56);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(0, H - 57, W, 1);
    let left = typed;
    SCENES[scene].lines.forEach((line, i) => {
      const part = line.slice(0, Math.max(0, left));
      left -= line.length;
      drawText(ctx, part, 16, H - 46 + i * 14, 8, '#fff');
    });
    const done = typed >= total();
    if (done && Math.floor(Date.now() / 400) % 2) drawText(ctx, 'Spacja >', W - 14, H - 14, 8, '#ffd23f', 'right');
    drawText(ctx, (scene + 1) + '/' + SCENES.length + '   Esc - pomiń', 16, H - 14, 8, '#aaa');
  }

  return { start, update, draw, ostrySprite, ostryPose, kongSprite };
})();
