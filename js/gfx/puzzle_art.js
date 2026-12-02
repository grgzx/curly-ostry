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

  return { crate, plate, gate, banner, smoke, progress };
})();
