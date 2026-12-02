// Grafika łamigłówek: skrzynie, płyty naciskowe, bramy-kraty, plansza komunikatu, dym i paski postępu.
// Rysuje wyłącznie na przekazanym kontekście (x, y w pikselach ekranu); sprite'y budowane leniwie i cache'owane.
const PuzzleArt = (() => {
  // kolory płyt i bram: jasny, zasadniczy, ciemny, poświata diody
  const COLS = {
    a: { l: '#fff3a0', m: '#ffd23f', d: '#b8860b' },
    b: { l: '#ff9a8c', m: '#e0392b', d: '#8f1c22' },
    c: { l: '#9fd0ff', m: '#3b8ae8', d: '#1f3f9c' },
  };
  const col = c => COLS[c] || COLS.a;
  const cache = {};

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    return [c, g, (color, x, y, rw = 1, rh = 1) => { g.fillStyle = color; g.fillRect(x, y, rw, rh); }];
  }

  function buildCrate(heavy) {
    const [c, , px] = canvas(16, 16);
    const body = heavy ? '#6b717d' : '#8b5a2b', light = heavy ? '#9aa1ad' : '#c9814f', dark = heavy ? '#3f4450' : '#5a3a1a';
    px('#1a0f1f', 0, 0, 16, 16);
    px(body, 1, 1, 14, 14);
    px(light, 1, 1, 14, 1);
    px(dark, 1, 14, 14, 1);
    if (heavy) {
      // żelazna skrzynia: poziome pasy i nity
      px(dark, 1, 5, 14, 1); px(dark, 1, 10, 14, 1);
      px(light, 1, 4, 14, 1); px(light, 1, 9, 14, 1);
      for (const x of [4, 7, 10]) { px('#d8dde6', x, 2, 1, 1); px('#d8dde6', x, 12, 1, 1); }
      px('#ffd23f', 6, 6, 4, 3); px('#b8860b', 6, 8, 4, 1); px('#1a0f1f', 7, 7, 2, 1);
    } else {
      // deski i krzyżowe usztywnienie
      px(dark, 1, 5, 14, 1); px(dark, 1, 10, 14, 1);
      px(light, 1, 6, 14, 1); px(light, 1, 11, 14, 1);
      for (let i = 3; i <= 12; i++) { px(dark, i, i, 1, 1); px(dark, 15 - i, i, 1, 1); }
      for (let i = 3; i <= 11; i++) { px(light, i + 1, i, 1, 1); px(light, 14 - i, i, 1, 1); }
    }
    // metalowe narożniki z nitem
    for (const [cx, cy] of [[1, 1], [11, 1], [1, 11], [11, 11]]) {
      px('#555a66', cx, cy, 4, 4);
      px('#a9afb9', cx, cy, 4, 1); px('#a9afb9', cx, cy, 1, 4);
      px('#2e323c', cx + 3, cy + 1, 1, 3); px('#2e323c', cx + 1, cy + 3, 3, 1);
      px('#fff', cx + 1, cy + 1, 1, 1);
    }
    return c;
  }

  function crate(ctx, x, y, opts) {
    const o = opts || {};
    const key = o.heavy ? 'crateH' : 'crate';
    const img = cache[key] || (cache[key] = buildCrate(!!o.heavy));
    x = Math.round(x); y = Math.round(y);
    if (o.sliding) { ctx.fillStyle = 'rgba(26,15,31,.3)'; ctx.fillRect(x + 1, y + 16, 15, 1); }
    ctx.drawImage(img, x, y);
    if (o.sliding) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x + 5, y + 2, 6, 1); }
  }

  function buildPlate(pressed, color) {
    const k = col(color), [c, , px] = canvas(16, 16);
    px('#555a66', 0, 15, 16, 1); // metalowy próg w podłodze
    if (!pressed) {
      px('#1a0f1f', 1, 12, 14, 4);
      px(k.m, 2, 13, 12, 2);
      px(k.l, 2, 13, 12, 1);
      px(k.d, 2, 14, 12, 1);
      px('#1a0f1f', 7, 13, 2, 1); px(k.d, 7, 13, 2, 1);
    } else {
      px('#1a0f1f', 1, 14, 14, 2);
      px(k.l, 2, 14, 12, 1);
      px('#fff', 7, 14, 2, 1);
      px('#555a66', 0, 15, 1, 1); px('#555a66', 15, 15, 1, 1);
      px('#1a0f1f', 2, 15, 12, 1);
    }
    return c;
  }

  function plate(ctx, x, y, pressed, color) {
    const key = 'plate' + (pressed ? 'P' : 'U') + (COLS[color] ? color : 'a');
    const img = cache[key] || (cache[key] = buildPlate(pressed, color));
    x = Math.round(x); y = Math.round(y);
    ctx.drawImage(img, x, y);
    if (pressed) { ctx.fillStyle = col(color).m; ctx.globalAlpha = .35; ctx.fillRect(x + 3, y + 12, 10, 2); ctx.globalAlpha = 1; }
  }

  function buildGate(h, open, color) {
    const k = col(color), H = h * 16, [c, , px] = canvas(16, H);
    if (!open) {
      px('rgba(26,15,31,.45)', 1, 0, 14, H);
      for (let b = 0; b < 4; b++) {
        const bx = 1 + b * 4;
        px('#1a0f1f', bx - 1 < 0 ? 0 : bx - 1, 0, 1, H);
        px(k.m, bx, 3, 2, H - 6);
        px(k.l, bx, 3, 1, H - 6);
        px(k.d, bx + 1, 3, 1, H - 6);
        px('#1a0f1f', bx + 2, 0, 1, H);
        px('#1a0f1f', bx, 3, 2, 1);
      }
      for (let r = 1; r < h; r++) { px('#1a0f1f', 0, r * 16 - 1, 16, 3); px('#555a66', 0, r * 16, 16, 1); }
      px('#1a0f1f', 0, 0, 16, 5); px('#555a66', 1, 1, 14, 3); px('#a9afb9', 1, 1, 14, 1); px('#2e323c', 1, 3, 14, 1);
      px('#1a0f1f', 0, H - 4, 16, 4); px('#555a66', 1, H - 3, 14, 2); px('#a9afb9', 1, H - 3, 14, 1);
    } else {
      // otwarta: krótki słupek u góry i płozka na dole
      px('#1a0f1f', 0, 0, 16, 5); px('#555a66', 1, 1, 14, 3); px('#a9afb9', 1, 1, 14, 1); px('#2e323c', 1, 3, 14, 1);
      px('#1a0f1f', 0, H - 3, 16, 3); px('#555a66', 1, H - 2, 14, 1); px(k.d, 2, H - 2, 12, 1);
    }
    return c;
  }

  function gate(ctx, x, y, hTiles, open, color, t) {
    const h = Math.max(1, hTiles | 0), cc = COLS[color] ? color : 'a', key = 'gate' + h + (open ? 'O' : 'C') + cc;
    const img = cache[key] || (cache[key] = buildGate(h, open, cc));
    x = Math.round(x); y = Math.round(y);
    ctx.drawImage(img, x, y);
    // dioda na nagłówku: zamknięta miga mocno, otwarta ledwo się tli
    const on = open ? false : (Math.floor((t || 0) / 20) % 2 === 0);
    ctx.fillStyle = on ? '#fff' : col(cc).m; ctx.fillRect(x + 7, y + 2, 2, 1);
    if (on) { ctx.fillStyle = col(cc).l; ctx.globalAlpha = .5; ctx.fillRect(x + 6, y + 2, 4, 1); ctx.globalAlpha = 1; }
  }

  function banner(ctx, lines, accent, progress) {
    const ls = (lines || []).slice(0, 2), ac = accent || '#ffd23f';
    ctx.save();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const fonts = ls.map((_, i) => (i === 0 ? 'bold 10px monospace' : 'bold 8px monospace'));
    const widths = ls.map((s, i) => { ctx.font = fonts[i]; return Math.ceil(ctx.measureText(s).width); });
    let w = Math.max(96, ...widths) + 20;
    w = Math.min(w, W - 12);
    const hasBar = progress !== undefined && progress !== null;
    const h = 8 + (ls.length > 0 ? 11 : 0) + (ls.length > 1 ? 11 : 0) + (hasBar ? 8 : 0);
    const x = Math.round((W - w) / 2), y = 30;
    ctx.fillStyle = '#000'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = ac; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = '#fffaf0'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = ac; ctx.fillRect(x, y, w, 2);
    let ty = y + 5;
    ls.forEach((s, i) => {
      let f = fonts[i];
      ctx.font = f;
      if (ctx.measureText(s).width > w - 8) { f = 'bold 8px monospace'; ctx.font = f; }
      while (s.length > 1 && ctx.measureText(s).width > w - 8) s = s.slice(0, -1);
      const tw = Math.ceil(ctx.measureText(s).width);
      ctx.fillStyle = '#241338'; ctx.fillText(s, x + Math.round((w - tw) / 2), ty);
      ty += i === 0 ? 11 : 10;
    });
    if (hasBar) {
      const bx = x + 6, bw = w - 12, by = y + h - 7, p = Math.max(0, Math.min(1, progress));
      ctx.fillStyle = '#241338'; ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
      ctx.fillStyle = '#e8dfc9'; ctx.fillRect(bx, by, bw, 3);
      ctx.fillStyle = ac; ctx.fillRect(bx, by, Math.round(bw * p), 3);
    }
    ctx.restore();
  }

  // obłoczek: 4 kępki odlatujące na boki i w górę, kanciaste (pikselowe), bledną z wiekiem
  const PUFFS = [[-1, -.2, 3], [1, -.5, 3], [-.4, -1, 2], [.5, -.9, 2]];
  function smoke(ctx, x, y, age) {
    const a = Math.max(0, Math.min(30, age)) / 30;
    ctx.save();
    ctx.globalAlpha = (1 - a) * .85;
    for (const [dx, dy, r] of PUFFS) {
      const s = Math.round(r + a * 3), px = Math.round(x + dx * (2 + a * 8)) - (s >> 1), py = Math.round(y + dy * (2 + a * 8) - a * 4) - (s >> 1);
      ctx.fillStyle = '#8a8f98'; ctx.fillRect(px, py + 1, s, s);
      ctx.fillStyle = '#e8e8ee'; ctx.fillRect(px, py, s, s);
      ctx.fillStyle = '#fff'; ctx.fillRect(px, py, Math.max(1, s - 1), 1);
    }
    ctx.restore();
  }

  function progress(ctx, x, y, w, frac, color) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w);
    const f = Math.max(0, Math.min(1, frac));
    ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y - 1, w + 2, 5);
    ctx.fillStyle = '#241338'; ctx.fillRect(x, y, w, 3);
    ctx.fillStyle = color || '#ffd23f'; ctx.fillRect(x, y, Math.round(w * f), 3);
    ctx.fillStyle = '#fff'; ctx.globalAlpha = .5; ctx.fillRect(x, y, Math.round(w * f), 1); ctx.globalAlpha = 1;
  }

  // --- boulder module: dirt tile and boulder ---
  function buildDirt(variant) {
    const [c, , px] = canvas(16, 16);
    px('#5a3a1a', 0, 0, 16, 16);
    px('#7a5230', 0, 0, 16, 16);
    const spots = [[2, 2], [9, 1], [5, 6], [12, 7], [1, 10], [8, 11], [13, 13], [4, 14]];
    spots.forEach(([x, y], i) => {
      const s = (i + variant) % 3;
      px('#5a3a1a', (x + variant * 3) % 14, y, 2 + (s === 0 ? 1 : 0), 2);
      px('#9a6b40', (x + 5 + variant * 2) % 14, (y + 3) % 15, 2, 1);
    });
    px('#3f2810', 0, 15, 16, 1); px('#3f2810', 15, 0, 1, 16);
    px('#a87a4c', 0, 0, 16, 1); px('#a87a4c', 0, 0, 1, 16);
    px('#c9a070', 3 + variant, 3, 1, 1); px('#c9a070', 10, 9 - variant, 1, 1);
    return c;
  }

  // dirt tile; the neighbours decide where the crumbly edge is outlined
  function dirt(ctx, x, y, variant, edges) {
    const key = 'dirt' + (variant & 3);
    const img = cache[key] || (cache[key] = buildDirt(variant & 3));
    x = Math.round(x); y = Math.round(y);
    ctx.drawImage(img, x, y);
    const e = edges || {};
    ctx.fillStyle = '#1a0f1f';
    if (e.top) ctx.fillRect(x, y, 16, 1);
    if (e.bottom) ctx.fillRect(x, y + 15, 16, 1);
    if (e.left) ctx.fillRect(x, y, 1, 16);
    if (e.right) ctx.fillRect(x + 15, y, 1, 16);
  }

  function buildBoulder() {
    const [c, , px] = canvas(16, 16);
    // octagon-ish rock with 1 px outline
    const rows = [[5, 11], [3, 13], [2, 14], [1, 15], [1, 15], [0, 16], [0, 16], [0, 16], [0, 16], [0, 16], [1, 15], [1, 15], [2, 14], [2, 14], [3, 13], [5, 11]];
    rows.forEach(([a, b], y) => px('#1a0f1f', a, y, b - a, 1));
    rows.forEach(([a, b], y) => { if (y > 0 && y < 15) px('#8a8f98', a + 1, y, b - a - 2, 1); });
    px('#8a8f98', 5, 1, 6, 1); px('#8a8f98', 3, 2, 10, 1); px('#8a8f98', 5, 14, 6, 1);
    px('#b9bec8', 3, 3, 6, 1); px('#b9bec8', 2, 4, 2, 3); px('#d8dde6', 4, 4, 3, 1); px('#fff', 4, 3, 1, 1);
    px('#5f646f', 4, 12, 9, 1); px('#5f646f', 12, 6, 2, 6); px('#4a4e58', 11, 11, 3, 2);
    px('#4a4e58', 7, 6, 1, 3); px('#4a4e58', 8, 8, 3, 1); px('#4a4e58', 10, 9, 1, 2);
    px('#6d727d', 3, 9, 2, 1); px('#6d727d', 6, 4, 1, 1);
    return c;
  }

  function boulder(ctx, x, y, falling) {
    const img = cache.boulder || (cache.boulder = buildBoulder());
    x = Math.round(x); y = Math.round(y);
    ctx.drawImage(img, x, y);
    if (falling) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x + 6, y - 3, 1, 2); ctx.fillRect(x + 10, y - 5, 1, 3); }
  }

  // --- blast module: powder barrel, crack block, explosion ---
  function buildBarrel() {
    const [c, , px] = canvas(16, 16);
    const rows = [[3, 13], [2, 14], [1, 15], [1, 15], [1, 15], [1, 15], [1, 15], [1, 15], [1, 15], [1, 15], [1, 15], [1, 15], [1, 15], [1, 15], [2, 14], [3, 13]];
    rows.forEach(([a, b], y) => px('#1a0f1f', a, y, b - a, 1));
    rows.forEach(([a, b], y) => { if (y > 0 && y < 15) px('#a8642a', a + 1, y, b - a - 2, 1); });
    px('#a8642a', 4, 1, 8, 1); px('#a8642a', 4, 14, 8, 1);
    for (const x of [4, 8, 11]) px('#7a4318', x, 1, 1, 14);
    px('#d9955a', 2, 3, 1, 10); px('#d9955a', 5, 2, 1, 2);
    for (const y of [3, 11]) { px('#3a3f4a', 1, y, 14, 2); px('#7d8492', 1, y, 14, 1); }
    px('#1a0f1f', 5, 6, 6, 4); px('#ff7a1a', 6, 7, 4, 2); px('#ffd23f', 7, 7, 2, 1);
    px('#1a0f1f', 7, 0, 2, 1);
    return c;
  }

  function barrel(ctx, x, y, lit, t) {
    const img = cache.barrel || (cache.barrel = buildBarrel());
    x = Math.round(x); y = Math.round(y);
    ctx.drawImage(img, x, y);
    if (lit) {
      ctx.fillStyle = (t >> 1) % 2 ? '#fff' : '#ffd23f';
      ctx.fillRect(x + 6, y - 2, 4, 3);
    }
  }

  function buildCrack(tough, variant) {
    const [c, , px] = canvas(16, 16);
    const body = tough ? '#7d6f86' : '#8f8696', light = tough ? '#a89bb2' : '#b8b0be', dark = tough ? '#4a3f55' : '#5f576a';
    px('#1a0f1f', 0, 0, 16, 16);
    px(body, 1, 1, 14, 14);
    px(light, 1, 1, 14, 1); px(light, 1, 1, 1, 14);
    px(dark, 1, 14, 14, 1); px(dark, 14, 1, 1, 14);
    // jagged crack line
    const zig = variant ? [[8, 2], [7, 4], [8, 6], [6, 8], [7, 10], [5, 12], [6, 13]] : [[5, 2], [6, 4], [5, 6], [7, 8], [8, 10], [10, 12], [9, 13]];
    for (const [x, y] of zig) px('#1a0f1f', x, y, 1, 2);
    px('#1a0f1f', variant ? 10 : 3, 7, 3, 1);
    if (tough) { px('#ffd23f', 12, 3, 2, 2); px('#b8860b', 12, 4, 2, 1); }
    return c;
  }

  function crack(ctx, x, y, tough, variant) {
    const key = 'crack' + (tough ? 'T' : 'N') + (variant & 1);
    const img = cache[key] || (cache[key] = buildCrack(!!tough, variant & 1));
    ctx.drawImage(img, Math.round(x), Math.round(y));
  }

  // age 0..1 of the blast; cx, cy = centre in screen px, r = radius in px
  function blast(ctx, cx, cy, r, age) {
    const a = Math.max(0, Math.min(1, age));
    const rr = Math.round(r * (0.45 + 0.55 * Math.min(1, a * 3)));
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - a);
    const rings = [['#ff7a1a', 1], ['#ffd23f', 0.72], ['#fff6c8', 0.42]];
    for (const [colr, k] of rings) {
      const q = Math.round(rr * k * (1 - a * 0.35));
      ctx.fillStyle = colr;
      ctx.fillRect(Math.round(cx - q), Math.round(cy - q * 0.8), q * 2, Math.round(q * 1.6));
      ctx.fillRect(Math.round(cx - q * 0.8), Math.round(cy - q), Math.round(q * 1.6), q * 2);
    }
    ctx.restore();
  }

  // lever on a post (on = handle thrown to the right, green knob)
  function buildLever(on) {
    const [c, , px] = canvas(16, 16);
    px('#1a0f1f', 4, 9, 8, 7); px('#555a66', 5, 10, 6, 6); px('#a9afb9', 5, 10, 6, 1); px('#2e323c', 5, 15, 6, 1);
    px('#1a0f1f', 6, 12, 4, 2); px(on ? '#3bd16f' : '#e0392b', 7, 12, 2, 1);
    const k = on ? ['#9fffbf', '#3bd16f', '#1d7a40'] : ['#ff9a8c', '#e0392b', '#8f1c22'];
    const sx = on ? 1 : -1;
    for (let i = 0; i < 6; i++) { px('#1a0f1f', 8 + sx * i - 1 + (i ? 0 : 0), 9 - i - 1, 3, 3); }
    for (let i = 0; i < 6; i++) px('#cfd3da', 8 + sx * i, 9 - i, 1, 1);
    px('#1a0f1f', 8 + sx * 6 - 2, 2, 5, 5);
    px(k[1], 8 + sx * 6 - 1, 3, 3, 3); px(k[0], 8 + sx * 6 - 1, 3, 2, 1); px(k[2], 8 + sx * 6 - 1, 5, 3, 1);
    return c;
  }

  function lever(ctx, x, y, on, t) {
    const key = 'lever' + (on ? 'On' : 'Off');
    const img = cache[key] || (cache[key] = buildLever(on));
    x = Math.round(x); y = Math.round(y);
    ctx.drawImage(img, x, y);
    if (!on && t !== undefined && Math.floor(t / 20) % 2 === 0) { ctx.fillStyle = '#fff'; ctx.fillRect(x + (on ? 12 : 3) + (on ? 0 : 0), y + 3, 1, 1); }
  }

  function buildBridge(kind) {
    const [c, , px] = canvas(16, 16);
    if (kind === 'stubL' || kind === 'stubR') {
      const x0 = kind === 'stubL' ? 0 : 11;
      px('#1a0f1f', x0, 0, 5, 7); px('#555a66', x0 + (kind === 'stubL' ? 0 : 1), 1, 4, 5); px('#a9afb9', x0 + (kind === 'stubL' ? 0 : 1), 1, 4, 1);
      px('#ffd23f', x0 + 2, 3, 1, 1);
      return c;
    }
    px('#1a0f1f', 0, 0, 16, 7); px('#8b5a2b', 0, 1, 16, 5); px('#c9814f', 0, 1, 16, 1); px('#5a3a1a', 0, 5, 16, 1);
    px('#5a3a1a', 7, 1, 1, 4); px('#5a3a1a', 15, 1, 1, 4);
    px('#d8dde6', 3, 3, 1, 1); px('#d8dde6', 11, 3, 1, 1);
    px('#1a0f1f', 0, 7, 16, 1);
    px('#3f4450', 0, 8, 16, 2); px('#9aa1ad', 0, 8, 16, 1);
    for (let i = 0; i < 4; i++) { px('#1a0f1f', 2 + i * 4, 10 + (i % 2), 1, 2); px('#555a66', 3 + i * 4, 10 + (i % 2), 1, 2); }
    return c;
  }

  // n of w tiles drawn (0 = retracted: only the two brackets show)
  function bridge(ctx, x, y, w, n) {
    const get = k => cache['bridge' + k] || (cache['bridge' + k] = buildBridge(k));
    x = Math.round(x); y = Math.round(y);
    const k = Math.max(0, Math.min(w, Math.floor(n)));
    if (k < w) { ctx.drawImage(get('stubL'), x, y); ctx.drawImage(get('stubR'), x + (w - 1) * 16, y); }
    for (let i = 0; i < k; i++) ctx.drawImage(get('Tile'), x + i * 16, y);
  }

  return { crate, plate, gate, banner, smoke, progress, lever, bridge, dirt, boulder, barrel, crack, blast };
})();

