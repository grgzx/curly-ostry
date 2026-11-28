const W = 384, H = 216, TS = 16, MAX_HP = 5;

const Engine = (() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const keys = {};
  const pressed = {};
  window.addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Slash'].includes(e.code)) e.preventDefault();
    if (!keys[e.code]) pressed[e.code] = true;
    keys[e.code] = true;
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; });

  let onLoseFocus = null;
  function loseFocus() {
    for (const k in keys) keys[k] = false;
    for (const k in pressed) delete pressed[k];
    if (onLoseFocus) onLoseFocus();
  }
  window.addEventListener('blur', loseFocus);
  document.addEventListener('visibilitychange', () => { if (document.hidden) loseFocus(); });

  const BINDINGS = {
    p1: { left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], down: ['KeyS'], action: ['ShiftLeft'], special: ['Backquote'], taunt: ['KeyT'] },
    p2: { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], down: ['ArrowDown'], action: ['Period'], special: ['Slash'], taunt: ['Comma'] },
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

  function resize() {
    const s = Math.max(1, Math.min(Math.floor(window.innerWidth / W), Math.floor(window.innerHeight / H)));
    canvas.style.width = W * s + 'px';
    canvas.style.height = H * s + 'px';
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
  function start(update, draw) {
    function frame(t) {
      acc += Math.min(100, t - last);
      last = t;
      while (acc >= STEP) {
        guard(update, t);
        for (const k in pressed) delete pressed[k];
        acc -= STEP;
      }
      guard(() => draw(ctx), t);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(t => { last = t; frame(t); });
  }

  return {
    ctx, canvas, held, hit, keyHit, setSolo, start, stats,
    onLoseFocus(fn) { onLoseFocus = fn; },
  };
})();

function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function moveBody(b, level) {
  b.onGround = false;
  b.hitCeil = false;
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
        else if (b.vy < 0 && solid) { b.y = (ty + 1) * TS; b.hitCeil = true; }
        b.vy = 0;
      }
    }
  }
}
