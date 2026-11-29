const PAL = {
  k: '#1a0f1f', w: '#ffffff', e: '#111111',
  r: '#e0392b', R: '#9c1f26', o: '#f2b27a', O: '#c9814f',
  g: '#3fa34d', G: '#1f6b3a', y: '#ffd23f', Y: '#c9951c',
  b: '#3b6fe0', B: '#1f3f9c', p: '#8d5bd1', P: '#5a3394',
  n: '#8b5a2b', N: '#5a3a1a', s: '#8a8f98', S: '#555a66',
  h: '#f6e9a8', c: '#7fd6ff', m: '#ff7fb0', t: '#d9c9a0',
};

function makeSprite(rows, w, h, pal) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const p = pal || PAL;
  for (let y = 0; y < h; y++) {
    const row = (rows[y] || '').padEnd(w, '.');
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch !== '.' && p[ch]) { g.fillStyle = p[ch]; g.fillRect(x, y, 1, 1); }
    }
  }
  return c;
}

const footCache = new WeakMap();
// Liczba całkiem przezroczystych wierszy u dołu sprite'a: o tyle trzeba go opuścić, żeby stał na podłodze.
function footPad(img) {
  if (footCache.has(img)) return footCache.get(img);
  let pad = 0;
  try {
    const w = img.width, h = img.height;
    const d = img.getContext('2d').getImageData(0, 0, w, h).data;
    for (let y = h - 1; y >= 0; y--) {
      let any = false;
      for (let x = 0; x < w && !any; x++) any = d[(y * w + x) * 4 + 3] > 0;
      if (any) break;
      pad++;
    }
  } catch (e) { pad = 0; }
  footCache.set(img, pad);
  return pad;
}

function flipSprite(src) {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const g = c.getContext('2d');
  g.translate(src.width, 0); g.scale(-1, 1);
  g.drawImage(src, 0, 0);
  return c;
}