// Stage 3 helpers: warp, key, lock, cannon, cream ribbon, nut (drawn directly, no cache).
Object.assign(PuzzleArt, (() => {
  const PAL = { a: ['#fff3a0', '#ffd23f', '#b8860b'], b: ['#ff9a8c', '#e0392b', '#8f1c22'], c: ['#9fd0ff', '#3b8ae8', '#1f3f9c'] };
  const pal = c => PAL[c] || PAL.a;
  const px = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

  function warp(ctx, x, y, color, t) {
    const [l, m, d] = pal(color), f = Math.floor(t / 6) % 4;
    px(ctx, '#1a0f1f', x + 1, y + 2, 14, 14);
    px(ctx, d, x + 2, y + 3, 12, 12);
    px(ctx, m, x + 3, y + 4, 10, 10);
    px(ctx, '#1a0f1f', x + 5, y + 6, 6, 6);
    const sp = [[4, 5], [11, 5], [11, 12], [4, 12]];
    for (let i = 0; i < 4; i++) { const q = sp[(i + f) % 4]; px(ctx, i % 2 ? l : '#fff', x + q[0], y + q[1], 1, 1); }
    px(ctx, l, x + 7, y + 8 + (f % 2), 2, 2);
  }

  function key(ctx, x, y, color, t) {
    const [l, m, d] = pal(color);
    const b = Math.round(Math.sin(t / 12) * 1);
    y += b;
    px(ctx, '#1a0f1f', x + 2, y + 2, 6, 6); px(ctx, m, x + 3, y + 3, 4, 4); px(ctx, '#1a0f1f', x + 4, y + 4, 2, 2);
    px(ctx, '#1a0f1f', x + 7, y + 4, 7, 3); px(ctx, m, x + 7, y + 5, 6, 1);
    px(ctx, '#1a0f1f', x + 11, y + 6, 3, 4); px(ctx, d, x + 12, y + 6, 1, 3);
    px(ctx, l, x + 3, y + 3, 2, 1);
  }

  function lock(ctx, x, y, h, open, color, t) {
    const [l, m, d] = pal(color);
    if (open) { px(ctx, 'rgba(26,15,31,.35)', x + 6, y, 4, h * 16); return; }
    for (let i = 0; i < h; i++) {
      const yy = y + i * 16;
      px(ctx, '#1a0f1f', x, yy, 16, 16); px(ctx, '#555a66', x + 1, yy, 14, 16); px(ctx, '#a9afb9', x + 1, yy, 14, 1);
      px(ctx, '#2e323c', x + 13, yy, 2, 16);
    }
    const cy = y + Math.floor(h / 2) * 16 + (h % 2 ? 0 : -8);
    px(ctx, '#1a0f1f', x + 3, cy + 3, 10, 10); px(ctx, m, x + 4, cy + 4, 8, 8); px(ctx, l, x + 4, cy + 4, 8, 1); px(ctx, d, x + 4, cy + 11, 8, 1);
    px(ctx, '#1a0f1f', x + 7, cy + 6, 2, 3); px(ctx, '#1a0f1f', x + 7, cy + 9, 1, 2);
    px(ctx, '#1a0f1f', x + 5, cy, 6, 3); px(ctx, '#a9afb9', x + 6, cy + 1, 4, 2); px(ctx, '#1a0f1f', x + 7, cy + 2, 2, 1);
  }

  function cannon(ctx, x, y, dir, charge) {
    const f = dir > 0 ? 1 : -1, mx = f > 0 ? x : x + 16 - 1;
    const bx = f > 0 ? x : x + 1;
    px(ctx, '#1a0f1f', x, y + 3, 16, 13); px(ctx, '#f6c2d6', x + 1, y + 4, 14, 11); px(ctx, '#fff4f8', x + 1, y + 4, 14, 2); px(ctx, '#d98aac', x + 1, y + 13, 14, 2);
    px(ctx, '#1a0f1f', f > 0 ? x + 10 : x, y + 5, 6, 7); px(ctx, '#7a3a55', f > 0 ? x + 11 : x + 1, y + 6, 4, 5);
    px(ctx, '#e0392b', x + (f > 0 ? 4 : 9), y + 1, 3, 3); px(ctx, '#1a0f1f', x + (f > 0 ? 5 : 10), y, 1, 1);
    if (charge > 0) {
      const on = Math.floor(charge / 3) % 2;
      px(ctx, on ? '#fff' : '#ffd23f', f > 0 ? x + 12 : x + 1, y + 7, 3, 3);
    }
    return mx + bx;
  }

  function ribbon(ctx, x0, x1, y, t) {
    const a = Math.round(Math.min(x0, x1)), w = Math.round(Math.abs(x1 - x0));
    if (w <= 0) return;
    px(ctx, '#1a0f1f', a, y + 5, w, 6); px(ctx, '#fff4f8', a, y + 6, w, 4);
    px(ctx, '#f6a0c2', a, y + 8, w, 2);
    for (let i = 0; i < w; i += 6) px(ctx, '#fff', a + ((i + Math.floor(t / 2)) % w), y + 6, 2, 1);
  }

  function nut(ctx, x, y, t) {
    const b = Math.round(Math.sin(t / 10 + x) * 1);
    y += b;
    px(ctx, '#1a0f1f', x + 3, y + 3, 10, 11); px(ctx, '#a8672f', x + 4, y + 4, 8, 9); px(ctx, '#d9944f', x + 4, y + 4, 4, 3);
    px(ctx, '#6e3f1b', x + 4, y + 11, 8, 2); px(ctx, '#1a0f1f', x + 5, y + 1, 6, 3); px(ctx, '#5a3a1a', x + 6, y + 2, 4, 2);
    px(ctx, '#fff', x + 5, y + 5, 1, 1);
  }

  function nutgate(ctx, x, y, h, open, t) {
    if (open) { px(ctx, 'rgba(26,15,31,.35)', x + 6, y, 4, h * 16); return; }
    for (let i = 0; i < h; i++) {
      const yy = y + i * 16;
      px(ctx, '#1a0f1f', x, yy, 16, 16); px(ctx, '#7a4a26', x + 1, yy, 14, 16); px(ctx, '#c9814f', x + 1, yy, 14, 1);
      px(ctx, '#5a3a1a', x + 7, yy, 2, 16);
      px(ctx, '#d9944f', x + 3, yy + 6, 3, 3); px(ctx, '#d9944f', x + 10, yy + 6, 3, 3);
    }
  }

  return { warp, key, lock, cannon, ribbon, nut, nutgate };
})());

