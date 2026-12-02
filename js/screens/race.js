const Race = (() => {
  // Podgra 1 (docs/podgry.md): wyścig rowerowy z góry. Tor, okrążenia, jazda roweru i bot to funkcje bez dostępu do stanu gry,
  // żeby dało się je testować bez przeglądarki (zob. tests/race.test.js).
  const D = RACE_DATA;
  const ACC = 0.02, TURN = 0.052, GRIP = 0.8, BIKE_R = 4.5, SKIN_R = 6;
  const AIR_T = 26, BOOST_T = 70, SPIN_T = 36, BOT_V = 0.76;
  const READY = 240, FINISH_T = 150, SKIN_MAX = 3, SKIN_REGEN = 300, LIMIT = 90 * 60, RETRY_T = 240, RETRY_LOCK = 40;
  const NO_CTL = { left: false, right: false, gas: false, brake: false };

  // --- czysta logika ---

  function buildTrack(points, sub) {
    const m = points.length, pts = [];
    for (let i = 0; i < m; i++) {
      const p0 = points[(i + m - 1) % m], p1 = points[i], p2 = points[(i + 1) % m], p3 = points[(i + 2) % m];
      for (let k = 0; k < sub; k++) {
        const u = k / sub, u2 = u * u, u3 = u2 * u;
        const cr = j => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * u3);
        pts.push({ x: cr(0), y: cr(1), s: 0, tx: 1, ty: 0 });
      }
    }
    const n = pts.length;
    let s = 0;
    for (let i = 0; i < n; i++) {
      pts[i].s = s;
      const b = pts[(i + 1) % n];
      s += Math.hypot(b.x - pts[i].x, b.y - pts[i].y);
    }
    for (let i = 0; i < n; i++) {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      pts[i].tx = (b.x - a.x) / l; pts[i].ty = (b.y - a.y) / l;
    }
    return { pts, n, len: s };
  }

  const wrapS = (track, s) => ((s % track.len) + track.len) % track.len;

  function indexAt(track, s) {
    const w = wrapS(track, s);
    let lo = 0, hi = track.n - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (track.pts[mid].s <= w) lo = mid; else hi = mid - 1;
    }
    return lo;
  }

  // punkt na torze w odległości s od linii startu, z przesunięciem lane w prawo od osi
  function posAt(track, s, lane) {
    const i = indexAt(track, s), j = (i + 1) % track.n, a = track.pts[i], b = track.pts[j];
    const seg = (j === 0 ? track.len : b.s) - a.s, u = seg > 0 ? (wrapS(track, s) - a.s) / seg : 0;
    let tx = a.tx + (b.tx - a.tx) * u, ty = a.ty + (b.ty - a.ty) * u;
    const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const off = lane || 0;
    return { x: a.x + (b.x - a.x) * u - ty * off, y: a.y + (b.y - a.y) * u + tx * off, tx, ty, a: Math.atan2(ty, tx), i };
  }

  // najbliższy punkt osi toru; z podpowiedzią hint szuka tylko w jej pobliżu. lat > 0: po prawej stronie jazdy
  function nearestOnTrack(track, x, y, hint) {
    let best = -1, bd = Infinity;
    const span = hint === undefined ? track.n : 14;
    for (let k = 0; k < span; k++) {
      const i = hint === undefined ? k : (hint - 7 + k + track.n * 2) % track.n, p = track.pts[i];
      const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d < bd) { bd = d; best = i; }
    }
    const p = track.pts[best];
    return { i: best, d: Math.sqrt(bd), lat: (x - p.x) * -p.ty + (y - p.y) * p.tx, s: p.s };
  }

  function arcDelta(track, from, to) {
    let d = track.pts[to].s - track.pts[from].s;
    if (d > track.len / 2) d -= track.len; else if (d < -track.len / 2) d += track.len;
    return d;
  }

  const lapOf = (prog, len, laps) => Math.min(laps, Math.max(1, Math.floor(prog / len) + 1));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function angleDiff(a, b) { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }

  // „gumka”: diff > 0 to przewaga bota nad graczem w pikselach toru. Bot z przewagą zwalnia, z tyłu przyspiesza (ale wyraźnie wolniej niż dobry gracz, żeby dało się wygrać za pierwszym lub drugim razem)
  const rubberBand = diff => clamp(0.98 - diff / 200, 0.75, 1.05);

  function buildWorld(track, data) {
    const at = (o, r) => { const p = posAt(track, o.f * track.len, o.lat); return { x: p.x, y: p.y, r, a: p.a, s: o.f * track.len, lat: o.lat }; };
    const umbrellas = data.umbrellas.map(o => at(o, 5.5));
    const puddles = data.puddles.map(o => at(o, o.r));
    const ramps = data.ramps.map(o => at(o, o.r));
    const solids = umbrellas.concat(data.dunes.map(d => ({ x: d.x, y: d.y, r: d.r })), data.palms.map(p => ({ x: p.x, y: p.y, r: 3.5 })));
    return { umbrellas, puddles, ramps, solids, avoid: umbrellas.concat(puddles) };
  }

  // wybór pasa jazdy bota: omija parasole, kałuże i (opcjonalnie) rywala z najbliższych 120 px
  function botLane(track, world, s, cur, rival) {
    const ahead = (rival ? world.avoid.concat([rival]) : world.avoid).filter(o => { const ds = wrapS(track, o.s - s); return ds < 120 || ds > track.len - 8; });
    if (!ahead.length) return cur;
    let best = cur, bs = -Infinity;
    for (const lane of [-9, -6, -3, 0, 3, 6, 9]) {
      const clear = Math.min(...ahead.map(o => Math.abs(lane - o.lat) - (o.r + BIKE_R + 1)));
      const score = clear - Math.abs(lane - cur) * 0.05;
      if (score > bs) { bs = score; best = lane; }
    }
    return best;
  }

  // sterowanie jak z klawiatury: lewo, prawo, gaz, hamulec. o.target to docelowa prędkość, o.lane pas
  function botControl(track, b, o) {
    const sp = Math.hypot(b.vx, b.vy), nr = nearestOnTrack(track, b.x, b.y, b.idx);
    const p = posAt(track, nr.s + 22 + sp * 20, o.lane || 0);
    const diff = angleDiff(Math.atan2(p.y - b.y, p.x - b.x), b.a);
    return { left: diff < -0.03, right: diff > 0.03, gas: sp < o.target && Math.abs(diff) < 1.1, brake: sp > o.target * 1.2 || Math.abs(diff) > 1.5 };
  }

  // jeden krok fizyki roweru: bezwładność (poślizg boczny gaśnie powoli), piasek i kałuża hamują
  function stepBike(b, ctl, surface) {
    if (b.spin > 0) { b.spin--; b.a += 0.3; ctl = NO_CTL; }
    if (b.air > 0) { b.air--; ctl = NO_CTL; }
    if (b.boost > 0) b.boost--;
    const hx = Math.cos(b.a), hy = Math.sin(b.a);
    let f = b.vx * hx + b.vy * hy, l = -b.vx * hy + b.vy * hx;
    const air = b.air > 0;
    const drag = air ? 0.995 : b.spin > 0 ? 0.93 : surface === 'sand' ? 0.955 : surface === 'puddle' ? 0.95 : 0.979;
    if (ctl.gas) f += ACC * (b.boost > 0 ? 1.3 : 1);
    if (ctl.brake) { f *= 0.93; if (f < 0.02) f = 0; }
    f *= drag; l *= air ? 0.99 : GRIP;
    const k = Math.min(1, Math.abs(f) / 0.35);
    b.a += ((ctl.right ? 1 : 0) - (ctl.left ? 1 : 0)) * TURN * k;
    const nx = Math.cos(b.a), ny = Math.sin(b.a);
    b.vx = f * nx - l * ny; b.vy = f * ny + l * nx;
    b.x += b.vx; b.y += b.vy;
  }

  function bumpCircle(b, cx, cy, r) {
    const dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy), min = r + BIKE_R;
    if (d >= min || d === 0) return false;
    const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
    b.x = cx + nx * min; b.y = cy + ny * min;
    if (vn < 0) { b.vx -= 1.5 * vn * nx; b.vy -= 1.5 * vn * ny; }
    if (vn < -0.12) { b.vx *= 0.75; b.vy *= 0.75; return true; }
    return false;
  }

  // --- rozgrywka ---

  const track = buildTrack(D.points, D.sub);
  const world = buildWorld(track, D);
  let bikes = [], skins = [], conf = [], pops = [];
  let t = 0, ready = 0, goT = 0, end = 0, finished = false, winner = null, finishT = 0, firstPrize = false, score = 0;
  let retry = 0, lock = 0, endWhy = '';
  let hintT = 0, crashStreak = 0, lastCrash = -9999, lastWhy = '';

  function makeBike(id, kind, bot, back, lane) {
    const p = posAt(track, track.len - back, lane);
    return {
      id, kind, bot, x: p.x, y: p.y, a: p.a, vx: 0, vy: 0, idx: p.i, prog: -back, air: 0, spin: 0, boost: 0, rampCd: 0,
      stock: 2, regen: 0, sand: false, puddle: false, lane: 0, skinCd: 0, hop: 0, done: false, color: kind === 'curly' ? '#d6402b' : '#e8993a',
    };
  }

  function start(game) {
    t = 0; ready = READY; goT = 0; end = 0; finished = false; winner = null; finishT = 0; firstPrize = false; score = 0;
    retry = 0; lock = 0; endWhy = '';
    hintT = 0; crashStreak = 0; lastCrash = -9999; skins = []; conf = []; pops = [];
    const two = game.players.length > 1;
    bikes = [makeBike('p1', 'curly', false, D.startBack[0].back, D.startBack[0].lat)];
    bikes.push(makeBike(two ? 'p2' : 'bot', 'prosty', !two, D.startBack[1].back, D.startBack[1].lat));
  }

  function leave(game) { game.exitMini(); }

  function surfaceOf(b) {
    if (b.air > 0) return 'air';
    if (world.puddles.some(p => Math.hypot(b.x - p.x, b.y - p.y) < p.r)) return 'puddle';
    return nearestOnTrack(track, b.x, b.y, b.idx).d > D.halfW ? 'sand' : 'track';
  }

  function dropSkin(b) {
    if (b.stock <= 0 || b.skinCd > 0 || b.air > 0) return;
    b.stock--; b.skinCd = 20;
    skins.push({ x: b.x - Math.cos(b.a) * 11, y: b.y - Math.sin(b.a) * 11, owner: b.id, rot: Engine.rand() * 6 });
    if (skins.length > 6) skins.shift();
    Audio_.play('puff');
  }

  function crash(b, why) {
    if (b.bot) return;
    if (t - lastCrash > 420) crashStreak = 0;
    lastCrash = t;
    if (++crashStreak >= 2) { hintT = 300; crashStreak = 0; lastWhy = why; }
  }

  function finish(game, w) {
    finished = true; winner = w; finishT = 0;
    const two = bikes.every(b => !b.bot);
    const won = !!w && (two || !w.bot);
    endWhy = won ? 'win' : w ? 'bot' : 'time';
    score = won ? Math.max(1, 300 - Math.round(t / 60)) : 0;
    firstPrize = game.awardMini('rowery', score, won);
    if (won) end = FINISH_T; else { end = -1; retry = RETRY_T; lock = RETRY_LOCK; }
    Audio_.play(won ? 'candle' : 'hurt');
  }

  function control(b, game, other) {
    if (b.done || finished) return NO_CTL;
    if (!b.bot) {
      if (Engine.hit(b.id, 'action')) dropSkin(b);
      return { left: Engine.held(b.id, 'left'), right: Engine.held(b.id, 'right'), gas: Engine.held(b.id, 'jump'), brake: Engine.held(b.id, 'down') };
    }
    const mult = rubberBand(b.prog - other.prog);
    let rival = null;
    if (other.prog > b.prog && other.prog - b.prog < 60) rival = { s: wrapS(track, other.prog), lat: nearestOnTrack(track, other.x, other.y, other.idx).lat, r: BIKE_R + 1 };
    b.lane = botLane(track, world, b.prog, b.lane, rival);
    const behind = b.prog - other.prog;
    if (behind > 6 && behind < 52 && Math.abs(b.x - other.x) + Math.abs(b.y - other.y) < 60 && Engine.rand() < 0.006) dropSkin(b);
    return botControl(track, b, { target: BOT_V * mult, lane: b.lane });
  }

  function step(game) {
    for (let i = 0; i < bikes.length; i++) {
      const b = bikes[i], other = bikes[1 - i];
      if (b.skinCd > 0) b.skinCd--;
      if (b.stock < SKIN_MAX && ++b.regen >= SKIN_REGEN) { b.regen = 0; b.stock++; }
      if (b.rampCd > 0) b.rampCd--;
      const surface = surfaceOf(b);
      const ctl = control(b, game, other);
      stepBike(b, ctl, surface);
      const air = b.air > 0;
      if (!air) {
        for (const o of world.solids) if (bumpCircle(b, o.x, o.y, o.r)) { Audio_.play('stomp'); crash(b, 'solid'); }
        if (surface === 'puddle' && !b.puddle) { b.puddle = true; crash(b, 'puddle'); Audio_.play('puff'); }
        if (surface !== 'puddle') b.puddle = false;
        const sand = surface === 'sand';
        if (sand && !b.sand) crash(b, 'sand');
        b.sand = sand;
        if (!b.rampCd) for (const r of world.ramps) if (Math.hypot(b.x - r.x, b.y - r.y) < r.r && Math.hypot(b.vx, b.vy) > 0.3) {
          b.air = AIR_T; b.boost = BOOST_T; b.rampCd = AIR_T + 30; b.vx *= 1.05; b.vy *= 1.05; Audio_.play('jump');
        }
        for (let k = skins.length - 1; k >= 0; k--) {
          const s = skins[k];
          if (s.owner === b.id || b.spin > 0) continue;
          if (Math.hypot(b.x - s.x, b.y - s.y) < SKIN_R + 2) {
            skins.splice(k, 1); b.spin = SPIN_T; b.vx *= 0.4; b.vy *= 0.4; Audio_.play('spin'); crash(b, 'skin');
          }
        }
      }
      b.x = clamp(b.x, 8, W - 8); b.y = clamp(b.y, 8, H - 8);
    }
    const a = bikes[0], c = bikes[1], dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < BIKE_R * 2 && a.air === 0 && c.air === 0) {
      const push = (BIKE_R * 2 - d) / 2, nx = dx / d, ny = dy / d;
      a.x -= nx * push; a.y -= ny * push; c.x += nx * push; c.y += ny * push;
      a.vx *= 0.985; a.vy *= 0.985; c.vx *= 0.985; c.vy *= 0.985;
    }
    for (const b of bikes) {
      const nr = nearestOnTrack(track, b.x, b.y, b.idx);
      b.prog += arcDelta(track, b.idx, nr.i);
      b.idx = nr.i;
      const lap = lapOf(b.prog, track.len, D.laps);
      if (lap > (b.lap || 1) && !b.bot) { Audio_.play('ding'); pops.push({ text: lap < D.laps ? 'Okrążenie ' + lap + '/' + D.laps : 'Ostatnie okrążenie!', life: 90 }); }
      b.lap = lap;
    }
    if (!finished) {
      const w = bikes.filter(b => b.prog >= D.laps * track.len).sort((p, q) => q.prog - p.prog)[0];
      if (w) { w.done = true; finish(game, w); }
    }
  }

  function update(game) {
    if (Engine.keyHit('Escape') && game.canSkip()) { leave(game); return; }
    if (ready > 0) {
      ready--;
      if (ready === 150 || ready === 100 || ready === 50) Audio_.play('slotstop');
      if (ready === 0) { goT = 50; Audio_.play('ding'); }
      return;
    }
    if (end < 0 && lock > 0) lock--;
    else if (end < 0 && bikes.some(b => !b.bot && Engine.hit(b.id, 'action'))) { start(game); return; }
    t += finished ? 0 : 1;
    if (goT > 0) goT--;
    if (hintT > 0) hintT--;
    for (const p of pops) p.life--;
    pops = pops.filter(p => p.life > 0);
    step(game);
    if (!finished && t >= LIMIT) finish(game, null);
    if (finished) {
      finishT++;
      if (finishT < 70 && winner) for (let i = 0; i < 2; i++) {
        const cols = ['#ff7fb0', '#ffd23f', '#7fd6ff', '#7fff9a', '#fff'];
        conf.push({ x: winner.x + (Engine.rand() - 0.5) * 20, y: winner.y - 6, vx: (Engine.rand() - 0.5) * 2.4, vy: -1 - Engine.rand() * 2, life: 50, c: cols[Math.floor(Engine.rand() * 5)] });
      }
      for (const c of conf) { c.x += c.vx; c.y += c.vy; c.vy += 0.08; c.life--; }
      conf = conf.filter(c => c.life > 0);
      for (const b of bikes) if (b.air === 0 && finishT > 0) { b.vx *= 0.96; b.vy *= 0.96; }
      if (end > 0 && --end === 0) leave(game);
      if (end < 0 && --retry <= 0) leave(game);
    }
  }

  function draw(ctx) { RaceDraw.draw(ctx, view()); }

  function view() {
    return {
      track, world, bikes, skins, conf, pops, t, ready, goT, end, finished, winner, finishT, firstPrize, score, hintT, hintWhy: lastWhy, retry, endWhy, limit: LIMIT,
      laps: D.laps, halfW: D.halfW, data: D, READY, FINISH_T, SKIN_MAX,
    };
  }

  return {
    start, update, draw, view,
    buildTrack, posAt, nearestOnTrack, arcDelta, lapOf, rubberBand, botControl, botLane, stepBike, buildWorld, angleDiff, indexAt,
    BOT_V, LIMIT, RETRY_T, RETRY_LOCK, READY, FINISH_T, halfW: D.halfW, laps: D.laps,
    get track() { return track; }, get world() { return world; }, get bikes() { return bikes; }, get skins() { return skins; },
    get t() { return t; }, get ready() { return ready; }, get end() { return end; }, get finished() { return finished; },
    get winner() { return winner; }, get retry() { return retry; }, get endWhy() { return endWhy; }, get firstPrize() { return firstPrize; }, get score() { return score; }, get hintT() { return hintT; },
  };
})();
