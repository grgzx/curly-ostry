// Podgra „Który to kontynent” (poziom 9, docs/podgry.md „Podgra 9”): na ścianie jaskini wisi
// mapa świata. Kontynenty to kątowe płaszczyzny o płaskich wypełnieniach (kubizm
// jak tło poziomu 9). Odpowiada się rzutem bananem: w kontynent (pytania o zwierzęta,
// kraje i miejsca) albo w bąbel z nazwą (stolice). 6 pytań, wygrana przy co najmniej 4.
// Bez Esc i bez „Pomiń”: podgra kończy się sama (limit czasu na pytanie, dwie próby,
// potem pokazuje odpowiedź i idzie dalej). Przegrana: „Spróbuj jeszcze raz!”.
const Atlas = (() => {
  const ROUNDS = 6, WIN = 4, CAPITALS = 2;
  const READY_T = 120, GOOD_T = 70, BAD_T = 40, REVEAL_T = 100, ASK_T = 12 * 60;
  const TRIES = 2, RETRY_T = 240, WON_T = 150, RETRY_LOCK = 30;
  const BANANA_V = 5, AIM_STEP = 0.045, AIM_MIN = 0.12, AIM_MAX = Math.PI - 0.12;
  const LEDGE_Y = 194;                       // półka, na której stoją małpy (ekran)
  const MAP = { x: 10, y: 34, w: 364, h: 132 }; // panel mapy (ekran), wnętrze w tym układzie
  const OUT = '#141c2c';
  // półki startowe małp: 1P na środku, 2P po bokach (wspólny wynik)
  const SPOTS_1P = [192], SPOTS_2P = [174, 210];
  // miejsca bąbli (współrzędne panelu): Atlantyk, Ocean Indyjski, południowy Pacyfik
  const BUBBLE_SLOTS = [[116, 74], [240, 100], [312, 120]];

  // Kontynenty: kątowe płaszczyzny w układzie panelu mapy. `shapes` to sylwetka
  // i fasety (kubistyczne przełamania), trafienie liczy się w dowolną płaszczyznę.
  // `aim` to punkt, z którego da się trafić prostym rzutem z każdej półki (pilnuje test).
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

  // fasety oceanu (dek stylizowane na prądy)
  const OCEAN_FACETS = [
    { pts: [[12, 54], [28, 50], [24, 64]], c: '#2a3b5c' },
    { pts: [[214, 58], [236, 52], [228, 70]], c: '#2a3b5c' },
    { pts: [[130, 112], [152, 106], [146, 122]], c: '#2a3b5c' },
    { pts: [[330, 120], [352, 114], [348, 130]], c: '#2a3b5c' },
    { pts: [[240, 124], [266, 118], [262, 131]], c: '#2a3b5c' },
  ];

  let q = null, order = [], idx = 0, right = 0, tries = 0, hintOn = false, revealed = false, msg = '';
  let phase = 'idle', timer = 0, askT = 0, ready = 0, end = 0, t = 0, result = null, flash = null, shake = 0;
  let bubbles = [], throwers = [], bananas = [], pops = [], markList = new Array(ROUNDS).fill(null);
  const used = new Set();

  // --- czysta logika (testowana bez przeglądarki) ---

  function inPoly(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  // kontynent w punkcie (współrzędne panelu mapy)
  function hitPanel(px, py) {
    for (const c of CONTINENTS) for (const s of c.shapes) if (inPoly(px, py, s.pts)) return c;
    return null;
  }

  // pierwszy kontynent na odcinku (współrzędne panelu), z pominięciem celu `skipId`
  function shotBlocked(x0, y0, x1, y1, skipId) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 2));
    for (let i = 1; i < n; i++) {
      const c = hitPanel(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n);
      if (c && c.id !== skipId) return c;
    }
    return null;
  }

  // n pytań na podejście bez powtórek: CAPITALS o stolice, reszta o kontynenty
  // (zużyte pytania wracają do puli danego rodzaju, dopiero gdy się skończą);
  // tasowanie przez Engine.rand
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

  // --- rozgrywka ---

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

  // --- rysowanie ---

  const poly = (ctx, pts, ox, oy, fill, edge) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(ox + p[0], oy + p[1]) : ctx.moveTo(ox + p[0], oy + p[1])));
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1; ctx.stroke(); }
  };

  function drawMap(ctx) {
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(MAP.x - 4, MAP.y - 4, MAP.w + 8, MAP.h + 8);
    ctx.fillStyle = '#2a1c10'; ctx.fillRect(MAP.x - 1, MAP.y - 1, MAP.w + 2, MAP.h + 2);
    ctx.fillStyle = '#223250'; ctx.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
    for (const f of OCEAN_FACETS) poly(ctx, f.pts, MAP.x, MAP.y, f.c, null);
    // siatka geograficzna (ledwie widoczna)
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(MAP.x + MAP.w * i / 4, MAP.y); ctx.lineTo(MAP.x + MAP.w * i / 4, MAP.y + MAP.h); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(MAP.x, MAP.y + MAP.h / 2); ctx.lineTo(MAP.x + MAP.w, MAP.y + MAP.h / 2); ctx.stroke();

    const pulse = 0.5 + 0.5 * Math.sin(t / 5);
    for (const c of CONTINENTS) {
      const isAns = q && !q.opts && c.id === q.a && revealed;
      const fl = flash && flash.id === c.id ? flash : null;
      const lit = fl && fl.kind === 'ok';
      for (const s of c.shapes) {
        poly(ctx, s.pts, MAP.x, MAP.y, s.c, OUT);
        if (lit) { ctx.globalAlpha = 0.45; poly(ctx, s.pts, MAP.x, MAP.y, '#7fff9a', null); ctx.globalAlpha = 1; }
        else if (fl) { ctx.globalAlpha = 0.4; poly(ctx, s.pts, MAP.x, MAP.y, '#e0392b', null); ctx.globalAlpha = 1; }
        else if (isAns) {
          ctx.globalAlpha = 0.25 + 0.35 * pulse; poly(ctx, s.pts, MAP.x, MAP.y, '#ffd23f', null); ctx.globalAlpha = 1;
          ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.5; ctx.stroke();
        }
      }
      if (lit) drawText(ctx, c.name, MAP.x + c.center[0], MAP.y + c.center[1] - 4, 8, '#7fff9a', 'center');
      else if (fl) drawText(ctx, c.name, MAP.x + c.center[0], MAP.y + c.center[1] - 4, 8, '#ff9f9f', 'center');
      else if (isAns) drawText(ctx, c.name, MAP.x + c.center[0], MAP.y + c.center[1] - 4, 8, '#ffd23f', 'center');
    }
    // rama na wierzchu: kontynenty nie wychodzą poza kartę mapy
    ctx.strokeStyle = '#3a2c22'; ctx.lineWidth = 2; ctx.strokeRect(MAP.x - 1, MAP.y - 1, MAP.w + 2, MAP.h + 2);
    ctx.fillStyle = '#8a6a3a';
    ctx.fillRect(MAP.x - 3, MAP.y - 3, 3, 3); ctx.fillRect(MAP.x + MAP.w, MAP.y - 3, 3, 3);
    ctx.fillRect(MAP.x - 3, MAP.y + MAP.h, 3, 3); ctx.fillRect(MAP.x + MAP.w, MAP.y + MAP.h, 3, 3);
  }

  function drawBubbles(ctx) {
    for (const b of bubbles) {
      const bob = Math.sin((t + b.bob) / 45) * 2;
      const x = MAP.x + b.slot[0], y = MAP.y + b.slot[1] + bob;
      const w = b.name.length * 5 + 16;
      if (b.popped) {
        ctx.strokeStyle = '#6a6a80'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(x, y + 8, w / 2.6, 4, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#e0392b';
        ctx.beginPath(); ctx.moveTo(x - 4, y + 4); ctx.lineTo(x + 4, y + 12); ctx.moveTo(x + 4, y + 4); ctx.lineTo(x - 4, y + 12); ctx.stroke();
        continue;
      }
      const isHint = revealed && b.ok;
      const pulse = 0.5 + 0.5 * Math.sin(t / 5);
      ctx.fillStyle = isHint ? '#ffe9a8' : '#e8ecf4';
      ctx.beginPath(); ctx.ellipse(x, y, w / 2, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isHint ? '#ffd23f' : '#8aa4c8'; ctx.lineWidth = isHint ? 1 + pulse : 1; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x - w / 4, y - 8, 4, 2);
      drawText(ctx, b.name, x, y - 4, 8, isHint ? '#5a3a1a' : '#1c2a44', 'center');
    }
  }

  function drawMonkey(ctx, th) {
    const x = th.x, y = LEDGE_Y;
    ctx.fillStyle = '#7a4a26';
    ctx.beginPath(); ctx.arc(x - 8, y - 4, 2.2, Math.PI * 0.4, Math.PI * 1.4); ctx.fill(); // ogon
    poly(ctx, [[-6, -16], [6, -16], [7, -3], [-7, -3]], x, y, '#7a4a26', OUT);
    poly(ctx, [[-4, -14], [4, -14], [4, -6], [-4, -6]], x, y, '#a8723e', null);
    // ramiona wzdłuż celowania
    const hx = Math.cos(th.a), hy = -Math.sin(th.a);
    ctx.strokeStyle = '#7a4a26'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x + hx * 9, y - 12 + hy * 9); ctx.stroke();
    // głowa
    ctx.fillStyle = '#7a4a26';
    ctx.beginPath(); ctx.arc(x - 5, y - 19, 2.5, 0, Math.PI * 2); ctx.arc(x + 5, y - 19, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - 20, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8c99a';
    ctx.beginPath(); ctx.arc(x, y - 19, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c1c28'; ctx.fillRect(x - 2, y - 21, 1.5, 1.5); ctx.fillRect(x + 1, y - 21, 1.5, 1.5);
    // akcent gracza: kokardka Curly, czapka Prostego
    if (th.kind === 'curly') {
      ctx.fillStyle = th.color;
      ctx.fillRect(x - 4, y - 26, 3, 3); ctx.fillRect(x + 1, y - 26, 3, 3); ctx.fillRect(x - 1.5, y - 25.5, 3, 2);
    } else {
      poly(ctx, [[-5, -25], [5, -25], [4, -28], [-3, -28]], x, y, th.color, OUT);
    }
    // kropki celowania
    for (let i = 0; i < 5; i++) {
      const r = 16 + i * 11;
      ctx.globalAlpha = 0.7 - i * 0.12;
      ctx.fillStyle = th.color;
      ctx.fillRect(x + hx * r - 1, y - 14 + hy * r - 1, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  function drawBanana(ctx, b) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot);
    ctx.strokeStyle = 'rgba(255,210,63,0.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 4.5, -1.1, 1.1); ctx.stroke();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 4.5, -1.1, 1.1); ctx.stroke();
    ctx.fillStyle = '#8a5a2a'; ctx.fillRect(4, -1, 2, 2);
    ctx.restore();
  }

  // --- ikony rysowane w kodzie: zwierzęta, krajobrazy i flagi ---

  function drawFlagStripes(ctx, x, y, w, h, colors, dir) {
    const n = colors.length;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = colors[i];
      if (dir === 'v') ctx.fillRect(x + w * i / n, y, w / n + 0.5, h);
      else ctx.fillRect(x, y + h * i / n, w, h / n + 0.5);
    }
  }

  // flagi obsługiwane przez drawFlag (pytania z geo_data.js muszą trzymać się tej listy)
  const FLAG_KEYS = ['polska', 'francja', 'wlochy', 'hiszpania', 'niemcy', 'brytania', 'portugalia', 'rosja', 'japonia', 'chiny', 'indie', 'usa', 'kanada', 'brazylia', 'australia', 'egipt'];

  function drawFlag(ctx, key, x, y) {
    const w = 26, h = 17, fx = x, fy = y + 1;
    ctx.fillStyle = '#120e18'; ctx.fillRect(fx - 1, fy - 1, w + 2, h + 2);
    if (key === 'hiszpania') {
      drawFlagStripes(ctx, fx, fy, w, h / 4, ['#ce1126'], 'h');
      drawFlagStripes(ctx, fx, fy + h / 4, w, h / 2, ['#f0c020'], 'h');
      drawFlagStripes(ctx, fx, fy + 3 * h / 4, w, h / 4, ['#ce1126'], 'h');
    } else if (key === 'japonia') {
      ctx.fillStyle = '#f4f4f4'; ctx.fillRect(fx, fy, w, h);
      ctx.fillStyle = '#ce1126'; ctx.beginPath(); ctx.arc(fx + w / 2, fy + h / 2, 4.5, 0, Math.PI * 2); ctx.fill();
    } else if (key === 'chiny') {
      ctx.fillStyle = '#de2910'; ctx.fillRect(fx, fy, w, h);
      ctx.fillStyle = '#ffde00';
      poly(ctx, [[4, 3], [5.4, 6.4], [8.8, 6.5], [6.1, 8.6], [7.1, 11.9], [4, 9.9], [0.9, 11.9], [1.9, 8.6], [-0.8, 6.5], [2.6, 6.4]].map(p => [p[0] + 4, p[1] + 3]), fx, fy, '#ffde00', null);
    } else if (key === 'usa') {
      for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#f4f4f4' : '#b22234'; ctx.fillRect(fx, fy + h * i / 7, w, h / 7 + 0.5); }
      ctx.fillStyle = '#3c3b6e'; ctx.fillRect(fx, fy, w * 0.42, h * 4 / 7);
      ctx.fillStyle = '#fff';
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) ctx.fillRect(fx + 3 + c * 3, fy + 2 + r * 3, 1, 1);
    } else if (key === 'brytania') {
      ctx.fillStyle = '#012169'; ctx.fillRect(fx, fy, w, h);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + w, fy + h); ctx.moveTo(fx + w, fy); ctx.lineTo(fx, fy + h); ctx.stroke();
      ctx.strokeStyle = '#ce1126'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + w, fy + h); ctx.moveTo(fx + w, fy); ctx.lineTo(fx, fy + h); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(fx + w / 2, fy); ctx.lineTo(fx + w / 2, fy + h); ctx.moveTo(fx, fy + h / 2); ctx.lineTo(fx + w, fy + h / 2); ctx.stroke();
      ctx.strokeStyle = '#ce1126'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(fx + w / 2, fy); ctx.lineTo(fx + w / 2, fy + h); ctx.moveTo(fx, fy + h / 2); ctx.lineTo(fx + w, fy + h / 2); ctx.stroke();
    } else if (key === 'kanada') {
      drawFlagStripes(ctx, fx, fy, w / 4, h, ['#d52b1e'], 'v');
      drawFlagStripes(ctx, fx + w * 3 / 4, fy, w / 4, h, ['#d52b1e'], 'v');
      ctx.fillStyle = '#f4f4f4'; ctx.fillRect(fx + w / 4, fy, w / 2, h);
      poly(ctx, [[13, 2], [15, 6], [17, 7], [15.5, 9], [16.5, 13], [13, 11], [9.5, 13], [10.5, 9], [9, 7], [11, 6]], fx, fy, '#d52b1e', null);
    } else if (key === 'brazylia') {
      ctx.fillStyle = '#009c3b'; ctx.fillRect(fx, fy, w, h);
      poly(ctx, [[13, 1], [24, 8.5], [13, 16], [2, 8.5]], fx, fy, '#ffdf00', null);
      ctx.fillStyle = '#002776'; ctx.beginPath(); ctx.arc(fx + 13, fy + 8.5, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(fx + 10, fy + 7, 6, 1);
    } else if (key === 'australia') {
      ctx.fillStyle = '#012169'; ctx.fillRect(fx, fy, w, h);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 10, fy + 7); ctx.moveTo(fx + 10, fy); ctx.lineTo(fx, fy + 7); ctx.stroke();
      ctx.strokeStyle = '#ce1126'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 10, fy + 7); ctx.moveTo(fx + 10, fy); ctx.lineTo(fx, fy + 7); ctx.moveTo(fx + 5, fy); ctx.lineTo(fx + 5, fy + 7); ctx.moveTo(fx, fy + 3.5); ctx.lineTo(fx + 10, fy + 3.5); ctx.stroke();
      ctx.fillStyle = '#fff';
      [[15, 4], [20, 7], [16, 11], [21, 12], [23, 4]].forEach(p => ctx.fillRect(fx + p[0], fy + p[1], 1.5, 1.5));
    } else if (key === 'portugalia') {
      drawFlagStripes(ctx, fx, fy, w * 0.4, h, ['#006600'], 'v');
      drawFlagStripes(ctx, fx + w * 0.4, fy, w * 0.6, h, ['#d4213d'], 'v');
      ctx.fillStyle = '#ffdf00'; ctx.beginPath(); ctx.arc(fx + w * 0.4, fy + h / 2, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d4213d'; ctx.fillRect(fx + w * 0.4 - 1, fy + h / 2 - 1, 2, 2);
    } else if (key === 'indie') {
      drawFlagStripes(ctx, fx, fy, w, h / 3, ['#ff9933'], 'h');
      drawFlagStripes(ctx, fx, fy + h / 3, w, h / 3, ['#f4f4f4'], 'h');
      drawFlagStripes(ctx, fx, fy + 2 * h / 3, w, h / 3, ['#138808'], 'h');
      ctx.strokeStyle = '#000080'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(fx + w / 2, fy + h / 2, 2.5, 0, Math.PI * 2); ctx.stroke();
    } else {
      const simple = {
        polska: ['#f4f4f4', '#d4213d'], niemcy: ['#1a1a1a', '#d4213d', '#f0c020'], rosja: ['#f4f4f4', '#0039a6', '#d52b1e'],
        egipt: ['#ce1126', '#f4f4f4', '#1a1a1a'], francja: ['#0055A4', '#f4f4f4', '#EF4135'], wlochy: ['#009246', '#f4f4f4', '#CE2B37'],
      }[key] || ['#8aa4c8', '#fff4d6'];
      drawFlagStripes(ctx, fx, fy, w, h, simple, key === 'francja' || key === 'wlochy' ? 'v' : 'h');
    }
    ctx.strokeStyle = OUT; ctx.lineWidth = 1; ctx.strokeRect(fx, fy, w, h);
  }

  const ICONS = {
    kangur(ctx, x, y) {
      poly(ctx, [[6, 13], [10, 6], [15, 7], [17, 11], [14, 18], [8, 18]], x, y, '#c9913f', OUT);
      poly(ctx, [[10, 6], [15, 7], [13, 2], [10, 3]], x, y, '#c9913f', OUT);
      ctx.strokeStyle = '#a8723e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 6, y + 13); ctx.quadraticCurveTo(x + 1, y + 12, x, y + 17); ctx.stroke();
      ctx.fillStyle = '#1c1c28'; ctx.fillRect(x + 13, y + 4, 1.5, 1.5);
    },
    koala(ctx, x, y) {
      ctx.fillStyle = '#9aa3ad';
      ctx.beginPath(); ctx.arc(x + 7, y + 6, 3.2, 0, Math.PI * 2); ctx.arc(x + 19, y + 6, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 13, y + 10, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = OUT; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#1c1c28'; ctx.fillRect(x + 10, y + 8, 1.8, 1.8); ctx.fillRect(x + 15, y + 8, 1.8, 1.8);
      ctx.fillRect(x + 12, y + 11, 2.5, 3);
    },
    panda(ctx, x, y) {
      ctx.fillStyle = '#f0f0f0';
      ctx.beginPath(); ctx.arc(x + 13, y + 10, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = OUT; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#1c1c28';
      ctx.beginPath(); ctx.arc(x + 7, y + 4, 2.6, 0, Math.PI * 2); ctx.arc(x + 19, y + 4, 2.6, 0, Math.PI * 2); ctx.fill();
      poly(ctx, [[8, 8], [12, 8], [11, 12]], x, y, '#1c1c28', null);
      poly(ctx, [[14, 8], [18, 8], [15, 12]], x, y, '#1c1c28', null);
      ctx.fillRect(x + 12, y + 12, 2.5, 2);
    },
    lew(ctx, x, y) {
      ctx.fillStyle = '#a8642c';
      ctx.beginPath(); ctx.arc(x + 13, y + 10, 7, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        poly(ctx, [[13 + Math.cos(a) * 8, 10 + Math.sin(a) * 8], [13 + Math.cos(a + 0.3) * 7, 10 + Math.sin(a + 0.3) * 7], [13 + Math.cos(a - 0.2) * 7, 10 + Math.sin(a - 0.2) * 7]], x, y, '#a8642c', null);
      }
      ctx.fillStyle = '#d9a85f';
      ctx.beginPath(); ctx.arc(x + 13, y + 10, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1c1c28'; ctx.fillRect(x + 11, y + 9, 1.5, 1.5); ctx.fillRect(x + 14, y + 9, 1.5, 1.5);
      ctx.fillRect(x + 12, y + 12, 2.5, 1.5);
    },
    zebra(ctx, x, y) {
      poly(ctx, [[5, 8], [12, 4], [19, 6], [21, 12], [16, 17], [8, 17], [4, 13]], x, y, '#f0f0f0', OUT);
      ctx.strokeStyle = '#1c1c28'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + 9 + i * 4, y + 5); ctx.lineTo(x + 8 + i * 4, y + 16); ctx.stroke(); }
      poly(ctx, [[19, 6], [24, 3], [23, 8]], x, y, '#f0f0f0', OUT);
    },
    pingwin(ctx, x, y) {
      poly(ctx, [[8, 4], [18, 4], [19, 13], [13, 18], [7, 13]], x, y, '#1c1c28', OUT);
      poly(ctx, [[10, 8], [16, 8], [15, 14], [13, 16], [11, 14]], x, y, '#f0f0f0', null);
      poly(ctx, [[12, 5], [14, 5], [13, 7]], x, y, '#ff9f1c', null);
      ctx.fillStyle = '#ff9f1c'; ctx.fillRect(x + 10, y + 17, 2, 2); ctx.fillRect(x + 14, y + 17, 2, 2);
    },
    lama(ctx, x, y) {
      poly(ctx, [[6, 10], [15, 10], [17, 17], [13, 17], [13, 12], [9, 12], [9, 17], [5, 17]], x, y, '#d9c9a8', OUT);
      poly(ctx, [[15, 10], [19, 3], [22, 3], [23, 6], [20, 8], [19, 12], [16, 12]], x, y, '#d9c9a8', OUT);
      ctx.fillStyle = '#1c1c28'; ctx.fillRect(x + 21, y + 4, 1.5, 1.5);
      ctx.fillStyle = '#a8723e'; ctx.fillRect(x + 8, y + 10, 8, 1.5);
    },
    wyspa(ctx, x, y) {
      poly(ctx, [[4, 14], [22, 14], [19, 17], [7, 17]], x, y, '#e8d9a8', OUT);
      poly(ctx, [[7, 14], [19, 14], [17, 11], [9, 11]], x, y, '#4cd23c', OUT);
      ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 13, y + 11); ctx.lineTo(x + 13, y + 4); ctx.stroke();
      ctx.fillStyle = '#4cd23c';
      poly(ctx, [[13, 2], [17, 5], [13, 5]], x, y, '#4cd23c', null);
      poly(ctx, [[13, 2], [9, 5], [13, 5]], x, y, '#4cd23c', null);
    },
    grenlandia(ctx, x, y) {
      ctx.fillStyle = '#223250'; ctx.fillRect(x + 2, y + 2, 22, 16);
      poly(ctx, [[6, 6], [18, 4], [20, 10], [14, 15], [7, 12]], x, y, '#e8eef4', OUT);
      ctx.fillStyle = '#b8c4d0'; ctx.fillRect(x + 10, y + 8, 3, 2); ctx.fillRect(x + 15, y + 6, 2, 2);
    },
    pustynia(ctx, x, y) {
      ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.arc(x + 21, y + 5, 3, 0, Math.PI * 2); ctx.fill();
      poly(ctx, [[3, 14], [12, 8], [21, 14]], x, y, '#e8b06a', OUT);
      poly(ctx, [[8, 18], [16, 12], [23, 18]], x, y, '#d9a85f', OUT);
    },
    las(ctx, x, y) {
      [[6, 0], [13, -2], [20, 0]].forEach((p, i) => poly(ctx, [[p[0], p[1] + 6], [p[0] + 4, p[1] + 14], [p[0] - 4, p[1] + 14]], x, y, i === 1 ? '#4cd23c' : '#2e9a3a', OUT));
      ctx.fillStyle = '#8a5a2a';
      ctx.fillRect(x + 5, y + 14, 2, 4); ctx.fillRect(x + 12, y + 12, 2, 6); ctx.fillRect(x + 19, y + 14, 2, 4);
    },
    gora(ctx, x, y) {
      poly(ctx, [[2, 17], [13, 1], [24, 17]], x, y, '#8a8aa0', OUT);
      poly(ctx, [[13, 1], [17, 8], [13, 7], [9, 8]], x, y, '#f0f4f8', null);
    },
    rafa(ctx, x, y) {
      ctx.fillStyle = '#2a6b8a'; ctx.fillRect(x + 2, y + 2, 22, 16);
      ctx.strokeStyle = '#ff6ba8'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 17); ctx.lineTo(x + 6, y + 10); ctx.moveTo(x + 6, y + 12); ctx.lineTo(x + 3, y + 9);
      ctx.moveTo(x + 13, y + 17); ctx.lineTo(x + 13, y + 7); ctx.moveTo(x + 13, y + 10); ctx.lineTo(x + 17, y + 6); ctx.moveTo(x + 13, y + 12); ctx.lineTo(x + 9, y + 9);
      ctx.moveTo(x + 20, y + 17); ctx.lineTo(x + 20, y + 11);
      ctx.stroke();
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 19, y + 8, 2, 2);
    },
    wieza(ctx, x, y) {
      ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 13, y + 1); ctx.lineTo(x + 20, y + 18); ctx.moveTo(x + 13, y + 1); ctx.lineTo(x + 6, y + 18); ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x + 8, y + 12); ctx.lineTo(x + 18, y + 12); ctx.moveTo(x + 10, y + 7); ctx.lineTo(x + 16, y + 7); ctx.moveTo(x + 11, y + 15); ctx.lineTo(x + 15, y + 15); ctx.stroke();
      ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x + 5, y + 17, 16, 2);
    },
    biegun(ctx, x, y) {
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#f4f4f4' : '#d4213d'; ctx.fillRect(x + 11, y + 2 + i * 2.7, 3, 2.7); }
      poly(ctx, [[14, 2], [22, 5], [14, 8]], x, y, '#32c8d0', OUT);
      ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x + 9, y + 17, 7, 2);
    },
  };

  function drawQuestion(ctx) {
    if (!q) return;
    if (q.flag) drawFlag(ctx, q.flag, 8, 13);
    else if (q.icon && ICONS[q.icon]) {
      ctx.fillStyle = '#120e18'; ctx.fillRect(7, 12, 28, 22);
      ctx.strokeStyle = OUT; ctx.lineWidth = 1; ctx.strokeRect(7.5, 12.5, 27, 21);
      ICONS[q.icon](ctx, 8, 13);
    }
    const tx = q.flag || (q.icon && ICONS[q.icon]) ? 42 : 8;
    drawText(ctx, q.q, (tx + W) / 2, 18, 9, '#fff4d6', 'center');
  }

  function drawHUD(ctx) {
    drawText(ctx, 'MAPA ' + Math.min(idx + 1, ROUNDS) + '/' + ROUNDS, 6, 3, 8, '#ffd23f');
    drawText(ctx, 'dobrze: ' + right + ' (trzeba ' + WIN + ')', W - 6, 3, 8, '#fff4d6', 'right');
    const bw = 13, bx = Math.round(W / 2 - ROUNDS * bw / 2);
    for (let i = 0; i < ROUNDS; i++) {
      ctx.fillStyle = '#130d22'; ctx.fillRect(bx + i * bw, 4, bw - 2, 6);
      ctx.fillStyle = markList[i] === 'ok' ? '#7fff9a' : markList[i] === 'miss' ? '#ff7f7f' : i === idx && phase !== 'end' ? '#fff4d6' : '#3b3158';
      ctx.fillRect(bx + i * bw + 1, 5, bw - 4, 4);
    }
    if (hintOn && phase !== 'end') {
      ctx.fillStyle = 'rgba(19,13,34,0.85)'; ctx.fillRect(16, 167, W - 32, 13);
      if (revealed) drawText(ctx, msg, W / 2, 169, 8, '#ffd23f', 'center');
      else drawText(ctx, 'Podpowiedź: ' + q.hint, W / 2, 169, 8, '#ffd23f', 'center');
    }
    if (phase === 'ask' && askT < 6 * 60) drawText(ctx, 'czas: ' + Math.ceil(askT / 60), W - 6, 13, 8, '#ff9f9f', 'right');
    if (t < 600 && !ready && phase !== 'end') {
      const two = throwers.length > 1;
      drawText(ctx, two ? 'P1: A D celują, C rzuca    P2: strzałki celują, kropka rzuca' : 'A D celują, C rzuca bananem', W / 2, 202, 7, '#9a9ab0', 'center');
    }
  }

  function drawLedge(ctx) {
    poly(ctx, [[0, 194], [W, 194], [W, 216], [0, 216]], 0, 0, '#1a1410', null);
    ctx.fillStyle = '#3a2c22'; ctx.fillRect(0, 194, W, 3);
    ctx.fillStyle = '#8a6a3a'; ctx.fillRect(0, 194, W, 1);
    poly(ctx, [[40, 197], [120, 197], [96, 207], [52, 207]], 0, 0, '#241a14', null);
    poly(ctx, [[230, 197], [330, 197], [300, 205], [250, 206]], 0, 0, '#241a14', null);
    poly(ctx, [[150, 197], [190, 197], [176, 203], [158, 203]], 0, 0, '#2a2030', null);
  }

  function readyCard(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(40, 46, W - 80, 122);
    drawText(ctx, 'MAPA ŚWIATA', W / 2, 54, 16, '#ffd23f', 'center');
    drawText(ctx, 'Odpowiadaj bananem: traf we właściwy', W / 2, 78, 8, '#fff', 'center');
    drawText(ctx, 'kontynent albo w bąbel z nazwą!', W / 2, 90, 8, '#fff', 'center');
    drawText(ctx, ROUNDS + ' pytań, ' + WIN + ' dobre = 5 prezentów', W / 2, 106, 8, '#7fff9a', 'center');
    drawText(ctx, 'P1: A D celują, C rzuca', W / 2, 124, 8, '#ffd23f', 'center');
    if (throwers.length > 1) drawText(ctx, 'P2: strzałki celują, kropka rzuca', W / 2, 136, 8, '#7fd6ff', 'center');
    drawText(ctx, 'Błąd nie kosztuje tortu. Masz dwie próby na pytanie.', W / 2, 154, 8, '#ccc', 'center');
  }

  function endCard(ctx) {
    const won = end > 0;
    ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(48, 60, W - 96, 98);
    if (won) {
      drawText(ctx, 'WYGRANA!', W / 2, 70, 16, '#7fff9a', 'center');
      drawText(ctx, 'Dobrze: ' + right + ' z ' + ROUNDS, W / 2, 98, 8, '#fff', 'center');
      drawText(ctx, result && result.first ? '+5 PREZENTÓW!' : 'Prezenty już odebrane', W / 2, 112, 8, '#ffd23f', 'center');
      if (end < 90) drawText(ctx, 'Za chwilę wrócisz do jaskini...', W / 2, 136, 8, '#ccc', 'center');
    } else {
      drawText(ctx, 'Spróbuj jeszcze raz!', W / 2, 70, 14, '#ff9f9f', 'center');
      drawText(ctx, 'Dobrze: ' + right + ' z ' + ROUNDS + ' (trzeba ' + WIN + ')', W / 2, 98, 8, '#fff', 'center');
      drawText(ctx, 'Rzuć bananem - nowa mapa', W / 2, 116, 8, '#ffd23f', 'center');
      drawText(ctx, 'Albo za chwilę wrócisz do jaskini', W / 2, 130, 8, '#ccc', 'center');
      drawText(ctx, String(Math.ceil(-end / 60)), W / 2, 144, 8, '#8a8aa0', 'center');
    }
  }

  function draw(ctx) {
    ctx.save();
    if (shake > 0) ctx.translate(Math.round(Math.sin(t * 1.9) * shake / 2), 0);
    ctx.fillStyle = '#120e18'; ctx.fillRect(-8, -8, W + 16, H + 16);
    // tło jaskini: ciemne kubistyczne odłamki
    poly(ctx, [[0, 0], [70, 0], [30, 60], [0, 40]], 0, 0, '#1a1420', null);
    poly(ctx, [[W, 0], [W - 80, 0], [W - 40, 70], [W, 30]], 0, 0, '#1a1420', null);
    poly(ctx, [[0, H], [60, H], [20, H - 50]], 0, 0, '#171221', null);
    poly(ctx, [[W, H], [W - 70, H], [W - 30, H - 46]], 0, 0, '#171221', null);
    drawMap(ctx);
    drawBubbles(ctx);
    drawLedge(ctx);
    throwers.forEach(th => drawMonkey(ctx, th));
    bananas.forEach(b => drawBanana(ctx, b));
    for (const p of pops) { ctx.globalAlpha = Math.min(1, p.life / 20); ctx.fillStyle = p.c; ctx.fillRect(p.x - 1, p.y - 1, 2.5, 2.5); }
    ctx.globalAlpha = 1;
    drawQuestion(ctx);
    drawHUD(ctx);
    if (ready) readyCard(ctx);
    if (phase === 'end') endCard(ctx);
    ctx.restore();
  }

  return {
    start, update, draw, throwBanana, inPoly, hitPanel, shotBlocked, pickQuestions,
    continents: CONTINENTS, ROUNDS, WIN, TRIES, READY_T, RETRY_T, WON_T, ASK_T, MAP, LEDGE_Y, BUBBLE_SLOTS,
    spots1: SPOTS_1P, spots2: SPOTS_2P, iconKeys: Object.keys(ICONS), flagList: FLAG_KEYS,
    get q() { return q; }, get phase() { return phase; }, get idx() { return idx; },
    get right() { return right; }, get marks() { return markList; }, get bubbles() { return bubbles; },
    get throwers() { return throwers; }, get bananas() { return bananas; }, get pops() { return pops; },
    get ready() { return ready; }, get end() { return end; }, get hintOn() { return hintOn; },
    get tries() { return tries; }, get revealed() { return revealed; }, get askT() { return askT; }, get flash() { return flash; },
    get firstPrize() { return !!(result && result.first); },
  };
})();
