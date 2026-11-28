// Podgra „Ortografia po polsku”: papuga dyktuje słowo, a małpy wskakują na platformę z właściwą literą.
// Platformy to kafle 'F' (jednokierunkowe, rysuje je ten plik). Zła pęka i znika, małpa ląduje na ziemi dwa kafle niżej, bez straty tortu.
const Dictation = (() => {
  const ROUNDS = 8, WIN = 6;
  let thing = null, order = [], idx = 0, right = 0, wrongRun = 0, phase = 'idle', timer = 0, armed = false, firstTry = true;
  let marks = [], hint = '', result = null;
  const used = new Set();

  function setTiles(game, o, ch) { for (let i = 0; i < o.len; i++) game.level.set(o.tx + i, o.ty, ch); }

  function word() { return WORDS_PL[order[idx]]; }

  function newRound(game) {
    const w = word(), okLeft = Engine.rand() < 0.5;
    const letters = okLeft ? [w[1], WORD_WRONG[w[1]]] : [WORD_WRONG[w[1]], w[1]];
    thing.opts = thing.plats.map((p, i) => ({ tx: p[0], ty: p[1], len: 3, letter: letters[i], ok: letters[i] === w[1], state: 'solid', shake: 0 }));
    for (const o of thing.opts) setTiles(game, o, 'F');
    phase = 'ask'; armed = false; firstTry = true;
  }

  function start(game, t) {
    thing = t; order = pickWords(ROUNDS, used); idx = 0; right = 0; wrongRun = 0; marks = []; hint = ''; result = null;
    game.state = 'dictation';
    Audio_.play('checkpoint');
    newRound(game);
  }

  function clear(game) {
    if (thing && thing.opts) for (const o of thing.opts) setTiles(game, o, '.');
    if (thing) thing.opts = null;
    phase = 'idle';
  }

  function leave(game) { clear(game); if (game.state === 'dictation') game.state = 'play'; }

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
      if (wrongRun >= 2) hint = word()[2];
      phase = 'bad'; timer = 36 + 90;
      Audio_.play('stomp');
    }
  }

  function finish(game) {
    const won = right >= WIN;
    result = { right, won, first: game.awardMini('ortografia', right, won) };
    phase = 'end'; timer = 200;
    for (const o of thing.opts) setTiles(game, o, '.');
  }

  function update(game) {
    if (Engine.keyHit('Escape')) { leave(game); return; }
    game.updatePlay();
    if (game.state !== 'dictation') { clear(game); return; }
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
    const active = t === thing && t.opts;
    const hop = active && phase === 'good' ? -Math.abs(Math.round(Math.sin(Engine.frame / 4) * 4)) : 0;
    drawParrot(ctx, t, hop);
    if (!active) {
      if (t.near > 0 && game.state === 'play') { t.near--; drawText(ctx, '↓ / S - dyktando', Math.round(t.x + 8 - Camera.x), Math.round(t.y - 12 - Camera.y), 8, '#ffd23f', 'center'); }
      return;
    }
    for (const o of t.opts) drawPlank(ctx, o);
    if (phase === 'ask' || phase === 'bad' || phase === 'good') {
      const w = word(), text = phase === 'good' ? filled(w[0], w[1]) : w[0];
      const x = Math.round(t.x + 8 - Camera.x), y = Math.round(t.y - Camera.y) + hop;
      ctx.fillStyle = '#130d22'; ctx.fillRect(x - 36, y - 24, 72, 16);
      ctx.fillStyle = phase === 'good' ? '#2e9a3a' : '#fff4d6'; ctx.fillRect(x - 35, y - 23, 70, 14);
      drawText(ctx, text, x, y - 21, 10, phase === 'good' ? '#fff' : '#251a39', 'center');
    }
  }

  function drawOverlay(ctx) {
    const barW = 14, bx = Math.round(W / 2 - ROUNDS * barW / 2);
    ctx.fillStyle = 'rgba(19,13,34,.85)'; ctx.fillRect(W / 2 - 100, 20, 200, 25);
    drawText(ctx, 'DYKTANDO ' + Math.min(idx + 1, ROUNDS) + '/' + ROUNDS + '   dobrze: ' + right + ' (trzeba ' + WIN + ')', W / 2, 23, 8, '#ffd23f', 'center');
    for (let i = 0; i < ROUNDS; i++) {
      ctx.fillStyle = '#130d22'; ctx.fillRect(bx + i * barW, 34, barW - 2, 6);
      const m = marks[i];
      ctx.fillStyle = m === 'ok' ? '#7fff9a' : m === 'miss' ? '#ff7f7f' : i === idx ? '#fff4d6' : '#3b3158';
      ctx.fillRect(bx + i * barW + 1, 35, barW - 4, 4);
    }
    const msg = phase === 'ask' && !armed ? ['Zejdź na ziemię i wybierz literę', '#fff'] : phase === 'ask' ? ['Wskocz na platformę z dobrą literą!', '#fff']
      : phase === 'bad' ? ['Ojej! Spróbuj jeszcze raz', '#ff9f9f'] : phase === 'good' ? ['Dobrze!', '#7fff9a'] : null;
    if (msg) { ctx.fillStyle = 'rgba(19,13,34,.85)'; ctx.fillRect(W / 2 - 110, H - 54, 220, 14); drawText(ctx, msg[0], W / 2, H - 51, 8, msg[1], 'center'); }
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
      else if (!result.won) drawText(ctx, 'Papuga zaprasza na kolejne dyktando', W / 2, 118, 8, '#ccc', 'center');
    }
  }

  function init(game, t) {
    const tx = Math.round(t.x / TS), ty = t.gy - 2;
    t.plats = [[tx - 4, ty], [tx + 2, ty]];
    t.opts = null;
  }

  return { start, init, update, drawWorld, drawOverlay, leave, get phase() { return phase; }, get right() { return right; }, get thing() { return thing; }, get idx() { return idx; }, ROUNDS, WIN };
})();
