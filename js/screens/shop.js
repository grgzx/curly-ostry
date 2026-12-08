// Outfit shop: balance, grid of 5 outfits, previews of Curly and Prosty. Opens after levels 1-10 and from the cake map (K).
// Shop.open(game, nextFn): nextFn runs on close (Esc, "Dalej").
const Shop = (() => {
  const KINDS = Wallet.KINDS;
  const NAMES = { curly: 'Curly', prosty: 'Prosty' };
  const CELL = { x: 66, y: 50, w: 50, h: 100 };
  const NEXT_BTN = { x: W - 76, y: 194, w: 70, h: 16 };
  const WHO_BTN = { x: 6, y: 194, w: 108, h: 16 };
  const MSG_FRAMES = 110;

  let game = null, next = null, active = false, cur = 0, who = 0, msg = '', msgT = 0, tap = null, t = 0;

  const inside = (b, p) => p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h;
  const kind = () => KINDS[who];
  const cellX = i => CELL.x + i * CELL.w;

  function open(g, nextFn) {
    game = g; next = nextFn || null; active = true; msg = ''; msgT = 0; tap = null; t = 0;
    who = 0;
    cur = Math.max(0, Wallet.SKINS.findIndex(s => s.id === Wallet.equipped(kind())));
    g.state = 'shop';
  }

  function close() {
    active = false;
    const cb = next; next = null;
    if (cb) cb();
  }

  function say(text) { msg = text; msgT = MSG_FRAMES; }

  function act(k) {
    const skin = Wallet.SKINS[cur];
    if (Wallet.has(skin.id)) {
      if (Wallet.equipped(k) === skin.id) return;
      Wallet.equip(k, skin.id); refreshSkins();
      Audio_.play('checkpoint'); say(NAMES[k] + ': ' + skin.name);
      return;
    }
    const missing = skin.price - Wallet.balance();
    if (missing > 0) { Audio_.play('hurt'); say('Brakuje ' + missing + ' ' + (missing === 1 ? 'monety' : 'monet')); return; }
    if (Wallet.buy(skin.id)) {
      Wallet.equip(k, skin.id); refreshSkins();
      Track.event('skin_buy', { skin: skin.id });
      Audio_.play('candle'); say('Kupione: ' + skin.name + '!');
    }
  }

  function move(d) {
    const n = Math.max(0, Math.min(Wallet.SKINS.length - 1, cur + d));
    if (n !== cur) { cur = n; Audio_.play('checkpoint'); }
  }

  function cellAt(p) {
    if (p.y < CELL.y || p.y >= CELL.y + CELL.h) return -1;
    const i = Math.floor((p.x - CELL.x) / CELL.w);
    return p.x >= CELL.x && i >= 0 && i < Wallet.SKINS.length ? i : -1;
  }

  function update() {
    if (!active) return;
    t++;
    const p = tap; tap = null;
    if (msgT > 0) msgT--;
    if (Engine.keyHit('KeyM')) Audio_.toggleMute();
    if (Engine.keyHit('Escape')) return close();
    if (Engine.keyHit('Tab')) who = 1 - who;
    if (Engine.keyHit('ArrowLeft') || Engine.keyHit('KeyA')) move(-1);
    if (Engine.keyHit('ArrowRight') || Engine.keyHit('KeyD')) move(1);
    if (Engine.keyHit('Space') || Engine.keyHit('Enter')) act(kind());
    if (game.twoPlayers && Engine.keyHit('Period')) { who = 1; act('prosty'); }
    if (!p) return;
    if (inside(NEXT_BTN, p)) return close();
    if (inside(WHO_BTN, p)) { who = 1 - who; return; }
    const i = cellAt(p);
    if (i >= 0) { if (i === cur) act(kind()); else { cur = i; Audio_.play('checkpoint'); } return; }
    if (p.y >= CELL.y && p.y < CELL.y + CELL.h) { if (p.x < CELL.x) who = 0; else who = 1; }
  }

  function coin(ctx, x, y) {
    ctx.fillStyle = '#9a6a10'; ctx.fillRect(x, y + 1, 8, 6); ctx.fillRect(x + 1, y, 6, 8);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 1, y + 1, 6, 6); ctx.fillRect(x + 2, y, 4, 8);
    ctx.fillStyle = '#fff3a0'; ctx.fillRect(x + 2, y + 2, 1, 3);
  }

  function button(ctx, b, label, col) {
    ctx.fillStyle = '#2a1a0a'; ctx.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2);
    ctx.fillStyle = col; ctx.fillRect(b.x, b.y, b.w, b.h);
    drawText(ctx, label, b.x + b.w / 2, b.y + 4, 8, '#fff', 'center');
  }

  // Wallet reads parse the save each call, so draw works from one snapshot per frame.
  let snap = null;
  function takeSnap() {
    snap = { bal: Wallet.balance(), has: {}, eq: {} };
    for (const sk of Wallet.SKINS) snap.has[sk.id] = Wallet.has(sk.id);
    for (const q of KINDS) snap.eq[q] = Wallet.equipped(q);
  }

  function drawCell(ctx, i, bob) {
    const skin = Wallet.SKINS[i], x = cellX(i), k = kind();
    const has = snap.has[skin.id], worn = snap.eq[k] === skin.id;
    const sel = i === cur;
    ctx.fillStyle = sel ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.25)';
    ctx.fillRect(x + 2, CELL.y, CELL.w - 4, CELL.h);
    ctx.strokeStyle = sel ? '#ffd23f' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
    ctx.strokeRect(x + 2.5, CELL.y + 0.5, CELL.w - 5, CELL.h - 1);
    const img = skinSet(skin.id, k).standR;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 8, CELL.y + 66, 34, 3);
    ctx.drawImage(img, x + 5, CELL.y + 16 - (sel ? bob : 0) + footPad(img) * 2, 40, 48);
    drawText(ctx, skin.name, x + CELL.w / 2, CELL.y + 4, 8, sel ? '#fff' : '#ddd', 'center');
    let label, col;
    if (worn) { label = 'Założony'; col = '#7fff9a'; }
    else if (has) { label = 'Kupione'; col = '#fff'; }
    else { label = skin.price + ' monet'; col = snap.bal >= skin.price ? '#ffd23f' : '#ff7fb0'; }
    drawText(ctx, label, x + CELL.w / 2, CELL.y + 74, 8, col, 'center');
    const wearers = KINDS.filter(q => snap.eq[q] === skin.id).map(q => NAMES[q][0]).join(' ');
    if (wearers) drawText(ctx, wearers, x + CELL.w / 2, CELL.y + 86, 8, '#9fe0ff', 'center');
  }

  function drawMonkey(ctx, q, x, bob) {
    const mine = kind() === q, set = skinSet(snap.eq[q], q);
    const img = q === 'curly' ? set.standR : set.standL;
    const pad = footPad(img) * 3;
    ctx.fillStyle = mine ? 'rgba(255,210,63,0.18)' : 'rgba(0,0,0,0.2)';
    ctx.fillRect(x - 2, CELL.y, 64, CELL.h);
    if (mine) { ctx.strokeStyle = '#ffd23f'; ctx.strokeRect(x - 1.5, CELL.y + 0.5, 63, CELL.h - 1); }
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 6, CELL.y + 84, 48, 3);
    ctx.drawImage(img, x, CELL.y + 12 + pad - (mine ? bob : 0), 60, 72);
    drawText(ctx, NAMES[q], x + 30, CELL.y + 90, 8, mine ? '#ffd23f' : '#ccc', 'center');
  }

  function draw(ctx) {
    takeSnap();
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2a1a5a'); g.addColorStop(1, '#5a2a7a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd23f';
    const now = Date.now();
    for (let i = 0; i < 12; i++) if ((i + Math.floor(now / 500)) % 5) ctx.fillRect(10 + i * 32, 6 + (i % 2) * 8, 2, 2);
    ctx.fillStyle = '#7a4a1a'; ctx.fillRect(0, 184, W, H - 184);
    ctx.fillStyle = '#9a6a2a'; ctx.fillRect(0, 184, W, 2);
    drawText(ctx, 'Sklep ze strojami', W / 2, 6, 16, '#ffd23f', 'center');
    const bal = String(snap.bal);
    const bw = bal.length * 5 + 52;
    coin(ctx, Math.round(W / 2 - bw / 2), 27);
    drawText(ctx, 'Monety: ' + bal, Math.round(W / 2 - bw / 2) + 12, 27, 8, '#fff');
    const bob = Math.floor(now / 300) % 2;
    drawMonkey(ctx, 'curly', 2, bob);
    drawMonkey(ctx, 'prosty', W - 62, bob);
    for (let i = 0; i < Wallet.SKINS.length; i++) drawCell(ctx, i, bob);
    drawText(ctx, 'A D / ← →  wybór      Spacja/Enter - kup lub załóż', W / 2, 156, 8, '#ffeaa8', 'center');
    drawText(ctx, 'Tab - zmiana małpy (teraz: ' + NAMES[kind()] + ')   Esc - dalej', W / 2, 167, 8, '#ffeaa8', 'center');
    if (game && game.twoPlayers) drawText(ctx, '2P: kropka zakłada strój Prostemu', W / 2, 177, 8, '#9fe0ff', 'center');
    if (Wallet.unlockAll) drawText(ctx, 'TRYB TESTOWY: wszystkie stroje odblokowane', W / 2, 187, 8, '#7fff9a', 'center');
    if (msgT > 0) drawText(ctx, msg, W / 2, 41, 8, msg.startsWith('Brakuje') ? '#ff7fb0' : '#7fff9a', 'center');
    button(ctx, WHO_BTN, 'Zakładasz: ' + NAMES[kind()], '#3a5a8a');
    button(ctx, NEXT_BTN, 'Dalej', '#7a3a5a');
    if (Audio_.isMuted()) drawText(ctx, 'MUTE', 4, 4, 8, '#ff7fb0');
  }

  Engine.canvas.addEventListener('pointerdown', e => {
    if (!active) return;
    const r = Engine.canvas.getBoundingClientRect();
    tap = { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  });
  window.addEventListener('keydown', e => { if (active && e.code === 'Tab') e.preventDefault(); });

  return {
    open, update, draw, close, act,
    NEXT_BTN, WHO_BTN, CELL, cellX,
    get active() { return active; },
    get cur() { return cur; }, set cur(v) { cur = v; },
    get who() { return who; }, set who(v) { who = v; },
    get msg() { return msgT > 0 ? msg : ''; },
  };
})();