function buildMonkey(frame, cols) {
  const c = document.createElement('canvas');
  c.width = 20; c.height = 24;
  const g = c.getContext('2d');
  const f = cols.r, d = cols.R, t = '#f2b27a', T = '#c9814f';
  const rect = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  g.translate(0, -1);
  const tw = { stand: 0, run1: -1, run2: 0, run3: 1, jump: -3 }[frame];
  rect(f, 4, 18, 3, 2);
  rect(f, 2, 17, 2, 2);
  rect(f, 1, 13 + tw, 2, 5 - tw);
  rect(f, 1, 11 + tw, 4, 2);
  rect(d, 4, 10 + tw, 2, 2);
  rect(d, 1, 16, 1, 2);
  const legs = {
    stand: [[7, 19, 3, 3, 6, 22], [11, 19, 3, 3, 11, 22]],
    run1:  [[6, 19, 3, 3, 5, 22], [12, 19, 3, 2, 12, 21]],
    run2:  [[8, 19, 4, 3, 7, 22]],
    run3:  [[7, 19, 3, 2, 6, 21], [11, 19, 3, 3, 11, 22]],
    jump:  [[6, 19, 3, 2, 5, 21], [11, 19, 3, 2, 12, 21]],
  }[frame];
  for (const [x, y, w, h, fx, fy] of legs) { rect(d, x, y, w, h); rect(t, fx, fy, 4, 2); }
  rect(f, 6, 12, 8, 8);
  rect(d, 12, 13, 2, 7);
  rect(t, 8, 13, 4, 6);
  const up = frame === 'jump';
  const sw = { stand: 0, run1: 1, run2: 0, run3: -1, jump: 0 }[frame];
  if (up) {
    rect(f, 3, 9, 2, 5); rect(t, 3, 8, 2, 2);
    rect(f, 15, 9, 2, 5); rect(t, 15, 8, 2, 2);
  } else {
    rect(f, 4 + sw, 13, 2, 6); rect(t, 4 + sw, 18, 2, 2);
    rect(f, 14 - sw, 13, 2, 6); rect(t, 14 - sw, 18, 2, 2);
  }
  rect(f, 5, 2, 10, 10);
  rect(d, 13, 3, 2, 8);
  rect(f, 2, 5, 3, 4); rect(f, 15, 5, 3, 4);
  rect(t, 3, 6, 1, 2); rect(t, 16, 6, 1, 2);
  rect(t, 6, 5, 8, 5);
  rect(f, 9, 5, 2, 1);
  rect(t, 8, 8, 7, 4);
  rect('#fff', 7, 6, 2, 3); rect('#fff', 11, 6, 2, 3);
  rect('#111', 8, 7, 1, 2); rect('#111', 12, 7, 1, 2);
  rect(T, 12, 9, 1, 1); rect(T, 14, 9, 1, 1);
  rect('#7a2a1a', 10, 11, 4, 1);
  if (cols.hair === 'wave') {
    rect(cols.hc, 5, 2, 10, 2);
    rect(cols.hc, 4, 3, 12, 2);
    rect(cols.hc, 5, 5, 3, 1); rect(cols.hc, 9, 5, 2, 1); rect(cols.hc, 12, 5, 3, 1);
    rect(cols.hc, 4, 5, 1, 2); rect(cols.hc, 15, 5, 1, 2);
    rect(cols.hh, 6, 2, 3, 1); rect(cols.hh, 10, 3, 2, 1);
    rect(cols.hc, 8, 4, 1, 1);
    rect(t, 11, 4, 1, 1);
  } else if (cols.hair === 'crew') {
    rect(cols.hc, 5, 2, 10, 3);
    rect(cols.hc, 5, 5, 1, 2); rect(cols.hc, 14, 5, 1, 2);
    rect(cols.hh, 7, 2, 1, 1); rect(cols.hh, 10, 3, 1, 1); rect(cols.hh, 12, 2, 1, 1);
    rect(cols.hd, 6, 4, 1, 1); rect(cols.hd, 9, 4, 1, 1); rect(cols.hd, 13, 3, 1, 1);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  const img = g.getImageData(0, 0, 20, 24);
  const px = img.data, out = new Uint8ClampedArray(px);
  const solid = (x, y) => x >= 0 && y >= 0 && x < 20 && y < 24 && px[(y * 20 + x) * 4 + 3] > 0;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 20; x++) {
    if (solid(x, y)) continue;
    if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
      const i = (y * 20 + x) * 4;
      out[i] = 26; out[i + 1] = 15; out[i + 2] = 31; out[i + 3] = 255;
    }
  }
  g.putImageData(new ImageData(out, 20, 24), 0, 0);
  return c;
}

const Sprites = {};

