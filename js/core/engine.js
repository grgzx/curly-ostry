const W = 384, H = 216, TS = 16, MAX_HP = 5;

const Engine = (() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const keys = {};
  const pressed = {};
  function virtualPress(code) {
    if (!keys[code]) pressed[code] = true;
    keys[code] = true;
  }
  function virtualRelease(code) { keys[code] = false; }
  // jedno krótkie naciśnięcie (dotknięcie): świeże w tej klatce, bez trzymania
  function virtualTap(code) { virtualPress(code); virtualRelease(code); }
  window.addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Slash'].includes(e.code)) e.preventDefault();
    virtualPress(e.code);
  });
  window.addEventListener('keyup', e => virtualRelease(e.code));

  let onLoseFocus = null;
  function loseFocus() {
    for (const k in keys) keys[k] = false;
    for (const k in pressed) delete pressed[k];
    if (onLoseFocus) onLoseFocus();
  }
  window.addEventListener('blur', loseFocus);
  document.addEventListener('visibilitychange', () => { if (document.hidden) loseFocus(); });

  const BINDINGS = {
    p1: { left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], down: ['KeyS'], action: ['KeyC'], special: ['KeyV'], taunt: ['KeyT'] },
    p2: { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], down: ['ArrowDown'], action: ['Period'], special: ['Comma'], taunt: ['Slash'] },
  };
  const SOLO_EXTRA = { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], down: ['ArrowDown'] };

  let solo = true;
  function setSolo(v) { solo = v; }

  function held(player, act) {
    const list = BINDINGS[player][act].concat(solo && player === 'p1' && SOLO_EXTRA[act] ? SOLO_EXTRA[act] : []);
    return list.some(c => keys[c]);
  }
  function hit(player, act) {
    const list = BINDINGS[player][act].concat(solo && player === 'p1' && SOLO_EXTRA[act] ? SOLO_EXTRA[act] : []);
    return list.some(c => pressed[c]);
  }
  function keyHit(code) { return !!pressed[code]; }
  function keyDown(code) { return !!keys[code]; }
  // dowolny klawisz (także wirtualny) świeżo naciśnięty w tej klatce, z pominięciem kodów z listy `except`
  function anyKeyHit(except) {
    for (const k in pressed) if (pressed[k] && !(except && except.includes(k))) return true;
    return false;
  }

  let scale = 1;
  function resize() {
    const fit = Math.min(window.innerWidth / W, window.innerHeight / H);
    const whole = Math.floor(fit);
    scale = whole >= 1 && whole / fit > 0.85 ? whole : fit;
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = Math.floor(W * scale * dpr + 1e-6) / dpr + 'px';
    canvas.style.height = Math.floor(H * scale * dpr + 1e-6) / dpr + 'px';
  }
  window.addEventListener('resize', resize);
  resize();

  let last = 0, acc = 0, lastLog = -1e9;
  const STEP = 1000 / 60;
  const stats = { errors: 0, lastError: null };
  function guard(fn, t) {
    try { fn(); } catch (e) {
      stats.errors++; stats.lastError = e;
      if (t - lastLog >= 1000) { lastLog = t; console.error('Błąd w pętli gry:', e); }
    }
  }
  let frameNo = 0, updateFn = null;
  function tick(t) {
    guard(updateFn, t);
    for (const k in pressed) delete pressed[k];
    frameNo++;
  }
  // n klatek logiki bez czekania na rAF (do testów); bez rysowania
  function step(n = 1) { for (let i = 0; i < n; i++) tick(performance.now()); }

  let rngState = 1;
  function seed(n) { rngState = (n >>> 0) || 1; }
  function rand() {
    rngState = (rngState + 0x6D2B79F5) >>> 0;
    let z = rngState;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  }
  seed(Math.random() * 4294967296);

  function start(update, draw) {
    updateFn = update;
    function frame(t) {
      acc += Math.min(100, t - last);
      last = t;
      while (acc >= STEP) {
        tick(t);
        acc -= STEP;
      }
      guard(() => draw(ctx), t);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(t => { last = t; frame(t); });
  }

  return {
    canvas, held, hit, keyHit, keyDown, anyKeyHit, setSolo, start, stats, virtualPress, virtualRelease, virtualTap,
    get scale() { return scale; },
    get frame() { return frameNo; },
    step, seed, rand,
    onLoseFocus(fn) { onLoseFocus = fn; },
  };
})();

function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function moveBody(b, level) {
  b.onGround = false;
  b.x += b.vx;
  if (b.x < 0) { b.x = 0; b.vx = 0; }
  const x0 = Math.floor(b.x / TS), x1 = Math.floor((b.x + b.w - 0.01) / TS);
  const y0 = Math.floor(b.y / TS), y1 = Math.floor((b.y + b.h - 0.01) / TS);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (level.solid(tx, ty)) {
        if (b.vx > 0) b.x = tx * TS - b.w;
        else if (b.vx < 0) b.x = (tx + 1) * TS;
        b.vx = 0;
        b.hitWall = true;
      }
    }
  }
  b.y += b.vy;
  const nx0 = Math.floor(b.x / TS), nx1 = Math.floor((b.x + b.w - 0.01) / TS);
  const ny0 = Math.floor(b.y / TS), ny1 = Math.floor((b.y + b.h - 0.01) / TS);
  for (let ty = ny0; ty <= ny1; ty++) {
    for (let tx = nx0; tx <= nx1; tx++) {
      const solid = level.solid(tx, ty);
      const oneWay = level.oneWay(tx, ty) && b.vy > 0 && !b.drop && (b.y + b.h - b.vy) <= ty * TS + 0.5;
      if (solid || oneWay) {
        if (b.vy > 0) { b.y = ty * TS - b.h; b.onGround = true; }
        else if (b.vy < 0 && solid) { b.y = (ty + 1) * TS; }
        b.vy = 0;
      }
    }
  }
}
