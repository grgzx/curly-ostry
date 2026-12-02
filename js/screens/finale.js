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
  const TEAM_TITLE = 'Zespół';
  const TEAM = [
    ['Główny tester', 'Mati'],
    ['Junior tester', 'Gabi'],
    ['Główny developer', 'Agent GenAI'],
    ['Developerzy pomocniczy', 'Subagenci'],
  ];
  const TEAM_END = 'Dziękujemy za grę!';
  const THANKS = 'Specjalne podziękowania dla szefa produkcji: Matiego';
  const STAGE = ['intro', 'sing', 'blow', 'gifts', 'fire', 'end'];
  const S = { intro: 0, sing: 1, blow: 2, gifts: 3, fire: 4, end: 5 };
  const FIRE_LEN = 600, LOCK = 60, BEAT = 28;
  const FLOOR = 196, GRAV = 0.2, MAXB = 120, FAST = 6;
  const SCALE = [55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79];
  const PAPER = ['#7fd6ff', '#ff7fb0', '#7fff9a', '#c9b6ff', '#ffb870', '#f4f4f4'];
  const BOWS = ['#e0392b', '#3fa34d', '#3f8cff', '#ffd23f', '#ff7fb0', '#c58bff', '#ff9f43', '#ffffff'];
  const MINI_COL = { race: '#ff9f43', spelling: '#7fff9a', english: '#7fd6ff', math: '#ff7fb0', range: '#c58bff' };
  const GOLD = '#ffd23f';
  const CRED = { x: 264, y: 60, w: 118, h: 52, speed: 0.35, gap: 120, head: 24, block: 28 };
  CRED.total = CRED.head * 2 + TEAM.length * CRED.block;
  CRED.cycle = Math.ceil((CRED.total + CRED.h) / CRED.speed) + CRED.gap;
  const SKIN = ['#f2b27a', '#e8a070', '#c9814f', '#8d5a3b', '#f6c9a0'];
  const HAIR = ['#5a3a1a', '#1a0f1f', '#f2d27a', '#b5481f', '#8b5a2b'];
  const SHIRT = ['#e0392b', '#3b6fe0', '#3fa34d', '#8d5bd1', '#ff9f43', '#ff7fb0', '#7fd6ff', '#ffd23f'];
  const PANTS = ['#1f3f9c', '#5a3a1a', '#3a3f4c', '#1f6b3a', '#7a3aa0'];
  const HATS = ['#ff7fb0', '#7fd6ff', '#7fff9a', '#c58bff'];
  const STYLES = ['short', 'spiky', 'long'];
  const ROLES = ['wave', '', 'clap', 'wave', '', 'confetti', '', 'wave'];
  const KID_BASE = [
    '..........',
    '..........',
    '..........',
    '..HHHHHH..',
    '.HHSSSSHH.',
    '.HSSSSSSH.',
    '..SESSES..',
    '..SSSSSS..',
    '..SSMMSS..',
    '...SSSS...',
    '..CCCCCC..',
    '...CCCC...',
    '...CCCC...',
    '...CCCC...',
    '..TTTTTT..',
    '..TT..TT..',
    '..TT..TT..',
    '.KKK..KKK.',
  ];
  const KID_STYLE = {
    short: {},
    spiky: { 2: '..H.HH.H..' },
    long: { 6: '.HSESSESH.', 7: '.HSSSSSSH.', 8: '.HSSMMSSH.', 9: '.H.SSSS.H.', 10: '.HCCCCCCH.' },
  };
  const KID_HAT = ['....pp....', '...PPPP...', '..PPPPPP..'];
  let kids, credT, t, stage, line, noteI, noteT, lit, blowIdle, fw, parts, total, cast, onEnd, fanfareQ, giftInfo;
  let bodies, buried, plan, planI, giftT, giftEnd, spawned, fast, expected, rockets, flash;

  const seq = [];
  LINES.forEach((l, li) => l.n.forEach((n, ni) => seq.push({ li, ni, m: n[0], d: n[1] })));

  function start(giftsTotal, end, gifts) {
    t = 0; stage = 0; line = 0; noteI = 0; noteT = 0; lit = 11; blowIdle = 0; fw = 0; parts = []; rockets = []; flash = 0; kids = []; credT = 0;
    total = giftsTotal; onEnd = end; giftInfo = gifts || { levels: giftsTotal, minis: [] }; fanfareQ = [];
    setupGifts();
    cast = [
      { s: () => Sprites.curly.standR, w: 20, h: 24, x: -40, tx: 8 },
      { s: () => Sprites.prosty.standR, w: 20, h: 24, x: -80, tx: 50 },
      { s: () => Sprites.dachshund, w: 28, h: 14, x: -120, tx: 92 },
      { s: () => Sprites.jrt, w: 20, h: 14, x: W + 40, tx: 300 },
      { s: () => Sprites.frog, w: 12, h: 12, x: W + 80, tx: 328 },
      { s: () => Sprites.hedgehog, w: 14, h: 11, x: W + 120, tx: 352 },
      { s: () => Sprites.parrot, w: 12, h: 10, x: W + 160, tx: 320, fly: true },
    ];
  }

  function setupGifts() {
    const minis = giftInfo.minis || [];
    const lv = Math.max(0, giftInfo.levels != null ? giftInfo.levels : total - minis.length * Game.MINI_PRIZE);
    const events = lv + minis.length;
    expected = lv + minis.length * Game.MINI_PRIZE;
    bodies = []; buried = []; plan = []; planI = 0; giftT = 0; spawned = 0; fast = false;
    const span = events ? Math.min(600, Math.max(60, events * 18)) : 0;
    let l = 0, m = 0;
    for (let i = 0; i < events; i++) {
      const due = m < minis.length && i >= Math.floor((m + 1) * events / (minis.length + 1));
      const ev = { at: Math.floor(i * span / events) };
      if (due || l >= lv) ev.mini = minis[m++]; else l++;
      plan.push(ev);
    }
    giftEnd = span + (events ? 90 : 30);
  }

  function addGift(x, y, gold, mini) {
    const s = gold ? 17 + Math.floor(Engine.rand() * 5) : 10 + Math.floor(Engine.rand() * 6);
    const g = {
      s, r: s * 0.52, gold, a: Engine.rand() * 6.28, va: (Engine.rand() - 0.5) * 0.2,
      paper: gold ? GOLD : PAPER[Math.floor(Engine.rand() * PAPER.length)],
      bow: gold ? (MINI_COL[mini] || '#e0392b') : BOWS[Math.floor(Engine.rand() * BOWS.length)],
    };
    spawned++;
    if (bodies.length >= MAXB) {
      const depth = Math.min(70, 8 + buried.length * 0.5);
      g.x = 115 + (Engine.rand() + Engine.rand()) * 100; g.y = FLOOR - s / 2 - Engine.rand() * depth; g.a = 0;
      buried.push(g);
      return;
    }
    g.x = x; g.y = y; g.vx = (Engine.rand() - 0.5) * 0.8; g.vy = 0.5 + Engine.rand();
    bodies.push(g);
  }

  function dropX(k) {
    return Math.max(24, Math.min(360, 205 + Math.sin(k * 0.9) * 75 + (Engine.rand() - 0.5) * 50));
  }

  function plum(k) {
    const m = SCALE[Math.min(SCALE.length - 1, Math.floor(k * SCALE.length / Math.max(1, plan.length)))];
    if (!fast || k % 3 === 0) Audio_.note(m, 0.07, null);
  }

  function miniFanfare() {
    [[67, 0], [72, 5], [76, 10]].forEach(([m, d]) => fanfareQ.push({ left: d + 1, fn: () => { Audio_.note(m, 0.12); Audio_.bass(m - 24, 0.14); } }));
    fanfareQ.push({ left: 17, fn: () => { Audio_.stab([60, 64, 67, 72], 0.3); Audio_.hit('crash', 0.5); } });
  }

  function spawnDue() {
    while (planI < plan.length && plan[planI].at <= giftT) {
      const ev = plan[planI];
      const x = dropX(planI);
      if (ev.mini !== undefined) {
        for (let i = 0; i < Game.MINI_PRIZE; i++) addGift(x + (i - (Game.MINI_PRIZE - 1) / 2) * 22, -24 - i * 14, true, ev.mini);
        if (!fast || planI % 3 === 0) miniFanfare();
        launch(x, 52 + Engine.rand() * 36, MINI_COL[ev.mini] || GOLD, 'sphere', 10, false, 36);
      } else {
        addGift(x, -14, false);
        plum(planI);
        if (planI % 8 === 7) launch(x, 60 + Engine.rand() * 40, null, 'sphere', 0, true, 18);
      }
      planI++;
    }
  }

  function physics() {
    for (const b of bodies) {
      b.vy += GRAV; b.x += b.vx; b.y += b.vy; b.a += b.va; b.vx *= 0.996;
    }
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j];
          const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r;
          if (dx > rr || dx < -rr || dy > rr || dy < -rr) continue;
          const d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr) continue;
          const d = Math.sqrt(d2) || 0.01, nx = dx / d, ny = dy / d, ov = rr - d;
          const ma = a.r * a.r, mb = b.r * b.r, tot = ma + mb;
          a.x -= nx * ov * mb / tot; a.y -= ny * ov * mb / tot;
          b.x += nx * ov * ma / tot; b.y += ny * ov * ma / tot;
          const rx = b.vx - a.vx, ry = b.vy - a.vy, vn = rx * nx + ry * ny;
          if (vn < 0) {
            const jn = -1.15 * vn / (1 / ma + 1 / mb);
            a.vx -= jn * nx / ma; a.vy -= jn * ny / ma; b.vx += jn * nx / mb; b.vy += jn * ny / mb;
            const vt = rx * -ny + ry * nx, f = vt * 0.2;
            a.vx += -ny * f * mb / tot; a.vy += nx * f * mb / tot; b.vx -= -ny * f * ma / tot; b.vy -= nx * f * ma / tot;
          }
        }
      }
      for (const b of bodies) {
        if (b.y + b.r > FLOOR) {
          b.y = FLOOR - b.r;
          if (b.vy > 0) b.vy = b.vy > 1.6 ? -b.vy * 0.3 : 0;
          b.vx *= 0.8;
        }
        if (b.x < b.r + 2) { b.x = b.r + 2; b.vx = Math.abs(b.vx) * 0.3; }
        if (b.x > W - b.r - 2) { b.x = W - b.r - 2; b.vx = -Math.abs(b.vx) * 0.3; }
      }
    }
    for (const b of bodies) {
      const quiet = Math.abs(b.vx) + Math.abs(b.vy) < 0.4;
      b.va += (b.vx / b.r * 0.5 - b.va) * 0.1;
      if (quiet) {
        const q = Math.PI / 2, snap = Math.round(b.a / q) * q;
        b.a += (snap - b.a) * 0.15; b.va *= 0.5;
      }
    }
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

  const SPARK_COLS = ['#ff7fb0', '#ffd23f', '#7fd6ff', '#7fff9a', '#ffffff', '#ff9f43'];
  const ONE = ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'];

  function spark(x, y, vx, vy, life, c, g, d) {
    if (parts.length < 1600) parts.push({ x, y, vx, vy, life, c, g: g == null ? 0.03 : g, d: d || 0.99 });
  }

  function burst(x, y, n, big, col, quiet) {
    const c = col || SPARK_COLS[Math.floor(Engine.rand() * SPARK_COLS.length)];
    for (let i = 0; i < n; i++) {
      const a = Engine.rand() * Math.PI * 2, s = (big ? 1.2 : 0.8) * (0.4 + Engine.rand());
      spark(x, y, Math.cos(a) * s * 1.6, Math.sin(a) * s * 1.6, 50 + Engine.rand() * 30, c);
    }
    if (!quiet) Audio_.play('boom');
  }

  function willow(x, y, quiet) {
    for (let i = 0; i < 44; i++) {
      const a = Engine.rand() * Math.PI * 2, s = 0.6 + Engine.rand() * 1.5;
      spark(x, y, Math.cos(a) * s, Math.sin(a) * s - 0.3, 110 + Engine.rand() * 50, i % 3 ? GOLD : '#fff3a8', 0.032, 0.975);
    }
    if (!quiet) Audio_.play('boom');
  }

  function heart(x, y, col) {
    for (let i = 0; i < 40; i++) {
      const a = i / 40 * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(a), 3);
      const hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
      spark(x, y, hx * 0.1, hy * 0.1 - 0.05, 95, col, 0.003, 0.94);
    }
    Audio_.play('boom');
  }

  function eleven(x, y) {
    for (let d = 0; d < 2; d++) {
      ONE.forEach((row, r) => {
        for (let c = 0; c < 5; c++) {
          if (row[c] !== '#') continue;
          const vx = (c + d * 6 - 5) * 0.42, vy = (r - 3) * 0.42;
          for (let k = 0; k < 2; k++) {
            spark(x + (Engine.rand() - 0.5) * 2, y + (Engine.rand() - 0.5) * 2, vx + (Engine.rand() - 0.5) * 0.06, vy + (Engine.rand() - 0.5) * 0.06, 105, k ? '#fff' : GOLD, 0.002, 0.94);
          }
        }
      });
    }
    Audio_.play('boom');
  }

  function kidSprite(v) {
    const rows = KID_BASE.map((r, i) => KID_STYLE[v.style][i] || r);
    if (v.hat) KID_HAT.forEach((h, i) => { rows[i] = h; });
    const pal = { H: v.hair, S: v.skin, E: '#1a0f1f', M: '#c0392b', C: v.shirt, T: v.pants, K: '#3a2a1a', P: v.hat, p: GOLD };
    return makeSprite(rows, 10, 18, pal);
  }

  function buildKids() {
    const hatOff = Math.floor(Engine.rand() * 2), sOff = Math.floor(Engine.rand() * 8), hOff = Math.floor(Engine.rand() * 5);
    kids = [];
    for (let i = 0; i < 8; i++) {
      const v = {
        skin: SKIN[Math.floor(Engine.rand() * SKIN.length)], hair: HAIR[(i * 2 + hOff) % HAIR.length],
        style: STYLES[Math.floor(Engine.rand() * STYLES.length)], shirt: SHIRT[(i * 3 + sOff) % SHIRT.length],
        pants: PANTS[Math.floor(Engine.rand() * PANTS.length)], hat: (i + hatOff) % 2 ? HATS[Math.floor(i / 2) % HATS.length] : null,
      };
      const left = i < 4;
      kids.push({
        spr: kidSprite(v), skin: v.skin, shirt: v.shirt, role: ROLES[i], hat: !!v.hat,
        x: left ? -24 : W + 24, tx: 20 + i * 46 + Math.floor((Engine.rand() - 0.5) * 10),
        wait: (left ? i : 7 - i) * 10, ph: Engine.rand() * 6.28, here: false,
      });
    }
  }

  function updateKids() {
    for (const k of kids) {
      if (k.wait > 0) { k.wait--; continue; }
      if (Math.abs(k.x - k.tx) > 1.8) k.x += Math.sign(k.tx - k.x) * 1.8; else { k.x = k.tx; k.here = true; }
      if (k.role === 'confetti' && k.here && t % 16 === 0) {
        for (let i = 0; i < 8; i++) spark(k.x + 10 + (Engine.rand() - 0.5) * 8, 150, (Engine.rand() - 0.5) * 1.8, -1.6 - Engine.rand() * 1.6, 70 + Engine.rand() * 30, SPARK_COLS[Math.floor(Engine.rand() * SPARK_COLS.length)], 0.05, 0.985);
      }
    }
  }

  function drawKid(ctx, k) {
    if (k.wait > 0) return;
    const hop = k.here ? Math.round(Math.abs(Math.sin(t * Math.PI / BEAT + k.ph)) * 5) : ((t >> 2) & 1) * 2;
    ctx.save();
    ctx.translate(Math.round(k.x), FLOOR - 36 - hop);
    ctx.scale(2, 2);
    ctx.drawImage(k.spr, 0, 0);
    const rect = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    const down = x => { rect(k.shirt, x, 11, 1, 2); rect(k.skin, x, 13, 1, 1); };
    const up = (x, hx) => { rect(k.shirt, x, 8, 1, 3); rect(k.skin, hx, 7, 1, 1); };
    const phase = Math.floor(t / 12) % 2;
    if (!k.here || !k.role) { down(1); down(8); }
    else if (k.role === 'wave') { down(1); up(8, phase ? 9 : 8); }
    else if (k.role === 'clap') {
      if (Math.floor(t / 7) % 2) { rect(k.shirt, 1, 10, 1, 1); rect(k.shirt, 8, 10, 1, 1); rect(k.skin, 0, 9, 1, 1); rect(k.skin, 9, 9, 1, 1); }
      else { rect(k.skin, 4, 11, 2, 1); rect(k.shirt, 2, 11, 2, 1); rect(k.shirt, 6, 11, 2, 1); }
    } else { up(1, 1); up(8, 8); }
    ctx.restore();
  }

  function drawCredits(ctx) {
    const c = CRED, ph = credT % c.cycle, run = Math.min(ph * c.speed, c.total + c.h);
    ctx.fillStyle = 'rgba(8,6,32,0.78)'; ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.fillStyle = 'rgba(255,210,63,0.6)'; ctx.fillRect(c.x, c.y, c.w, 1); ctx.fillRect(c.x, c.y + c.h - 1, c.w, 1);
    ctx.save();
    ctx.beginPath(); ctx.rect(c.x, c.y, c.w, c.h); ctx.clip();
    let y = c.y + c.h - run;
    const cx = c.x + c.w / 2;
    drawText(ctx, TEAM_TITLE, cx, Math.round(y + 4), 16, GOLD, 'center');
    y += c.head;
    for (const [role, name] of TEAM) {
      drawText(ctx, role, cx, Math.round(y + 2), 8, '#ffd23f', 'center');
      drawText(ctx, name, cx, Math.round(y + 13), 8, '#fff', 'center');
      y += c.block;
    }
    drawText(ctx, TEAM_END, cx, Math.round(y + 6), 8, '#ff7fb0', 'center');
    ctx.restore();
  }

  function launch(x, ty, col, kind, delay, quiet, n) {
    if (rockets.length < 40) rockets.push({ x, y: 172, ty, col, kind, wait: delay || 0, quiet, n });
  }

  function explode(r) {
    if (r.kind === 'willow') willow(r.x, r.y, r.quiet);
    else if (r.kind === 'heart') heart(r.x, r.y, r.col);
    else if (r.kind === 'eleven') eleven(r.x, r.y);
    else burst(r.x, r.y, r.n || 28, true, r.col, r.quiet);
  }

  function updateRockets() {
    for (const r of rockets) {
      if (r.wait > 0) { r.wait--; continue; }
      r.y -= 3.6;
      spark(r.x, r.y + 4, (Engine.rand() - 0.5) * 0.2, 0.3, 10 + Engine.rand() * 6, '#ffd9a0', 0, 0.98);
      if (r.y <= r.ty) { explode(r); r.done = true; }
    }
    rockets = rockets.filter(r => !r.done);
  }

  function salvo() {
    for (let i = 0; i < 6; i++) launch(60 + i * 53, 46 + Engine.rand() * 44, SPARK_COLS[i % SPARK_COLS.length], 'sphere', i * 7, i % 2, 30);
  }

  function bouquet() {
    const n = 12 + Math.min(8, Math.floor(total / 6));
    for (let i = 0; i < n; i++) {
      const x = 30 + (i + Engine.rand() * 0.8) * (324 / n);
      launch(x, 50 + Engine.rand() * 46, SPARK_COLS[i % SPARK_COLS.length], i < 5 ? 'willow' : 'sphere', Math.floor(Engine.rand() * 24), i % 2, 34);
    }
    launch(96, 86, '#ff4f8b', 'heart', 14);
    launch(288, 86, '#ff4f8b', 'heart', 22);
    launch(192, 92, GOLD, 'eleven', 32);
  }

  function blowNow() {
    if (lit <= 0) return;
    lit--;
    Audio_.play('puff');
    blowIdle = 0;
    if (lit === 0) { stage = S.gifts; t = 0; fanfare(); salvo(); }
  }

  function update() {
    t++;
    runFanfare();
    if (Engine.keyHit('Escape')) {
      if (stage < S.blow) { stage = S.blow; t = 0; }
      else if (stage === S.gifts) fast = true;
    }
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
    } else if (stage === S.gifts) {
      for (let r = 0; r < (fast ? FAST : 1); r++) {
        spawnDue(); physics(); giftT++;
        if (giftT >= giftEnd) { stage = S.fire; t = 0; fw = 0; fast = false; break; }
      }
    } else {
      physics();
      fw++;
      const full = total >= 40;
      if (stage === S.fire) {
        if (fw === 1) bouquet();
        if (full && fw === 45) flash = 18;
        if (full && fw < 420) for (let i = 0; i < 2; i++) spark(Engine.rand() * W, -2, (Engine.rand() - 0.5) * 0.2, 0.8 + Engine.rand(), 130, '#ffd23f', 0.012, 0.995);
        if (fw >= FIRE_LEN) { stage = S.end; t = 0; buildKids(); }
      }
      const every = Math.max(7, 34 - total * 2) * (stage === S.end ? 2 : 1);
      if (fw % every === 0) burst(40 + Engine.rand() * 304, 20 + Engine.rand() * 80, 24 + Math.min(30, total * 2), true);
      if (stage === S.end) {
        credT++;
        updateKids();
        if (t >= LOCK && Engine.anyKeyHit(['Escape'])) onEnd();
      }
    }
    if (flash > 0) flash--;
    updateRockets();
    for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= p.d; p.life--; }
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

  function drawGift(ctx, g) {
    const h = g.s / 2;
    ctx.save();
    ctx.translate(Math.round(g.x), Math.round(g.y));
    ctx.rotate(g.a);
    ctx.fillStyle = '#2a1a1a'; ctx.fillRect(-h - 1, -h - 1, g.s + 2, g.s + 2);
    ctx.fillStyle = g.paper; ctx.fillRect(-h, -h, g.s, g.s);
    if (g.gold) { ctx.fillStyle = '#fff3a8'; ctx.fillRect(-h, -h, g.s, 2); ctx.fillRect(-h, -h, 2, g.s); }
    ctx.fillStyle = g.bow;
    ctx.fillRect(-1, -h, 2, g.s); ctx.fillRect(-h, -1, g.s, 2);
    ctx.fillRect(-3, -h - 3, 3, 3); ctx.fillRect(1, -h - 3, 3, 3);
    ctx.restore();
  }

  function draw(ctx) {
    drawBack(ctx);
    drawCake(ctx);
    const os = Intro.ostrySprite();
    const bounce = stage >= S.gifts ? Math.round(Math.sin(Date.now() / 120) * 3) : 0;
    ctx.drawImage(os, 266, 118 + bounce, 40, 60);
    for (const c of cast) {
      const img = c.s();
      const mul = c.w > 18 ? 2 : 1.5;
      const y = c.fly ? 112 + Math.round(Math.sin(Date.now() / 200) * 4) : 170 - c.h * mul + footPad(img) * mul;
      const jump = (stage >= S.gifts || stage === S.sing) && !c.fly ? -Math.abs(Math.round(Math.sin(Date.now() / 160 + c.tx) * 4)) : 0;
      ctx.drawImage(img, Math.round(c.x), Math.round(y + jump), Math.round(c.w * mul), Math.round(c.h * mul));
    }
    for (const g of buried) drawGift(ctx, g);
    for (const g of bodies) drawGift(ctx, g);
    for (const r of rockets) if (r.wait <= 0) { ctx.fillStyle = '#fff6c0'; ctx.fillRect(Math.round(r.x), Math.round(r.y), 2, 4); }
    for (const p of parts) {
      ctx.globalAlpha = Math.min(1, p.life / 25);
      ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
    }
    ctx.globalAlpha = 1;
    if (stage === S.end) { for (const k of kids) drawKid(ctx, k); }
    if (flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (flash / 18 * 0.55).toFixed(2) + ')'; ctx.fillRect(0, 0, W, H); }
    if (stage === 0) drawText(ctx, 'King Kong oddaje tort!', W / 2, 40, 16, '#ffd23f', 'center');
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
    if (stage === S.gifts) {
      drawText(ctx, 'Prezenty dla Ostrego!', W / 2, 14, 16, GOLD, 'center');
      drawText(ctx, 'Prezentów: ' + Math.min(spawned, expected) + ' / ' + expected + (fast ? '' : '   (Esc - szybciej)'), W / 2, 36, 8, '#ffe9a8', 'center');
    }
    if (stage >= S.fire) {
      ctx.fillStyle = 'rgba(8,6,32,0.6)'; ctx.fillRect(16, 10, W - 32, 48);
      drawText(ctx, 'Wszystkiego najlepszego, Ostry!', W / 2, 13, 16, '#ffd23f', 'center');
      drawText(ctx, THANKS, W / 2, 33, 8, '#ff7fb0', 'center');
      const minis = (giftInfo.minis || []).length;
      drawText(ctx, 'Prezentów: ' + expected + (minis ? ' (w tym z podgier: ' + minis * Game.MINI_PRIZE + ')' : ''), W / 2, 45, 8, '#ffe9a8', 'center');
    }
    if (stage === S.end) {
      drawCredits(ctx);
      if (t >= LOCK && Math.floor(t / 30) % 2 === 0) drawText(ctx, 'Naciśnij dowolny klawisz', W / 2, 203, 8, '#fff', 'center');
    }
  }

  return {
    start, update, draw, THANKS, TEAM, TEAM_TITLE, TEAM_END, LOCK, CRED,
    get ready() { return stage === S.end && t >= LOCK; },
    get credits() { return credT; },
    get kidCount() { return kids.length; },
    get stage() { return STAGE[stage]; },
    get scene() { return { expected, spawned, rockets: rockets.length, parts: parts.length, bodies: bodies.length, buried: buried.length, gold: bodies.concat(buried).filter(g => g.gold).length }; },
  };
})();
