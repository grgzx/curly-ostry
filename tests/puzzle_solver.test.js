const test = require('node:test');
const assert = require('node:assert/strict');
const PuzzleSolver = require('../js/puzzle/solver.js');

// dwa puste rzędy u góry dają miejsce na głowę przy skoku; współrzędne w testach liczymy bez nich
function room(rows0, opts = {}) {
  const pad = opts.pad === false ? 0 : 2;
  const rows = [...Array(pad).fill('.'.repeat(rows0[0].length)), ...rows0];
  const grid = rows.map(r => r.split(''));
  const H = grid.length, W = Math.max(...grid.map(r => r.length));
  const at = (x, y) => (grid[y] && grid[y][x]) || (x >= 0 && x < W && y >= 0 && y < H ? '.' : '#');
  const crates = [], plates = [], gates = new Map();
  let player = null, g = null;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const ch = at(x, y);
      if (ch === 'B') crates.push([x, y]);
      else if (ch === '@') player = { x, y };
      else if (ch === 'P') plates.push({ x, y, color: 'a' });
      else if (ch === 'D') { if (!gates.has('a')) gates.set('a', []); gates.get('a').push([x, y]); }
      else if (ch === '>') g = g ? { x0: Math.min(g.x0, x), y0: Math.min(g.y0, y), x1: Math.max(g.x1, x), y1: Math.max(g.y1, y) } : { x0: x, y0: y, x1: x, y1: y };
    }
  }
  const model = {
    solid: (x, y) => at(x, y) === '#',
    hazard: (x, y) => at(x, y) === '^',
    bounds: { x0: 0, y0: 0, x1: W - 1, y1: H - 1 },
    goal: g,
    plates,
    gates: [...gates].map(([color, cells]) => ({ color, cells })),
  };
  const state = {
    crates: opts.crates ? opts.crates.map(([x, y]) => [x, y + pad]) : crates,
    player: opts.player ? { x: opts.player.x, y: opts.player.y + pad } : player,
  };
  return { model, state, W, H, key: (x, y) => x + ',' + (y + pad) };
}

const strip = (rows) => rows.map(r => r.replace(/B/g, '.'));
const run = (r, o) => PuzzleSolver.solve(r.model, r.state, o);

const SCHODEK = [
  '.......................',
  '............##.........',
  '............##.........',
  '.@....B.....##....>....',
  '#######################',
];

const ZRZUT = [
  '.......................',
  '.@.B........D..........',
  '######......D..........',
  '######P.....D...>......',
  '#######################',
];

test('Schodek: ze skrzynią rozwiązalne, bez skrzyni nie', () => {
  const r = run(room(SCHODEK));
  assert.equal(r.solvable, true);
  assert.ok(r.pushes >= 1);
  assert.equal(r.path.length, r.pushes);
  assert.deepEqual(r.path[0], { crate: 0, dir: 1 });
  assert.equal(run(room(strip(SCHODEK))).solvable, false);
});

test('Schodek: sama małpa nie przeskoczy muru 3 kafle, ale dojdzie do muru', () => {
  const r = room(strip(SCHODEK));
  const reach = PuzzleSolver.reachable(r.model, r.state);
  assert.ok(reach.has(r.key(1, 3)) && reach.has(r.key(11, 3)));
  assert.ok(!reach.has(r.key(14, 3)));
  assert.ok(!reach.has(r.key(12, 0)));
});

test('Zrzut na płytę: zepchnięta ze skrzynia spada na płytę i otwiera kratę', () => {
  const r = run(room(ZRZUT));
  assert.equal(r.solvable, true);
  assert.ok(r.pushes >= 1);
  const noCrate = run(room(strip(ZRZUT)));
  assert.equal(noCrate.solvable, false);
});

test('Zrzut na płytę: skrzynia, która sama stoi poza płytą, blokuje się w kącie', () => {
  const rows = ZRZUT.slice();
  rows[3] = '######P...B.D...>......';
  rows[3] = '######P....BD...>......'; 
  const r = room(rows.map(s => s.length < 23 ? s.padEnd(23, '.') : s));
  const reach = PuzzleSolver.reachable(r.model, r.state);
  assert.ok(reach.has(r.key(1, 1)));
});

