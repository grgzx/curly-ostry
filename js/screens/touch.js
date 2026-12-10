// Tryb dotyku, widoczny dopiero po pierwszym dotknięciu ekranu. Dwie warstwy:
//  - sterowanie (joystick, skok, banan, huśtawka, drwina, pauza, R) na osobnym canvasie przez całe okno, w pikselach okna,
//    przy krawędziach (w marginesach obok gry, a gdy ich nie ma, na rogach gry);
//  - przyciski menu i napisów w układzie gry (384×216), rysowane na canvasie gry.
// Wciskają klawisze P1 przez Engine.virtualPress/virtualRelease (wielodotyk: każdy palec ma własny pointerId).
// Dotknięcie poza przyciskami = Spacja na ekranach bez własnej obsługi dotyku (mapa-tort i kartka mają własną).
const TouchUI = (() => {
  const CTRL_STATES = ['play', 'dictation', 'pattern', 'slots', 'coder', 'range', 'race', 'invaders', 'atlas', 'fractions'];
  const PAUSABLE = ['play'];
  const SPACE_STATES = ['intro', 'done', 'gameover', 'finale', 'slots'];
  const ACTIONS = [
    { id: 'jump', code: 'KeyW', icon: 'up' },
    { id: 'banana', code: 'KeyC', icon: 'banana' },
    { id: 'swing', code: 'KeyV', icon: 'swing' },
    { id: 'taunt', code: 'KeyT', icon: 'taunt', once: true, small: true },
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
    full: ['ww.....ww', 'w.......w', '.........', '.........', '.........', '.........', '.........', 'w.......w', 'ww.....ww'],
    sound: ['....w....', '...ww..w.', 'wwwww...w', 'wwwww.w.w', 'wwwww...w', '...ww..w.', '....w....'],
    mute: ['....w....', '...ww....', 'wwwww.w.w', 'wwwww..w.', 'wwwww.w.w', '...ww....', '....w....'],
    exit: ['w.......w', '.w.....w.', '..w...w..', '...w.w...', '....w....', '...w.w...', '..w...w..', '.w.....w.', 'w.......w'],
  };
  ICONS.right = ICONS.left.map(r => [...r].reverse().join(''));
  ICONS.down = ICONS.up.slice().reverse();

  const KEEP = 'curly-touch';
  let active = false;
  try { active = sessionStorage.getItem(KEEP) === '1'; } catch (e) { /* ignore */ }
  let swipe = null;
  const held = new Map();
  const stick = { pid: null, dx: 0, dy: 0, codes: new Set() };
  const over = document.createElement('canvas');
  over.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:5;background:transparent';
  document.body.appendChild(over);
  const octx = over.getContext('2d');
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

  // Title buttons are visible and never overlap: mode toggle on top, then two stacked menu slots, "back" in the corner.
  const TITLE_X = 72, TITLE_W = 240;
  const titleSlot = i => ({ x: TITLE_X, y: 134 + i * 24, w: TITLE_W, h: 20 });

  // Reload with fresh files: ask the service worker to update first (it is network-first anyway), but never wait long.
  let reloading = false;
  function reloadGame() {
    if (reloading) return;
    reloading = true;
    Track.event('game_refresh');
    const go = () => location.reload();
    const sw = navigator.serviceWorker;
    if (!sw || !sw.getRegistration) return go();
    Promise.race([
      sw.getRegistration().then(r => (r ? r.update() : null)).catch(() => {}),
      new Promise(r => setTimeout(r, 1500)),
    ]).then(go, go);
  }

  function titleButtons(g) {
    const m = g.menu;
    if (g.confirmReset) return [
      { id: 'yes', x: 112, y: 150, w: 70, h: 14, code: 'KeyT', once: true, label: 'Tak' },
      { id: 'no', x: 202, y: 150, w: 70, h: 14, code: 'Escape', once: true, label: 'Nie' },
    ];
    const hard = !!Save.read().hard;
    const refresh = { id: 'refresh', x: W - 82, y: H - 28, w: 78, h: 14, once: true, label: 'Odśwież grę', fn: reloadGame };
    const mode = {
      id: 'mode', x: TITLE_X, y: 112, w: TITLE_W, h: 16, code: 'KeyH', once: true,
      label: hard ? 'Tryb: TRUDNY (dotknij, by zmienić)' : 'Tryb: normalny (dotknij, by zmienić)', color: hard ? '#ffb0b0' : '#9fe0ff',
    };
    if (m.step === 'players') return [
      mode,
      { id: 'one', ...titleSlot(0), code: 'Digit1', once: true, label: 'Jeden gracz' },
      { id: 'two', ...titleSlot(1), code: 'Digit2', once: true, label: 'Dwóch graczy' },
      { id: 'back', x: 4, y: 194, w: 48, h: 16, code: 'Escape', once: true, label: '< Wstecz' },
      refresh,
    ];
    const row = (i, label, slot) => ({
      id: 'row' + i, ...titleSlot(slot), once: true, label,
      fn: () => { m.sel = i; m.moved = true; Engine.virtualTap('Enter'); },
    });
    return g.hasProgress() ? [mode, row(0, 'Kontynuuj grę', 0), row(1, 'Nowa gra', 1), refresh] : [mode, row(1, 'Nowa gra', 0), refresh];
  }

  const gameKeys = g => g.paused && PAUSABLE.includes(g.state);

  function gameButtons(g) {
    const s = g.state;
    if (gameKeys(g)) return PAUSE_BTNS;
    const list = [];
    const e = escButton(g);
    if (e) list.push(e);
    if (s === 'title') list.push(...titleButtons(g));
    return list;
  }

  // Window-space geometry (CSS pixels): stick plus round buttons, sized from the window height.
  function layout(g) {
    const r = Engine.canvas.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight, k = r.width / W;
    const u = Math.max(48, Math.min(84, Math.round(vh * 0.17)));
    const gap = Math.round(u * 0.18), pad = Math.round(u * 0.2), R = Math.round(u * 1.05);
    const st = { x: pad + R, y: vh - pad - R, r: R };
    if (r.left >= 2 * R + 2 * pad) st.x = Math.round(r.left / 2);
    const cw = 2 * u + gap, rm = vw - r.right;
    const rx = rm >= cw + 2 * pad ? vw - Math.round((rm - cw) / 2) : vw - pad;
    const by = vh - pad - u, small = Math.round(u * 0.6), ps = Math.max(40, Math.round(18 * k));
    const pos = {
      jump: { x: rx - u, y: by, w: u, h: u },
      banana: { x: rx - 2 * u - gap, y: by, w: u, h: u },
      swing: { x: rx - u, y: by - u - gap, w: u, h: u },
      taunt: { x: rx - 2 * u - gap + Math.round((u - small) / 2), y: by - gap - small - 2, w: small, h: small },
    };
    const controls = [];
    const s = g.state, play = CTRL_STATES.includes(s) && !gameKeys(g);
    if (play) {
      for (const a of ACTIONS) controls.push({ ...a, ...pos[a.id], win: true });
      if (s === 'play' || g.canSkip()) controls.push({ id: 'pause', x: Math.round(r.right - ps - 4 * k), y: Math.round(r.top + 22 * k), w: ps, h: ps, code: 'Escape', once: true, win: true, icon: s === 'play' ? 'pause' : 'exit' });
      if (s === 'play') controls.push({ id: 'sound', x: Math.round(r.right - ps - 4 * k), y: Math.round(r.top + 22 * k) + ps + gap, w: ps, h: ps, code: 'KeyM', once: true, win: true, icon: Audio_.isMuted() ? 'mute' : 'sound' });
      if (s === 'play' && g.puz && Puzzle.canReset(g)) controls.push({ id: 'reset', x: st.x - st.r, y: st.y - st.r - ps - gap, w: ps, h: ps, code: 'KeyR', win: true, label: 'R' });
    }
    if ((s === 'title' || gameKeys(g)) && document.fullscreenEnabled && !standalone()) {
      controls.push({ id: 'full', x: 6, y: 6, w: 44, h: 44, win: true, icon: 'full', fn: toggleFullscreen });
    }
    return { stick: st, controls, play };
  }

  // Fullscreen is requested on the first touch release (browsers allow it only after a gesture). Not when the game is
  // installed (already fullscreen) and not again once the player has left fullscreen on purpose.
  const standalone = () => window.matchMedia('(display-mode: fullscreen)').matches || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let fsOptOut = false, fsTries = 0;

  function enterFullscreen() {
    const el = document.documentElement;
    if (!el.requestFullscreen) return;
    el.requestFullscreen().then(() => {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
    }).catch(() => {});
  }

  function autoFullscreen() {
    if (reloading || fsOptOut || fsTries >= 3 || !document.fullscreenEnabled || document.fullscreenElement || standalone()) return;
    fsTries++;
    enterFullscreen();
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) { fsOptOut = true; document.exitFullscreen(); } else enterFullscreen();
  }

  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && fsTries > 0) fsOptOut = true; });

  function buttons(g) { return [...gameButtons(g), ...layout(g).controls]; }

  const inside = (b, p) => p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h;
  const find = (list, p) => list.find(b => inside(b, p));
  const hitWin = (b, p) => Math.hypot(p.x - b.x - b.w / 2, p.y - b.y - b.h / 2) <= Math.max(b.w, b.h) * 0.58;

  function pos(e) {
    const r = Engine.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }

  function inCanvas(e) {
    const r = Engine.canvas.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom;
  }

  function press(g, b, id) {
    if (b.fn) b.fn(g);
    else if (b.once) Engine.virtualTap(b.code);
    else { Engine.virtualPress(b.code); held.set(id, b); }
  }

  function release(id) {
    const b = held.get(id);
    held.delete(id);
    if (b && !stick.codes.has(b.code)) Engine.virtualRelease(b.code);
  }

  function stickSet(want) {
    for (const c of stick.codes) if (!want.has(c) && ![...held.values()].some(b => b.code === c)) Engine.virtualRelease(c);
    for (const c of want) if (!stick.codes.has(c)) Engine.virtualPress(c);
    stick.codes = want;
  }

  function stickMove(e) {
    const st = layout(Game).stick;
    const dx = e.clientX - st.x, dy = e.clientY - st.y, d = Math.hypot(dx, dy), m = st.r * 0.6;
    const k = d > m ? m / d : 1;
    stick.dx = dx * k; stick.dy = dy * k;
    const want = new Set();
    if (dx < -st.r * 0.25) want.add('KeyA'); else if (dx > st.r * 0.25) want.add('KeyD');
    if (dy > st.r * 0.45) want.add('KeyS'); else if (dy < -st.r * 0.45) want.add('KeyW');
    stickSet(want);
  }

  function stickRelease() {
    stickSet(new Set());
    stick.pid = null; stick.dx = stick.dy = 0;
  }

  function onDown(e) {
    if (e.pointerType !== 'touch') return;
    e.preventDefault();
    const first = !active;
    active = true;
    if (first) { try { sessionStorage.setItem(KEEP, '1'); } catch (e) { /* ignore */ }
      Track.event('input_touch'); Track.syncUser(); }
    const g = Game, L = layout(g), p = { x: e.clientX, y: e.clientY };
    if (g.state === 'title' && !g.confirmReset) {
      const onButton = L.controls.some(b => hitWin(b, p)) || (inCanvas(e) && find(gameButtons(g), pos(e)));
      swipe = onButton ? null : { pid: e.pointerId, x: p.x, y: p.y };
    }
    if (first && g.state === 'title') return;
    if (L.play && stick.pid === null && Math.hypot(p.x - L.stick.x, p.y - L.stick.y) <= L.stick.r * 1.35) {
      stick.pid = e.pointerId; stickMove(e); return;
    }
    const w = L.controls.find(b => hitWin(b, p));
    if (w) return press(g, w, e.pointerId);
    if (!inCanvas(e)) return;
    const b = find(gameButtons(g), pos(e));
    if (b) return press(g, b, e.pointerId);
    if (g.paused) return;
    if (SPACE_STATES.includes(g.state)) Engine.virtualTap('Space');
    else if (retrying(g)) Engine.virtualTap('KeyC');
  }

  function onMove(e) {
    if (swipe && swipe.pid === e.pointerId) {
      const dy = e.clientY - swipe.y, dx = e.clientX - swipe.x;
      if (dy > Math.max(70, Math.abs(dx) * 1.5)) { swipe = null; reloadGame(); return; }
    }
    if (e.pointerId === stick.pid) stickMove(e);
  }

  function onUp(e) {
    if (swipe && swipe.pid === e.pointerId) swipe = null;
    if (e.pointerId === stick.pid) stickRelease();
    release(e.pointerId);
    if (e.pointerType === 'touch' && e.type === 'pointerup') autoFullscreen();
  }

  function releaseAll() { stickRelease(); for (const id of [...held.keys()]) release(id); }

  window.addEventListener('pointerdown', onDown, true);
  window.addEventListener('pointermove', onMove, true);
  window.addEventListener('pointerup', onUp, true);
  window.addEventListener('pointercancel', onUp, true);
  Engine.canvas.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('blur', releaseAll);

  function drawButton(ctx, b) {
    const down = [...held.values()].some(h => h.id === b.id);
    ctx.fillStyle = down ? 'rgba(255,210,63,0.6)' : 'rgba(20,10,40,0.42)';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = down ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.5)';
    ctx.fillRect(b.x + 1, b.y, b.w - 2, 1); ctx.fillRect(b.x + 1, b.y + b.h - 1, b.w - 2, 1);
    ctx.fillRect(b.x, b.y + 1, 1, b.h - 2); ctx.fillRect(b.x + b.w - 1, b.y + 1, 1, b.h - 2);
    if (b.label) drawText(ctx, b.label, b.x + b.w / 2, b.y + Math.round((b.h - 8) / 2), 8, b.color || '#fff', 'center');
  }

  function drawWinButton(c, b) {
    const down = [...held.values()].some(h => h.id === b.id);
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = Math.min(b.w, b.h) / 2;
    c.fillStyle = down ? 'rgba(255,210,63,0.7)' : 'rgba(20,10,40,0.45)';
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
    c.lineWidth = Math.max(2, r / 14); c.strokeStyle = down ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.55)'; c.stroke();
    if (b.label) {
      c.fillStyle = '#fff'; c.font = 'bold ' + Math.round(r * 0.9) + 'px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(b.label, cx, cy + 1); return;
    }
    c.imageSmoothingEnabled = false;
    const src = b.icon === 'banana' ? Sprites.banana : iconImg(b.icon);
    const k = Math.max(1, Math.floor(r * (b.icon === 'banana' ? 1.5 : 1.1) / Math.max(src.width, src.height)));
    c.drawImage(src, Math.round(cx - src.width * k / 2), Math.round(cy - src.height * k / 2), src.width * k, src.height * k);
  }

  function drawStick(c, st) {
    c.fillStyle = 'rgba(20,10,40,0.35)';
    c.beginPath(); c.arc(st.x, st.y, st.r, 0, Math.PI * 2); c.fill();
    c.lineWidth = Math.max(2, st.r / 24); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.35)';
    const a = st.r * 0.78, q = st.r * 0.12;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) {
      c.beginPath();
      c.moveTo(st.x + dx * a + (dx ? -dx * q : -q), st.y + dy * a + (dy ? -dy * q : -q));
      c.lineTo(st.x + dx * a + (dx ? -dx * q : q), st.y + dy * a + (dy ? -dy * q : q));
      c.lineTo(st.x + dx * (a + q * 1.4), st.y + dy * (a + q * 1.4));
      c.fill();
    }
    const on = stick.pid !== null;
    c.fillStyle = on ? 'rgba(255,210,63,0.8)' : 'rgba(255,255,255,0.45)';
    c.beginPath(); c.arc(st.x + stick.dx, st.y + stick.dy, st.r * 0.38, 0, Math.PI * 2); c.fill();
  }

  function drawOverlay(g) {
    const dpr = window.devicePixelRatio || 1, w = Math.round(window.innerWidth * dpr), h = Math.round(window.innerHeight * dpr);
    if (over.width !== w || over.height !== h) { over.width = w; over.height = h; }
    octx.setTransform(1, 0, 0, 1, 0, 0);
    octx.clearRect(0, 0, w, h);
    if (!active) return;
    octx.scale(dpr, dpr);
    const L = layout(g);
    if (L.play) drawStick(octx, L.stick);
    for (const b of L.controls) drawWinButton(octx, b);
  }

  function draw(ctx, g) {
    drawOverlay(g);
    if (!active) return;
    ctx.save();
    for (const b of gameButtons(g)) if (!b.hidden) drawButton(ctx, b);
    ctx.restore();
  }

  return {
    draw, buttons, find, retrying, layout, PAUSE_BTNS, autoFullscreen, reloadGame,
    get active() { return active; },
    // Phones and tablets: the primary pointer is a finger, so keyboard hints make no sense even before the first touch.
    get coarse() { return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); },
    get held() { return [...held.values()].map(b => b.id); },
  };
})();