// Magnet helpers: iron crate (dark blue-grey, rivets), magnet (horseshoe, poles point along dir), pull beam.
Object.assign(PuzzleArt, (() => {
  const cache = {};
  const mk = () => { const c = document.createElement('canvas'); c.width = 16; c.height = 16; const g = c.getContext('2d'); return [c, g, (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); }]; };

  function buildIron() {
    const [c, , px] = mk();
    px('#1a0f1f', 0, 0, 16, 16); px('#4a5675', 1, 1, 14, 14);
    px('#7d8db0', 1, 1, 14, 1); px('#7d8db0', 1, 1, 1, 14);
    px('#2a3149', 1, 14, 14, 1); px('#2a3149', 14, 1, 1, 14);
    px('#2a3149', 2, 7, 12, 2); px('#6a7aa0', 2, 7, 12, 1);
    px('#34405e', 4, 3, 8, 3); px('#34405e', 4, 10, 8, 3);
    for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13], [7, 7], [8, 7]]) px('#d8e2f5', x, y, 1, 1);
    return c;
  }

  function buildMagnetRight(on) {
    const [c, , px] = mk();
    px('#1a0f1f', 0, 0, 16, 16); px('#2a3149', 1, 1, 14, 14);
    px('#555d73', 0, 2, 2, 12); px('#8a94ad', 0, 2, 1, 12);
    const red = on ? '#e0392b' : '#8f5a5a', hi = on ? '#ff9a8c' : '#b79090', lo = on ? '#8f1c22' : '#5e3a3a';
    px(red, 2, 2, 5, 12); px(red, 2, 2, 12, 5); px(red, 2, 9, 12, 5);
    px(hi, 2, 2, 12, 1); px(hi, 2, 2, 1, 12); px(lo, 2, 13, 12, 1); px(lo, 6, 4, 1, 8);
    px('#1a0f1f', 7, 7, 7, 2);
    px('#d8dde6', 11, 2, 3, 5); px('#d8dde6', 11, 9, 3, 5); px('#fff', 11, 2, 3, 1); px('#fff', 11, 9, 3, 1);
    px('#8a94ad', 13, 3, 1, 4); px('#8a94ad', 13, 10, 1, 4);
    return c;
  }

  function magnetImg(dir, on) {
    const key = 'mg' + dir + (on ? 1 : 0);
    if (cache[key]) return cache[key];
    const base = buildMagnetRight(on);
    if (dir === 'right') return (cache[key] = base);
    const [c, g] = mk();
    if (dir === 'left') { g.translate(16, 0); g.scale(-1, 1); } else { g.translate(16, 0); g.rotate(Math.PI / 2); }
    g.drawImage(base, 0, 0);
    return (cache[key] = c);
  }

  function ironCrate(ctx, x, y, pulled, t) {
    const img = cache.iron || (cache.iron = buildIron());
    x = Math.round(x); y = Math.round(y);
    ctx.drawImage(img, x, y);
    if (pulled) { ctx.fillStyle = (Math.floor(t / 3) % 2) ? '#9fd8ff' : '#fff'; ctx.fillRect(x + 3 + (Math.floor(t / 2) % 3) * 4, y + 2, 2, 1); ctx.fillRect(x + 3 + (Math.floor(t / 3) % 3) * 4, y + 13, 2, 1); }
  }

  function magnet(ctx, x, y, dir, on, t) {
    x = Math.round(x); y = Math.round(y);
    ctx.drawImage(magnetImg(dir, on), x, y);
    if (!on || Math.floor(t / 4) % 2) return;
    const v = dir === 'left' ? [-1, 0] : dir === 'right' ? [1, 0] : [0, 1];
    ctx.fillStyle = '#9fd8ff';
    ctx.fillRect(x + 7 + v[0] * 7, y + 7 + v[1] * 7, 2, 2);
  }

  // sparks drift toward the magnet along len tiles from its pole
  function magnetBeam(ctx, x, y, dir, len, t) {
    const v = dir === 'left' ? [-1, 0] : dir === 'right' ? [1, 0] : [0, 1], span = len * 16;
    if (span <= 0) return;
    ctx.save(); ctx.globalAlpha = 0.65; ctx.fillStyle = '#9fd8ff';
    for (let k = 0; k * 10 < span; k++) {
      const d = ((k * 10 - t * 1.2) % span + span) % span;
      const px = Math.round(x + 8 + v[0] * (8 + d)), py = Math.round(y + 8 + v[1] * (8 + d));
      ctx.fillRect(px - (v[0] ? 0 : 1), py - (v[1] ? 0 : 1), v[0] ? 2 : 1, v[1] ? 2 : 1);
    }
    ctx.restore();
  }

  return { ironCrate, magnet, magnetBeam };
})());