function buildSprites() {
  const curlyCols = { r: '#d6402b', R: '#8f2a22', hair: 'wave', hc: '#3a1a1a', hh: '#7a3a34', hd: '#2a1010' };
  const simpleCols = { r: '#e8993a', R: '#a85a1e', hair: 'crew', hc: '#4a3a22', hh: '#7a6238', hd: '#2a2010' };
  const frames = ['stand', 'run1', 'run2', 'run3', 'jump'];
  Sprites.curly = {};
  Sprites.prosty = {};
  for (const f of frames) {
    Sprites.curly[f + 'R'] = buildMonkey(f, curlyCols);
    Sprites.curly[f + 'L'] = flipSprite(Sprites.curly[f + 'R']);
    Sprites.prosty[f + 'R'] = buildMonkey(f, simpleCols);
    Sprites.prosty[f + 'L'] = flipSprite(Sprites.prosty[f + 'R']);
  }

  Sprites.dachshund = makeSprite([
    '.k..............................',
    'knk...................kkkkkk....',
    '.knk................kknnnnnnk...',
    '.knkkkkkkkkkkkkkkkkknnnNNNnnkk..',
    '..knnnnnnnnnnnnnnnnnnnnNNNwennkk',
    '...knnnnnnnnnnnnnnnnnnnNNNnnnnkk',
    '...knnnnnnnnnnnnnnnnnnnNNNnOOOk.',
    '...kNNNNNNNNNNNNNNNNNNNNNkkkkk..',
    '..kNNkkkNNkkkkkkkNNkkkNNNk......',
    '..kNNk..kkk......kkk.kNNk.......',
    '...kkk................kkk.......',
  ], 32, 16);

  Sprites.dachshund2 = makeSprite([
    '................................',
    '.k....................kkkkkk....',
    'knk.................kknnnnnnk...',
    'knkkkkkkkkkkkkkkkkkknnnNNNnnkk..',
    '.knnnnnnnnnnnnnnnnnnnnnNNNwennkk',
    '..kknnnnnnnnnnnnnnnnnnnNNNnnnnkk',
    '...knnnnnnnnnnnnnnnnnnnNNNnOOOk.',
    '...kNNNNNNNNNNNNNNNNNNNNNkkkkk..',
    '....kkNNkkkNNkNNkkkNNkkNNk......',
    '......kkk.kNNkNNk..kkk.kk.......',
    '...........kkkkkk...............',
  ], 32, 16);

  Sprites.frog = makeSprite([
    '................',
    '................',
    '................',
    '....kkk..kkk....',
    '...kwekkkkwek...',
    '..kgggggggggggk.',
    '.kgggggggggggggk',
    '.kgGgggggggggGgk',
    '.kgGGgggggggGGgk',
    '..kgGGGGGGGGGgk.',
    '..kkgggkkgggkk..',
    '.kggk.kkkk.kggk.',
    '.kkkk......kkkk.',
  ], 16, 16);

  Sprites.hedgehog = makeSprite([
    '................',
    '....k.k.k.k.....',
    '...kNkNkNkNk....',
    '..kNNNNNNNNNk...',
    '.kNNnNNnNNnNNk..',
    '.kNNNNNNNNNNNkk.',
    'kNnNNnNNNnNNNkoo',
    'kNNNNNNNNNNNkooe',
    '.kNNNNNNNNNkkook',
    '..kkoookkoookk..',
    '...kkkk..kkkk...',
  ], 16, 16);

  Sprites.parrot = makeSprite([
    '................',
    '......kkkk......',
    '.....kbbbbk.....',
    '....kbbwebbk....',
    '....kbbbbyyyk...',
    '...kbbbbbbyk....',
    '..kBBbbbbbk.....',
    '.kBBBbbbbbk.....',
    '..kkBBbbbk......',
    '....kkyykk......',
    '.....k..k.......',
  ], 16, 16);

  Sprites.jrt = makeSprite([
    '....................',
    '.kk.........kkk.....',
    '.kbk.......kBBBkk...',
    '..kbk......kBBBBbk..',
    '..kbkkkkkkkkkBBbbbkk',
    '..kbbbbbbbbbbbbbebwk',
    '.kbbbbbbbbbbbbbbwwwk',
    '.kBbbbbbbbbbbbbbwwwk',
    '..kBbbbbbbbbbbbwwk..',
    '..kbbbbbbbbbbbwwwwk.',
    '..kbk.kBk...kwwwk...',
    '..kwk.kwk...kwwwk...',
    '..kwk.kwk...kwwwk...',
    '..kkk.kkk...kkkkk...',
  ], 20, 14);

  Sprites.boomerang = [
    makeSprite(['..yy....', '.yYy....', 'yYy.....', 'yYyyyy..', '.yYYYYy.', '..yyyyy.'], 8, 8),
    makeSprite(['...yy...', '..yYYy..', '.yY..Yy.', '.y....y.', '........', '........'], 8, 8),
    makeSprite(['....yy..', '....yYy.', '.....yYy', '..yyyyYy', '.yYYYYy.', '.yyyyy..'], 8, 8),
  ];

  Sprites.heart = makeSprite([
    '.kk..kk.',
    'krrkkrrk',
    'krwrrrrk',
    'krrrrrrk',
    '.krrrrk.',
    '..krrk..',
    '...kk...',
  ], 8, 7);

  Sprites.cake = makeSprite([
    '...yy...',
    '..kyyk..',
    '.kyyyyk.',
    'kyyywyyk',
    'kmmmmmmk',
    'kmwmmmmk',
    'kYYYYYYk',
    '.kkkkkk.',
  ], 8, 8);

  Sprites.slice = makeSprite([
    '...kkk..',
    '..kwmmk.',
    '.kmmmmmk',
    'kmmmmmkk',
    'kppppkRk',
    'kmmmmkk.',
    'kkkkkk..',
  ], 8, 7, Object.assign({}, PAL, { p: '#f6c9d9' }));

  Sprites.heart = Sprites.slice;

  Sprites.banana = makeSprite([
    '.....yk.',
    '....yyk.',
    '...yyYk.',
    '..yyYk..',
    '.yyYk...',
    '.yYkk...',
    '..kk....',
  ], 8, 7);

  Sprites.candle = makeSprite([
    '...yy...',
    '...yy...',
    '...kk...',
    '..mmmm..',
    '..mwmm..',
    '..mmmm..',
    '..mmmm..',
    '..mmmm..',
  ], 8, 8);

  Sprites.gift = makeSprite([
    '..m..m..',
    '...mm...',
    'bbbmmbbb',
    'bbbmmbbb',
    'mmmmmmmm',
    'bbbmmbbb',
    'bbbmmbbb',
    'BBBmmBBB',
  ], 8, 8);

  Sprites.hook = makeSprite([
    '..nnnn..',
    '..nNNn..',
    '...nn...',
    '..yyyy..',
    '..y..y..',
    '..y..y..',
    '..yyyy..',
  ], 8, 7);

  Sprites.balloon = makeSprite([
    '..mmmm..',
    '.mmwmmm.',
    '.mwmmmm.',
    '.mmmmmm.',
    '.mmmmmm.',
    '..mmmm..',
    '...mm...',
    '....k...',
  ], 8, 8);

  Sprites.spike = makeSprite([
    '...oo......oo...',
    '..owso....owso..',
    '..owso....owso..',
    '.owwsso..owwsso.',
    '.owwsso..owwsso.',
    'owwwsssoowwwssso',
    'owwwsssoowwwssso',
    'owwwsssoowwwssso',
    'orrrrrroorrrrrro',
  ], 16, 9, { o: '#14141e', w: '#f4f6fa', s: '#aab2c0', r: '#d83a3a' });

  Sprites.tiles = buildTiles('jungle');
}

