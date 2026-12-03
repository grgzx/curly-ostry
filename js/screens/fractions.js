// Podgra „Tort na ułamki” (poziom 10, docs/podgry.md „Podgra 7”): okrągły tort w kawałkach i pytania z ułamkami.
// Pytania i ich generator są w FractionData (fractions_data.js). Odpowiada się bananem:
// Zadania „zaznacz”: D (P2: →) dokłada kolejny kawałek tortu (zgodnie z ruchem wskazówek), A (P2: ←) zdejmuje ostatni,
// C (P2: kropka) rzuca banana w przycisk SPRAWDŹ. Zaznaczenie jest wspólne dla obu graczy.
// Zadania z odpowiedziami (trzy talerzyki jeden pod drugim): W S (P2: ↑ ↓) wybierają talerzyk.
// C (P2: kropka) rzuca banana w wybrany cel. Podpowiedź z klawiszami stoi na dole przez cały czas.
// Bez Esc i bez „Pomiń”: podgra kończy się sama (limit prób na pytanie i limit czasu na próbę).
const Fractions = (() => {
  const ROUNDS = FractionData.COUNT, WIN = FractionData.WIN;
  const READY_T = 120, GOOD_T = 70, BAD_T = 55, REVEAL_T = 230, ASK_T = 15 * 60;
  const TRIES = 2, RETRY_T = 240, WON_T = 150;
  const BANANA_V = 5, REPEAT_FIRST = 16, REPEAT_EVERY = 5;
  const LEDGE_Y = 194, CX = 104, CY = 126, R = 54;
  const OUT = '#1c1030';
  const SPOTS_1P = [192], SPOTS_2P = [174, 210];
  const PLATE_X = 250, PLATE_W = 118, PLATE_H = 26, PLATE_Y = [82, 114, 146];
  const BTN = { x: 250, y: 150, w: 118, h: 24 };

  let qs = [], q = null, idx = 0, right = 0, tries = 0, sel = new Set(), marks = [];
  let phase = 'idle', timer = 0, askT = 0, ready = 0, end = 0, t = 0, result = null, hintOn = false;
  let throwers = [], bananas = [], pops = [], targets = [], msg = '', lastKeys = new Set(), shake = 0, revealed = false;

  // --- cele ---

  function sliceCenter(i, n, k) {
    const a = (i + 0.5) * Math.PI * 2 / n - Math.PI / 2, rr = R * (k || 0.62);
    return { x: CX + Math.cos(a) * rr, y: CY + Math.sin(a) * rr };
  }

  function buildTargets() {
    if (q.kind === 'pick') targets = [{ type: 'button', i: 0, x: BTN.x + BTN.w / 2, y: BTN.y + BTN.h / 2 }];
    else targets = q.options.map((o, i) => ({ type: 'plate', i, x: PLATE_X + PLATE_W / 2, y: PLATE_Y[i] + PLATE_H / 2 }));
  }

  // --- rozgrywka ---

  function newQuestion() {
    q = qs[idx];
    tries = 0; sel = new Set(); hintOn = false; revealed = false; msg = '';
    askT = ASK_T; phase = 'ask'; bananas = [];
    buildTargets();
    for (const th of throwers) { th.cur = 0; th.rep = REPEAT_FIRST; }
  }

  function start(game) {
    t = 0; ready = READY_T; end = 0; result = null; shake = 0; idx = 0; right = 0;
    marks = new Array(ROUNDS).fill(null);
    qs = FractionData.makeQuestions(Engine.rand, ROUNDS, lastKeys);
    lastKeys = new Set(qs.map(x => x.key));
    const spots = game.players.length > 1 ? SPOTS_2P : SPOTS_1P;
    throwers = game.players.map((p, i) => ({
      id: p.id, kind: p.kind, x: spots[i], cur: 0, rep: REPEAT_FIRST,
      color: p.kind === 'curly' ? '#ffd23f' : '#7fd6ff',
    }));
    bananas = []; pops = [];
    newQuestion();
  }

  function leave(game) { game.exitMini(); }

  function spawnPops(x, y, color, n) {
    for (let i = 0; i < (n || 10); i++) {
      const a = Engine.rand() * Math.PI * 2, v = 0.6 + Engine.rand() * 2;
      pops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 30 + Engine.rand() * 18, c: i % 3 ? color : '#fff4d6' });
    }
  }

  function throwBanana(th) {
    const tg = targets[th.cur];
    if (!tg || phase !== 'ask' || bananas.some(b => b.owner === th)) return false;
    const x0 = th.x, y0 = LEDGE_Y - 16, d = Math.hypot(tg.x - x0, tg.y - y0);
    bananas.push({ x: x0, y: y0, vx: (tg.x - x0) / d * BANANA_V, vy: (tg.y - y0) / d * BANANA_V, rot: 0, owner: th, target: tg, left: d });
    Audio_.play('throw');
    return true;
  }

  function good() {
    marks[idx] = 'ok'; right++;
    phase = 'good'; timer = GOOD_T; Audio_.play('ding');
    spawnPops(q.kind === 'pick' ? CX : PLATE_X + PLATE_W / 2, q.kind === 'pick' ? CY : 120, '#7fff9a', 14);
  }

  function reveal() {
    marks[idx] = 'miss'; revealed = true;
    phase = 'reveal'; timer = REVEAL_T; msg = 'Tak to się rozwiązuje:';
    if (q.kind === 'pick') { sel = new Set(); for (let i = 0; i < q.k; i++) sel.add(i); }
    Audio_.play('puff');
  }

  function wrong(why) {
    tries++;
    hintOn = true; msg = why || (q.kind === 'pick' ? 'Nie to! Kawałki znikły, spróbuj jeszcze raz.' : 'Nie ta odpowiedź, spróbuj jeszcze raz.');
    if (tries >= TRIES) return reveal();
    phase = 'bad'; timer = BAD_T; shake = 8; sel = new Set(); askT = ASK_T;
    Audio_.play('stomp');
  }

  function apply(tg) {
    if (q.kind === 'pick') {
      if (sel.size === q.k) good();
      else wrong(sel.size < q.k ? 'Za mało kawałków. Trzeba ich ' + q.k + '.' : 'Za dużo kawałków. Trzeba ich ' + q.k + '.');
    } else if (tg.i === q.answer) { sel = new Set([tg.i]); good(); }
    else { sel = new Set([tg.i]); wrong(); }
  }

  function finish(game) {
    const won = right >= WIN;
    result = { right, won, first: game.awardMini('ulamki', right, won) };
    phase = 'end';
    end = won ? WON_T : -RETRY_T;
  }

  function moveCursor(th, dir) {
    const n = targets.length;
    th.cur = (th.cur + dir + n) % n;
  }

  // act: left / right / jump (W, ↑) / down (S, ↓); w zadaniu „zaznacz” prawo dokłada kawałek, lewo zdejmuje ostatni
  function navigate(th, act) {
    if (q.kind === 'pick') {
      if (act === 'right' && sel.size < q.n) sel.add(sel.size);
      else if (act === 'left' && sel.size > 0) sel.delete(sel.size - 1);
      else return;
      Audio_.play('catch');
      return;
    }
    moveCursor(th, act === 'left' || act === 'jump' ? -1 : 1);
  }

  function update(game) {
    if (Engine.keyHit('Escape') && game.canSkip()) { leave(game); return; }
    if (ready > 0) { ready--; return; }
    if (phase === 'end') {
      if (end > 0) { if (--end <= 0) leave(game); return; }
      if (throwers.some(th => Engine.hit(th.id, 'action'))) return start(game);
      if (++end >= 0) leave(game);
      return;
    }
    t++;
    if (shake > 0) shake--;

    if (phase === 'ask') {
      if (--askT <= 0) { tries = TRIES; wrong('Czas minął!'); }
      for (const th of throwers) {
        for (const act of ['left', 'right', 'jump', 'down']) {
          if (Engine.hit(th.id, act)) { navigate(th, act); th.rep = REPEAT_FIRST; }
          else if (Engine.held(th.id, act) && --th.rep <= 0) { navigate(th, act); th.rep = REPEAT_EVERY; }
        }
        if (Engine.hit(th.id, 'action')) throwBanana(th);
      }
    }

    for (const b of bananas) {
      b.x += b.vx; b.y += b.vy; b.rot += 0.45; b.left -= BANANA_V;
      if (b.left <= 0) {
        b.dead = true;
        if (phase === 'ask') apply(b.target); else spawnPops(b.x, b.y, '#8a8aa0', 3);
        if (phase === 'ask') spawnPops(b.x, b.y, '#ffd23f', 5);
      }
    }
    bananas = bananas.filter(b => !b.dead);
    for (const p of pops) { p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life--; }
    pops = pops.filter(p => p.life > 0);

    if ((phase === 'good' || phase === 'reveal') && --timer <= 0) {
      idx++;
      if (idx >= ROUNDS) finish(game); else newQuestion();
    } else if (phase === 'bad' && --timer <= 0) { phase = 'ask'; bananas = []; }
  }

  // --- rysowanie ---

  const rect = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

  function wedge(ctx, i, n, r, grow) {
    const a0 = i * Math.PI * 2 / n - Math.PI / 2, a1 = (i + 1) * Math.PI * 2 / n - Math.PI / 2, am = (a0 + a1) / 2;
    const ox = Math.cos(am) * (grow || 0), oy = Math.sin(am) * (grow || 0);
    ctx.beginPath(); ctx.moveTo(CX + ox, CY + oy); ctx.arc(CX + ox, CY + oy, r, a0, a1); ctx.closePath();
  }

  function drawCake(ctx, n, interactive) {
    ctx.fillStyle = '#e8e0f0'; ctx.beginPath(); ctx.arc(CX, CY, R + 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a89cc0'; ctx.lineWidth = 1; ctx.stroke();
    const lastOn = interactive && phase === 'ask' ? sel.size - 1 : -1;
    for (let i = 0; i < n; i++) {
      const on = interactive && sel.has(i), lifted = i === lastOn;
      wedge(ctx, i, n, R, lifted ? 3 : 0);
      ctx.fillStyle = on ? (revealed ? '#7fff9a' : '#ffd23f') : i % 2 ? '#f4b6cc' : '#f9cfdc';
      ctx.fill();
      ctx.strokeStyle = lifted ? '#ffffff' : OUT; ctx.lineWidth = lifted ? 2 : 1; ctx.stroke();
      wedge(ctx, i, n, R * 0.55, lifted ? 3 : 0);
      ctx.fillStyle = on ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.28)'; ctx.fill();
      const c = sliceCenter(i, n, 0.8);
      ctx.fillStyle = on ? '#fff' : '#d6402b';
      ctx.beginPath(); ctx.arc(c.x, c.y, n > 8 ? 1.8 : 2.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(CX, CY, 3, 0, Math.PI * 2); ctx.fill();
  }

  function drawBars(ctx, x, y, w) {
    drawText(ctx, 'Paski pomagają:', x, y - 11, 8, '#ffd23f');
    q.bars.forEach(([num, den], i) => {
      const by = y + i * 24;
      for (let k = 0; k < den; k++) {
        rect(ctx, x + k * w / den, by, w / den - 1, 12, k < num ? '#ffd23f' : '#3b3158');
      }
      drawText(ctx, num + '/' + den, x + w + 6, by + 2, 8, '#fff4d6');
    });
  }

  function drawTargets(ctx) {
    const curSet = new Set(phase === 'ask' ? throwers.map(th => th.cur) : []);
    if (q.kind === 'pick') {
      const lit = phase === 'ask';
      rect(ctx, BTN.x, BTN.y, BTN.w, BTN.h, lit ? '#fff4d6' : '#6a5a90');
      ctx.strokeStyle = lit ? '#ffffff' : OUT; ctx.lineWidth = lit ? 2 : 1; ctx.strokeRect(BTN.x + 0.5, BTN.y + 0.5, BTN.w - 1, BTN.h - 1);
      drawText(ctx, 'SPRAWDŹ', BTN.x + BTN.w / 2, BTN.y + 8, 8, lit ? '#251a39' : '#fff4d6', 'center');
      drawText(ctx, 'zaznaczone: ' + sel.size, BTN.x + BTN.w / 2, BTN.y - 12, 8, '#fff4d6', 'center');
      return;
    }
    q.options.forEach((o, i) => {
      const y = PLATE_Y[i], lit = curSet.has(i), picked = sel.has(i);
      const showOk = revealed && i === q.answer;
      rect(ctx, PLATE_X, y, PLATE_W, PLATE_H, showOk ? '#7fff9a' : picked && phase === 'good' ? '#7fff9a' : picked ? '#ff9f9f' : lit ? '#fff4d6' : '#e8e0f0');
      ctx.strokeStyle = lit ? '#ffd23f' : OUT; ctx.lineWidth = lit ? 2 : 1; ctx.strokeRect(PLATE_X + 0.5, y + 0.5, PLATE_W - 1, PLATE_H - 1);
      drawText(ctx, o, PLATE_X + PLATE_W / 2, y + 7, 12, '#251a39', 'center');
    });
  }

  function drawMonkey(ctx, th) {
    const x = th.x, y = LEDGE_Y;
    ctx.fillStyle = '#7a4a26'; ctx.fillRect(x - 6, y - 16, 12, 13);
    ctx.fillStyle = '#a8723e'; ctx.fillRect(x - 4, y - 14, 8, 8);
    ctx.fillStyle = '#7a4a26';
    ctx.beginPath(); ctx.arc(x - 5, y - 19, 2.5, 0, Math.PI * 2); ctx.arc(x + 5, y - 19, 2.5, 0, Math.PI * 2); ctx.arc(x, y - 20, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8c99a'; ctx.beginPath(); ctx.arc(x, y - 19, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c1c28'; ctx.fillRect(x - 2, y - 21, 1.5, 1.5); ctx.fillRect(x + 1, y - 21, 1.5, 1.5);
    ctx.fillStyle = th.color; ctx.fillRect(x - 4, y - 26, 3, 3); ctx.fillRect(x + 1, y - 26, 3, 3);
    const tg = targets[th.cur];
    if (tg && phase === 'ask') {
      const dx = tg.x - x, dy = tg.y - (y - 16), d = Math.hypot(dx, dy);
      for (let i = 1; i <= 4; i++) {
        ctx.globalAlpha = 0.75 - i * 0.12; ctx.fillStyle = th.color;
        ctx.fillRect(x + dx / d * (10 + i * 14) - 1, y - 16 + dy / d * (10 + i * 14) - 1, 2, 2);
      }
      ctx.globalAlpha = 1;
      if (tg.type !== 'button') { ctx.strokeStyle = th.color; ctx.lineWidth = 1.5; ctx.strokeRect(tg.x - 5.5, tg.y - 5.5, 11, 11); }
    }
  }

  function drawBanana(ctx, b) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
    ctx.strokeStyle = 'rgba(255,210,63,0.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 4.5, -1.1, 1.1); ctx.stroke();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 4.5, -1.1, 1.1); ctx.stroke();
    ctx.restore();
  }

  function drawHUD(ctx) {
    drawText(ctx, 'TORT ' + Math.min(idx + 1, ROUNDS) + '/' + ROUNDS, 6, 3, 8, '#ffd23f');
    drawText(ctx, 'dobrze: ' + right + ' (trzeba ' + WIN + ')', W - 6, 3, 8, '#fff4d6', 'right');
    const bw = 13, bx = Math.round(W / 2 - ROUNDS * bw / 2);
    for (let i = 0; i < ROUNDS; i++) {
      rect(ctx, bx + i * bw, 4, bw - 2, 6, '#130d22');
      rect(ctx, bx + i * bw + 1, 5, bw - 4, 4, marks[i] === 'ok' ? '#7fff9a' : marks[i] === 'miss' ? '#ff7f7f' : i === idx && phase !== 'end' ? '#fff4d6' : '#3b3158');
    }
    if (phase === 'ask' && askT < 6 * 60) drawText(ctx, 'czas: ' + Math.ceil(askT / 60), W - 6, 13, 8, '#ff9f9f', 'right');
    if (!ready && phase !== 'end') drawControls(ctx);
  }

  function controlsLine(th, two) {
    const p2 = th.id === 'p2';
    const k = p2 ? { lr: '← →', ud: '↑ ↓', c: 'kropka' }
      : two ? { lr: 'A D', ud: 'W S', c: 'C' }
        : { lr: 'A D / ← →', ud: 'W S / ↑ ↓', c: 'C' };
    const text = q.kind !== 'pick' ? k.ud + ' wybór odpowiedzi, ' + k.c + ' zatwierdza'
      : k.lr + ' dokłada/zdejmuje kawałki, ' + k.c + ' sprawdza';
    return two ? (p2 ? 'P2: ' : 'P1: ') + text : text;
  }

  function drawControls(ctx) {
    if (!q) return;
    const two = throwers.length > 1, y0 = two ? 198 : 202;
    throwers.forEach((th, i) => drawText(ctx, controlsLine(th, two), W / 2, y0 + i * 10, 8, th.color, 'center'));
  }

  const Q_SIZE = 14, Q_LINE = 17;

  function fitSize(ctx, text, max, maxW) {
    let size = max;
    for (; size > 9; size--) {
      ctx.font = 'bold ' + size + 'px monospace';
      if (ctx.measureText(text).width <= maxW) break;
    }
    return size;
  }

  function drawQuestion(ctx) {
    const top = 12 + 4 + q.lines.length * Q_LINE;
    ctx.fillStyle = 'rgba(19,13,34,0.72)'; ctx.fillRect(0, 12, W, top - 12);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(0, top - 1, W, 1);
    q.lines.forEach((l, i) => {
      const size = fitSize(ctx, l, Q_SIZE, W - 24);
      drawText(ctx, l, W / 2, 16 + i * Q_LINE + (Q_SIZE - size) / 2, size, '#ffffff', 'center');
    });
    const text = revealed ? q.solution : hintOn ? q.hint : '';
    if (msg || text) {
      const lines = FractionData.wrap(text, 68);
      const bh = 12 + lines.length * 9, by = top + 2;
      ctx.fillStyle = 'rgba(19,13,34,0.88)'; ctx.fillRect(14, by, W - 28, bh);
      drawText(ctx, msg, W / 2, by + 2, 8, revealed ? '#ffd23f' : '#ff9f9f', 'center');
      lines.forEach((l, i) => drawText(ctx, l, W / 2, by + 11 + i * 9, 8, '#ffd23f', 'center'));
    }
  }

  function readyCard(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.78)'; ctx.fillRect(40, 40, W - 80, 140);
    drawText(ctx, 'TORT NA UŁAMKI', W / 2, 48, 16, '#ffd23f', 'center');
    drawText(ctx, 'Rozwiąż zadania, rzucając bananem:', W / 2, 74, 8, '#fff', 'center');
    drawText(ctx, 'w kawałki tortu albo w dobrą odpowiedź!', W / 2, 85, 8, '#fff', 'center');
    drawText(ctx, ROUNDS + ' zadań, ' + WIN + ' dobre = 5 prezentów', W / 2, 101, 8, '#7fff9a', 'center');
    drawText(ctx, 'Tort: D dokłada kawałek, A zdejmuje,', W / 2, 115, 8, '#ffd23f', 'center');
    drawText(ctx, 'C sprawdza odpowiedź.', W / 2, 125, 8, '#ffd23f', 'center');
    drawText(ctx, 'Odpowiedzi: W S wybierasz, C zatwierdza.', W / 2, 135, 8, '#ffd23f', 'center');
    if (throwers.length > 1) drawText(ctx, 'P2: to samo strzałkami, a zamiast C kropka.', W / 2, 146, 8, '#7fd6ff', 'center');
    else drawText(ctx, 'Działają też strzałki.', W / 2, 146, 8, '#7fd6ff', 'center');
    drawText(ctx, 'Błąd nie kosztuje tortu. Masz dwie próby na zadanie.', W / 2, 158, 8, '#ccc', 'center');
    drawText(ctx, 'Zaczynamy za chwilę...', W / 2, 168, 8, '#8a8aa0', 'center');
  }

  // Nieprzezroczysty panel zakrywa cały tort, przycisk, talerzyki i napisy pytania (tylko HUD u góry zostaje).
  const END_PANEL = { x: 8, y: 13, w: W - 16, h: 192 };

  function endCard(ctx) {
    const won = end > 0, P = END_PANEL;
    rect(ctx, P.x - 1, P.y - 1, P.w + 2, P.h + 2, OUT);
    rect(ctx, P.x, P.y, P.w, P.h, '#0d0818');
    if (won) {
      drawText(ctx, 'WYGRANA!', W / 2, 70, 16, '#7fff9a', 'center');
      drawText(ctx, 'Dobrze: ' + right + ' z ' + ROUNDS, W / 2, 98, 8, '#fff', 'center');
      drawText(ctx, result && result.first ? '+5 PREZENTÓW!' : 'Prezenty już odebrane', W / 2, 112, 8, '#ffd23f', 'center');
      if (end < 90) drawText(ctx, 'Za chwilę wrócisz na wieżę...', W / 2, 136, 8, '#ccc', 'center');
    } else {
      drawText(ctx, 'Spróbuj jeszcze raz!', W / 2, 70, 14, '#ff9f9f', 'center');
      drawText(ctx, 'Dobrze: ' + right + ' z ' + ROUNDS + ' (trzeba ' + WIN + ')', W / 2, 98, 8, '#fff', 'center');
      drawText(ctx, 'Rzuć bananem - nowy tort', W / 2, 116, 8, '#ffd23f', 'center');
      drawText(ctx, 'Albo wrócisz na wieżę za ' + Math.max(1, Math.ceil(-end / 60)) + ' s', W / 2, 130, 8, '#ccc', 'center');
    }
  }

  function draw(ctx) {
    ctx.save();
    if (shake > 0) ctx.translate(Math.round(Math.sin(t * 1.9) * shake / 2), 0);
    rect(ctx, -8, -8, W + 16, H + 16, '#1a1030');
    for (let i = 0; i < 6; i++) rect(ctx, i * 70 - 10, 0, 34, H, i % 2 ? '#201438' : '#1d1233');
    rect(ctx, 0, LEDGE_Y, W, H - LEDGE_Y, '#3a2c22'); rect(ctx, 0, LEDGE_Y, W, 2, '#f2c078');
    if (q) {
      if (q.kind === 'pick') drawCake(ctx, q.n, true);
      else if (hintOn) drawBars(ctx, 24, 90, 150);
      else drawCake(ctx, 8, false);
      if (q.kind === 'pick' && hintOn) drawBars(ctx, 190, 90, 40);
      drawTargets(ctx);
      throwers.forEach(th => drawMonkey(ctx, th));
      bananas.forEach(b => drawBanana(ctx, b));
      drawQuestion(ctx);
    }
    for (const p of pops) { ctx.globalAlpha = Math.min(1, p.life / 20); rect(ctx, p.x - 1, p.y - 1, 2.5, 2.5, p.c); }
    ctx.globalAlpha = 1;
    drawHUD(ctx);
    if (ready) readyCard(ctx);
    if (phase === 'end') endCard(ctx);
    ctx.restore();
  }

  return {
    start, update, draw, throwBanana, moveCursor, navigate, apply,
    ROUNDS, WIN, TRIES, READY_T, RETRY_T, WON_T, ASK_T, BTN, END_PANEL, LEDGE_Y, PLATE_W, PLATE_H, CX, CY, R, PLATE_X, PLATE_Y,
    get q() { return q; }, get qs() { return qs; }, get phase() { return phase; }, get idx() { return idx; },
    get right() { return right; }, get marks() { return marks; }, get targets() { return targets; },
    get throwers() { return throwers; }, get bananas() { return bananas; }, get ready() { return ready; },
    get end() { return end; }, get hintOn() { return hintOn; }, get tries() { return tries; },
    get sel() { return sel; }, get revealed() { return revealed; }, get askT() { return askT; },
    get firstPrize() { return !!(result && result.first); },
  };
})();