// Stage 3 ice helpers: pale glossy ice tile (cached per variant) and a water ripple under a floating crate.
Object.assign(PuzzleArt, (() => {
  const cache = {};

  function ice(ctx, x, y, variant, top) {
    const key = 'ice' + (variant & 3) + (top ? 'T' : 'B');
    if (!cache[key]) {
      const c = document.createElement('canvas');
      c.width = 16; c.height = 16;
      const g = c.getContext('2d');
      const p = (col, px, py, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(px, py, w, h); };
      p('#1a0f1f', 0, 0, 16, 16); p('#bfe8ff', 1, 1, 14, 14); p('#e6f7ff', 1, 1, 14, 2);
      p('#8fc9ee', 1, 12, 14, 3); p('#6fb0de', 1, 14, 14, 1);
      p('#ffffff', 2, 3, 5, 1); p('#ffffff', 3, 4, 2, 1);
      const v = variant & 3;
      p('#ffffff', 8 + v, 6, 1, 4); p('#ffffff', 9 + v, 8, 1, 3); p('#9fd4f4', 5 - (v >> 1), 8, 4, 1);
      if (!top) p('#8fc9ee', 1, 1, 14, 2);
      cache[key] = c;
    }
    ctx.drawImage(cache[key], Math.round(x), Math.round(y));
  }

  function ripple(ctx, x, y, t) {
    const o = Math.floor(t / 10) % 2;
    ctx.fillStyle = 'rgba(191,228,255,.7)';
    ctx.fillRect(Math.round(x) - 1 + o, Math.round(y) + 16, 5, 1);
    ctx.fillRect(Math.round(x) + 12 - o, Math.round(y) + 16, 5, 1);
  }

  return { ice, ripple };
})());