const TILESETS = {
  jungle: { kind: 'jungle', scaleA: '#c8a96a', scaleB: '#9a7a3c', outline: '#3a2810', grass: '#4cd23c', grassDark: '#1f7a2a', sky: '#1f3fe0', theme: { vine: 'jungle', log: 'jungle', plat: 'jungle', mplat: 'jungle', fall: 'jungle' } },
  beach:  { kind: 'sky', scaleA: '#e8d5a0', scaleB: '#c9ae72', outline: '#8a7448', grass: '#e8e0b0', grassDark: '#b0a470', sky: '#6fb8ff' , water: { base: '#2a7fd0', a: '#7fc4ff', b: '#bfe4ff', c: '#1f5fa8' }, theme: { vine: 'rope', log: 'driftwood', plat: 'boardwalk', mplat: 'raft', fall: 'jungle' } },
  city:   { kind: 'purple', scaleA: '#4a5a82', scaleB: '#333f5e', outline: '#161a2c', grass: '#c4b070', grassDark: '#7a6a38', sky: '#0d0b2a', theme: { vine: 'cable', log: 'girder', plat: 'grate', mplat: 'lift', fall: 'neon', spike: 'stars' } },
  cave:   { kind: 'dark', scaleA: '#6a5a8a', scaleB: '#4a3a66', outline: '#1a1030', grass: '#8d5bd1', grassDark: '#5a3394', sky: '#150c24', water: { base: '#16264a', a: '#2c4f8a', b: '#5f8fc8', c: '#0d1830' }, theme: { vine: 'root', log: 'timber', plat: 'shelf', mplat: 'slab', fall: 'cave' } },
  tower:  { kind: 'dark', scaleA: '#f6c9d9', scaleB: '#d9a0b8', outline: '#7a3a5a', grass: '#ffc8de', grassDark: '#e888b0', sky: '#2a1a5a', theme: { vine: 'ribbon', log: 'roll', plat: 'wafer', mplat: 'saucer', fall: 'cream' } },
};

