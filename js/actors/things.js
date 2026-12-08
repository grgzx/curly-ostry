// Rejestr obiektów poziomu (L.add(typ, ...)). Nowy typ to jeden wpis:
//   box(t)               prostokąt zetknięcia (domyślnie THING_BOX: 12×14 przy t.x, t.y)
//   init(game, t)         przy starcie poziomu
//   onTouch(game, p, t)   gdy gracz dotyka prostokąta (nieodebrany obiekt)
//   draw(ctx, t, game)    rysowanie (brak wpisu draw = obiekt niewidoczny)
// Wrogowie są poza rejestrem (ENEMY_DEFS), a mplat to platforma z Game.platforms.

const THING_BOX = t => ({ x: t.x, y: t.y, w: 12, h: 14 });
const SLOT_BOX = t => ({ x: t.x - 6, y: t.y, w: 36, h: 32 });
const DICTATION_BOX = t => ({ x: t.x - 16, y: t.gy * TS - 32, w: 48, h: 32 });
const PATTERN_BOX = t => ({ x: t.x - 16, y: t.gy * TS - 32, w: 48, h: 32 });
const RANGE_BOX = t => ({ x: t.x + 8, y: t.y + 18, w: 16, h: 18 });
const ARCADE_BOX = t => ({ x: t.x - 6, y: t.y, w: 36, h: 32 });
const BIKESHOP_BOX = t => ({ x: t.x - 6, y: t.y, w: 44, h: 32 });

// Wejście do podgry tylko na żądanie: ↓ / S przy wejściu (podgry są opcjonalne, nic nie włącza się samo).
function autoEntry(p) {
  return Engine.hit(p.id, 'down');
}

// Automaty „jednoręki bandyta” to easter egg, nie podgra: nadal włączają się same, gdy gracz stoi na ziemi w środku automatu (skok z rozbiegu je omija).
function slotEntry(p, box) {
  if (Engine.hit(p.id, 'down')) return true;
  if (!p.onGround || p.hook) return false;
  return p.cx >= box.x + 8 && p.cx <= box.x + box.w - 8;
}

function wantsIn(p) {
  return Engine.hit(p.id, 'down');
}

function drawThingSprite(bobbing) {
  return (ctx, t) => {
    const img = Sprites[t.type];
    if (!img) return;
    const bob = bobbing ? Math.round(Math.sin(Date.now() / 200 + t.x) * 1.5) : 0;
    drawSprite(ctx, img, t.x + 2, t.y + 3 + bob);
  };
}

function drawSign(ctx, t) {
  const x = Math.round(t.x + 6 - Camera.x), y = Math.round(t.y - Camera.y);
  ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x, y + 6, 2, 10);
  ctx.fillStyle = '#fff'; ctx.fillRect(x - 4, y, 10, 8);
  ctx.fillStyle = '#e0392b'; ctx.fillRect(x - 3, y + 1, 8, 6);
  drawText(ctx, String(t.n || 1), x + 1, y, 7, '#fff', 'center');
}

const slotThing = {
  box: SLOT_BOX,
  init(game, t) { if (t.type === 'slot2' && !game.twoPlayers) t.taken = true; },
  onTouch(game, p, t) {
    if (t.used || !slotEntry(p, SLOT_BOX(t))) return;
    for (const q of game.level.things) if (q.type === 'slot1' || q.type === 'slot2') q.used = true;
    Audio_.play('spin');
    game.state = 'slots';
    Slots.start(game.players, o => game.finishSlots(o));
  },
  draw(ctx, t) {
    ctx.globalAlpha = t.used ? 0.45 : 1;
    drawSprite(ctx, Sprites[t.type], t.x, t.y);
    ctx.globalAlpha = 1;
  },
};

const COIN_BOX = t => ({ x: t.x, y: t.y, w: 16, h: 16 });

function drawCoin(ctx, t) {
  const phase = Date.now() / 160 + t.x * 0.37;
  const w = Math.max(1, Math.round(Math.abs(Math.cos(phase)) * 6));
  const cx = Math.round(t.x + 8 - Camera.x), cy = Math.round(t.y + 8 - Camera.y + Math.sin(phase / 2) * 1);
  ctx.fillStyle = '#1a0f1f'; ctx.fillRect(cx - w - 1, cy - 4, 2 * w + 2, 8); ctx.fillRect(cx - w, cy - 5, 2 * w, 10);
  ctx.fillStyle = '#c9951c'; ctx.fillRect(cx - w, cy - 4, 2 * w, 8);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(cx - w + 1, cy - 3, Math.max(0, 2 * w - 2), 6);
  if (w > 2) { ctx.fillStyle = '#fff6b0'; ctx.fillRect(cx - w + 2, cy - 2, 1, 3); }
}

