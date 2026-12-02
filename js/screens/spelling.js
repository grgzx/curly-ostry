// Podgra „Ortografia po polsku”: papuga dyktuje słowo, a małpy wskakują na platformę z właściwą literą.
// Platformy to kafle 'F' (jednokierunkowe, rysuje je ten plik). Zła opada i wraca po chwili, bez kary w tortach.
// Kończy się sama: 5 słów, a każde ma limit czasu i dwóch pomyłek (potem pokazuje się poprawne słowo i gra idzie dalej).
// Bez Esc i „Pomiń”: Esc to tylko pauza poziomu. Gracze nie wyjdą poza płaski odcinek pod papugą.
// Po przegranej: „Spróbuj jeszcze raz!”, klawisz banana powtarza, po ok. 4 s bez klawisza gra wraca do poziomu.
const Dictation = (() => {
  const ROUNDS = 5, WIN = 4, WORD_FRAMES = 600, RETRY_FRAMES = 240;
  let thing = null, order = [], idx = 0, right = 0, wrongs = 0, phase = 'idle', timer = 0, taskT = 0, armed = false, firstTry = true;
  let marks = [], hint = '', result = null;
  const used = new Set();

  function setTiles(game, o, ch) { for (let i = 0; i < o.len; i++) game.level.set(o.tx + i, o.ty, ch); }

  function word() { return WORDS_PL[order[idx]]; }

  function clearTiles(game) { if (thing && thing.opts) for (const o of thing.opts) setTiles(game, o, '.'); }

  function newRound(game) {
    clearTiles(game);
    const w = word(), okLeft = Engine.rand() < 0.5;
    const letters = okLeft ? [w[1], WORD_WRONG[w[1]]] : [WORD_WRONG[w[1]], w[1]];
    thing.opts = thing.plats.map((p, i) => ({ tx: p[0], ty: p[1], len: 3, letter: letters[i], ok: letters[i] === w[1], state: 'solid', shake: 0 }));
    for (const o of thing.opts) setTiles(game, o, 'F');
    phase = 'ask'; armed = false; firstTry = true; wrongs = 0; hint = ''; taskT = WORD_FRAMES;
  }

  // Na czas podgry reszta poziomu stoi (wrogowie nie są aktualizowani), a gracze nie wyjdą poza płaski odcinek.
  function start(game, t) {
    thing = t; order = pickWords(ROUNDS, used); idx = 0; right = 0; marks = []; hint = ''; result = null;
    game.shots = [];
    game.players.forEach((p, i) => {
      if (p.dead || Math.abs(p.x - t.x) > 7 * TS || Math.abs(p.y - t.y) > 10 * TS) { p.dead = false; p.hp = Math.max(p.hp, 1); p.x = t.x + 4 + i * 14; p.y = t.gy * TS - p.h; p.vx = p.vy = 0; p.hook = null; }
    });
    game.state = 'dictation';
    Audio_.play('checkpoint');
    newRound(game);
  }

  function clear(game) {
    clearTiles(game);
    if (thing) thing.opts = null;
    phase = 'idle'; hint = '';
  }

  function leave(game) { clear(game); if (game.state === 'dictation') game.exitMini(); }

  function confine(game) {
    const tx = Math.round(thing.x / TS);
    for (const p of game.players) {
      const lo = (tx - 5) * TS, hi = (tx + 6) * TS - p.w;
      if (p.x < lo) { p.x = lo; p.vx = 0; } else if (p.x > hi) { p.x = hi; p.vx = 0; }
    }
  }

  function standing(game, o) {
    return game.players.some(p => !p.dead && p.vy >= 0 && Math.abs(p.y + p.h - o.ty * TS) <= 2 && p.x + p.w > o.tx * TS && p.x < (o.tx + o.len) * TS);
  }

  function reveal(game) {
    marks.push('miss'); hint = word()[2]; phase = 'reveal'; timer = 170;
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
      if (wrongs >= 2) reveal(game); else { phase = 'bad'; timer = 60; }
    }
  }

  function finish(game) {
    const won = right >= WIN;
    result = { right, won, first: game.awardMini('ortografia', right, won) };
    phase = won ? 'end' : 'retry'; timer = won ? 220 : RETRY_FRAMES;
    clearTiles(game);
    thing.opts = [];
  }

  function next(game) {
    if (idx + 1 >= ROUNDS) finish(game); else { idx++; newRound(game); }
  }

  function update(game) {
    if (Engine.keyHit('Escape') && game.canSkip()) { leave(game); return; }
    const enemies = game.enemies;
    game.enemies = [];
    game.updatePlay();
    game.enemies = enemies;
    if (game.state !== 'dictation') { clear(game); return; }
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

  function filled(w, letter) { return w.replace('_', letter); }

  function drawPlank(ctx, o) {
    if (o.state === 'gone') return;
    const jx = o.state === 'shake' ? (Engine.frame % 2 ? 1 : -1) : 0;
    const x = Math.round(o.tx * TS - Camera.x) + jx, y = Math.round(o.ty * TS - Camera.y), w = o.len * TS;
    const lit = o.state === 'lit';
    ctx.fillStyle = '#2a1a0a'; ctx.fillRect(x - 1, y - 1, w + 2, 10);
    ctx.fillStyle = lit ? '#4cd23c' : '#b8843f'; ctx.fillRect(x, y, w, 8);
    ctx.fillStyle = lit ? '#9bf08a' : '#d9a85f'; ctx.fillRect(x, y, w, 2);
    ctx.fillStyle = lit ? '#2e9a3a' : '#8b5a2b'; for (let i = 1; i < o.len; i++) ctx.fillRect(x + i * TS - 1, y + 2, 1, 6);
    if (o.state === 'shake') { ctx.fillStyle = '#2a1a0a'; ctx.fillRect(x + 14, y, 1, 8); ctx.fillRect(x + 31, y + 2, 1, 6); }
    const cx = x + w / 2;
    ctx.fillStyle = 'rgba(19,13,34,.85)'; ctx.fillRect(cx - 9, y - 22, 18, 17);
    drawText(ctx, o.letter, cx, y - 21, 14, lit ? '#7fff9a' : '#fff4d6', 'center');
  }

  function drawParrot(ctx, t, hop) {
    const x = Math.round(t.x - Camera.x), y = Math.round(t.y - Camera.y);
    ctx.fillStyle = '#2a1a0a'; ctx.fillRect(x - 22, y + 15, 60, 5);
    ctx.fillStyle = '#6a4420'; ctx.fillRect(x - 22, y + 15, 60, 3);
    ctx.drawImage(Sprites.parrot, x - 4, y + hop - 1);
  }

  function drawWorld(ctx, t, game) {
    const active = t === thing && t.opts && phase !== 'idle';
    const hop = active && phase === 'good' ? -Math.abs(Math.round(Math.sin(Engine.frame / 4) * 4)) : 0;
    drawParrot(ctx, t, hop);
    if (!active) {
      if (t.near > 0 && game.state === 'play') { t.near--; drawText(ctx, '↓ / S - dyktando', Math.round(t.x + 8 - Camera.x), Math.round(t.y - 12 - Camera.y), 8, '#ffd23f', 'center'); }
      return;
    }
    for (const o of t.opts) drawPlank(ctx, o);
    if (phase !== 'end' && phase !== 'retry') {
      const w = word(), text = phase === 'good' || phase === 'reveal' ? filled(w[0], w[1]) : w[0];
      const x = Math.round(t.x + 8 - Camera.x), y = Math.round(t.y - Camera.y) + hop;
      ctx.fillStyle = '#130d22'; ctx.fillRect(x - 36, y - 24, 72, 16);
      const shown = phase === 'good' || phase === 'reveal';
      ctx.fillStyle = shown ? '#2e9a3a' : '#fff4d6'; ctx.fillRect(x - 35, y - 23, 70, 14);
      drawText(ctx, text, x, y - 21, 10, shown ? '#fff' : '#251a39', 'center');
    }
  }

  function drawOverlay(ctx) {
    const barW = 14, bx = Math.round(W / 2 - ROUNDS * barW / 2);
    ctx.fillStyle = 'rgba(19,13,34,.85)'; ctx.fillRect(W / 2 - 110, 20, 220, 25);
    drawText(ctx, 'DYKTANDO ' + Math.min(idx + 1, ROUNDS) + '/' + ROUNDS + '   dobrze: ' + right + ' (trzeba ' + WIN + ')', W / 2, 23, 8, '#ffd23f', 'center');
    for (let i = 0; i < ROUNDS; i++) {
      ctx.fillStyle = '#130d22'; ctx.fillRect(bx + i * barW, 34, barW - 2, 6);
      const m = marks[i];
      ctx.fillStyle = m === 'ok' ? '#7fff9a' : m === 'miss' ? '#ff7f7f' : i === idx ? '#fff4d6' : '#3b3158';
      ctx.fillRect(bx + i * barW + 1, 35, barW - 4, 4);
    }
    const msg = phase === 'ask' && !armed ? ['Zejdź na ziemię i wybierz literę', '#fff'] : phase === 'ask' ? ['Wskocz na platformę z dobrą literą!', '#fff']
      : phase === 'bad' ? ['Ojej! Spróbuj jeszcze raz', '#ff9f9f'] : phase === 'good' ? ['Dobrze!', '#7fff9a'] : phase === 'reveal' ? ['Zapamiętaj to słowo', '#ffd23f'] : null;
    if (msg) { ctx.fillStyle = 'rgba(19,13,34,.85)'; ctx.fillRect(W / 2 - 120, H - 54, 240, 14); drawText(ctx, msg[0], W / 2, H - 51, 8, msg[1], 'center'); }
    if (hint && phase === 'reveal') {
      ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(10, H - 34, W - 20, 20);
      drawText(ctx, hint, W / 2, H - 29, 8, '#ffd23f', 'center');
    }
    if ((phase === 'end' || phase === 'retry') && result) {
      ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(48, 70, 288, 76);
      drawText(ctx, result.won ? 'WYGRANA!' : 'Spróbuj jeszcze raz!', W / 2, 78, 16, result.won ? '#7fff9a' : '#ff9f9f', 'center');
      drawText(ctx, 'Dobrze: ' + result.right + ' z ' + ROUNDS + ' (trzeba ' + WIN + ')', W / 2, 104, 8, '#fff', 'center');
      if (result.first) drawText(ctx, '+5 PREZENTÓW!', W / 2, 118, 8, '#ffd23f', 'center');
      else if (phase === 'retry') drawText(ctx, 'Klawisz banana - jeszcze raz', W / 2, 118, 8, '#ccc', 'center');
    }
  }

  function init(game, t) {
    const tx = Math.round(t.x / TS), ty = t.gy - 2;
    t.plats = [[tx - 4, ty], [tx + 2, ty]];
    t.opts = null;
    thing = null; phase = 'idle';
  }

  return { start, init, update, drawWorld, drawOverlay, leave, get phase() { return phase; }, get taskT() { return taskT; }, get hint() { return hint; }, get marks() { return marks; }, get right() { return right; }, get thing() { return thing; }, get idx() { return idx; }, ROUNDS, WIN };
})();
