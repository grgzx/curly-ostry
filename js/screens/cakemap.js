// Mapa-tort: wybór poziomu. Świeczka zaliczonego poziomu świeci, następna migocze, reszta jest ciemna.
// Odblokowane są poziomy ukończone i następny po ukończonym; boss dopiero po ukończeniu wszystkich 10 poprzednich.
const CakeMap = (() => {
  const N = 11;
  const MINI_THINGS = ['slot1', 'arcade', 'dictation', 'pattern', 'rangebooth', 'bikeshop', 'worldmap', 'caketable', 'codeboard', 'neonword', 'mathgate'];
  const BASE_Y = 112;
  const RESET_BTN = { x: 6, y: 194, w: 112, h: 14 };
  const SHOP_BTN = { x: W - 62, y: 4, w: 56, h: 14 };
  const YES_BTN = { x: 112, y: 128, w: 70, h: 14 };
  const NO_BTN = { x: 202, y: 128, w: 70, h: 14 };

  let sel = 0, confirm = false, msgT = 0, tap = null, game = null, active = false;
  let miniHave = [];

  const cx = i => Math.round(40 + i * 30.4);
  const inside = (b, p) => p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h;

  function entry(i) { return (Save.read().lv || {})[LEVELS[i].id] || {}; }
  function done(i) { return !!entry(i).done; }

  function firstOpen() {
    const i = LEVELS.findIndex((l, n) => !done(n));
    return i < 0 ? LEVELS.length - 1 : i;
  }

  function unlocked(i) {
    if (done(i)) return true;
    if (i === N - 1) return LEVELS.slice(0, N - 1).every((l, n) => done(n));
    return i === 0 || done(i - 1);
  }

  function hasMini(i) { return !!miniHave[i]; }

  function open(g, prefer) {
    game = g; sel = prefer !== undefined && prefer < N && unlocked(prefer) ? prefer : firstOpen(); confirm = false; msgT = 0; tap = null; active = true;
    if (!miniHave.length) miniHave = LEVELS.map((l, i) => loadLevel(i).things.some(t => MINI_THINGS.includes(t.type)));
    g.state = 'cakemap';
  }

  function enter() {
    active = false;
    game.start(sel, game.twoPlayers);
  }

  function move(dir) {
    for (let i = sel + dir; i >= 0 && i < N; i += dir) {
      if (unlocked(i)) { sel = i; Audio_.play('checkpoint'); return; }
    }
  }

  function openShop() {
    active = false;
    const back = sel;
    Shop.open(game, () => open(game, back));
  }

  function doReset() {
    game.resetProgress();
    sel = firstOpen(); confirm = false;
  }

  function candleAt(p) {
    for (let i = 0; i < N; i++) if (Math.abs(p.x - cx(i)) <= 14 && p.y >= 56 && p.y < 150) return i;
    return -1;
  }

  function pick(i) {
    if (!unlocked(i)) { msgT = 90; Audio_.play('hurt'); return; }
    if (i === sel) { Audio_.play('candle'); enter(); return; }
    sel = i; Audio_.play('checkpoint');
  }

  function update() {
    if (!active) return;
    const t = tap; tap = null;
    if (msgT > 0) msgT--;
    if (Engine.keyHit('KeyM')) Audio_.toggleMute();
    if (confirm) {
      if (Engine.keyHit('KeyT') || Engine.keyHit('KeyY') || Engine.keyHit('Enter') || (t && inside(YES_BTN, t))) doReset();
      else if (Engine.keyHit('KeyN') || Engine.keyHit('Escape') || (t && inside(NO_BTN, t))) confirm = false;
      return;
    }
    if (Engine.keyHit('Escape')) { active = false; game.state = 'title'; return; }
    if (Engine.keyHit('KeyR')) { confirm = true; return; }
    if (Engine.keyHit('KeyK')) { Audio_.play('checkpoint'); return openShop(); }
    if (Engine.keyHit('ArrowLeft') || Engine.keyHit('KeyA')) move(-1);
    if (Engine.keyHit('ArrowRight') || Engine.keyHit('KeyD')) move(1);
    if (Engine.keyHit('Space') || Engine.keyHit('Enter') || Engine.keyHit('KeyC') || Engine.keyHit('Period')) {
      Audio_.play('candle'); enter(); return;
    }
    if (t) {
      if (inside(RESET_BTN, t)) confirm = true;
      else if (inside(SHOP_BTN, t)) { Audio_.play('checkpoint'); return openShop(); }
      else { const i = candleAt(t); if (i >= 0) pick(i); }
    }
  }

  function ink(ctx, str, x, y, color, align) {
    ctx.font = 'bold 8px monospace'; ctx.textAlign = align || 'center'; ctx.textBaseline = 'top';
    ctx.fillStyle = color; ctx.fillText(str, x, y);
    ctx.textAlign = 'left';
  }

  function drawCake(ctx) {
    ctx.fillStyle = '#5a3410'; ctx.fillRect(2, 176, W - 4, 8);
    ctx.fillStyle = '#7a4a1a'; ctx.fillRect(2, 176, W - 4, 2);
    ctx.fillStyle = '#e9a0be'; ctx.fillRect(4, 148, W - 8, 30);
    ctx.fillStyle = '#d9809f'; ctx.fillRect(4, 148, W - 8, 4);
    for (let x = 6; x < W - 10; x += 14) { ctx.fillStyle = '#fff3d6'; ctx.fillRect(x, 152, 7, 5); ctx.fillRect(x + 1, 157, 5, 2); }
    ctx.fillStyle = '#7a3a5a'; ctx.fillRect(4, 174, W - 8, 3);
    ctx.fillStyle = '#f6c9d9'; ctx.fillRect(16, BASE_Y, W - 32, 38);
    ctx.fillStyle = '#ff7fb0'; ctx.fillRect(16, BASE_Y, W - 32, 6 + 4);
    for (let x = 16; x < W - 32; x += 6) ctx.fillRect(x, BASE_Y + 10, 3, 5);
    ctx.fillStyle = '#d9a0b8'; ctx.fillRect(16, BASE_Y + 36, W - 32, 2);
  }

  function drawCandle(ctx, i, now) {
    const x = cx(i), isDone = done(i), open = !isDone && unlocked(i);
    const lit = isDone, dark = !isDone && !open;
    const body = dark ? '#4a4258' : i === N - 1 ? '#ff7fb0' : i % 2 ? '#7fd6ff' : '#ffd23f';
    const top = BASE_Y - (i === N - 1 ? 26 : 22);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 2, BASE_Y - 1, 8, 2);
    ctx.fillStyle = body; ctx.fillRect(x - 2, top, 5, BASE_Y - top);
    ctx.fillStyle = dark ? '#33304a' : 'rgba(255,255,255,0.55)'; ctx.fillRect(x - 2, top, 1, BASE_Y - top);
    ctx.fillStyle = '#222'; ctx.fillRect(x, top - 3, 1, 3);
    if (lit) {
      const f = Math.floor(now / 120 + i) % 2;
      ctx.fillStyle = 'rgba(255,210,80,0.22)'; ctx.beginPath(); ctx.arc(x + 0.5, top - 8, 11 + f, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff9f2a'; ctx.fillRect(x - 1, top - 10 - f, 3, 7 + f);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(x, top - 8 - f, 1, 4);
    } else if (open) {
      const ph = Math.floor(now / 110 + i) % 5;
      if (ph !== 0) {
        ctx.fillStyle = 'rgba(255,210,80,0.12)'; ctx.beginPath(); ctx.arc(x + 0.5, top - 7, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = ph % 2 ? '#ff9f2a' : '#ffd23f'; ctx.fillRect(x, top - 7 - (ph === 3 ? 1 : 0), 2, 4);
      }
    }
    ink(ctx, String(i + 1), x + 0.5, BASE_Y + 18, dark ? '#9a7a8a' : '#7a3a5a');
    if (isDone) {
      ctx.fillStyle = '#3fa34d';
      ctx.fillRect(x - 3, BASE_Y + 30, 2, 2); ctx.fillRect(x - 1, BASE_Y + 32, 2, 2); ctx.fillRect(x + 1, BASE_Y + 30, 2, 2);
      ctx.fillRect(x + 3, BASE_Y + 28, 2, 2); ctx.fillRect(x + 5, BASE_Y + 26, 2, 2);
    }
    if (i === sel && !confirm) {
      const bob = Math.floor(now / 250) % 2;
      ctx.fillStyle = '#fff';
      for (let r = 0; r < 4; r++) ctx.fillRect(x - 3 + r, 62 + bob + r, 8 - r * 2, 1);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(x - 5.5, top - 14.5, 12, BASE_Y - top + 15 + 1);
    }
  }

  function drawInfo(ctx) {
    const l = LEVELS[sel], e = entry(sel);
    drawText(ctx, l.name, W / 2, 6, 16, '#ffd23f', 'center');
    const best = e.best ? Game.fmtTime(e.best) : '-';
    const gifts = (e.gifts || 0) + Game.miniGifts(l.id);
    drawText(ctx, 'Rekord: ' + best + '    Prezenty: ' + gifts, W / 2, 28, 8, '#fff', 'center');
    const won = Game.miniWonNames(l.id).length > 0;
    let mini = '';
    if (won) mini = 'Podgra: wygrana';
    else if (hasMini(sel)) mini = 'Podgra: do wygrania';
    drawText(ctx, (e.done ? 'Ukończony' : 'Do zdobycia') + (mini ? '    ' + mini : ''), W / 2, 40, 8, won ? '#7fff9a' : '#ffd0e0', 'center');
  }

  function button(ctx, b, label, col) {
    ctx.fillStyle = '#2a1a0a'; ctx.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2);
    ctx.fillStyle = col; ctx.fillRect(b.x, b.y, b.w, b.h);
    drawText(ctx, label, b.x + b.w / 2, b.y + 3, 8, '#fff', 'center');
  }

  function draw(ctx) {
    const now = Date.now();
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2a1a5a'); g.addColorStop(1, '#5a2a7a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 12; i++) if ((i + Math.floor(now / 500)) % 5) ctx.fillRect(10 + i * 32, 52 + (i % 2) * 8, 2, 2);
    ctx.fillStyle = '#7a4a1a'; ctx.fillRect(0, 184, W, H - 184);
    ctx.fillStyle = '#9a6a2a'; ctx.fillRect(0, 184, W, 2);
    drawCake(ctx);
    for (let i = 0; i < N; i++) drawCandle(ctx, i, now);
    drawInfo(ctx);
    const doneCount = LEVELS.filter((l, i) => done(i)).length;
    ink(ctx, 'A D / ← →  wybór      Spacja - wejdź', W / 2, 162, '#7a3a5a');
    button(ctx, RESET_BTN, 'R - zacznij od nowa', '#7a3a5a');
    button(ctx, SHOP_BTN, 'K - Sklep', '#3a5a8a');
    drawText(ctx, 'Świeczki ' + doneCount + '/' + N, W / 2, 197, 8, '#ffeaa8', 'center');
    drawText(ctx, 'Esc - tytuł', W - 6, 197, 8, '#ccc', 'right');
    if (msgT > 0) drawText(ctx, 'Najpierw odzyskaj poprzednią świeczkę!', W / 2, 51, 8, '#ff7fb0', 'center');
    if (Audio_.isMuted()) drawText(ctx, 'MUTE', 4, 4, 8, '#ff7fb0');
    if (confirm) {
      ctx.fillStyle = 'rgba(0,0,0,0.92)'; ctx.fillRect(40, 60, W - 80, 100);
      drawText(ctx, 'Skasować cały postęp?', W / 2, 70, 16, '#fff', 'center');
      drawText(ctx, 'T / Enter - tak, zacznij od nowa', W / 2, 96, 8, '#ff7fb0', 'center');
      drawText(ctx, 'N / Esc - nie, wróć', W / 2, 109, 8, '#ccc', 'center');
      button(ctx, YES_BTN, 'Tak', '#a02a4a');
      button(ctx, NO_BTN, 'Nie', '#3a5a8a');
    }
  }

  Engine.canvas.addEventListener('pointerdown', e => {
    if (!active) return;
    const r = Engine.canvas.getBoundingClientRect();
    tap = { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  });

  return {
    open, update, draw, unlocked, done, firstOpen, candleX: cx,
    RESET_BTN, SHOP_BTN, YES_BTN, NO_BTN,
    get sel() { return sel; }, set sel(v) { sel = v; },
    get confirm() { return confirm; },
    get active() { return active; },
  };
})();