// Dropped coins (t.drop) hop out of a defeated enemy and fall until they land.
function updateCoinDrop(game, t) {
  if (t.grace > 0) t.grace--;
  if (!t.drop) return;
  const L = game.level;
  const prevBottom = t.y + 16;
  t.vy = Math.min(4, t.vy + 0.2);
  t.y += t.vy;
  const cx = Math.floor((t.x + 8) / TS), by = Math.floor((t.y + 16) / TS);
  if (t.vy > 0 && (L.solid(cx, by) || (L.oneWay(cx, by) && prevBottom <= by * TS + 1))) {
    t.y = by * TS - 16;
    if (t.bounced || t.vy < 1.5) { t.drop = false; t.vx = 0; } else { t.vy = -t.vy * 0.45; t.bounced = true; }
  } else if (t.vy < 0 && L.solid(cx, Math.floor(t.y / TS))) t.vy = 0;
  const nx = t.x + t.vx;
  if (L.solid(Math.floor((nx + (t.vx > 0 ? 15 : 0)) / TS), Math.floor((t.y + 8) / TS))) t.vx = -t.vx * 0.5; else t.x = nx;
  t.vx *= 0.97;
  if (t.y > L.h * TS + 32) t.taken = true;
}

const THINGS = {
  coin: {
    box: COIN_BOX,
    update: updateCoinDrop,
    onTouch(game, p, t) {
      if (t.grace > 0) return;
      t.taken = true; game.coins++; Audio_.play('coin');
      for (let i = 0; i < 4; i++) game.fx.push({ x: t.x + 8, y: t.y + 8, vx: (i - 1.5) * 0.7, vy: -1 - (i % 2), life: 14, c: '#ffd23f' });
    },
    draw: drawCoin,
  },
  heart: {
    onTouch(game, p, t) { if (p.hp < game.maxHp) { t.taken = true; p.hp++; Audio_.play('heart'); } },
    draw: drawThingSprite(true),
  },
  cake: {
    onTouch(game, p, t) {
      t.taken = true; Audio_.play('candle');
      const owned = ((Save.read().lv || {})[game.level.id] || {}).cake;
      if (!owned && !game.cakeGot && game.maxHp < MAX_HP) {
        game.cakeGot = true;
        game.maxHp++;
        for (const q of game.players) if (!q.dead) q.hp = game.maxHp;
      }
      game.spawnFx('conf', t.x, t.y);
    },
    draw: drawThingSprite(false),
  },
  gift: {
    onTouch(game, p, t) { t.taken = true; game.gifts++; Audio_.play('gift'); game.spawnFx('conf', t.x, t.y); },
    draw: drawThingSprite(false),
  },
  balloon: {
    onTouch(game, p, t) { if (!p.balloon) { t.taken = true; p.balloon = true; Audio_.play('heart'); } },
    draw: drawThingSprite(false),
  },
  checkpoint: {
    onTouch(game, p, t) { t.taken = true; game.checkpointX = t.x; game.checkpointY = t.y - 8; Audio_.play('checkpoint'); game.spawnFx('conf', t.x, t.y); },
    draw: drawSign,
  },
  candle: {
    init(game, t) { game.level.candleLocked = game.level.things.some(o => o.type === 'arena'); },
    onTouch(game, p, t) {
      if (game.level.candleLocked) return;
      t.taken = true; Audio_.play('candle'); game.spawnFx('conf', t.x, t.y);
      game.state = 'done'; game.doneT = 90;
      game.saveProgress();
      game.recordTime();
      game.settleCoins();
      Track.level('level_complete', game, () => ({ time_s: Math.round(game.time / 60), gifts: game.gifts, cake: !!game.cakeGot, hp: game.maxHp, coins: game.coins }));
    },
    draw(ctx, t, game) { drawThingSprite(false)(ctx, t); drawDome(ctx, t, game); },
  },
  arena: {
    init(game, t) { game.miniboss = new MiniBoss(t); },
  },
  hook: { draw: drawThingSprite(false) },
  vine: {
    draw(ctx, t, game) { drawVine(ctx, t, game.players, Date.now() / 10); },
  },
  mplat: {
    init(game, t) { game.platforms.push(new MovingPlatform(t)); },
  },
  slot1: slotThing,
  slot2: slotThing,
  arcade: {
    box: ARCADE_BOX,
    init(game, t) { t.nextEntry = 0; },
    onTouch(game, p, t) {
      if (game.state !== 'play') return;
      t.nearT = 2;
      if (Engine.frame < t.nextEntry || !wantsIn(p, t)) return;
      t.seen = true; t.nextEntry = Engine.frame + 90;
      Audio_.play('spin');
      game.state = 'invaders';
      Invaders.start(game);
    },
    draw(ctx, t) {
      const x = Math.round(t.x - Camera.x), y = Math.round(t.y - Camera.y);
      ctx.fillStyle = '#1b1030'; ctx.fillRect(x - 2, y, 30, 32);
      ctx.fillStyle = '#2a1a4e'; ctx.fillRect(x, y + 2, 26, 28);
      ctx.fillStyle = '#130d22'; ctx.fillRect(x, y, 26, 7);
      const lamp = Math.floor(Engine.frame / 10) % 2;
      for (let i = 0; i < 4; i++) { ctx.fillStyle = (i + lamp) % 2 ? '#32c8d0' : '#ffd23f'; ctx.fillRect(x + 2 + i * 6, y + 2, 3, 3); }
      ctx.fillStyle = '#04040d'; ctx.fillRect(x + 3, y + 10, 20, 14);
      ctx.strokeStyle = '#7fff9a'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + 6, y + 13); ctx.lineTo(x + 13, y + 20); ctx.lineTo(x + 20, y + 13); ctx.stroke();
      ctx.strokeStyle = '#e8b06a';
      ctx.beginPath(); ctx.moveTo(x + 15, y + 16); ctx.lineTo(x + 19, y + 15); ctx.lineTo(x + 20, y + 18); ctx.lineTo(x + 16, y + 19); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(x + 5, y + 12, 1, 1); ctx.fillRect(x + 19, y + 22, 1, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      for (let sy = y + 10; sy < y + 24; sy += 3) ctx.fillRect(x + 3, sy, 20, 1);
      ctx.fillStyle = '#130d22'; ctx.fillRect(x, y + 25, 26, 5);
      ctx.fillStyle = '#e0392b'; ctx.fillRect(x + 4, y + 26, 3, 3);
      ctx.fillStyle = '#555'; ctx.fillRect(x + 20, y + 26, 2, 3);
      if (t.nearT > 0) { t.nearT--; drawText(ctx, '↓ / S - INWAZJA KOKOSÓW', x + 12, y - 12, 8, '#32c8d0', 'center'); }
    },
  },
  bikeshop: {
    box: BIKESHOP_BOX,
    init(game, t) { t.nextEntry = 0; t.nearT = 0; },
    onTouch(game, p, t) {
      if (game.state !== 'play') return;
      t.nearT = 2;
      if (Engine.frame < t.nextEntry || !wantsIn(p, t)) return;
      t.seen = true; t.nextEntry = Engine.frame + 90;
      Audio_.play('spin');
      game.state = 'race';
      Race.start(game);
    },
    draw(ctx, t) {
      const x = Math.round(t.x - Camera.x), y = Math.round(t.y - Camera.y);
      ctx.fillStyle = '#130d22'; ctx.fillRect(x - 6, y - 2, 44, 8);
      drawText(ctx, 'ROWERY', x + 16, y - 2, 7, '#ffd23f', 'center');
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#fff4d6' : '#32c8d0'; ctx.fillRect(x - 6 + i * 7, y + 6, 7, 5); }
      ctx.fillStyle = '#7a4a26'; ctx.fillRect(x - 4, y + 11, 3, 21); ctx.fillRect(x + 33, y + 11, 3, 21);
      ctx.fillStyle = '#251a39'; ctx.fillRect(x - 1, y + 11, 34, 21);
      ctx.fillStyle = '#8d5030'; ctx.fillRect(x - 3, y + 22, 38, 4); ctx.fillStyle = '#f2c078'; ctx.fillRect(x - 3, y + 22, 38, 1);
      [[x + 1, '#d6402b'], [x + 18, '#e8993a']].forEach(([bx, c]) => {
        ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(bx + 4, y + 28, 3.5, 0, Math.PI * 2); ctx.arc(bx + 12, y + 28, 3.5, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = c; ctx.fillRect(bx + 4, y + 22, 8, 2); ctx.fillRect(bx + 11, y + 19, 2, 4);
      });
      if (t.nearT > 0) { t.nearT--; drawText(ctx, '↓ / S - WYŚCIG', x + 16, y - 14, 8, '#32c8d0', 'center'); }
    },
  },
  dictation: {
    box: DICTATION_BOX,
    init(game, t) { Dictation.init(game, t); t.near = 0; },
    onTouch(game, p, t) {
      if (game.state !== 'play') return;
      t.near = 2;
      if (wantsIn(p, t)) { t.seen = true; Dictation.start(game, t); }
    },
    draw: (ctx, t, game) => Dictation.drawWorld(ctx, t, game),
  },
  pattern: {
    box: PATTERN_BOX,
    init(game, t) { Patterns.init(game, t); },
    onTouch(game, p, t) {
      if (game.state !== 'play') return;
      t.near = 2;
      if (wantsIn(p, t)) { t.seen = true; Patterns.start(game, t); }
    },
    draw: (ctx, t, game) => Patterns.drawWorld(ctx, t, game),
  },
  rangebooth: {
    box: RANGE_BOX,
    init(game, t) { t.nextEntry = 0; },
    onTouch(game, p, t) {
      if (Engine.frame < t.nextEntry || game.state !== 'play' || !autoEntry(p)) return;
      t.nextEntry = Engine.frame + 90;
      game.state = 'range';
      Range.start(game);
    },
    draw(ctx, t) {
      const x = Math.round(t.x - Camera.x), y = Math.round(t.y - Camera.y);
      const lamp = Math.floor(Engine.frame / 12) % 2;
      ctx.fillStyle = '#080d20'; ctx.fillRect(x - 10, y - 5, 52, 13);
      for (let i = 0; i < 8; i++) { ctx.fillStyle = (i + lamp) % 2 ? '#ffd23f' : '#fff4b8'; ctx.fillRect(x - 4 + i * 5, y - 2, 2, 2); }
      drawText(ctx, 'STRZELNICA', x + 16, y, 8, '#f4ffff', 'center');
      ctx.fillStyle = '#251a39'; ctx.fillRect(x, y + 14, 32, 26);
      for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#fff4d6' : '#ff4f9a'; ctx.fillRect(x + i * 8, y + 8, 8, 10); }
      ctx.fillStyle = '#32c8d0'; ctx.fillRect(x - 2, y + 18, 36, 5);
      ctx.fillStyle = '#130d22'; ctx.fillRect(x + 10, y + 24, 12, 16);
      ctx.fillStyle = '#8d5030'; ctx.fillRect(x - 2, y + 34, 36, 7); ctx.fillStyle = '#f2c078'; ctx.fillRect(x - 2, y + 34, 36, 2);
      ['#ff6ba8', '#32c8d0', '#ffd23f'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x + 2 + i * 8, y + 27, 5, 6); ctx.fillStyle = '#fff4d6'; ctx.fillRect(x + 3 + i * 8, y + 28, 2, 2); });
      ctx.fillStyle = '#b8c7d1'; ctx.fillRect(x + 9, y - 8, 14, 7); ctx.fillRect(x + 19, y - 11, 6, 5);
      ctx.fillStyle = '#ff9f1c'; ctx.fillRect(x + 24, y - 7, 4, 2);
    },
  },
  worldmap: {
    box: t => ({ x: t.x - 10, y: t.y - 6, w: 36, h: 24 }),
    init(game, t) { t.nextEntry = 0; },
    onTouch(game, p, t) {
      if (game.state !== 'play') return;
      t.nearT = 2;
      if (Engine.frame < t.nextEntry || !wantsIn(p, t)) return;
      t.seen = true; t.nextEntry = Engine.frame + 90;
      Audio_.play('spin');
      game.state = 'atlas';
      Atlas.start(game);
    },
    draw(ctx, t) {
      const x = Math.round(t.x - Camera.x), y = Math.round(t.y - Camera.y);
      // kołek w skale i dwie linki, na których wisi rama
      ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x + 4, y - 46, 6, 3);
      ctx.strokeStyle = '#d9c9a8'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 7, y - 43); ctx.lineTo(x - 14, y - 35);
      ctx.moveTo(x + 7, y - 43); ctx.lineTo(x + 28, y - 35);
      ctx.stroke();
      // rama i „papier” mapy
      ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x - 18, y - 36, 48, 34);
      ctx.fillStyle = '#2a1c10'; ctx.fillRect(x - 15, y - 33, 42, 28);
      ctx.fillStyle = '#223250'; ctx.fillRect(x - 14, y - 32, 40, 26);
      // mini kontynenty: płaskie płaszczyzny w kolorach podgry
      const land = [
        [[-12, -30], [-4, -31], [0, -27], [-2, -23], [-9, -23], [-13, -27]],
        [[-8, -21], [-5, -22], [-3, -19], [-5, -13], [-8, -17]],
        [[3, -30], [8, -31], [11, -29], [10, -26], [5, -26]],
        [[4, -25], [10, -26], [12, -22], [10, -15], [6, -16], [4, -20]],
        [[12, -31], [22, -30], [24, -26], [21, -22], [14, -24], [11, -28]],
        [[17, -16], [22, -17], [24, -14], [21, -11], [17, -12]],
      ];
      const landC = ['#d2a64e', '#c47a3a', '#8aa4c8', '#b06a52', '#86a35c', '#b48ead'];
      land.forEach((pts, i) => {
        ctx.beginPath();
        pts.forEach((q, j) => (j ? ctx.lineTo(x + q[0], y + q[1]) : ctx.moveTo(x + q[0], y + q[1])));
        ctx.closePath();
        ctx.fillStyle = landC[i]; ctx.fill();
        ctx.strokeStyle = '#141c2c'; ctx.lineWidth = 1; ctx.stroke();
      });
      ctx.fillStyle = '#dfe6ec'; ctx.fillRect(x - 13, y - 10, 25, 2);
      // gwoździe w rogach ramy
      ctx.fillStyle = '#d9c9a8';
      ctx.fillRect(x - 16, y - 35, 2, 2); ctx.fillRect(x + 14, y - 35, 2, 2);
      if (t.nearT > 0) { t.nearT--; drawText(ctx, '↓ / S - MAPA ŚWIATA', x + 6, y - 52, 8, '#32c8d0', 'center'); }
    },
  },
  caketable: {
    box: t => ({ x: t.x - 4, y: t.y, w: 40, h: 32 }),
    init(game, t) { t.nextEntry = 0; },
    onTouch(game, p, t) {
      if (game.state !== 'play') return;
      t.nearT = 2;
      if (Engine.frame < t.nextEntry || !wantsIn(p, t)) return;
      t.seen = true; t.nextEntry = Engine.frame + 90;
      Audio_.play('spin');
      game.state = 'fractions';
      Fractions.start(game);
    },
    draw(ctx, t) {
      const x = Math.round(t.x - Camera.x), y = Math.round(t.y - Camera.y);
      // markiza w paski, lada i tort pocięty na kawałki
      ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x - 2, y + 4, 3, 28); ctx.fillRect(x + 31, y + 4, 3, 28);
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#fff4d6' : '#ff6ba8'; ctx.fillRect(x - 3 + i * 6, y, 6, 7); }
      drawText(ctx, 'TORTY', x + 16, y - 9, 8, '#ffd23f', 'center');
      ctx.fillStyle = '#251a39'; ctx.fillRect(x + 1, y + 7, 30, 15);
      ctx.fillStyle = '#8d5030'; ctx.fillRect(x - 3, y + 22, 38, 10); ctx.fillStyle = '#f2c078'; ctx.fillRect(x - 3, y + 22, 38, 2);
      const cx = x + 16, cy = y + 19;
      ctx.fillStyle = '#f9cfdc'; ctx.beginPath(); ctx.ellipse(cx, cy, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1c1030'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(cx, cy, 10, 5, 0, 0, Math.PI * 2);
      ctx.moveTo(cx - 10, cy); ctx.lineTo(cx + 10, cy); ctx.moveTo(cx, cy - 5); ctx.lineTo(cx, cy + 5); ctx.stroke();
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(cx + 5, cy - 2, 4, 2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d6402b'; ctx.fillRect(cx - 1, cy - 8, 2, 3);
      if (t.nearT > 0) { t.nearT--; drawText(ctx, '↓ / S - TORT NA UŁAMKI', x + 16, y - 21, 8, '#32c8d0', 'center'); }
    },
  },
};