test('ślepy zaułek: skrzynia w kącie lub za murem nie służy już za schodek', () => {
  const inCorner = room(SCHODEK, { crates: [[0, 3]], player: { x: 3, y: 3 } });
  assert.equal(PuzzleSolver.solve(inCorner.model, inCorner.state).solvable, false);
  const behind = room(SCHODEK, { crates: [[14, 3]], player: { x: 3, y: 3 } });
  assert.equal(PuzzleSolver.solve(behind.model, behind.state).solvable, false);
  const fine = room(SCHODEK, { crates: [[5, 3]], player: { x: 3, y: 3 } });
  assert.equal(PuzzleSolver.solve(fine.model, fine.state).solvable, true);
});

test('ślepy zaułek: skrzynia pchnięta w kąt nie wraca (nie da się ciągnąć)', () => {
  const rows = [
    '.......................',
    '............##.........',
    '............##.........',
    '.@B.........##....>....',
    '#######################',
  ];
  const r = room(rows, { crates: [[2, 3]], player: { x: 1, y: 3 } });
  assert.equal(PuzzleSolver.solve(r.model, r.state).solvable, true);
  const s = room(rows, { crates: [[0, 3]], player: { x: 1, y: 3 } });
  assert.equal(PuzzleSolver.solve(s.model, s.state).solvable, false);
});

test('hazard: skrzynia wypychana w kolce jest pomijana', () => {
  const withSpikes = [
    '.......................',
    '............##.........',
    '............##.........',
    '.@.B........##....>....',
    '#####^#################',
  ];
  const withGround = withSpikes.slice();
  withGround[4] = '#######################';
  assert.equal(run(room(withGround)).solvable, true);
  assert.equal(run(room(withSpikes)).solvable, false);
  const sp = room(withSpikes), r = sp;
  const reach = PuzzleSolver.reachable(sp.model, sp.state);
  assert.ok(reach.has(r.key(7, 3)), 'małpa przeskakuje kolce');
});

test('hazard: małpa nie wchodzi w kolce na poziomie stóp ani nie spada w nie', () => {
  const r = room([
    '.........',
    '.@..^....',
    '####.####',
    '####^####',
  ]);
  const reach = PuzzleSolver.reachable(r.model, r.state);
  assert.ok(reach.has(r.key(3, 1)));
  assert.ok(!reach.has(r.key(4, 1)) && !reach.has(r.key(4, 2)));
});

test('stos: skrzynia z drugą na wierzchu nie jest pchana', () => {
  const single = [
    '.......................',
    '............##.........',
    '............##.........',
    '.@..B.......##....>....',
    '#######################',
  ];
  assert.equal(run(room(single)).solvable, true);
  const stack = single.slice();
  stack[2] = '....B...' + stack[2].slice(8);
  const r = room(stack);
  assert.equal(r.state.crates.length, 2);
  const res = run(r);
  assert.equal(res.solvable, false);
  assert.equal(res.pushes, null);
});

test('stos: stos przy murze jest schodkiem bez pchania', () => {
  const rows = [
    '.......................',
    '.......##..............',
    '.......##..............',
    '.@....B##.....>........',
    '#######################',
  ];
  const high = rows.slice();
  high[2] = '......B##..............';
  const r = room(high);
  const res = run(r);
  assert.equal(res.solvable, true);
  assert.equal(res.pushes, 0);
});

test('skrzynia zrzucona z półki układa się na innej skrzyni (stos)', () => {
  // mur 4 kafle: potrzebne dwie skrzynie
  const rows = [
    '.......................',
    '.......................',
    '.......................',
    '............##.........',
    '............##.........',
    '............##.........',
    '.@..B.......##....>....',
    '#######################',
  ];
  assert.equal(run(room(rows)).solvable, false);
  const two = rows.slice();
  two[6] = '.@..B....B..##....>....';
  assert.equal(run(room(two), { lenient: true }).solvable, true);
});

test('limit stanów daje null', () => {
  const r = room(SCHODEK);
  const res = run(r, { maxStates: 1 });
  assert.equal(res.solvable, null);
  assert.equal(res.pushes, null);
});

