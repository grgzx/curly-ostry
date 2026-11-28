// Podgra „Angielskie słówka” (poziom 7, miasto nocą): neonowe szyldy na dachach
// i litery zbierane w kolejności angielskiego słowa. Element poziomu bez zmiany
// widoku: 5 szyldów, po złożeniu słowa serce, wygrana (4 z 5) daje 3 prezenty.
const Neon = (() => {
  const ROUNDS = 5, WIN = 4, HINT = 2, BURN = 4;
  const COLORS = ['#ff6ba8', '#32c8d0', '#ffd23f', '#7fff9a', '#b98cff'];
  const used = new Set();

  // ikony szyldów: pixel-mapy 12×12 w palecie ze sprites.js
  const drop = x => [
    '............', '.....' + x + '......', '.....' + x + x + '.....', '....' + x + x + x + x + '....',
    '...' + x + x + x + x + x + x + '...', '..' + x + x + x + x + x + x + x + x + '..', '..' + x + x + x + x + x + x + x + x + '..',
    '..' + x + x + 'w' + x + x + x + x + x + '..', '...' + x + x + x + x + x + x + '...', '............', '............', '............',
  ];
  const ICONS = {
    dog: makeSprite([
      '............', '.NN......NN.', '.NnN....NnN.', '.NnnNNNNnnN.', '.NnnnnnnnnN.', '.NnwnnnnwnN.',
      '.NnnnnnnnnN.', '..NnnnnkN...', '...nnnnn....', '..nn...nn...', '..NN...NN...', '............',
    ], 12, 12),
    cat: makeSprite([
      '............', '.s........s.', '.ss......ss.', '.ssssssssss.', '.ssksssskss.', '.ssssssssss.',
      '..ssskkss...', '..ssssssss..', '...ssssss...', '..ss....ss..', '..ss....ss..', '............',
    ], 12, 12),
    bird: makeSprite([
      '............', '.....bbb....', '....bbbbb...', '...bbwbbbyy.', '...bbbbbbb..', '..bbbbbbbb..',
      '..bbbcccbb..', '..bbcccccb..', '...bbbbbb...', '....bbbb....', '....kk.kk...', '............',
    ], 12, 12),
    duck: makeSprite([
      '............', '...yy.......', '..yyyy......', '..ywyyyrr...', '..yyyyyy....', '.yyyyyyyyy..',
      '.yyyyyyyyy..', '.yyyyyyyyyyy', '.yyyyyyyyy..', '..yyyyyyy...', '...yyyyy....', '............',
    ], 12, 12),
    fish: makeSprite([
      '............', '............', '..........cc', '..cccccc..cc', '.ccwcccccc..', '.cccccccccc.',
      '.cccccccccc.', '..cccccc..cc', '..........cc', '....cc......', '............', '............',
    ], 12, 12),
    frog: makeSprite([
      '............', '..g......g..', '.ggg....ggg.', '.gwg....gwg.', '.gggggggggg.', '.gggggggggg.',
      '..gggggggg..', '..gkggggkg..', '...gggggg...', '..gg....gg..', '.ggg....ggg.', '............',
    ], 12, 12),
    mouse: makeSprite([
      '............', '.ss......ss.', '.sws....sws.', '.sss....sss.', '..ssssssss..', '..skssssks..',
      '..ssssssss..', '...sskkss...', '..ssssssss..', '..ssssssss..', '...ss..ss...', '............',
    ], 12, 12),
    horse: makeSprite([
      '............', '......NNN...', '.....NNNN...', '..NNNNNNNN..', '.NnnnnnnnN..', '.NnwnnnwnN..',
      '.NnnnnnnnN..', '..NnnnnnnN..', '...nnnnnn...', '...nnkkn....', '....nnnn....', '............',
    ], 12, 12),
    pig: makeSprite([
      '............', '............', '..mm....mm..', '.mmmmmmmmmm.', '.mwmmmmmmwm.', '.mmmmmmmmmm.',
      '..mmmmmmmm..', '..mmrrrrmm..', '..mmrkkrmm..', '..mmmmmmmm..', '...mm..mm...', '............',
    ], 12, 12),
    bee: makeSprite([
      '............', '...cc...cc..', '..ccc...ccc.', '..kkwkkkkk..', '.kykyykyyk..', '.kyykyykyy..',
      '..kkkkkkkk..', '...yy..yy...', '............', '............', '............', '............',
    ], 12, 12),
    bear: makeSprite([
      '............', '.NN......NN.', '.NnNNNNNNnN.', '.NnnnnnnnnN.', '.NnwnnnnwnN.', '.NnnnnnnnnN.',
      '..NooooooN..', '..NokkooN...', '..NooooooN..', '...nn..nn...', '...NN..NN...', '............',
    ], 12, 12),
    monkey: makeSprite([
      '............', '.nn......nn.', '.non....non.', '..nnnnnnnn..', '..nttttttn..', '..ntkttktn..',
      '..nttttttn..', '..nttttttn..', '...ntktn....', '....ttt.....', '...nn.nn....', '............',
    ], 12, 12),
    cake: makeSprite([
      '............', '.....rr.....', '.....ww.....', '.....tt.....', '.hhhhhhhhhh.', '.mmmmmmmmmm.',
      '.hhhhhhhhhh.', '.tttttttttt.', '.mmmmmmmmmm.', '.tttttttttt.', '..tttttttt..', '............',
    ], 12, 12),
    banana: makeSprite([
      '............', '.........yy.', '.......yyyy.', '.....yyyyy..', '....yyyy....', '..yyyyy.....',
      '.yyyy.......', '.yyy........', '.Nyy........', '.NN.........', '............', '............',
    ], 12, 12),
    apple: makeSprite([
      '............', '.....N......', '.....Ngg....', '...rrrrrr...', '..rrrrrrrr..', '.rrwrrrrrrr.',
      '.rrrrrrrrrr.', '.rrrrrrrrrr.', '.rrrrrrrrrr.', '..rrrrrrrr..', '...rrrrrr...', '............',
    ], 12, 12),
    bread: makeSprite([
      '............', '............', '...tttttt...', '..tttttttt..', '.tttttttttt.', '.tttttttttt.',
      '.ttkttttktt.', '.ttkttttktt.', '.tttttttttt.', '.tttttttttt.', '..NNNNNNNN..', '............',
    ], 12, 12),
    milk: makeSprite([
      '............', '...wwwwww...', '...wwwwww...', '..wwwwwwww..', '..wwwwwwww..', '..wwcccwww..',
      '..wwcccwww..', '..wwwwwwww..', '..wwwwwwww..', '..wwwwwwww..', '...kkkkkk...', '............',
    ], 12, 12),
    egg: makeSprite([
      '............', '............', '....wwww....', '...wwwwww...', '...wwwwww...', '..wwwwwwww..',
      '..wwwwwwws..', '..wwwwwwws..', '..wwwwwwws..', '...wwwwww...', '....wwww....', '............',
    ], 12, 12),
    juice: makeSprite([
      '......rr....', '.....rr.....', '..cccccccc..', '..cyyyyyyc..', '..cyyyyyyc..', '..cyyyyyyc..',
      '..cyyyyyyc..', '..cyyyyyyc..', '...cccccc...', '...cccccc...', '..cccccccc..', '............',
    ], 12, 12),
    soup: makeSprite([
      '............', '...w....w...', '....w..w....', '............', '.yyyyyyyyyy.', '.tttttttttt.',
      '..tttttttt..', '..tttttttt..', '...tttttt...', '....tttt....', '............', '............',
    ], 12, 12),
    tea: makeSprite([
      '............', '....w..w....', '...w....w...', '............', '..hhhhhhhh..', '..hhhhhhhh..',
      '..hhhhhhhh..', '...hhhhhh...', '............', '..tttttttt..', '............', '............',
    ], 12, 12),
    red: makeSprite(drop('r'), 12, 12),
    blue: makeSprite(drop('b'), 12, 12),
    green: makeSprite(drop('g'), 12, 12),
    pink: makeSprite(drop('m'), 12, 12),
    black: makeSprite(drop('S'), 12, 12),
    white: makeSprite(drop('w'), 12, 12),
    yellow: makeSprite(drop('y'), 12, 12),
    jump: makeSprite([
      '............', '..o.....o...', '...o...o....', '....ooo.....', '....rrr.....', '...rrrrr....',
      '....rrr.....', '....o.o.....', '...oo..oo...', '............', '............', '............',
    ], 12, 12),
    run: makeSprite([
      '............', '............', '.....oo.....', '....rrrr....', '...rrrrr....', '...rrrr.o...',
      '...rrrr.....', '..oo..oo....', '.oo....oo...', '............', '............', '............',
    ], 12, 12),
    throw: makeSprite([
      '............', '........yy..', '.......yyy..', '............', '....oo......', '....oo......',
      '...rrrr.....', '...rrrroo...', '...rrrr.....', '....oo......', '....oo......', '............',
    ], 12, 12),
    swim: makeSprite([
      '............', '............', '....oo......', '...oooo.....', '....oo......', '..bbbbbbbb..',
      '.bb.bb.bb.b.', '..bbbbbbbb..', '.bb.bb.bb.b.', '..bbbbbbbb..', '............', '............',
    ], 12, 12),
    sing: makeSprite([
      '............', '....pppppp..', '....p...p...', '....p...p...', '....p...p...', '..ppp..ppp..',
      '..ppp..ppp..', '............', '............', '............', '............', '............',
    ], 12, 12),
    dance: makeSprite([
      '............', '..o.....o...', '...o...o....', '....ooo.....', '....rrr.....', '...rrrrr....',
      '....rrr.....', '...o...o....', '..oo...oo...', '............', '.......pp...', '............',
    ], 12, 12),
    fly: makeSprite([
      '............', '............', '.....bb.....', '..bbbbbbbb..', 'bbbbbbbbbbbb', '..bbbbbbbb..',
      '....bbbb....', '...bbbbyy...', '.....bb.....', '............', '............', '............',
    ], 12, 12),
    hat: makeSprite([
      '............', '.....mm.....', '....mmmm....', '....yyyy....', '...mmmmmm...', '...yyyyyy...',
      '..mmmmmmmm..', '..yyyyyyyy..', '.mmmmmmmmmm.', '.yyyyyyyyyy.', '.wwwwwwwwww.', '............',
    ], 12, 12),
    bike: makeSprite([
      '............', '............', '..ss.....s..', '...s....ss..', '....ssss....', '....s..s....',
      '.sss....sss.', 's...s..s...s', 's...s..s...s', '.sss....sss.', '............', '............',
    ], 12, 12),
    rain: makeSprite([
      '............', '...ssss.....', '..sssssss...', '.ssssssssss.', '.ssssssssss.', '..ssssssss..',
      '............', '..c..c..c...', '...c..c..c..', '..c..c..c...', '...c..c..c..', '............',
    ], 12, 12),
    star: makeSprite([
      '............', '.....yy.....', '.....yy.....', '....yyyy....', 'yyyyyyyyyyyy', '.yyyyyyyyyy.',
      '..yyyyyyyy..', '...yyyyyy...', '...yyyyyy...', '..yyy..yyy..', '..yy....yy..', '............',
    ], 12, 12),
    moon: makeSprite([
      '............', '....hhhh....', '...hhhhh....', '..hhhhh.....', '..hhhhh.....', '..hhhhh.....',
      '..hhhhh.....', '..hhhhh.....', '...hhhhh....', '...hhhhh....', '....hhhh....', '............',
    ], 12, 12),
    house: makeSprite([
      '............', '.....rr.....', '.....rr.....', '..rrrrrrrr..', '.rrrrrrrrrr.', 'rrrrrrrrrrrr',
      '.tttttttttt.', '.ttyyttyytt.', '.ttyyttyytt.', '.tttttttttt.', '.tttkkkkttt.', '.tttkkkkttt.',
    ], 12, 12),
    key: makeSprite([
      '............', '...yyyy.....', '..yy..yy....', '..yy..yy....', '...yyyy.....', '....yy......',
      '....yy......', '....yy.yy...', '....yy.yy...', '....yyyy....', '............', '............',
    ], 12, 12),
  };

  const signs = game => game.level.things.filter(t => t.type === 'neonword');
  const lettersOf = game => game.level.things.filter(t => t.type === 'letter');
  const signOf = (game, w) => signs(game).find(s => s.w === w);

  function init(game, t) {
    if (!game.level.neon) {
      game.level.neon = {
        active: false, done: false, cancelled: false, result: null, first: false,
        words: pickEnWords(ROUNDS, used).map(i => {
          const [pl, en, phon, icon] = WORDS_EN[i];
          return { pl, en, phon, icon, len: en.length, progress: 0, errors: 0, wrongRun: 0, burned: false, done: false, slots: new Array(en.length).fill(null), readT: 0 };
        }),
      };
    }
    t.flash = 0;
  }

  function resetLetter(t) { t.state = 'idle'; t.p = 0; t.flash = 0; t.blocked = false; t.x = t.homeX; t.y = t.homeY; }

  function startAttempt(game) {
    const n = game.level.neon;
    n.active = true; n.done = false; n.cancelled = false; n.result = null; n.first = false;
    for (const w of n.words) {
      w.progress = 0; w.errors = 0; w.wrongRun = 0; w.burned = false; w.done = false;
      w.slots = new Array(w.len).fill(null); w.readT = 0;
    }
    for (const t of lettersOf(game)) resetLetter(t);
    for (const s of signs(game)) s.flash = 0;
    Audio_.play('checkpoint');
  }

  // Esc w trakcie podgry: wyjście bez nagrody i bez kary (jak przy bramach z tabliczki)
  function escape(game) {
    const n = game.level && game.level.neon;
    if (!n || !n.active || game.paused) return false;
    n.active = false; n.done = true; n.cancelled = true;
    for (const t of lettersOf(game)) if (t.state !== 'fly') resetLetter(t);
    return true;
  }

  function finishCheck(game) {
    const n = game.level.neon;
    if (n.done || !n.words.every(w => w.done || w.burned)) return;
    n.done = true; n.active = false;
    const score = n.words.filter(w => w.done).length;
    const won = score >= WIN;
    n.result = { score, won };
    n.first = game.awardMini('angielski', score, won);
  }

  function completeWord(game, w, wi, p) {
    w.done = true; w.readT = 36;
    const s = signOf(game, wi);
    if (s) game.spawnFx('conf', s.x + 2, s.y + 20);
    Audio_.play('heart');
    const hungry = [p, ...game.players].find(q => q && !q.dead && q.hp < game.maxHp);
    if (hungry) hungry.hp++;
    finishCheck(game);
  }

  function touchSign(game, p, t) {
    if (game.state !== 'play') return;
    t.near = 2;
    if (!Engine.hit(p.id, 'down') || game.level.neon.active) return;
    startAttempt(game);
  }

  function touchLetter(game, p, t) {
    const n = game.level.neon;
    if (!n || !n.active || n.done || t.state !== 'idle' || t.blocked) return;
    const w = n.words[t.w];
    if (!w || w.done || w.burned || t.i >= w.len) return;
    if (w.en[t.i] === w.en[w.progress]) {
      t.state = 'fly'; t.p = 0; t.slot = w.progress;
      w.progress++; w.wrongRun = 0;
      Audio_.play('banana');
      if (w.progress === w.len) completeWord(game, w, t.w, p);
    } else {
      t.state = 'reject'; t.p = 0; t.flash = 30;
      w.errors++; w.wrongRun++;
      Audio_.play('catch');
      if (w.errors >= BURN) { w.burned = true; Audio_.play('puff'); finishCheck(game); }
    }
  }

  function updateSign(game, t) {
    if (t.flash > 0) t.flash--;
    const w = game.level.neon.words[t.w];
    if (w.readT > 0) {
      // szyld „czyta” słowo: cztery nutki po 9 klatek
      if (w.readT % 9 === 0) Audio_.note(72 + (4 - w.readT / 9) * 3, 0.14);
      w.readT--;
    }
  }

  function slotPos(s, w, i) {
    return { x: s.x + 2 + (i - (w.len - 1) / 2) * 14, y: s.y + 50 };
  }

  function updateLetter(game, t) {
    if (t.state === 'done') return;
    if (t.state === 'idle') {
      // po odrzucie litera czeka, aż gracz zejdzie z jej pola: jedno potknięcie, jeden błąd
      if (t.blocked && !game.players.some(p => !p.dead && aabb(p, THING_BOX(t)))) t.blocked = false;
      return;
    }
    const n = game.level.neon;
    const s = signOf(game, t.w);
    if (!s || (n.cancelled && t.state !== 'fly')) { resetLetter(t); return; }
    const back = { x: t.homeX, y: t.homeY }, board = { x: s.x + 2, y: s.y + 18 };
    t.p += 1 / (t.state === 'fly' ? 22 : 14);
    if (t.p >= 1) {
      if (t.state === 'fly') {
        t.state = 'done';
        const w = n.words[t.w];
        w.slots[t.slot] = w.en[t.slot];
        Audio_.play('ding');
      } else if (t.state === 'reject') {
        t.state = 'back'; t.p = 0; s.flash = 16;
        Audio_.play('stomp');
      } else { resetLetter(t); t.blocked = true; }
      return;
    }
    const from = t.state === 'back' ? board : back;
    const to = t.state === 'back' ? back : t.state === 'fly' ? slotPos(s, n.words[t.w], t.slot) : board;
    t.x = from.x + (to.x - from.x) * t.p;
    t.y = from.y + (to.y - from.y) * t.p - Math.sin(t.p * Math.PI) * (t.state === 'fly' ? 26 : 12);
  }

  function drawSign(ctx, t, game) {
    const n = game.level.neon, w = n.words[t.w];
    const x = Math.round(t.x - Camera.x), y = Math.round(t.y - Camera.y);
    const col = COLORS[t.w % COLORS.length];
    ctx.fillStyle = '#1c1430'; ctx.fillRect(x, y + 44, 4, 36);
    ctx.fillStyle = '#0d0a1c'; ctx.fillRect(x - 20, y, 44, 44);
    let frame = w.burned ? '#4b435f' : col;
    if (t.flash > 0 && (Engine.frame >> 2) % 2 === 0) frame = '#ff5a5a';
    else if (n.active && !w.done && !w.burned && (Engine.frame >> 3) % 2 === 0) frame = '#fff4d6';
    ctx.fillStyle = frame;
    ctx.fillRect(x - 20, y, 44, 2); ctx.fillRect(x - 20, y + 42, 44, 2);
    ctx.fillRect(x - 20, y, 2, 44); ctx.fillRect(x + 22, y, 2, 44);
    ctx.globalAlpha = w.burned ? 0.35 : 1;
    if (ICONS[w.icon]) ctx.drawImage(ICONS[w.icon], x - 12, y + 4, 24, 24);
    drawText(ctx, w.pl, x + 2, y + 29, 7, w.done ? '#fff' : '#cfc7e8', 'center');
    if (w.done) drawText(ctx, w.en + ' [' + w.phon + ']', x + 2, y + 37, 7, col, 'center');
    else if (n.active && w.wrongRun >= HINT) {
      const shown = w.en.split('').map((c, i) => i < w.progress ? c : c.toLowerCase()).join('');
      drawText(ctx, shown + ' [' + w.phon + ']', x + 2, y + 37, 7, '#7fff9a', 'center');
    }
    ctx.globalAlpha = 1;
    const x0 = x + 2 - (w.len - 1) * 7;
    for (let i = 0; i < w.len; i++) {
      const sx = Math.round(x0 + i * 14), sy = y + 46;
      ctx.fillStyle = '#0d0a1c'; ctx.fillRect(sx - 6, sy, 12, 12);
      const cur = n.active && !w.done && !w.burned && i === w.progress;
      ctx.strokeStyle = cur && (Engine.frame >> 3) % 2 === 0 ? '#fff' : '#3b3158';
      ctx.strokeRect(sx - 5.5, sy + 0.5, 11, 11);
      if (w.slots[i]) drawText(ctx, w.slots[i], sx, sy + 2, 9, w.burned ? '#6b5f7a' : col, 'center');
      else if (w.burned) drawText(ctx, 'x', sx, sy + 2, 9, '#8d5060', 'center');
      else if (cur) drawText(ctx, '_', sx, sy + 3, 9, '#8f86b8', 'center');
    }
    if (t.near > 0 && game.state === 'play') {
      t.near--;
      const msg = n.active ? null : n.done ? '↓ / S - nowa próba' : '↓ / S - angielskie słówka';
      if (msg) drawText(ctx, msg, x + 2, y - 12, 8, '#ffd23f', 'center');
    }
  }

  function drawLetter(ctx, t, game) {
    const n = game.level.neon, w = n.words[t.w];
    if (t.i >= w.len || t.state === 'done') return;
    const col = COLORS[t.w % COLORS.length];
    const cx = Math.round(t.x - Camera.x) + 6, cy = Math.round(t.y - Camera.y) + 7;
    const bob = t.state === 'idle' ? Math.round(Math.sin(Engine.frame / 16 + t.w * 2 + t.i) * 2) : 0;
    if (!n.active || w.done || w.burned) {
      // poza próbą litera nie zdradza znaku: tylko przygaszona neonowa kulka
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = col;
      ctx.fillRect(cx - 6, cy - 6 + bob, 12, 13);
      ctx.globalAlpha = 1;
      return;
    }
    const bad = t.flash > 0 || t.state === 'reject' || t.state === 'back';
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = bad ? '#ff5a5a' : col;
    ctx.fillRect(cx - 7, cy - 6 + bob, 14, 15);
    ctx.globalAlpha = 1;
    const lit = bad ? ((Engine.frame >> 2) % 2 ? '#ff5a5a' : '#8d2b3a') : (Engine.frame >> 4) % 2 ? col : '#fff4d6';
    drawText(ctx, w.en[t.i], cx, cy - 5 + bob, 10, lit, 'center');
    if (t.flash > 0) t.flash--;
  }

  function drawHUD(ctx, game) {
    const n = game.level && game.level.neon;
    if (!n) return;
    const near = signs(game).some(s => game.players.some(p => !p.dead && Math.abs(p.cx - (s.x + 2)) < 12 * TS && Math.abs(p.cy - (s.y + 40)) < 8 * TS));
    if (!near) return;
    const done = n.words.filter(w => w.done).length;
    const hint = n.active && n.words.find(w => !w.done && !w.burned && w.wrongRun >= HINT);
    ctx.fillStyle = '#171326'; ctx.fillRect(18, 29, W - 36, hint ? 46 : 32);
    let text;
    if (n.active) text = 'NEONY ' + done + '/' + ROUNDS + ' (trzeba ' + WIN + ')   Esc - wyjdź';
    else if (n.done && n.cancelled) text = 'Słówka pominięte. Bez kary! ↓ / S - nowa próba';
    else if (n.done && n.result) {
      text = (n.result.won ? 'Wygrana!' : 'Prawie!') + ' złożone słowa: ' + n.result.score + '/' + ROUNDS;
      if (n.result.won) text += n.first ? '  +3 prezenty!' : '  Nagroda już jest w zapisie.';
      text += '  ↓ / S - nowa próba';
    } else text = '↓ / S przy szyldzie - angielskie słówka';
    drawText(ctx, text, W / 2, 31, 8, '#fff4b8', 'center');
    const seg = (W - 56) / ROUNDS;
    for (let i = 0; i < ROUNDS; i++) {
      const w = n.words[i];
      ctx.fillStyle = '#0d0a1c'; ctx.fillRect(28 + i * seg, 43, seg - 2, 4);
      ctx.fillStyle = w.done ? '#7fff9a' : w.burned ? '#8d5060' : n.active ? COLORS[i] : '#3b3158';
      ctx.fillRect(29 + i * seg, 44, seg - 4, 2);
    }
    if (hint) drawText(ctx, 'Podpowiedź: ' + hint.pl + ' = ' + hint.en + ' [' + hint.phon + ']', W / 2, 49, 8, '#7fff9a', 'center');
  }

  THINGS.neonword = {
    box: t => ({ x: t.x - 24, y: t.y - 4, w: 52, h: 76 }),
    init,
    update: updateSign,
    onTouch: touchSign,
    draw: drawSign,
  };
  THINGS.letter = {
    init(game, t) { t.homeX = t.x; t.homeY = t.y; t.state = 'idle'; t.p = 0; t.slot = 0; t.flash = 0; t.blocked = false; },
    update: updateLetter,
    onTouch: touchLetter,
    draw: drawLetter,
  };

  return { escape, drawHUD, icons: ICONS, ROUNDS, WIN, BURN };
})();
