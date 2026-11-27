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

function flipSprite(src) {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const g = c.getContext('2d');
  g.translate(src.width, 0); g.scale(-1, 1);
  g.drawImage(src, 0, 0);
  return c;
}

const MONKEY_UPPER = [
  '.....kk.kk......',
  '...kkrrkrrkk....',
  '..krrrrrrrrrk...',
  '..krkkkkkkkrrk..',
  '..krkwwkkwwkrk..',
  '..krkwekkwekrk..',
  '..krrkkkkkkrokk.',
  '...krrrooooook..',
  '...krrrkkkkk....',
  '..kkrrrrrrrk....',
  '.kkrrrrrrrrkk...',
  '.kroorrrrroork..',
  '.kooorrrrrooork.',
  '..kkorrrrrookk..',
  '...krrrrrrrk....',
  '...krrrrrrrk....',
];

const MONKEY_LEGS = {
  stand: ['...krrkkrrk.....', '...krrk.krrk....', '...kkkk.kkkk....'],
  run1:  ['..krrk..krrk....', '.krrk....krrk...', '.kkk......kkk...'],
  run2:  ['...krrkkrrk.....', '....krrrrk......', '....kkkkkk......'],
  run3:  ['..krrk..krrk....', '..krrk...krrk...', '..kkkk...kkkk...'],
  jump:  ['..krrk..krrk....', '.krrk....krrk...', '.kkkk.....kkk...'],
  duck:  [],
};

function buildMonkey(legs, bodyColors) {
  const rows = MONKEY_UPPER.concat(MONKEY_LEGS[legs]);
  const pal = Object.assign({}, PAL, bodyColors || {});
  return makeSprite(rows, 16, 24, pal);
}

const Sprites = {};

function buildSprites() {
  const curlyCols = {};
  const simpleCols = { r: '#e8863a', R: '#a85a1e' };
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
    '................................',
    '................................',
    '..........................kkkk..',
    '.......................kkknnnnk.',
    '.kk...................knnnnnonnk',
    'knnkkkkkkkkkkkkkkkkkkknnnnnnnekk',
    'knnnnnnnnnnnnnnnnnnnnnnnnnnnnookk',
    '.knnnnnnnnnnnnnnnnnnnnnnnnnnnnok.',
    '..kkNNNNNNNNNNNNNNNNNNNNNNNNkk..',
    '....kNNk..kNNk....kNNk..kNNk....',
    '....kkkk..kkkk....kkkk..kkkk....',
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
    '................',
    '..........kk....',
    '.........kwwk...',
    '..kkkkkkkkwwek..',
    '.kbbbbbbbbbwwok.',
    'kbbbbbbbbbbbbkk.',
    'kbBbbbbbbbbbbk..',
    '.kBBbbbbbbBbk...',
    '..kBkkkkkkBk....',
    '..kBk.kk.kBk....',
    '..kkk.kk.kkk....',
  ], 16, 16);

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
    '..s..s..',
    '.sSs.sSs',
    'sSSSsSSS',
    'SSSSSSSS',
  ].map(r => r.slice(0, 8)), 8, 4);

  Sprites.tiles = buildTiles('jungle');
}

const TILESETS = {
  jungle: { kind: 'jungle', scaleA: '#c8a96a', scaleB: '#9a7a3c', outline: '#3a2810', grass: '#4cd23c', grassDark: '#1f7a2a', sky: '#1f3fe0' },
  beach:  { kind: 'sky', scaleA: '#b9a5d6', scaleB: '#8a74b0', outline: '#3a2a55', grass: '#4cd23c', grassDark: '#1f7a2a', sky: '#6fb8ff' },
  city:   { kind: 'purple', scaleA: '#e8a850', scaleB: '#c07a2a', outline: '#5a3410', grass: '#3fa34d', grassDark: '#1f6b3a', sky: '#a58cf0' },
  cave:   { kind: 'dark', scaleA: '#6a5a8a', scaleB: '#4a3a66', outline: '#1a1030', grass: '#8d5bd1', grassDark: '#5a3394', sky: '#150c24' },
  tower:  { kind: 'dark', scaleA: '#f6c9d9', scaleB: '#d9a0b8', outline: '#7a3a5a', grass: '#ff9fc4', grassDark: '#d9648f', sky: '#2a1a5a' },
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
  return {
    rock: mk(scales),
    grass: mk(g => { scales(g); blades(g, 0); }),
    plat: mk(g => {
      g.fillStyle = '#7a4a1a'; g.fillRect(0, 4, TS, 6);
      g.fillStyle = '#a8742f';
      for (let x = 0; x < TS; x += 4) g.fillRect(x, 5 + (x % 8 ? 1 : 0), 2, 2);
      g.fillStyle = '#5a3410';
      for (let x = 0; x < TS; x += 4) { g.fillRect(x, 10, 2, 1); g.fillRect(x + 2, 11, 2, 1); }
      g.fillStyle = '#4cd23c'; g.fillRect(0, 0, TS, 5);
      g.fillStyle = '#9af08a';
      for (let x = 0; x < TS; x += 4) g.fillRect(x, 0, 2, 5);
      g.fillStyle = '#1f7a2a'; g.fillRect(0, 4, TS, 1);
      g.fillStyle = '#145018'; g.fillRect(0, 5, TS, 1);
    }),
    block: mk(g => {
      g.fillStyle = '#3a2810'; g.fillRect(0, 0, TS, TS);
      g.fillStyle = '#ffd23f'; g.fillRect(1, 1, TS - 2, TS - 2);
      g.fillStyle = '#c9951c'; g.fillRect(1, TS - 3, TS - 2, 2); g.fillRect(TS - 3, 1, 2, TS - 2);
      g.fillStyle = '#fff3b0'; g.fillRect(3, 3, 3, 3);
    }),
    water: mk(g => {
      g.fillStyle = '#1f3fe0'; g.fillRect(0, 0, TS, TS);
      for (let y = 0; y < TS; y += 4) {
        for (let x = 0; x < TS; x += 4) {
          g.fillStyle = (x / 4 + y / 4) % 2 ? '#3fe05a' : '#7fb6ff';
          g.fillRect(x, y + ((x / 4) % 2 ? 1 : 0), 4, 1);
          g.fillStyle = '#7a1a8a';
          g.fillRect(x, y + 2 + ((x / 4) % 2 ? 1 : 0), 2, 1);
        }
      }
    }),
  };
}
