// Tryb dotyku: przyciski rysowane na canvasie, widoczne dopiero po pierwszym dotknięciu ekranu.
// Wciskają klawisze P1 przez Engine.virtualPress/virtualRelease (wielodotyk: każdy palec ma własny pointerId).
// Dotknięcie poza przyciskami = Spacja na ekranach bez własnej obsługi dotyku (mapa-tort i kartka mają własną).
const TouchUI = (() => {
  const CTRL_STATES = ['play', 'dictation', 'pattern', 'slots', 'coder', 'range', 'race', 'invaders', 'atlas', 'fractions'];
  const PAUSABLE = ['play'];
  const SPACE_STATES = ['intro', 'done', 'gameover', 'finale', 'slots'];
  const B = 28;
  const CONTROLS = [
    { id: 'left', x: 6, y: 182, w: B, h: B, code: 'KeyA', icon: 'left', slide: true },
    { id: 'right', x: 40, y: 182, w: B, h: B, code: 'KeyD', icon: 'right', slide: true },
    { id: 'jump', x: 352, y: 182, w: B, h: B, code: 'KeyW', icon: 'up' },
    { id: 'banana', x: 318, y: 182, w: B, h: B, code: 'KeyC', icon: 'banana' },
    { id: 'swing', x: 352, y: 150, w: B, h: B, code: 'KeyV', icon: 'swing' },
    { id: 'duck', x: 318, y: 150, w: B, h: B, code: 'KeyS', icon: 'down' },
    { id: 'taunt', x: 298, y: 194, w: 16, h: 16, code: 'KeyT', icon: 'taunt', once: true },
  ];
  const PAUSE_BTNS = [
    { id: 'resume', x: 52, y: 170, w: 88, h: 20, code: 'Escape', once: true, label: 'Wróć' },
    { id: 'menu', x: 148, y: 170, w: 88, h: 20, code: 'KeyQ', once: true, label: 'Menu' },
    { id: 'sound', x: 244, y: 170, w: 88, h: 20, code: 'KeyM', once: true, label: 'Dźwięk' },
  ];
  const ICONS = {
    left: ['....w....', '...ww....', '..www....', '.wwwwwww.', 'wwwwwwwww', '.wwwwwww.', '..www....', '...ww....', '....w....'],
    up: ['....w....', '...www...', '..wwwww..', '.wwwwwww.', 'wwwwwwwww', '...www...', '...www...', '...www...', '...www...'],
    swing: ['..wwww...', '.w....w..', '.w....w..', '......w..', '.....w...', '....w....', '...w.....', '..w......', '.w.......'],
    taunt: ['..wwwww..', '.w.....w.', 'w.w...w.w', 'w.......w', 'w.w...w.w', 'w..www..w', '.w.....w.', '..wwwww..'],
    pause: ['.........', '..ww.ww..', '..ww.ww..', '..ww.ww..', '..ww.ww..', '..ww.ww..', '..ww.ww..', '..ww.ww..', '.........'],
    exit: ['w.......w', '.w.....w.', '..w...w..', '...w.w...', '....w....', '...w.w...', '..w...w..', '.w.....w.', 'w.......w'],
  };
  ICONS.right = ICONS.left.map(r => [...r].reverse().join(''));
  ICONS.down = ICONS.up.slice().reverse();

  let active = false;
  const held = new Map();
  let icons = null;

  function iconImg(name) {
    if (!icons) {
      icons = {};
      for (const k in ICONS) icons[k] = makeSprite(ICONS[k], 9, 9, { w: '#fff' });
    }
    return icons[name];
  }

  function neonRetry(g) {
    const n = g.level && g.level.neon, m = g.level && g.level.math;
    return !!(n && n.result && !n.result.won && n.panel > 0) || !!(m && m.lost && m.endT > 0);
  }

  // Ekran „Spróbuj jeszcze raz” w podgrze: tam powtórkę daje klawisz banana, nie Spacja.
  function retrying(g) {
    switch (g.state) {
      case 'race': return Race.end < 0;
      case 'range': return Range.end < 0;
      case 'invaders': return Invaders.end < 0;
      case 'atlas': return Atlas.end < 0;
      case 'fractions': return Fractions.end < 0;
      case 'coder': { const s = Coder.snapshot; return s.phase === 'end' && !!s.result && !s.result.won; }
      case 'dictation': return Dictation.phase === 'retry';
      case 'pattern': return Patterns.phase === 'retry';
      case 'play': return neonRetry(g);
    }
    return false;
  }

  function escButton(g) {
    const s = g.state, r = { id: 'esc', x: W - 50, y: 4, w: 46, h: 14, code: 'Escape', once: true };
    if (s === 'intro') return { ...r, label: 'Pomiń' };
    if (s === 'done') return { ...r, label: 'Mapa' };
    if (s === 'gameover') return { ...r, label: 'Menu' };
    if (s === 'finale' && ['intro', 'sing', 'gifts'].includes(Finale.stage)) return { ...r, label: 'Pomiń' };
    if (s === 'cakemap') return { id: 'esc', x: 326, y: 192, w: 56, h: 18, code: 'Escape', once: true, hidden: true };
    return null;
  }

  function titleButtons(g) {
    const m = g.menu;
    if (g.confirmReset) return [
      { id: 'yes', x: 112, y: 150, w: 70, h: 14, code: 'KeyT', once: true, label: 'Tak' },
      { id: 'no', x: 202, y: 150, w: 70, h: 14, code: 'Escape', once: true, label: 'Nie' },
    ];
    const mode = { id: 'mode', x: 60, y: 114, w: W - 120, h: 14, code: 'KeyH', once: true, hidden: true };
    if (m.step === 'players') return [
      mode,
      { id: 'back', x: 4, y: 194, w: 48, h: 16, code: 'Escape', once: true, label: '< Wstecz' },
      { id: 'one', x: 0, y: 0, w: W / 2, h: H, code: 'Digit1', once: true, hidden: true },
      { id: 'two', x: W / 2, y: 0, w: W / 2, h: H, code: 'Digit2', once: true, hidden: true },
    ];
    const row = i => ({
      id: 'row' + i, x: 40, y: 128 + i * 14, w: W - 80, h: 14, once: true, hidden: true,
      fn: () => { m.sel = i; m.moved = true; Engine.virtualTap('Enter'); },
    });
    return g.hasProgress() ? [mode, row(0), row(1)] : [mode, row(1)];
  }

  function buttons(g) {
    const s = g.state;
    if (g.paused && PAUSABLE.includes(s)) return PAUSE_BTNS;
    const list = [];
    if (CTRL_STATES.includes(s)) {
      list.push(...CONTROLS);
      if (s === 'play' || g.canSkip()) list.push({ id: 'pause', x: 366, y: 27, w: 16, h: 16, code: 'Escape', once: true, icon: s === 'play' ? 'pause' : 'exit' });
    }
    if (s === 'play' && g.puz && Puzzle.canReset(g)) list.push({ id: 'reset', x: 6, y: 150, w: B, h: B, code: 'KeyR', label: 'R' });
    const e = escButton(g);
    if (e) list.push(e);
    if (s === 'title') list.push(...titleButtons(g));
    return list;
  }

  const inside = (b, p) => p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h;
  const find = (list, p) => list.find(b => inside(b, p));

  function pos(e) {
    const r = Engine.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }

  function press(g, b, id) {
    if (b.fn) b.fn(g);
    else if (b.once) Engine.virtualTap(b.code);
    else { Engine.virtualPress(b.code); held.set(id, b); }
  }

  function release(id) {
    const b = held.get(id);
    if (b) Engine.virtualRelease(b.code);
    held.delete(id);
  }

  function onDown(e) {
    if (e.pointerType !== 'touch') return;
    e.preventDefault();
    active = true;
    const g = Game, b = find(buttons(g), pos(e));
    if (b) return press(g, b, e.pointerId);
    if (g.paused) return;
    if (SPACE_STATES.includes(g.state)) Engine.virtualTap('Space');
    else if (retrying(g)) Engine.virtualTap('KeyC');
  }

  function onMove(e) {
    const cur = held.get(e.pointerId);
    if (!cur || !cur.slide) return;
    const b = find(buttons(Game), pos(e));
    if (b && b !== cur && b.slide) { release(e.pointerId); press(Game, b, e.pointerId); }
  }

  function onUp(e) { release(e.pointerId); }

  function releaseAll() { for (const id of [...held.keys()]) release(id); }

  Engine.canvas.addEventListener('pointerdown', onDown);
  Engine.canvas.addEventListener('pointermove', onMove);
  Engine.canvas.addEventListener('pointerup', onUp);
  Engine.canvas.addEventListener('pointercancel', onUp);
  Engine.canvas.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('pointerup', onUp);
  window.addEventListener('blur', releaseAll);

  function drawButton(ctx, b) {
    const down = [...held.values()].includes(b);
    ctx.fillStyle = down ? 'rgba(255,210,63,0.6)' : 'rgba(20,10,40,0.42)';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = down ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.5)';
    ctx.fillRect(b.x + 1, b.y, b.w - 2, 1); ctx.fillRect(b.x + 1, b.y + b.h - 1, b.w - 2, 1);
    ctx.fillRect(b.x, b.y + 1, 1, b.h - 2); ctx.fillRect(b.x + b.w - 1, b.y + 1, 1, b.h - 2);
    if (b.label) { drawText(ctx, b.label, b.x + b.w / 2, b.y + Math.round((b.h - 8) / 2), 8, '#fff', 'center'); return; }
    if (b.icon === 'banana') {
      const s = Sprites.banana;
      ctx.drawImage(s, Math.round(b.x + b.w / 2 - s.width), Math.round(b.y + b.h / 2 - s.height), s.width * 2, s.height * 2);
      return;
    }
    const img = iconImg(b.icon), k = b.w >= B ? 2 : 1;
    ctx.drawImage(img, Math.round(b.x + (b.w - 9 * k) / 2), Math.round(b.y + (b.h - 9 * k) / 2), 9 * k, 9 * k);
  }

  function drawPlayersHint(ctx) {
    ctx.fillStyle = 'rgba(20,10,40,0.55)'; ctx.fillRect(40, 108, W - 80, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(W / 2, 108, 1, 16);
    drawText(ctx, 'Dotknij: 1 gracz', W / 4, 112, 8, '#ffd23f', 'center');
    drawText(ctx, 'Dotknij: 2 graczy', W * 3 / 4, 112, 8, '#ffd23f', 'center');
  }

  function draw(ctx, g) {
    if (!active) return;
    ctx.save();
    if (g.state === 'title' && !g.confirmReset && g.menu.step === 'players') drawPlayersHint(ctx);
    for (const b of buttons(g)) if (!b.hidden) drawButton(ctx, b);
    ctx.restore();
  }

  return {
    draw, buttons, find, retrying, CONTROLS, PAUSE_BTNS,
    get active() { return active; },
    get held() { return [...held.values()].map(b => b.id); },
  };
})();
