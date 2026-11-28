const Finale = (() => {
  const UNIT = 10;
  const LINES = [
    { text: 'Sto lat, sto lat, niech żyje, żyje nam', syl: ['Sto', 'lat,', 'sto', 'lat,', 'niech', 'ży-', 'je,', 'ży-', 'je', 'nam'],
      n: [[67, 2], [64, 2], [67, 2], [64, 2], [67, 2], [69, 2], [67, 2], [65, 2], [64, 2], [65, 4]], chord: [48, 64] },
    { text: 'Sto lat, sto lat, niech żyje, żyje nam', syl: ['Sto', 'lat,', 'sto', 'lat,', 'niech', 'ży-', 'je,', 'ży-', 'je', 'nam'],
      n: [[65, 2], [62, 2], [65, 2], [62, 2], [65, 2], [67, 2], [65, 2], [64, 2], [62, 2], [64, 4]], chord: [43, 59] },
    { text: 'Jeszcze raz, jeszcze raz, niech żyje, żyje nam', syl: ['Jesz-', 'cze', 'raz,', 'jesz-', 'cze', 'raz,', 'niech', 'ży-', 'je,', 'ży-', 'je', 'nam'],
      n: [[67, 2], [67, 2], [64, 2], [67, 2], [67, 2], [64, 2], [67, 2], [72, 2], [71, 2], [69, 2], [68, 2], [69, 4]], chord: [48, 64] },
    { text: 'Niech żyje nam!', syl: ['Niech', 'ży-', 'je', 'nam!'],
      n: [[67, 2], [65, 2], [62, 2], [60, 8]], chord: [48, 64] },
  ];
  const CH = {
    C:  { root: 36, fifth: 43, tri: [60, 64, 67], pad: [48, 52, 55] },
    F:  { root: 41, fifth: 48, tri: [57, 60, 65], pad: [45, 48, 53] },
    G7: { root: 43, fifth: 38, tri: [59, 62, 65], pad: [47, 50, 53] },
    E7: { root: 40, fifth: 47, tri: [56, 59, 62], pad: [44, 47, 50] },
  };
  const HARMONY = [
    ['C', 'C', 'C', 'C', 'C', 'C', 'G7', 'G7', 'G7', 'G7'],
    ['G7', 'G7', 'G7', 'G7', 'G7', 'G7', 'C', 'C', 'C', 'C'],
    ['C', 'C', 'C', 'C', 'C', 'C', 'C', 'C', 'E7', 'E7', 'E7', 'E7'],
    ['G7', 'G7', 'G7', 'C'],
  ];
  const THANKS = 'Specjalne podziękowania dla szefa produkcji: Matiego';
  const STAGE = ['intro', 'sing', 'blow', 'fire'];
  let t, stage, line, noteI, noteT, lit, blowIdle, fw, parts, total, cast, onEnd, fanfareQ, giftInfo;

  const seq = [];
  LINES.forEach((l, li) => l.n.forEach((n, ni) => seq.push({ li, ni, m: n[0], d: n[1] })));

  function start(giftsTotal, end, gifts) {
    t = 0; stage = 0; line = 0; noteI = 0; noteT = 0; lit = 11; blowIdle = 0; fw = 0; parts = [];
    total = giftsTotal; onEnd = end; giftInfo = gifts || { levels: giftsTotal, minis: [] }; fanfareQ = [];
    cast = [
      { s: () => Sprites.curly.standR, w: 20, h: 24, x: -40, tx: 8 },
      { s: () => Sprites.prosty.standR, w: 20, h: 24, x: -80, tx: 50 },
      { s: () => Sprites.dachshund, w: 28, h: 14, x: -120, tx: 92 },
      { s: () => Sprites.jrt, w: 14, h: 11, x: W + 40, tx: 300 },
      { s: () => Sprites.frog, w: 12, h: 12, x: W + 80, tx: 328 },
      { s: () => Sprites.hedgehog, w: 14, h: 11, x: W + 120, tx: 352 },
      { s: () => Sprites.parrot, w: 12, h: 10, x: W + 160, tx: 320, fly: true },
    ];
  }

  function accompany(n, i, dur) {
    const c = CH[HARMONY[n.li][n.ni]];
    const last = n.d > 2;
    if (n.ni === 0 && n.li === 0 && i === 0) Audio_.hit('crash', 0.8);
    if (last) {
      Audio_.bass(c.root, dur);
      Audio_.pad(c.pad, dur * 1.1);
      Audio_.stab(c.tri, dur * 0.5);
      Audio_.hit('kick');
      if (n.li === LINES.length - 1) Audio_.hit('crash');
      return;
    }
    if (n.ni % 2 === 0) {
      Audio_.bass(n.ni % 4 === 0 ? c.root : c.fifth, dur * 0.8);
      Audio_.hit('kick', 0.9);
    } else {
      Audio_.stab(c.tri, dur * 0.55);
      Audio_.hit('snare', 0.8);
    }
    Audio_.hit('hat', 0.6);
  }

  function fanfare() {
    const at = (frames, fn) => fanfareQ.push({ left: frames, fn });
    [[67, 0], [67, 8], [72, 17]].forEach(([m, d]) => at(d, () => { Audio_.note(m, 0.18); Audio_.bass(m - 24, 0.2); }));
    at(28, () => { Audio_.stab([60, 64, 67, 72], 0.5); Audio_.pad([48, 55, 64], 0.6); Audio_.hit('crash'); });
  }

  function runFanfare() {
    for (const f of fanfareQ) if (f.left-- === 0) f.fn();
    fanfareQ = fanfareQ.filter(f => f.left >= 0);
  }

  function burst(x, y, n, big) {
    const cols = ['#ff7fb0', '#ffd23f', '#7fd6ff', '#7fff9a', '#ffffff', '#ff9f43'];
    const c = cols[Math.floor(Engine.rand() * cols.length)];
    for (let i = 0; i < n; i++) {
      const a = Engine.rand() * Math.PI * 2, s = (big ? 1.2 : 0.8) * (0.4 + Engine.rand());
      parts.push({ x, y, vx: Math.cos(a) * s * 1.6, vy: Math.sin(a) * s * 1.6, life: 50 + Engine.rand() * 30, c });
    }
    Audio_.play('boom');
  }

  function blowNow() {
    if (lit <= 0) return;
    lit--;
    Audio_.play('puff');
    blowIdle = 0;
    if (lit === 0) { stage = 3; t = 0; fanfare(); }
  }

  function update() {
    t++;
    runFanfare();
    if (Engine.keyHit('Escape') && stage < 2) { stage = 2; t = 0; }
    for (const c of cast) {
      const sp = c.fly ? 1.4 : 1.8;
      if (Math.abs(c.x - c.tx) > sp) c.x += Math.sign(c.tx - c.x) * sp; else c.x = c.tx;
    }
    if (stage === 0) {
      if (t === 5) fanfare();
      if (t > 150) { stage = 1; t = 0; noteI = 0; noteT = 0; }
    } else if (stage === 1) {
      const n = seq[noteI];
      if (noteT === 0) {
        const dur = n.d * UNIT / 60;
        Audio_.note(n.m, dur * 0.95, null);
        accompany(n, noteI, dur);
      }
      line = n.li;
      if (++noteT >= n.d * UNIT) {
        noteT = 0; noteI++;
        if (noteI >= seq.length) { stage = 2; t = 0; }
        else if (seq[noteI].li !== n.li) noteT = -14;
      }
      if (t % 40 === 0) burst(60 + Engine.rand() * 264, 30 + Engine.rand() * 40, 10);
    } else if (stage === 2) {
      blowIdle++;
      for (const p of Game.players) if (!p.dead && Engine.hit(p.id, 'jump')) blowNow();
      if (Engine.keyHit('Space') || Engine.keyHit('Enter')) blowNow();
      if (blowIdle > 300 && blowIdle % 30 === 0) blowNow();
    } else {
      fw++;
      const every = Math.max(7, 34 - total * 2);
      if (fw % every === 0) burst(40 + Engine.rand() * 304, 20 + Engine.rand() * 80, 24 + Math.min(30, total * 2), true);
      if (t > 240 && (Engine.keyHit('Space') || Engine.keyHit('Enter'))) onEnd();
    }
    for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += 0.03; p.vx *= 0.99; p.life--; }
    parts = parts.filter(p => p.life > 0);
  }

  function drawBack(ctx) {
    ctx.fillStyle = '#0d0b2a'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1a1650'; ctx.fillRect(0, 60, W, 110);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 50; i++) if ((i + Math.floor(Date.now() / 400)) % 7) ctx.fillRect((i * 79) % W, (i * 37) % 120, 1, 1);
    ctx.fillStyle = '#5a2a7a'; ctx.fillRect(0, 170, W, 46);
    ctx.fillStyle = '#7a3aa0'; ctx.fillRect(0, 170, W, 2);
    for (let x = 0; x < W; x += 24) { ctx.fillStyle = '#ff7fb0'; ctx.fillRect(x, 0, 2, 14 + (x / 24) % 3 * 3); ctx.fillStyle = ['#ffd23f', '#7fd6ff', '#7fff9a'][(x / 24) % 3]; ctx.fillRect(x + 2, 8, 10, 4); }
  }

  function drawCake(ctx) {
    ctx.fillStyle = '#e8d8c0'; ctx.fillRect(128, 130, 128, 40);
    ctx.fillStyle = '#c0392b'; ctx.fillRect(128, 130, 128, 4);
    ctx.fillStyle = '#d0b898'; for (let x = 134; x < 250; x += 14) ctx.fillRect(x, 140, 6, 30);
    ctx.fillStyle = '#2a1a1a'; ctx.fillRect(138, 100, 108, 30);
    ctx.fillStyle = '#ff7fb0'; ctx.fillRect(139, 101, 106, 28);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(139, 101, 106, 5);
    ctx.fillStyle = '#fff'; ctx.fillRect(139, 118, 106, 3);
    ctx.fillStyle = '#2a1a1a'; ctx.fillRect(158, 82, 68, 18);
    ctx.fillStyle = '#7fd6ff'; ctx.fillRect(159, 83, 66, 16);
    ctx.fillStyle = '#fff'; ctx.fillRect(159, 91, 66, 3);
    for (let i = 0; i < 11; i++) {
      const x = 161 + i * 6;
      ctx.fillStyle = ['#e0392b', '#ffd23f', '#3fa34d'][i % 3]; ctx.fillRect(x, 72, 3, 10);
      if (i < lit) {
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(x, 67 - (Math.floor(Date.now() / 100 + i) % 2), 3, 5);
        ctx.fillStyle = '#fff'; ctx.fillRect(x + 1, 69, 1, 2);
      } else if (stage >= 2) {
        ctx.fillStyle = 'rgba(200,200,200,0.5)'; ctx.fillRect(x + 1, 62 - ((Date.now() / 60 + i * 7) % 10), 1, 4);
      }
    }
  }

  function draw(ctx) {
    drawBack(ctx);
    drawCake(ctx);
    const os = Intro.ostrySprite();
    const bounce = stage === 3 ? Math.round(Math.sin(Date.now() / 120) * 3) : 0;
    ctx.drawImage(os, 266, 118 + bounce, 40, 60);
    for (const c of cast) {
      const img = c.s();
      const y = c.fly ? 112 + Math.round(Math.sin(Date.now() / 200) * 4) : 170 - c.h * (c.w > 18 ? 2 : 1.5);
      const mul = c.w > 18 ? 2 : 1.5;
      const jump = (stage === 3 || stage === 1) && !c.fly ? -Math.abs(Math.round(Math.sin(Date.now() / 160 + c.tx) * 4)) : 0;
      ctx.drawImage(img, Math.round(c.x), Math.round(y + jump), Math.round(c.w * mul), Math.round(c.h * mul));
    }
    for (const p of parts) {
      ctx.globalAlpha = Math.min(1, p.life / 25);
      ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
    }
    ctx.globalAlpha = 1;
    if (stage === 0) drawText(ctx, 'Ostry oddaje tort!', W / 2, 40, 16, '#ffd23f', 'center');
    if (stage === 1) {
      const l = LINES[line];
      drawText(ctx, 'STO LAT!', W / 2, 20, 16, '#ffd23f', 'center');
      const cur = seq[noteI] ? seq[noteI] : null;
      const idx = cur ? cur.ni : l.syl.length - 1;
      const sy = Math.round(l.syl.join(' ').length);
      let x = W / 2 - sy * 2.4, y = 196;
      ctx.font = 'bold 8px monospace';
      l.syl.forEach((s, i) => {
        drawText(ctx, s, Math.round(x), y, 8, i === idx ? '#ffd23f' : '#fff');
        x += ctx.measureText(s + ' ').width;
      });
    }
    if (stage === 2) {
      drawText(ctx, 'Dmuchaj świeczki!', W / 2, 20, 16, '#ffd23f', 'center');
      drawText(ctx, 'W / ↑ / Spacja - dmuchaj (każdy może pomóc)', W / 2, 40, 8, '#fff', 'center');
      drawText(ctx, 'Świeczek zostało: ' + lit, W / 2, 196, 8, '#ffe9a8', 'center');
    }
    if (stage === 3) {
      drawText(ctx, 'Wszystkiego najlepszego, Ostry!', W / 2, 14, 16, '#ffd23f', 'center');
      drawText(ctx, THANKS, W / 2, 36, 8, '#ff7fb0', 'center');
      if (t > 240) drawText(ctx, 'Spacja - wróć do menu', W / 2, 196, 8, '#ccc', 'center');
    }
  }

  return { start, update, draw, THANKS, get stage() { return STAGE[stage]; } };
})();