test('strict solvable => lenient solvable', () => {
  const models = [SCHODEK, ZRZUT, strip(SCHODEK), strip(ZRZUT), [
    '.......................',
    '.......................',
    '..........##...........',
    '.@.B......##.....>.....',
    '#######################',
  ], [
    '.......................',
    '............##.........',
    '............##.........',
    '.@..B.B.....##....>....',
    '####^####^#############',
  ]];
  for (const rows of models) {
    const r = room(rows);
    const s = run(r), l = run(r, { lenient: true });
    if (s.solvable === true) assert.equal(l.solvable, true, rows.join('\n'));
    const rs = PuzzleSolver.reachable(r.model, r.state), rl = PuzzleSolver.reachable(r.model, r.state, { lenient: true });
    for (const k of rs) assert.ok(rl.has(k), k + ' osiągalne w strict, więc i w lenient');
  }
});

test('lenient nadszacowuje małpę: dalszy skok działa tylko w lenient', () => {
  const gap = room(['.@..>', '##..#', '##^^#']);
  assert.equal(run(gap).solvable, true, 'skok o 3 kafle w dal mieści się w strict');
  const wide = room(['.@...>', '##...#', '##^^^#']);
  assert.equal(run(wide).solvable, false);
  assert.equal(run(wide, { lenient: true }).solvable, true);
});

test('lenient: ślepy zaułek przy murze 4 kafle bez użytecznej skrzyni', () => {
  const rows = [
    '.......................',
    '............##.........',
    '............##.........',
    '............##.........',
    '.@....B.....##....>....',
    '#######################',
  ];
  assert.equal(run(room(rows), { lenient: true }).solvable, true);
  const dead = room(rows, { crates: [[0, 4]], player: { x: 2, y: 4 } });
  assert.equal(PuzzleSolver.solve(dead.model, dead.state, { lenient: true }).solvable, false);
});

test('płyta: małpa płyty nie naciska, tylko skrzynia', () => {
  const rows = [
    '..........D...........',
    '..........D...........',
    '..........D...........',
    '.@....P...D...>.......',
    '######################',
  ];
  const opts = { pad: false };
  assert.equal(run(room(rows, opts)).solvable, false);
  const withCrate = rows.slice();
  withCrate[3] = '.@B...P...D...>.......';
  const res = run(room(withCrate, opts));
  assert.equal(res.solvable, true);
  assert.equal(res.pushes, 4);
});

test('wydajność: pokój 24x14 z 3 skrzyniami poniżej ok. 200 ms', () => {
  const rows = [
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '...................##...',
    '...................##...',
    '.@.B..B..B.........##..>',
    '########################',
    '########################',
  ];
  const t = Date.now();
  const res = run(room(rows, { pad: false }));
  const ms = Date.now() - t;
  assert.equal(res.solvable, true);
  assert.ok(ms < 200, `trwało ${ms} ms`);
  const t2 = Date.now();
  const none = run(room(strip(rows), { pad: false }));
  assert.ok(Date.now() - t2 < 200, 'pełne przeszukanie bez rozwiązania też jest szybkie');
  assert.equal(none.solvable, false);
});

test('wydajność: pełne przeszukanie 3 skrzyń bez wyjścia mieści się w limicie stanów', () => {
  const rows = [
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '...................##...',
    '...................##...',
    '.@.B..B..B.........##..>',
    '########################',
    '########################',
  ];
  const t = Date.now();
  const res = run(room(rows, { pad: false }), { lenient: true });
  assert.equal(res.solvable, true);
  assert.ok(Date.now() - t < 200);
});

test('solver: teleport przenosi skrzynię (z poślizgiem o kafel) i małpę', () => {
  const model = {
    solid: (x, y) => y >= 14 || x === 16,
    bounds: { x0: 4, y0: 5, x1: 27, y1: 13 },
    goal: { x0: 25, y0: 10, x1: 27, y1: 13 },
    warps: [[[10, 13], [20, 13]]],
    plates: [{ x: 21, y: 13, color: 'a' }],
    gates: [{ color: 'a', cells: [[24, 10], [24, 11], [24, 12], [24, 13]] }],
  };
  const ok = PuzzleSolver.solve(model, { crates: [[7, 13]], player: { x: 4, y: 13 } });
  assert.equal(ok.solvable, true);
  assert.equal(ok.pushes, 3);
  const dead = PuzzleSolver.solve(model, { crates: [[23, 13]], player: { x: 12, y: 13 } });
  assert.equal(dead.solvable, false);
});

