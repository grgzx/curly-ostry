// Podgra „Ciągi i wzory” (poziom beach-1): tablica z ciągiem i 2–3 platformy z odpowiedziami. Krótka (ok. minuta), łatwa, bez wyjścia w środku.
// Platformy to kafle 'F' (jednokierunkowe, rysuje je ten plik). Zła opada i wraca po chwili, bez kary w tortach.
// Zadania generuje PatternData.generate(ziarno) z patterns_data.js (ziarno losuje Engine.rand).
// Kończy się sama: 5 zadań, a każde ma limit czasu i dwóch pomyłek (potem reguła i rozwiązanie, dalej). Gracze nie wyjdą poza tablicę.
// Po przegranej: „Spróbuj jeszcze raz!”, klawisz banana powtarza, po ok. 4 s bez klawisza gra wraca do poziomu.
const Patterns = (() => {
  const ROUNDS = PatternData.ROUNDS, WIN = 4, TASK_FRAMES = 720, RETRY_FRAMES = 240;
  const SHAPE_COL = { o: '#ff6ba8', q: '#32c8d0', t: '#ffd23f', s: '#7fff9a' };
  let thing = null, tasks = [], idx = 0, right = 0, wrongs = 0, phase = 'idle', timer = 0, taskT = 0, armed = false, firstTry = true;
  let marks = [], hint = '', result = null;
  const used = new Set();

  function setTiles(game, o, ch) { for (let i = 0; i < o.len; i++) game.level.set(o.tx + i, o.ty, ch); }
  const task = () => tasks[idx];

  function clearTiles(game) { if (thing && thing.opts) for (const o of thing.opts) setTiles(game, o, '.'); }

  function newRound(game) {
    clearTiles(game);
    const k = task();
    const starts = k.choices.length === 3 ? [-7, -1, 5] : [-4, 2];
    thing.opts = k.choices.map((c, i) => ({ tx: thing.tx + starts[i], ty: thing.gy - 2, len: 3, choice: c, ok: i === k.correct, state: 'solid', shake: 0 }));
    for (const o of thing.opts) setTiles(game, o, 'F');
    phase = 'ask'; armed = false; firstTry = true; wrongs = 0; hint = ''; taskT = TASK_FRAMES;
  }

  // Na czas podgry reszta poziomu stoi (wrogowie nie są aktualizowani), a gracze nie wyjdą poza płaski odcinek.
  function start(game, t) {
    thing = t;
    const seed = Math.floor(Engine.rand() * 2147483647);
    if (used.size > 40) used.clear();
    tasks = PatternData.generate(seed, used);
    for (const k of tasks) used.add(k.sig);
    idx = 0; right = 0; marks = []; hint = ''; result = null;
    game.shots = [];
    game.players.forEach((p, i) => {
      if (p.dead || Math.abs(p.x - t.x) > 9 * TS || Math.abs(p.y - t.y) > 10 * TS) { p.dead = false; p.hp = Math.max(p.hp, 1); p.x = t.x + 4 + i * 14; p.y = t.gy * TS - p.h; p.vx = p.vy = 0; p.hook = null; }
    });
    game.state = 'pattern';
    Audio_.play('checkpoint');
    newRound(game);
  }

  function clear(game) {
    clearTiles(game);
    if (thing) thing.opts = null;
    phase = 'idle'; hint = '';
  }

  function leave(game) { clear(game); if (game.state === 'pattern') game.state = 'play'; }

  function confine(game) {
    for (const p of game.players) {
      const lo = (thing.tx - 8) * TS, hi = (thing.tx + 8) * TS - p.w;
      if (p.x < lo) { p.x = lo; p.vx = 0; } else if (p.x > hi) { p.x = hi; p.vx = 0; }
    }
  }

  function standing(game, o) {
    return game.players.some(p => !p.dead && p.vy >= 0 && Math.abs(p.y + p.h - o.ty * TS) <= 2 && p.x + p.w > o.tx * TS && p.x < (o.tx + o.len) * TS);
  }

  function reveal(game) {
    marks.push('miss'); hint = 'Reguła: ' + task().hint + ' Odpowiedź: ' + task().answer; phase = 'reveal'; timer = 170;
    for (const o of thing.opts) {
      if (o.ok) { o.state = 'lit'; setTiles(game, o, 'F'); } else { o.state = 'gone'; setTiles(game, o, '.'); }
    }
  }

  function choose(game, o) {
    if (o.ok) {
      o.state = 'lit'; marks.push(firstTry ? 'ok' : 'miss'); if (firstTry) right++;
      phase = 'good'; timer = 80;
      Audio_.play('ding');
    } else {
      o.state = 'shake'; o.shake = 36; firstTry = false; wrongs++;
      Audio_.play('stomp');
      if (wrongs >= 2) reveal(game); else { phase = 'bad'; timer = 50; }
    }
  }

  function finish(game) {
    const won = right >= WIN;
    result = { right, won, first: game.awardMini('wzory', right, won) };
    phase = won ? 'end' : 'retry'; timer = won ? 220 : RETRY_FRAMES;
    clearTiles(game);
    thing.opts = [];
  }

  function next(game) {
    if (idx + 1 >= ROUNDS) finish(game); else { idx++; newRound(game); }
  }

  function update(game) {
    const enemies = game.enemies;
    game.enemies = [];
    game.updatePlay();
    game.enemies = enemies;
    if (game.state !== 'pattern') { clear(game); return; }
    if (game.paused) return;
    confine(game);
    if (phase === 'end') { if (--timer <= 0) leave(game); return; }
    if (phase === 'retry') {
      timer--;
      if (timer <= 0) leave(game);
      else if (timer < RETRY_FRAMES - 30 && game.players.some(p => Engine.hit(p.id, 'action'))) start(game, thing);
      return;
    }
    if (phase === 'ask' || phase === 'bad') {
      if (--taskT <= 0) { reveal(game); return; }
    }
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
    } else if ((phase === 'good' || phase === 'reveal') && --timer <= 0) next(game);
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
    if (k.kind === 'shape' && text !== '?') drawShape(ctx, text, cx, y + 9, 6, col);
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
    const cx = x + w / 2, bw = 22;
    ctx.fillStyle = 'rgba(19,13,34,.85)'; ctx.fillRect(cx - bw / 2, y - 22, bw, 17);
    drawItem(ctx, k, o.choice, Math.round(cx), y - 22, lit ? '#7fff9a' : null);
    if (k.kind === 'shape' && lit) drawShape(ctx, o.choice, Math.round(cx), y - 13, 6, '#9bf08a');
  }

  function drawBoard(ctx, t, k, filled, hop) {
    const cell = 22;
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
    const active = t === thing && t.opts && phase !== 'idle';
    const hop = active && phase === 'good' ? -Math.abs(Math.round(Math.sin(Engine.frame / 4) * 3)) : 0;
    if (!active) {
      drawBoard(ctx, t, null, null, 0);
      if (t.near > 0 && game.state === 'play') { t.near--; drawText(ctx, '↓ / S - ciągi i wzory', Math.round(t.x + 8 - Camera.x), Math.round(t.gy * TS - 114 - Camera.y), 8, '#ffd23f', 'center'); }
      return;
    }
    const k = task();
    drawBoard(ctx, t, k, ['good', 'reveal', 'end', 'retry'].includes(phase) ? k.answer : null, hop);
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
      : phase === 'bad' ? ['Ojej! Spróbuj jeszcze raz', '#ff9f9f'] : phase === 'good' ? ['Dobrze!', '#7fff9a'] : phase === 'reveal' ? ['Zobacz, jak to działa', '#ffd23f'] : null;
    if (msg) { ctx.fillStyle = 'rgba(19,13,34,.85)'; ctx.fillRect(W / 2 - 120, H - 54, 240, 14); drawText(ctx, msg[0], W / 2, H - 51, 8, msg[1], 'center'); }
    if (hint && phase === 'reveal') {
      ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(10, H - 34, W - 20, 20);
      drawText(ctx, hint, W / 2, H - 29, 8, '#ffd23f', 'center');
    }
    if ((phase === 'end' || phase === 'retry') && result) {
      ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(48, 70, 288, 76);
      drawText(ctx, result.won ? 'WYGRANA!' : 'Spróbuj jeszcze raz!', W / 2, 78, 16, result.won ? '#7fff9a' : '#ff9f9f', 'center');
      drawText(ctx, 'Dobrze: ' + result.right + ' z ' + ROUNDS + ' (trzeba ' + WIN + ')', W / 2, 104, 8, '#fff', 'center');
      if (result.first) drawText(ctx, '+3 PREZENTY!', W / 2, 118, 8, '#ffd23f', 'center');
      else if (phase === 'retry') drawText(ctx, 'Klawisz banana - jeszcze raz', W / 2, 118, 8, '#ccc', 'center');
    }
  }

  function init(game, t) {
    t.tx = Math.round(t.x / TS);
    t.opts = null; t.near = 0;
    thing = null; phase = 'idle';
  }

  return { start, init, update, drawWorld, drawOverlay, leave, get phase() { return phase; }, get state() { return thing && thing.opts && thing.opts.map(o => o.state); }, get taskT() { return taskT; }, get hint() { return hint; }, get marks() { return marks; }, get right() { return right; }, get thing() { return thing; }, get idx() { return idx; }, get task() { return tasks[idx]; }, ROUNDS, WIN };
})();
