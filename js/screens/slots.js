const Slots = (() => {
  const PULLS = 10, SPIN = 36, STOP_AT = [24, 12, 0], WIN_MIN = 8;
  const SYMS = ['monkey', 'banana', 'cake', 'gift', 'candle'];
  const JACKPOT = 0.1;
  let machines = [], onDone = null, t = 0, endT = 0, firstId = null;

  function worldSprite(body, trim) {
    const c = document.createElement('canvas');
    c.width = 24; c.height = 32;
    const g = c.getContext('2d');
    const r = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    r('#2a1a1a', 1, 0, 20, 32);
    r(body, 2, 1, 18, 30);
    r(trim, 3, 2, 16, 5);
    r('#1a0f2e', 4, 9, 14, 10);
    r('#fff4d6', 5, 10, 12, 8);
    r('#d6402b', 6, 11, 3, 6); r('#3fa34d', 10, 11, 3, 6); r('#ffd23f', 14, 11, 2, 6);
    r('#222', 4, 22, 14, 7);
    r('#555', 5, 23, 12, 5);
    r('#2a1a1a', 21, 10, 3, 10);
    r('#e0392b', 21, 7, 3, 4);
    r(trim, 3, 20, 16, 1);
    return c;
  }
  Sprites.slot1 = worldSprite('#d6402b', '#ffd23f');
  Sprites.slot2 = worldSprite('#2f6be0', '#7fd6ff');

  function roll() {
    const r = Engine.rand();
    if (r < 0.3) return 0;
    return 1 + Math.min(3, Math.floor((r - 0.3) / 0.7 * 4));
  }

  function rollTriple() {
    if (Engine.rand() < JACKPOT) return [0, 0, 0];
    const res = [roll(), roll(), roll()];
    if (res.every(s => s === 0)) res[Math.floor(Engine.rand() * 3) % 3] = 1 + Math.floor(Engine.rand() * 4) % 4;
    return res;
  }

  function start(players, done) {
    onDone = done; t = 0; endT = 0; firstId = null;
    machines = players.map(p => ({
      id: p.id, kind: p.kind, name: p.kind === 'curly' ? 'CURLY' : 'PROSTY',
      res: [0, 1, 2], spin: 0, pulls: 0, score: 0, flash: 0, lever: 0, last: 0,
    }));
  }

  const finished = m => m.pulls >= PULLS && m.spin === 0;
  const allDone = () => machines.every(finished);

  function outcome() {
    const s = machines.map(m => m.score), best = Math.max(...s);
    const need = machines.length === 1 ? WIN_MIN : 1;
    const winners = best >= need ? machines.filter(m => m.score === best).map(m => m.id) : [];
    return { scores: Object.fromEntries(machines.map(m => [m.id, m.score])), winners, gift: best >= WIN_MIN, best };
  }

  function update() {
    t++;
    if (Engine.keyHit('Escape') && !endT && Game.canSkip()) {
      for (const m of machines) { m.pulls = PULLS; m.spin = 0; }
    }
    for (const m of machines) {
      if (m.lever > 0) m.lever--;
      if (m.flash > 0) m.flash--;
      if (m.spin > 0) {
        m.spin--;
        if (STOP_AT.includes(m.spin)) Audio_.play('slotstop');
        if (m.spin === 0) {
          m.last = m.res.filter(s => s === 0).length;
          m.score += m.last;
          m.flash = m.last ? 40 : 0;
          if (m.last) Audio_.play(m.last === 3 ? 'candle' : 'gift');
          if (m.last === 3 && !firstId) { firstId = m.id; Audio_.play('jump'); }
        }
      } else if (m.pulls < PULLS && (Engine.hit(m.id, 'action') || Engine.hit(m.id, 'special'))) {
        m.res = rollTriple();
        m.spin = SPIN; m.pulls++; m.lever = 12; m.last = 0;
        Audio_.play('spin');
      }
    }
    if (allDone()) {
      endT++;
      if (endT > 60 && (Engine.keyHit('Space') || Engine.keyHit('Enter'))) onDone(outcome());
    }
  }

  function reelIcon(ctx, m, i, x, y) {
    const spinning = m.spin > STOP_AT[i];
    const sym = spinning ? Math.floor(t / 2 + i * 2) % SYMS.length : m.res[i];
    const jy = spinning ? ((t * 5 + i * 7) % 12) - 6 : 0;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, 28, 40); ctx.clip();
    if (SYMS[sym] === 'monkey') {
      const head = (m.kind === 'curly' ? Sprites.curly : Sprites.prosty).standR;
      ctx.drawImage(head, 1, 0, 18, 12, x + 1, y + 11 + jy, 27, 18);
    } else {
      ctx.drawImage(Sprites[SYMS[sym]], x + 6, y + 12 + jy, 16, 16);
    }
    ctx.restore();
    if (spinning) { ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x, y, 28, 40); }
  }

  function drawMachine(ctx, m, cx, two) {
    const body = m.kind === 'curly' ? '#d6402b' : '#2f6be0';
    const trim = m.kind === 'curly' ? '#ffd23f' : '#7fd6ff';
    const x0 = cx - 60;
    ctx.fillStyle = '#2a1a1a'; ctx.fillRect(x0 - 2, 12, 124, 176);
    ctx.fillStyle = body; ctx.fillRect(x0, 14, 120, 172);
    ctx.fillStyle = trim; ctx.fillRect(x0 + 6, 18, 108, 18);
    drawText(ctx, m.name, cx, 22, 8, '#2a1a1a', 'center');
    ctx.fillStyle = '#1a0f2e'; ctx.fillRect(cx - 49, 42, 98, 50);
    ctx.fillStyle = '#fff4d6'; ctx.fillRect(cx - 47, 44, 94, 46);
    for (let i = 0; i < 3; i++) reelIcon(ctx, m, i, cx - 45 + i * 31, 47);
    ctx.fillStyle = '#2a1a1a'; ctx.fillRect(cx - 17, 44, 1, 46); ctx.fillRect(cx + 14, 44, 1, 46);
    const lamp = Math.floor(t / 8) % 2;
    for (let i = 0; i < 8; i++) { ctx.fillStyle = (i + lamp) % 2 ? trim : '#fff'; ctx.fillRect(cx - 49 + i * 14, 96, 6, 3); }
    drawText(ctx, 'Małpy: ' + m.score, cx, 104, 8, '#fff', 'center');
    drawText(ctx, 'Ciągnięcia: ' + m.pulls + '/' + PULLS, cx, 116, 8, '#ffe9a8', 'center');
    ctx.fillStyle = '#2a1a1a'; ctx.fillRect(cx - 50, 134, 100, 46);
    ctx.fillStyle = '#1a1a22'; ctx.fillRect(cx - 48, 136, 96, 42);
    const head = (m.kind === 'curly' ? Sprites.curly : Sprites.prosty).standR;
    for (let i = 0; i < Math.min(m.score, 32); i++) {
      const col = i % 8, row = Math.floor(i / 8);
      ctx.drawImage(head, 1, 0, 18, 12, cx - 48 + col * 12, 178 - 8 * (row + 1) - 2, 12, 8);
    }
    const ly = m.lever > 0 ? 22 : 0;
    ctx.fillStyle = '#2a1a1a'; ctx.fillRect(cx + 62, 52 + ly / 2, 4, 28 - ly / 2);
    ctx.fillStyle = '#e0392b'; ctx.fillRect(cx + 60, 44 + ly, 8, 8);
    ctx.fillStyle = '#ff9f9f'; ctx.fillRect(cx + 61, 45 + ly, 2, 2);
    if (m.flash > 0 && Math.floor(m.flash / 4) % 2) {
      drawText(ctx, m.last === 3 ? 'JACKPOT! +3' : '+' + m.last, cx, 128 - 40, m.last === 3 ? 16 : 8, '#ffd23f', 'center');
    }
    if (m.pulls < PULLS) {
      const hint = m.id === 'p1' ? 'C / V' : '. / ,';
      drawText(ctx, hint + ' - ciągnij', cx, 192, 8, '#ccc', 'center');
    } else if (!finished(m)) drawText(ctx, '...', cx, 192, 8, '#ccc', 'center');
    else drawText(ctx, 'Gotowe!', cx, 192, 8, '#7fff9a', 'center');
  }

  function drawCheer(ctx, m, x) {
    const sprites = m.kind === 'curly' ? Sprites.curly : Sprites.prosty;
    const phase = (t % 28) / 28, hop = Math.abs(Math.sin(phase * Math.PI)) * 34;
    const img = hop > 3 ? sprites.jumpR : sprites.standR;
    ctx.drawImage(img, x, Math.round(150 - hop), 20, 24);
    if (Math.floor(t / 10) % 2) drawText(ctx, 'HURRA!', x + 10, 118 - Math.round(hop / 2), 8, '#ffd23f', 'center');
  }

  function draw(ctx) {
    ctx.fillStyle = '#150c24'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 40; i++) ctx.fillRect((i * 97) % W, (i * 53) % H, 1, 1);
    drawText(ctx, machines.length > 1 ? 'MAŁPI POJEDYNEK' : 'AUTOMAT Z MAŁPAMI', W / 2, 2, 8, '#ffd23f', 'center');
    const xs = machines.length > 1 ? [W * 0.27, W * 0.73] : [W / 2];
    machines.forEach((m, i) => drawMachine(ctx, m, Math.round(xs[i]), machines.length > 1));
    if (machines.length > 1) drawText(ctx, 'VS', W / 2, 90, 16, '#ffd23f', 'center');
    const champ = machines.find(m => m.id === firstId);
    if (champ) drawCheer(ctx, champ, machines.length > 1 && champ.id === 'p2' ? Math.round(W * 0.73) + 66 : Math.round(machines.length > 1 ? W * 0.27 : W / 2) - 92);
    if (endT > 0) {
      const o = outcome();
      ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(40, 56, W - 80, 104);
      drawText(ctx, 'KONIEC RUNDY', W / 2, 62, 16, '#ffd23f', 'center');
      let y = 86;
      for (const m of machines) { drawText(ctx, m.name + ': ' + m.score + ' małp', W / 2, y, 8, '#fff', 'center'); y += 12; }
      y += 4;
      if (machines.length === 1) {
        drawText(ctx, o.winners.length ? 'Nagroda: pełny tort' + (o.gift ? ' i prezent!' : '!') : 'Do nagrody brakuje małp (trzeba ' + WIN_MIN + ')', W / 2, y, 8, o.winners.length ? '#7fff9a' : '#ff9f9f', 'center');
      } else if (o.winners.length === 1) {
        const w = machines.find(m => m.id === o.winners[0]);
        drawText(ctx, 'WYGRYWA ' + w.name + '!  Pełny tort' + (o.gift ? ' + prezent' : ''), W / 2, y, 8, '#7fff9a', 'center');
      } else if (o.winners.length === 2) {
        drawText(ctx, 'REMIS! Obaj dostają pełny tort' + (o.gift ? ' + prezent' : ''), W / 2, y, 8, '#7fff9a', 'center');
      } else drawText(ctx, 'Nikt nic nie wyciągnął. Jeszcze raz?', W / 2, y, 8, '#ff9f9f', 'center');
      if (endT > 60) drawText(ctx, 'Spacja - wróć do gry', W / 2, 146, 8, '#ccc', 'center');
    }
  }

  return { start, update, draw, rollTriple, get firstId() { return firstId; }, get machines() { return machines; } };
})();
