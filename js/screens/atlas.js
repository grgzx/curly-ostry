// Podgra „Który to kontynent” (poziom 9, docs/podgry.md „Podgra 9”): na ścianie jaskini wisi
// mapa świata. Kontynenty to kątowe płaszczyzny o płaskich wypełnieniach (kubizm
// jak tło poziomu 9). Odpowiada się rzutem bananem: w kontynent (pytania o zwierzęta,
// kraje i miejsca) albo w bąbel z nazwą (stolice). 6 pytań, wygrana przy co najmniej 4.
// Rysowanie wydzielone do js/screens/atlas_draw.js (AtlasDraw).
const Atlas = (() => {
  const ROUNDS = 6, WIN = 4, CAPITALS = 2;
  const READY_T = 120, GOOD_T = 70, BAD_T = 40, REVEAL_T = 100, ASK_T = 12 * 60;
  const TRIES = 2, RETRY_T = 240, WON_T = 150, RETRY_LOCK = 30;
  const BANANA_V = 5, AIM_STEP = 0.045, AIM_MIN = 0.12, AIM_MAX = Math.PI - 0.12;
  const LEDGE_Y = 194;
  const MAP = { x: 10, y: 34, w: 364, h: 132 };
  const SPOTS_1P = [192], SPOTS_2P = [174, 210];
  const BUBBLE_SLOTS = [[116, 74], [240, 100], [312, 120]];

  const CONTINENTS = [
    { id: 'ameryka-polnocna', name: 'Ameryka Północna', center: [46, 24], aim: [76, 20], shapes: [
      { pts: [[6, 10], [42, 4], [80, 8], [88, 22], [82, 36], [60, 44], [34, 42], [16, 32], [4, 22]], c: '#d2a64e' },
      { pts: [[42, 4], [80, 8], [88, 22], [56, 16]], c: '#b0813c' },
      { pts: [[34, 42], [60, 44], [44, 30]], c: '#c9913f' },
    ] },
    { id: 'ameryka-poludniowa', name: 'Ameryka Południowa', center: [53, 87], aim: [52, 88], shapes: [
      { pts: [[34, 66], [62, 58], [76, 68], [72, 90], [58, 112], [44, 104], [32, 86], [30, 72]], c: '#c47a3a' },
      { pts: [[62, 58], [76, 68], [60, 80]], c: '#a05a28' },
      { pts: [[58, 112], [72, 90], [56, 96]], c: '#a05a28' },
    ] },
    { id: 'europa', name: 'Europa', center: [122, 17], aim: [120, 18], shapes: [
      { pts: [[94, 10], [128, 2], [152, 8], [148, 24], [124, 32], [102, 28], [92, 18]], c: '#8aa4c8' },
      { pts: [[128, 2], [152, 8], [126, 14]], c: '#6a84ac' },
      { pts: [[102, 28], [124, 32], [112, 20]], c: '#6a84ac' },
    ] },
    { id: 'afryka', name: 'Afryka', center: [183, 60], aim: [183, 60], shapes: [
      { pts: [[158, 42], [184, 36], [210, 44], [204, 58], [190, 86], [174, 86], [162, 58]], c: '#b06a52' },
      { pts: [[184, 36], [210, 44], [186, 52]], c: '#8e5040' },
      { pts: [[174, 86], [190, 86], [182, 64]], c: '#8e5040' },
    ] },
    { id: 'azja', name: 'Azja', center: [274, 25], aim: [300, 18], shapes: [
      { pts: [[220, 6], [272, 2], [318, 8], [330, 22], [322, 38], [292, 48], [252, 46], [228, 34], [216, 18]], c: '#86a35c' },
      { pts: [[272, 2], [318, 8], [280, 18], [240, 14]], c: '#6a8746' },
      { pts: [[252, 46], [292, 48], [268, 32]], c: '#6a8746' },
    ] },
    { id: 'australia', name: 'Australia', center: [297, 94], aim: [280, 90], shapes: [
      { pts: [[272, 80], [300, 76], [318, 84], [322, 96], [308, 110], [284, 112], [268, 98]], c: '#b48ead' },
      { pts: [[300, 76], [318, 84], [296, 90]], c: '#967091' },
      { pts: [[284, 112], [308, 110], [294, 98]], c: '#967091' },
    ] },
    { id: 'antarktyda', name: 'Antarktyda', center: [54, 123], aim: [54, 124], shapes: [
      { pts: [[10, 116], [56, 114], [92, 118], [100, 126], [76, 131], [30, 130], [12, 124]], c: '#dfe6ec' },
      { pts: [[30, 130], [76, 131], [54, 122]], c: '#b8c4d0' },
    ] },
  ];

  let q = null, order = [], idx = 0, right = 0, tries = 0, hintOn = false, revealed = false, msg = '';
  let phase = 'idle', timer = 0, askT = 0, ready = 0, end = 0, t = 0, result = null, flash = null, shake = 0;
  let bubbles = [], throwers = [], bananas = [], pops = [], markList = new Array(ROUNDS).fill(null);
  const used = new Set();

  function inPoly(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  function hitPanel(px, py) {
    for (const c of CONTINENTS) for (const s of c.shapes) if (inPoly(px, py, s.pts)) return c;
    return null;
  }

  function shotBlocked(x0, y0, x1, y1, skipId) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 2));
    for (let i = 1; i < n; i++) {
      const c = hitPanel(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n);
      if (c && c.id !== skipId) return c;
    }
    return null;
  }

  function drawFrom(kind, n) {
    let pool = GEO_QUESTIONS.map((w, i) => i).filter(i => !!GEO_QUESTIONS[i].opts === kind && !used.has(i));
    if (pool.length < n) {
      GEO_QUESTIONS.forEach((w, i) => { if (!!w.opts === kind) used.delete(i); });
      pool = GEO_QUESTIONS.map((w, i) => i).filter(i => !!GEO_QUESTIONS[i].opts === kind);
    }
    const out = [];
    while (out.length < n) out.push(pool.splice(Math.floor(Engine.rand() * pool.length), 1)[0]);
    for (const i of out) used.add(i);
    return out;
  }

  function pickQuestions(n) {
    const caps = Math.min(CAPITALS, n);
    const out = drawFrom(true, caps).concat(drawFrom(false, n - caps));
    for (let i = out.length - 1; i > 0; i--) {
      const k = Math.floor(Engine.rand() * (i + 1));
      [out[i], out[k]] = [out[k], out[i]];
    }
    return out;
  }

  function newQuestion() {
    q = GEO_QUESTIONS[order[idx]];
    tries = 0; hintOn = false; revealed = false; msg = ''; flash = null;
    askT = ASK_T; bananas = [];
    bubbles = [];
    if (q.opts) {
      const names = q.opts.slice();
      for (let i = names.length - 1; i > 0; i--) {
        const k = Math.floor(Engine.rand() * (i + 1));
        [names[i], names[k]] = [names[k], names[i]];
      }
      bubbles = names.map((name, i) => ({ name, ok: name === q.a, popped: false, slot: BUBBLE_SLOTS[i], bob: i * 37 }));
    }
    phase = 'ask';
  }

  function start(game) {
    t = 0; ready = READY_T; end = 0; result = null; shake = 0;
    idx = 0; right = 0; markList = new Array(ROUNDS).fill(null);
    order = pickQuestions(ROUNDS);
    const spots = game.players.length > 1 ? SPOTS_2P : SPOTS_1P;
    throwers = game.players.map((p, i) => ({
      id: p.id, kind: p.kind, x: spots[i], a: Math.PI / 2,
      color: p.kind === 'curly' ? '#ffd23f' : '#7fd6ff',
    }));
    bananas = []; pops = [];
    newQuestion();
  }

  function leave(game) { game.exitMini(); }

  function spawnPops(x, y, color, n) {
    for (let i = 0; i < (n || 10); i++) {
      const a = Engine.rand() * Math.PI * 2, v = 0.6 + Engine.rand() * 2;
      pops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 30 + Engine.rand() * 18, c: i % 3 ? color : '#fff4d6' });
    }
  }

  function answerName() {
    return q.opts ? q.a : CONTINENTS.find(c => c.id === q.a).name;
  }

  function good(x, y) {
    markList[idx] = 'ok'; right++;
    phase = 'good'; timer = GOOD_T;
    Audio_.play('ding');
    spawnPops(x, y, '#7fff9a');
  }

  function reveal(why) {
    markList[idx] = 'miss'; revealed = true; hintOn = true;
    msg = (why || '') + 'Odpowiedź: ' + answerName();
    phase = 'reveal'; timer = REVEAL_T; bananas = [];
    Audio_.play('puff');
  }

  function wrong() {
    tries++;
    hintOn = true; askT = Math.max(askT, 5 * 60); msg = 'Nie ta odpowiedź. Spróbuj jeszcze raz!';
    if (tries >= TRIES) return reveal();
    phase = 'bad'; timer = BAD_T;
    Audio_.play('stomp');
    shake = 8;
  }

  function hitContinent(c, x, y) {
    if (c.id === q.a) { flash = { kind: 'ok', id: c.id, t: GOOD_T }; good(x, y); }
    else { flash = { kind: 'bad', id: c.id, t: BAD_T }; wrong(); }
  }

  function hitBubble(b) {
    if (b.ok) { good(MAP.x + b.slot[0], MAP.y + b.slot[1]); return; }
    b.popped = true;
    Audio_.play('puff');
    wrong();
  }

  function throwBanana(th) {
    bananas.push({
      x: th.x + Math.cos(th.a) * 10, y: LEDGE_Y - 14 - Math.sin(th.a) * 10,
      vx: Math.cos(th.a) * BANANA_V, vy: -Math.sin(th.a) * BANANA_V, rot: th.a, owner: th,
    });
    Audio_.play('throw');
  }

  function finish(game) {
    const won = right >= WIN;
    result = { right, won, first: game.awardMini('atlas', right, won) };
    phase = 'end';
    end = won ? WON_T : -RETRY_T;
  }

  function update(game) {
    if (Engine.keyHit('Escape') && game.canSkip()) { leave(game); return; }
    if (ready > 0) { ready--; return; }
    if (phase === 'end') {
      if (end > 0) { if (--end <= 0) leave(game); return; }
      if (end >= RETRY_LOCK - RETRY_T && throwers.some(th => Engine.hit(th.id, 'action'))) return start(game);
      if (++end >= 0) leave(game);
      return;
    }
    t++;
    if (flash && --flash.t <= 0) flash = null;
    if (shake > 0) shake--;
    if (phase === 'ask' && --askT <= 0) reveal('Czas minął! ');

    for (const th of throwers) {
      if (Engine.held(th.id, 'left')) th.a = Math.min(AIM_MAX, th.a + AIM_STEP);
      if (Engine.held(th.id, 'right')) th.a = Math.max(AIM_MIN, th.a - AIM_STEP);
      if (phase === 'ask' && Engine.hit(th.id, 'action') && !bananas.some(b => b.owner === th)) throwBanana(th);
    }

    for (const b of bananas) {
      b.x += b.vx; b.y += b.vy; b.rot += 0.45;
      if (b.x < -8 || b.x > W + 8 || b.y < -8 || b.y > H + 8) { b.dead = true; continue; }
      const px = b.x - MAP.x, py = b.y - MAP.y;
      if (q.opts) {
        for (const bb of bubbles) {
          if (bb.popped) continue;
          const bob = Math.sin((t + bb.bob) / 45) * 2;
          const bx = MAP.x + bb.slot[0], by = MAP.y + bb.slot[1] + bob;
          const w = bb.name.length * 5 + 16;
          const dx = (b.x - bx) / (w / 2 + 5), dy = (b.y - by) / 13;
          if (dx * dx + dy * dy <= 1) {
            b.dead = true;
            if (phase === 'ask') hitBubble(bb);
            break;
          }
        }
      } else {
        const c = hitPanel(px, py);
        if (c) {
          b.dead = true;
          if (phase === 'ask') hitContinent(c, b.x, b.y);
          else spawnPops(b.x, b.y, '#8a8aa0', 3);
        }
      }
    }
    bananas = bananas.filter(b => !b.dead);

    for (const p of pops) { p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life--; }
    pops = pops.filter(p => p.life > 0);

    if ((phase === 'good' || phase === 'reveal') && --timer <= 0) {
      idx++;
      if (idx >= ROUNDS) finish(game); else newQuestion();
    } else if (phase === 'bad' && --timer <= 0) phase = 'ask';
  }

  const self = {
    start, update, draw(ctx) { AtlasDraw.draw(ctx, self); }, throwBanana, inPoly, hitPanel, shotBlocked, pickQuestions,
    continents: CONTINENTS, ROUNDS, WIN, TRIES, READY_T, RETRY_T, WON_T, ASK_T, MAP, LEDGE_Y, BUBBLE_SLOTS,
    spots1: SPOTS_1P, spots2: SPOTS_2P, iconKeys: AtlasDraw.iconKeys, flagList: AtlasDraw.flagList,
    get q() { return q; }, get phase() { return phase; }, get idx() { return idx; },
    get right() { return right; }, get marks() { return markList; }, get bubbles() { return bubbles; },
    get throwers() { return throwers; }, get bananas() { return bananas; }, get pops() { return pops; },
    get ready() { return ready; }, get end() { return end; }, get hintOn() { return hintOn; },
    get tries() { return tries; }, get revealed() { return revealed; }, get askT() { return askT; }, get flash() { return flash; },
    get msg() { return msg; }, get t() { return t; }, get shake() { return shake; },
    get firstPrize() { return !!(result && result.first); },
  };
  return self;
})();