// Układy pokoi 5-7 (poziomy beach-2, city-2, city-1), litera po literze: D/E/F kraty a/b/c, P/Q/R płyty a/b/c.
function multi(rows0) {
  const rows = ['.'.repeat(rows0[0].length), ...rows0];
  const H = rows.length, W = rows[0].length;
  const at = (x, y) => (rows[y] && rows[y][x]) || '#';
  const crates = [], plates = [], gates = {};
  let player = null, g = null;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ch = at(x, y);
    if (ch === 'B') crates.push([x, y]);
    else if (ch === '@') player = { x, y };
    else if ('PQR'.includes(ch)) plates.push({ x, y, color: 'abc'['PQR'.indexOf(ch)] });
    else if ('DEF'.includes(ch)) (gates['abc'['DEF'.indexOf(ch)]] = gates['abc'['DEF'.indexOf(ch)]] || []).push([x, y]);
    else if (ch === '>') g = g ? { x0: Math.min(g.x0, x), y0: Math.min(g.y0, y), x1: Math.max(g.x1, x), y1: Math.max(g.y1, y) } : { x0: x, y0: y, x1: x, y1: y };
  }
  const model = {
    solid: (x, y) => at(x, y) === '#', hazard: () => false, bounds: { x0: 0, y0: 0, x1: W - 1, y1: H - 1 }, goal: g, plates,
    gates: Object.entries(gates).map(([color, cells]) => ({ color, cells })),
  };
  return { model, state: { crates, player } };
}
const moves = path => path.reduce((n, m, i) => n + (i === 0 || path[i - 1].crate !== m.crate || path[i - 1].dir !== m.dir ? 1 : 0), 0);
const PIETROWY = [
  '#####################',
  '...D..E..F..####.....',
  '...D..E..F...........',
  '...D..E..F...B...##..',
  '...D..E..F..####.##..',
  '...D..E..F.......##>>',
  '@BPDBQEBRF#.B....##>>',
  '#####################',
];
const MOST = [
  '#############',
  '........E.D..',
  '........E.D..',
  '........E.D..',
  '........E#D..',
  '........E#D>>',
  '@B.B..QPE#D>>',
  '#############',
];
const SCHODEK2 = [
  '#####################',
  '.....D..E..####......',
  '.....D..E............',
  '.....D..E...B...##...',
  '.....D..E..####.##...',
  '.....D..E.......##.>>',
  '@BP.QDB.E#...B..##.>>',
  '#####################',
];

test('Piętrowy mur: trzy kraty szeregowo, pięć skrzyń: min. 5 ruchów, każda skrzynia potrzebna, bez skrzyń nie', () => {
  const r = multi(PIETROWY);
  const s = run(r);
  assert.equal(s.solvable, true);
  assert.ok(moves(s.path) >= 5, 'ruchów ' + moves(s.path));
  for (let i = 0; i < r.state.crates.length; i++) assert.equal(PuzzleSolver.solve(r.model, { ...r.state, crates: r.state.crates.filter((_, j) => j !== i) }).solvable, false);
  assert.equal(PuzzleSolver.solve(r.model, { ...r.state, crates: [] }, { lenient: true }).solvable, false);
});

test('Most: część skrzyniowa za mostem: dwie skrzynie, dwie płyty, krata po obu stronach muru: min. 5 pchnięć', () => {
  const r = multi(MOST);
  const s = run(r);
  assert.equal(s.solvable, true);
  assert.ok(s.pushes >= 5, 'pchnięć ' + s.pushes);
  assert.ok(moves(s.path) >= 2);
  for (let i = 0; i < 2; i++) assert.equal(PuzzleSolver.solve(r.model, { ...r.state, crates: r.state.crates.filter((_, j) => j !== i) }).solvable, false);
});

test('Płyta pod schodkiem: dwie kraty szeregowo, mur 4 kafle: min. 5 pchnięć wg solvera, każda skrzynia potrzebna', () => {
  const r = multi(SCHODEK2);
  const s = run(r);
  assert.equal(s.solvable, true);
  assert.ok(s.pushes >= 5, 'pchnięć ' + s.pushes);
  for (let i = 0; i < r.state.crates.length; i++) assert.equal(PuzzleSolver.solve(r.model, { ...r.state, crates: r.state.crates.filter((_, j) => j !== i) }).solvable, false);
});
