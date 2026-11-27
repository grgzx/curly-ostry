const Intro = (() => {
  const SCENES = [
    { lines: ['Dzień urodzin Ostrego!', 'Na stole stoi tort z 11 świeczkami.'], draw: sceneTable },
    { lines: ['Ale Ostry nagle zrobił się chciwy:', 'tort ma być TYLKO jego!'], draw: sceneGrab },
    { lines: ['Ucieka na szczyt Wieży Torteśki,', 'a świeczki sypią się po 11 światach.'], draw: sceneTower },
    { lines: ['Curly i Prosty ruszają w pościg.', 'Odzyskajcie wszystkie świeczki!'], draw: sceneChase },
  ];

  let ostry = null;
  function ostrySprite() {
    if (ostry) return ostry;
    ostry = makeSprite([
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
    ], 16, 24);
    return ostry;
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
    ctx.drawImage(ostrySprite(), 224, 112, 32, 48);
  }

  function sceneGrab(ctx, t) {
    sky(ctx, '#2a1a5a', '#5a2a7a');
    ctx.fillStyle = '#7a4a1a'; ctx.fillRect(0, 130, W, 40);
    ctx.fillStyle = '#9a6a2a'; ctx.fillRect(0, 130, W, 4);
    const run = Math.max(0, t - 40) * 3;
    const ox = 224 + run;
    const cx = 160 + Math.min(run, 1000);
    if (t < 40) cake(ctx, 160, 108, 1, 11);
    else cake(ctx, cx - 4, 108 - Math.min(10, (t - 40)), 1, 11);
    ctx.drawImage(Sprites.curly.standR, 70, 108, 40, 48);
    ctx.drawImage(Sprites.prosty.standL, 280, 108, 40, 48);
    ctx.drawImage(ostrySprite(), ox, 112, 32, 48);
    if (t > 40 && t < 80) drawText(ctx, '!', 85, 92, 24, '#ff7fb0', 'center');
  }

  function sceneTower(ctx, t) {
    sky(ctx, '#150c24', '#5a2a7a');
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 30; i++) ctx.fillRect((i * 97) % W, (i * 53) % 110, 1, 1);
    ctx.fillStyle = '#f6c9d9'; ctx.fillRect(W - 120, 40, 40, 170);
    ctx.fillStyle = '#ff7fb0'; ctx.fillRect(W - 126, 34, 52, 12);
    ctx.fillStyle = '#d9a0b8';
    for (let y = 60; y < 200; y += 24) ctx.fillRect(W - 120, y, 40, 3);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(W - 102, 18, 4, 16);
    ctx.fillStyle = '#ff9f2a'; ctx.fillRect(W - 102, 14, 4, 4);
    const cols = ['#3fa34d', '#f2d98a', '#555a66', '#8d5bd1', '#ff9fc4'];
    for (let i = 0; i < 5; i++) { ctx.fillStyle = cols[i]; ctx.fillRect(i * 56, 170, 56, 46); }
    for (let i = 0; i < 11; i++) {
      const x = 14 + i * 24;
      const y = ((t * 1.4 + i * 37) % 150) + 6;
      ctx.drawImage(Sprites.candle, x, Math.round(y), 8, 8);
    }
  }

  function sceneChase(ctx, t) {
    sky(ctx, '#1f3fe0', '#7fd6ff');
    ctx.fillStyle = '#1f5a3a'; ctx.fillRect(0, 120, W, 60);
    ctx.fillStyle = '#4cd23c'; ctx.fillRect(0, 150, W, 6);
    ctx.fillStyle = '#9a8460'; ctx.fillRect(0, 156, W, 60);
    const x = -40 + t * 2.4;
    const frames = ['run1', 'run2', 'run3', 'run2'];
    const f = frames[Math.floor(t / 5) % 4];
    ctx.drawImage(Sprites.curly[f + 'R'], x, 108, 40, 48);
    ctx.drawImage(Sprites.prosty[f + 'R'], x - 40, 108, 40, 48);
    ctx.drawImage(ostrySprite(), x + 130, 108, 32, 48);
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

  return { start, update, draw, get active() { return active; } };
})();
