const Coder = (() => {
  const WIN = 3, TRIES = 3, RETRY_DELAY = 240;
  const LABELS = { step: '↑ krok', left: '← lewo', right: '→ prawo', jump: '↟ skok', end: '] koniec', run: '▶ START' };
  let idx = 0, score = 0, program = [], selected = 0, phase = 'edit', timer = 0;
  let monkey = null, execution = null, cursor = 0, wrongRun = 0, message = '', result = null, marks = [], demo = false;
  const board = () => CoderData[idx];
  const palette = () => ['step', 'left', 'right', 'jump', ...(idx >= 3 ? [{ op: 'repeat', n: 2 }, { op: 'repeat', n: 3 }, { op: 'repeat', n: 4 }, 'end'] : []), 'run'];
  const label = c => typeof c === 'string' ? LABELS[c] : '↻ ' + c.n + ' razy';
  function newBoard() {
    program = []; selected = 0; phase = 'edit'; wrongRun = 0; message = ''; demo = false;
    monkey = { ...board().start };
  }
  function start(game) {
    idx = 0; score = 0; result = null; marks = []; newBoard(); game.state = 'coder';
    Audio_.play('checkpoint');
  }
  function leave(game) { game.exitMini(); }
  function retry() { idx = 0; score = 0; result = null; marks = []; newBoard(); Audio_.play('checkpoint'); }
  function next(game, solved) {
    marks.push(solved); if (solved) score++;
    if (++idx === CoderData.length) {
      const won = score >= WIN;
      result = { score, won, first: game.awardMini('coder', score, won) };
      phase = 'end'; timer = won ? 210 : RETRY_DELAY;
    } else newBoard();
  }
  function activate() {
    const c = palette()[selected];
    if (c === 'run') {
      execution = CoderLogic.interpret(board(), program); cursor = 0;
      monkey = { ...board().start }; phase = 'run'; timer = 24; message = '';
    }
    else if (program.length < 16) { program.push(typeof c === 'string' ? c : { ...c }); Audio_.play('catch'); }
    else message = 'Maksymalnie 16 poleceń. Użyj pętli!';
  }
  function update(game) {
    if (Engine.keyHit('Escape') && game.canSkip()) { leave(game); return; }
    const hit = action => game.players.some(p => Engine.hit(p.id, action));
    if (phase === 'end') {
      if (!result.won && timer <= RETRY_DELAY - 20 && hit('action')) { retry(); return; }
      if (--timer <= 0) leave(game);
      return;
    }
    if (phase === 'demoEnd') { if (--timer <= 0) next(game, false); return; }
    if (phase === 'good') { if (--timer <= 0) next(game, true); return; }
    if (phase === 'run') {
      if (--timer > 0) return;
      timer = 24;
      if (cursor < execution.trace.length) {
        monkey = { ...execution.trace[cursor++] }; Audio_.play('catch'); return;
      }
      if (demo) { phase = 'demoEnd'; timer = 80; message = 'Tak to działa. Idziemy dalej!'; Audio_.play('ding'); }
      else if (execution.won) { phase = 'good'; timer = 60; wrongRun = 0; Audio_.play('ding'); }
      else {
        phase = 'edit'; wrongRun++; monkey = { ...board().start }; Audio_.play('stomp');
        if (wrongRun >= TRIES) {
          demo = true; program = board().solution.map(c => typeof c === 'string' ? c : { ...c });
          execution = CoderLogic.interpret(board(), program); cursor = 0;
          phase = 'run'; timer = 60; message = 'Pokażę, jak to zrobić!';
          return;
        }
        message = execution.error === 'loop' ? 'Domknij każdą pętlę poleceniem ] koniec.' : execution.error === 'jump' ? 'Skacz tylko przez kamień tuż przed małpą.' : execution.error === 'limit' ? 'Za długa pętla! Skróć program.' : 'Nie dotarliśmy. Popraw program i spróbuj!';
      }
      return;
    }
    // Wspólny edytor: najwyżej jedna akcja na klatkę, także przy dwóch graczach.
    if (hit('left')) selected = (selected + palette().length - 1) % palette().length;
    else if (hit('right')) selected = (selected + 1) % palette().length;
    else if (hit('jump')) selected = palette().indexOf('run');
    else if (hit('down')) { program.pop(); message = ''; }
    else if (hit('action')) activate();
  }
  function draw(ctx) {
    ctx.fillStyle = '#11251c'; ctx.fillRect(0, 0, W, H);
    drawText(ctx, 'PROGRAMOWANIE MAŁPY', 8, 5, 11, '#ffd23f');
    drawText(ctx, 'Dobrze: ' + score + '/' + CoderData.length + ' (cel: ' + WIN + ')', W - 8, 7, 8, '#fff', 'right');
    const total = CoderData.length, seg = Math.floor((W - 16 - (total - 1) * 3) / total);
    for (let i = 0; i < total; i++) {
      ctx.fillStyle = i < marks.length ? marks[i] ? '#7fff9a' : '#d17c76' : '#39563f';
      ctx.fillRect(8 + i * (seg + 3), 22, seg, 4);
    }
    const b = CoderData[Math.min(idx, total - 1)];
    drawText(ctx, (Math.min(idx + 1, total)) + '. ' + b.name, 8, 31, 9, '#fff4d6');
    for (let y = 0; y < b.grid.length; y++) for (let x = 0; x < b.grid[y].length; x++) {
      const px = 8 + x * 17, py = 46 + y * 17, c = b.grid[y][x];
      ctx.fillStyle = c === '#' ? '#214b30' : '#426d3e'; ctx.fillRect(px, py, 16, 16);
      if (c === '#') { ctx.fillStyle = '#2d653b'; ctx.fillRect(px + 2, py + 2, 9, 6); }
      if (c === 'O') { ctx.fillStyle = '#a1a5a0'; ctx.fillRect(px + 3, py + 4, 11, 10); ctx.fillStyle = '#d1d1b9'; ctx.fillRect(px + 4, py + 4, 7, 3); }
      if (x === b.goal.x && y === b.goal.y) {
        ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px + 6, py + 6, 6, 0, Math.PI / 2); ctx.stroke(); ctx.lineWidth = 1;
      }
    }
    if (monkey) {
      const x = 16 + monkey.x * 17, y = 54 + monkey.y * 17;
      ctx.fillStyle = '#ae6939'; ctx.beginPath(); ctx.arc(x - 6, y, 3, 0, Math.PI * 2); ctx.arc(x + 6, y, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f8c486'; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
      drawText(ctx, ['↑', '→', '↓', '←'][monkey.dir], x, y - 5, 10, '#35221b', 'center');
    }
    drawText(ctx, '←/→ lub A/D: wybierz', 172, 47, 8, '#fff');
    drawText(ctx, '↑/W: wybierz START', 172, 59, 8, '#fff');
    drawText(ctx, 'C (P2: .): dodaj / uruchom', 172, 71, 8, '#ffd23f');
    drawText(ctx, '↓/S: usuń ostatnie', 172, 83, 8, '#fff');
    ctx.fillStyle = '#233a2c'; ctx.fillRect(172, 97, 204, 17);
    drawText(ctx, '‹ ' + label(palette()[selected] || 'run') + ' ›', 274, 100, 10, '#ffd23f', 'center');
    for (let i = 0; i < 16; i++) {
      const x = 172 + (i % 4) * 51, y = 120 + Math.floor(i / 4) * 13;
      ctx.fillStyle = phase === 'run' && monkey.index === i ? '#8a6322' : '#1b3023'; ctx.fillRect(x, y, 49, 12);
      if (program[i]) drawText(ctx, label(program[i]), x + 2, y + 2, 7, '#fff');
    }
    drawText(ctx, phase === 'run' ? demo ? message : 'Małpa wykonuje program...' : phase === 'good' ? 'Jest banan! Brawo!' : message || 'Cel: banan. Ułóż program i naciśnij START.', 8, 171, 8, phase === 'good' ? '#7fff9a' : '#fff4d6');
    const hint = wrongRun >= 2 || demo ? b.hint : idx >= 3 ? 'Pętla: ↻ N razy, polecenia, ] koniec.' : 'Skok mija jeden kamień. Obrót nie przesuwa.';
    // Dwie krótkie linie mieszczą podpowiedź w szerokości ekranu.
    const words = hint.split(' '); let line = '', row = 0;
    for (const word of words) {
      if ((line + word).length > 66) { drawText(ctx, line, 8, 184 + row++ * 10, 8, '#b7e99d'); line = ''; }
      line += word + ' ';
    }
    drawText(ctx, line, 8, 184 + row * 10, 8, '#b7e99d');
    drawText(ctx, 'Próby: ' + Math.max(0, TRIES - wrongRun) + '   ' + (Game.twoPlayers ? '2P: wspólny program i wynik' : 'C: banan'), 8, 205, 7, '#bdc9bd');
    if (phase === 'end') {
      ctx.fillStyle = '#10251a'; ctx.fillRect(36, 60, 312, 98); ctx.strokeStyle = '#ffd23f'; ctx.strokeRect(36, 60, 312, 98);
      drawText(ctx, result.won ? 'WYGRANA!' : 'SPRÓBUJ JESZCZE RAZ!', W / 2, 73, 14, '#ffd23f', 'center');
      drawText(ctx, 'Rozwiązane plansze: ' + result.score + '/' + total, W / 2, 98, 10, '#fff', 'center');
      drawText(ctx, result.first ? '+5 PREZENTÓW DLA OSTREGO!' : result.won ? 'Nagroda już jest w zapisie.' : 'Potrzeba ' + WIN + ' dobrych plansz. Torty są bezpieczne!', W / 2, 119, 9, '#7fff9a', 'center');
      drawText(ctx, result.won ? 'Za chwilę wrócisz do dżungli.' : 'C (P2: .): jeszcze raz. Bez klawisza wrócisz do dżungli.', W / 2, 140, 8, '#fff', 'center');
    }
  }
  return { start, update, draw, get snapshot() { return { idx, score, program, selected, phase, monkey, wrongRun, result, marks }; }, palette };
})();