function buildTiles(name) {
  const t = TILESETS[name];
  const mk = draw => {
    const c = document.createElement('canvas');
    c.width = TS; c.height = TS;
    const g = c.getContext('2d');
    draw(g);
    return c;
  };
  const scales = g => {
    g.fillStyle = t.outline; g.fillRect(0, 0, TS, TS);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        const x = col * 8 + (row ? 4 : 0) - (row ? 8 : 0) * 0, y = row * 8;
        for (const ox of [x, x + 16, x - 16]) {
          g.fillStyle = t.scaleB; g.fillRect(ox + 1, y + 1, 6, 6);
          g.fillStyle = t.scaleA; g.fillRect(ox + 1, y + 1, 5, 4);
          g.fillStyle = t.outline; g.fillRect(ox + 1, y + 1, 1, 1); g.fillRect(ox + 6, y + 6, 1, 1);
        }
      }
    }
  };
  const blades = (g, y0) => {
    g.fillStyle = t.grass; g.fillRect(0, y0 + 2, TS, 3);
    g.fillStyle = t.grassDark; g.fillRect(0, y0 + 4, TS, 2);
    g.fillStyle = t.grass;
    for (let x = 0; x < TS; x += 2) g.fillRect(x, y0 + (x % 4 ? 0 : 1), 1, 3);
    g.fillStyle = t.outline; g.fillRect(0, y0 + 6, TS, 1);
  };
  const spike = t.theme.spike && Themes.spike[t.theme.spike];
  return {
    rock: mk(scales),
    grass: mk(g => { scales(g); blades(g, 0); }),
    plat: mk(g => Themes.plat[t.theme.plat](g, t)),
    block: mk(g => {
      g.fillStyle = '#3a2810'; g.fillRect(0, 0, TS, TS);
      g.fillStyle = '#ffd23f'; g.fillRect(1, 1, TS - 2, TS - 2);
      g.fillStyle = '#c9951c'; g.fillRect(1, TS - 3, TS - 2, 2); g.fillRect(TS - 3, 1, 2, TS - 2);
      g.fillStyle = '#fff3b0'; g.fillRect(3, 3, 3, 3);
    }),
    water: mk(g => {
      const w = t.water || { base: '#1f3fe0', a: '#3fe05a', b: '#7fb6ff', c: '#7a1a8a' };
      g.fillStyle = w.base; g.fillRect(0, 0, TS, TS);
      for (let y = 0; y < TS; y += 4) {
        for (let x = 0; x < TS; x += 4) {
          g.fillStyle = (x / 4 + y / 4) % 2 ? w.a : w.b;
          g.fillRect(x, y + ((x / 4) % 2 ? 1 : 0), 4, 1);
          g.fillStyle = w.c;
          g.fillRect(x, y + 2 + ((x / 4) % 2 ? 1 : 0), 2, 1);
        }
      }
    }),
    ...(spike ? { spike: spike() } : {}),
  };
}
