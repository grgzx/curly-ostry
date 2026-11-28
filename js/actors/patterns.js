// Podgra „Ciągi i wzory” (poziom beach-1): tablica z ciągiem i 2–3 platformy z odpowiedziami.
// Platformy to kafle 'F' (jednokierunkowe, rysuje je ten plik). Zła opada i wraca po chwili, bez kary w tortach.
// Zadania generuje PatternData.generate(ziarno) z patterns_data.js (ziarno losuje Engine.rand).
const Patterns = (() => {
  const ROUNDS = PatternData.ROUNDS, WIN = 6;
  const SHAPE_COL = { o: '#ff6ba8', q: '#32c8d0', t: '#ffd23f', s: '#7fff9a' };
  let thing = null, tasks = [], idx = 0, right = 0, wrongRun = 0, phase = 'idle', timer = 0, armed = false, firstTry = true;
  let marks = [], hint = '', result = null;
  const used = new Set();

  function setTiles(game, o, ch) { for (let i = 0; i < o.len; i++) game.level.set(o.tx + i, o.ty, ch); }
  const task = () => tasks[idx];

  function newRound(game) {
    const k = task();
    const starts = k.choices.length === 3 ? [-7, -1, 5] : [-4, 2];
    thing.opts = k.choices.map((c, i) => ({ tx: thing.tx + starts[i], ty: thing.gy - 2, len: 3, choice: c, ok: i === k.correct, state: 'solid', shake: 0 }));
    for (const o of thing.opts) setTiles(game, o, 'F');
    phase = 'ask'; armed = false; firstTry = true;
  }

  function start(game, t) {
    thing = t;
    const seed = Math.floor(Engine.rand() * 2147483647);
    tasks = PatternData.generate(seed, used);
    for (const k of tasks) used.add(k.sig);
    idx = 0; right = 0; wrongRun = 0; marks = []; hint = ''; result = null;
    game.state = 'pattern';
    Audio_.play('checkpoint');
    newRound(game);
  }

  function clear(game) {
    if (thing && thing.opts) for (const o of thing.opts) setTiles(game, o, '.');
    if (thing) thing.opts = null;
    phase = 'idle';
  }

  function leave(game) { clear(game); if (game.state === 'pattern') game.state = 'play'; }

  function standing(game, o) {
    return game.players.some(p => !p.dead && p.vy >= 0 && Math.abs(p.y + p.h - o.ty * TS) <= 2 && p.x + p.w > o.tx * TS && p.x < (o.tx + o.len) * TS);
  }

  function choose(game, o) {
    if (o.ok) {
      o.state = 'lit'; marks.push(firstTry ? 'ok' : 'miss'); if (firstTry) right++;
      wrongRun = 0; hint = ''; phase = 'good'; timer = 80;
      Audio_.play('ding');
    } else {
      o.state = 'shake'; o.shake = 36; firstTry = false; wrongRun++;
      if (wrongRun >= 2) hint = task().hint;
      phase = 'bad'; timer = 36 + 90;
      Audio_.play('stomp');
    }
  }

  function finish(game) {
    const won = right >= WIN;
    result = { right, won, first: game.awardMini('wzory', right, won) };
    phase = 'end'; timer = 200;
    for (const o of thing.opts) setTiles(game, o, '.');
  }

  function update(game) {
    if (Engine.keyHit('Escape')) { leave(game); return; }
    game.updatePlay();
    if (game.state !== 'pattern') { clear(game); return; }
    if (!game.players.some(p => !p.dead && Math.abs(p.x - thing.x) < 12 * TS && Math.abs(p.y - thing.y) < 10 * TS)) { leave(game); return; }
    if (phase === 'end') { if (--timer <= 0 || Engine.keyHit('Space') || Engine.keyHit('Enter')) leave(game); return; }
    if (phase === 'ask') {
      const on = thing.opts.filter(o => standing(game, o));
      if (!armed) armed = !on.length;
      else if (on.length) choose(game, on[0]);
    } else if (phase === 'bad') {
      for (const o of thing.opts) {
        if (o.state === 'shake' && --o.shake <= 0) { o.state = 'gone'; setTiles(game, o, '.'); }
      }
      if (--timer <= 0) {
        for (const o of thing.opts) if (o.state === 'gone') { o.state = 'solid'; setTiles(game, o, 'F'); }
        phase = 'ask'; armed = false;
      }
    } else if (phase === 'good' && --timer <= 0) {
      idx++;
      if (idx >= ROUNDS) finish(game); else newRound(game);
    }
  }

  function drawShape(ctx, id, cx, cy, r, col) {
    ctx.fillStyle = col || SHAPE_COL[id];
    ctx.beginPath();
    if (id === 'o') ctx.arc(cx, cy, r, 0, Math.PI * 2);
    else if (id === 'q') ctx.rect(cx - r, cy - r, 2 * r, 2 * r);
    else if (id === 't') { ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy + r); ctx.lineTo(cx - r, cy + r); ctx.closePath(); }
    else for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r * 1.1; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    ctx.fill();
  }

  function drawItem(ctx, k, text, cx, y, col) {
    if (k.kind === 'shape') drawShape(ctx, text, cx, y + 9, 6, col);
    else drawText(ctx, text, cx, y + 4, 9, col || '#fff4d6', 'center');
  }

  function drawPlank(ctx, o, k) {
    if (o.state === 'gone') return;
    const jx = o.state === 'shake' ? (Engine.frame % 2 ? 1 : -1) : 0;
    const x = Math.round(o.tx * TS - Camera.x) + jx, y = Math.round(o.ty * TS - Camera.y), w = o.len * TS;
    const lit = o.state === 'lit';
    ctx.fillStyle = '#2a1a0a'; ctx.fillRect(x - 1, y - 1, w + 2, 10);
    ctx.fillStyle = lit ? '#4cd23c' : '#b8843f'; ctx.fillRect(x, y, w, 8);
    ctx.fillStyle = lit ? '#9bf08a' : '#d9a85f'; ctx.fillRect(x, y, w, 2);
    ctx.fillStyle = lit ? '#2e9a3a' : '#8b5a2b'; for (let i = 1; i < o.len; i++) ctx.fillRect(x + i * TS - 1, y + 2, 1, 6);
    if (o.state === 'shake') { ctx.fillStyle = '#2a1a0a'; ctx.fillRect(x + 14, y, 1, 8); ctx.fillRect(x + 31, y + 2, 1, 6); }
    const cx = x + w / 2, bw = k.kind === 'cipher' ? 26 : 22;
    ctx.fillStyle = 'rgba(19,13,34,.85)'; ctx.fillRect(cx - bw / 2, y - 22, bw, 17);
    drawItem(ctx, k, o.choice, Math.round(cx), y - 22, lit ? '#7fff9a' : null);
    if (k.kind === 'shape' && lit) drawShape(ctx, o.choice, Math.round(cx), y - 13, 6, '#9bf08a');
  }

  function drawBoard(ctx, t, k, filled, hop) {
    const cell = k ? (k.kind === 'cipher' ? 34 : 22) : 22;
    const items = k ? k.shown.concat([filled || k.ask]) : ['2', '4', '8', '?'];
    const w = items.length * cell + 12, cx = Math.round(t.x + 8 - Camera.x), x0 = cx - Math.round(w / 2);
    const y = Math.round(t.gy * TS - 100 - Camera.y) + hop;
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x0 + 4, y + 30, 3, 66 - hop); ctx.fillRect(x0 + w - 7, y + 30, 3, 66 - hop);
    ctx.fillStyle = '#130d22'; ctx.fillRect(x0 - 1, y - 1, w + 2, 34);
    ctx.fillStyle = filled ? '#2e9a3a' : '#2b3f6a'; ctx.fillRect(x0, y, w, 32);
    ctx.fillStyle = '#fff4d6'; ctx.fillRect(x0, y, w, 1); ctx.fillRect(x0, y + 31, w, 1);
    drawText(ctx, k ? 'CO DALEJ?' : 'CIĄGI I WZORY', cx, y + 2, 7, '#ffd23f', 'center');
    items.forEach((s, i) => {
      const ix = x0 + 6 + i * cell + cell / 2, last = i === items.length - 1;
      if (last) { ctx.fillStyle = '#130d22'; ctx.fillRect(Math.round(ix - cell / 2 + 2), y + 12, cell - 4, 17); }
      const col = last ? (filled ? '#7fff9a' : (Engine.frame >> 4) % 2 ? '#ffd23f' : '#fff4d6') : null;
      if (k) drawItem(ctx, k, s, Math.round(ix), y + 12, col);
      else drawText(ctx, s, Math.round(ix), y + 16, 9, col || '#fff4d6', 'center');
    });
  }

  function drawWorld(ctx, t, game) {
    const active = t === thing && t.opts;
    const hop = active && phase === 'good' ? -Math.abs(Math.round(Math.sin(Engine.frame / 4) * 3)) : 0;
    if (!active) {
      drawBoard(ctx, t, null, null, 0);
      if (t.near > 0 && game.state === 'play') { t.near--; drawText(ctx, '↓ / S - ciągi i wzory', Math.round(t.x + 8 - Camera.x), Math.round(t.gy * TS - 114 - Camera.y), 8, '#ffd23f', 'center'); }
      return;
    }
    const k = task();
    drawBoard(ctx, t, k, phase === 'good' || phase === 'end' ? (k.kind === 'cipher' ? k.ask.replace('?', k.answer) : k.answer) : null, hop);
    for (const o of t.opts) drawPlank(ctx, o, k);
  }

  function drawOverlay(ctx) {
    const barW = 14, bx = Math.round(W / 2 - ROUNDS * barW / 2);
    ctx.fillStyle = 'rgba(19,13,34,.85)'; ctx.fillRect(W / 2 - 110, 20, 220, 25);
    drawText(ctx, 'ZADANIE ' + Math.min(idx + 1, ROUNDS) + '/' + ROUNDS + '   dobrze: ' + right + ' (trzeba ' + WIN + ')', W / 2, 23, 8, '#ffd23f', 'center');
    for (let i = 0; i < ROUNDS; i++) {
      ctx.fillStyle = '#130d22'; ctx.fillRect(bx + i * barW, 34, barW - 2, 6);
      const m = marks[i];
      ctx.fillStyle = m === 'ok' ? '#7fff9a' : m === 'miss' ? '#ff7f7f' : i === idx ? '#fff4d6' : '#3b3158';
      ctx.fillRect(bx + i * barW + 1, 35, barW - 4, 4);
    }
    const msg = phase === 'ask' && !armed ? ['Zejdź na ziemię i wybierz odpowiedź', '#fff'] : phase === 'ask' ? ['Wskocz na platformę z dobrą odpowiedzią!', '#fff']
      : phase === 'bad' ? ['Ojej! Spróbuj jeszcze raz', '#ff9f9f'] : phase === 'good' ? ['Dobrze!', '#7fff9a'] : null;
    if (msg) { ctx.fillStyle = 'rgba(19,13,34,.85)'; ctx.fillRect(W / 2 - 120, H - 54, 240, 14); drawText(ctx, msg[0], W / 2, H - 51, 8, msg[1], 'center'); }
    if (hint && phase !== 'end') {
      ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(20, H - 30, W - 40, 20);
      drawText(ctx, 'Podpowiedź: ' + hint, W / 2, H - 25, 8, '#ffd23f', 'center');
    }
    drawText(ctx, 'Esc - wyjdź', W - 4, H - 12, 8, '#ccc', 'right');
    if (phase === 'end' && result) {
      ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(48, 70, 288, 76);
      drawText(ctx, result.won ? 'WYGRANA!' : 'PRAWIE!', W / 2, 78, 16, result.won ? '#7fff9a' : '#ff9f9f', 'center');
      drawText(ctx, 'Dobrze: ' + result.right + ' z ' + ROUNDS, W / 2, 104, 8, '#fff', 'center');
      if (result.first) drawText(ctx, '+3 PREZENTY!', W / 2, 118, 8, '#ffd23f', 'center');
      else if (!result.won) drawText(ctx, 'Tablica czeka na kolejną próbę', W / 2, 118, 8, '#ccc', 'center');
    }
  }

  function init(game, t) {
    t.tx = Math.round(t.x / TS);
    t.opts = null; t.near = 0;
  }

  return { start, init, update, drawWorld, drawOverlay, leave, get phase() { return phase; }, get right() { return right; }, get thing() { return thing; }, get idx() { return idx; }, get task() { return tasks[idx]; }, ROUNDS, WIN };
})();
