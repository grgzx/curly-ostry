// Solver pokoi-łamigłówek (czysta logika, bez DOM, Canvas i Game).
// PuzzleSolver.solve(model, state, opts) i PuzzleSolver.reachable(model, state, opts); kontrakt: patrz docs/lamiglowki.md,
// „Wykrywanie ślepego zaułka”. Szukanie wszerz po pchnięciach skrzyń; z każdego zestawu skrzyń liczymy
// flood-fillem komórki, w których może stanąć małpa.
const PuzzleSolver = (() => {
  function build(model, opts) {
    const b = model.bounds, g = model.goal || { x0: 1, y0: 1, x1: 0, y1: 0 };
    const ox = Math.min(b.x0, g.x0) - 2, oy = Math.min(b.y0, g.y0) - 2;
    const W = Math.max(b.x1, g.x1) + 2 - ox + 1, H = Math.max(b.y1, g.y1) + 2 - oy + 1;
    const n = W * H;
    const solid = new Uint8Array(n), haz = new Uint8Array(n), ins = new Uint8Array(n);
    for (let gy = 0; gy < H; gy++) {
      for (let gx = 0; gx < W; gx++) {
        const x = gx + ox, y = gy + oy, i = gy * W + gx;
        solid[i] = model.solid(x, y) ? 1 : 0;
        haz[i] = model.hazard && model.hazard(x, y) ? 1 : 0;
        const inB = x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
        const inG = x >= g.x0 && x <= g.x1 && y >= g.y0 && y <= g.y1;
        ins[i] = inB || inG ? 1 : 0;
      }
    }
    const idx = (x, y) => {
      const gx = x - ox, gy = y - oy;
      return gx < 0 || gy < 0 || gx >= W || gy >= H ? -1 : gy * W + gx;
    };
    const lenient = !!(opts && opts.lenient);
    const o = opts || {};
    // model.warps = [[[x, y], [x, y]], ...]: paired cells; wmap[cell] = partner cell (or -1)
    const wmap = new Int32Array(n).fill(-1);
    for (const [a, b] of model.warps || []) {
      const ia = idx(a[0], a[1]), ib = idx(b[0], b[1]);
      if (ia >= 0 && ib >= 0) { wmap[ia] = ib; wmap[ib] = ia; }
    }
    return {
      W, H, n, ox, oy, solid, haz, ins, idx, lenient, wmap,
      extraH: lenient ? (o.lenientH != null ? o.lenientH : 1) : 0,
      extraDx: lenient ? (o.lenientDx != null ? o.lenientDx : 1) : 0,
      plates: (model.plates || []).map(p => ({ i: idx(p.x, p.y), color: p.color })).filter(p => p.i >= 0),
      gates: (model.gates || []).map(gt => ({ color: gt.color, cells: gt.cells.map(c => idx(c[0], c[1])).filter(i => i >= 0) })),
      goal: g,
    };
  }

  function prepare(c, crates) {
    const occ = new Uint8Array(c.n), closed = new Uint8Array(c.n);
    for (const i of crates) occ[i] = 1;
    for (const gate of c.gates) {
      let open = false;
      for (const p of c.plates) if (p.color === gate.color && occ[p.i]) { open = true; break; }
      if (!open) for (const i of gate.cells) closed[i] = 1;
    }
    return { occ, closed };
  }

  function blocked(c, e, gx, gy) {
    if (gx < 0 || gy < 0 || gx >= c.W || gy >= c.H) return true;
    const i = gy * c.W + gx;
    return !c.ins[i] || c.solid[i] === 1 || e.closed[i] === 1 || e.occ[i] === 1;
  }

  function supported(c, e, gx, gy) {
    if (gx < 0 || gy < 0 || gx >= c.W || gy >= c.H) return true;
    const i = gy * c.W + gx;
    return c.solid[i] === 1 || e.closed[i] === 1 || e.occ[i] === 1;
  }

  // małpa (stopy w gx,gy, głowa wyżej) może tam być: wolne, bez kolców
  function fits(c, e, gx, gy) {
    if (blocked(c, e, gx, gy) || blocked(c, e, gx, gy - 1)) return false;
    return !c.haz[gy * c.W + gx] && !c.haz[(gy - 1) * c.W + gx];
  }

  // spadanie do podparcia; -1 = kolce albo wyjście poza pokój (ruch zabroniony)
  function fall(c, e, gx, gy) {
    while (!supported(c, e, gx, gy + 1)) {
      gy++;
      if (blocked(c, e, gx, gy) || c.haz[gy * c.W + gx]) return -1;
    }
    return gy;
  }

  // droga skoku po łuku: wierzchołek r kafli nad stopami startu (r >= h); lenient pomija komórkę głowy i dopuszcza wyższy łuk
  function arcOk(c, e, x, y, s, dx, h) {
    const free = (gx, gy) => !blocked(c, e, gx, gy) && !c.haz[gy * c.W + gx];
    const hd = c.lenient ? 0 : 1;
    const rmax = 2 + c.extraH;
    for (let r = Math.max(h, dx >= 3 ? 1 : 0); r <= rmax; r++) {
      let ok = true;
      for (let yy = y - r - hd; yy <= y - 2 && ok; yy++) if (!free(x, yy)) ok = false;
      for (let k = 1; k < dx && ok; k++) {
        for (let yy = y - r - hd; yy <= y - r; yy++) if (!free(x + s * k, yy)) { ok = false; break; }
      }
      for (let yy = y - r - hd; yy <= y - h && ok; yy++) if (!free(x + s * dx, yy)) ok = false;
      if (ok) return true;
    }
    return false;
  }

  function flood(c, e, sx, sy) {
    const seen = new Uint8Array(c.n), cells = [];
    if (!fits(c, e, sx, sy)) return { seen, cells };
    const fy = fall(c, e, sx, sy);
    if (fy < 0) return { seen, cells };
    const W = c.W, stack = [fy * W + sx];
    seen[stack[0]] = 1;
    const maxH = 2 + c.extraH;
    while (stack.length) {
      const cur = stack.pop();
      cells.push(cur);
      const x = cur % W, y = (cur / W) | 0;
      for (let s = -1; s <= 1; s += 2) {
        for (let h = 0; h <= maxH; h++) {
          const dmax = (h <= 1 ? 3 : 2) + c.extraDx;
          for (let dx = 1; dx <= dmax; dx++) {
            const tx = x + s * dx, ty = y - h;
            if (!fits(c, e, tx, ty)) continue;
            if (!(dx === 1 && h === 0)) {
              if (!c.lenient && !supported(c, e, tx, ty + 1)) continue;
              if (!arcOk(c, e, x, y, s, dx, h)) continue;
            }
            const ny = fall(c, e, tx, ty);
            if (ny < 0) continue;
            const ni = ny * W + tx;
            if (!seen[ni]) { seen[ni] = 1; stack.push(ni); }
          }
        }
      }
      const wp = c.wmap[cur];
      if (wp >= 0 && !e.occ[wp] && fits(c, e, wp % W, (wp / W) | 0)) {
        const ny = fall(c, e, wp % W, (wp / W) | 0);
        if (ny >= 0 && !seen[ny * W + (wp % W)]) { seen[ny * W + (wp % W)] = 1; stack.push(ny * W + (wp % W)); }
      }
    }
    return { seen, cells };
  }

  // grawitacja skrzyń po ruchu; null = skrzynia wpadła w kolce, poza pokój albo tkwi w zamkniętej kracie
  function settle(c, crates) {
    const W = c.W;
    for (let it = 0; it < 200; it++) {
      const e = prepare(c, crates);
      const order = crates.map((_, i) => i).sort((a, b) => crates[b] - crates[a]);
      let moved = false;
      for (const i of order) {
        const below = crates[i] + W;
        if (below >= c.n) return null;
        if (c.solid[below] || e.closed[below] || e.occ[below]) continue;
        if (c.haz[below] || !c.ins[below]) return null;
        e.occ[crates[i]] = 0;
        crates[i] = below;
        e.occ[below] = 1;
        moved = true;
      }
      if (!moved) {
        for (const i of crates) if (e.closed[i]) return null;
        return crates;
      }
    }
    return null;
  }

  function inGoal(c, i) {
    const x = (i % c.W) + c.ox, y = ((i / c.W) | 0) + c.oy, g = c.goal;
    return x >= g.x0 && x <= g.x1 && y >= g.y0 && y <= g.y1;
  }

  function toIdx(c, state) {
    const crates = state.crates.map(p => c.idx(p[0], p[1]));
    const p = c.idx(state.player.x, state.player.y);
    return { crates, player: p };
  }

  function solve(model, state, opts) {
    opts = opts || {};
    const c = build(model, opts);
    const maxStates = opts.maxStates || 200000;
    const W = c.W;
    const start = toIdx(c, state);
    const queue = [{ crates: start.crates, p: start.player, parent: null, move: null, depth: 0 }];
    const regions = new Map();
    let visited = 0;
    for (let qi = 0; qi < queue.length; qi++) {
      const node = queue[qi];
      const key = node.crates.slice().sort((a, b) => a - b).join(',');
      let list = regions.get(key);
      if (!list) { list = []; regions.set(key, list); }
      if (node.p >= 0 && list.some(s => s[node.p])) continue;
      if (++visited > maxStates) return { solvable: null, pushes: null, path: [], visited: visited - 1 };
      const e = prepare(c, node.crates);
      const fl = node.p >= 0 ? flood(c, e, node.p % W, (node.p / W) | 0) : { seen: new Uint8Array(c.n), cells: [] };
      list.push(fl.seen);
      for (const cell of fl.cells) {
        if (inGoal(c, cell)) {
          const path = [];
          for (let nd = node; nd.parent; nd = nd.parent) path.unshift(nd.move);
          return { solvable: true, pushes: path.length, path, visited };
        }
      }
      for (let i = 0; i < node.crates.length; i++) {
        const ci = node.crates[i];
        if (e.occ[ci - W]) continue;
        for (let dir = -1; dir <= 1; dir += 2) {
          if (!fl.seen[ci - dir]) continue;
          const to = ci + dir;
          if (!c.ins[to] || c.solid[to] || e.closed[to] || e.occ[to] || c.haz[to]) continue;
          let land = to;
          if (c.wmap[to] >= 0) {
            const q = c.wmap[to];
            if (e.occ[q]) continue;
            land = q;
            const q2 = q + dir;
            if (c.ins[q2] && !c.solid[q2] && !e.closed[q2] && !e.occ[q2] && !c.haz[q2]) land = q2;
          }
          const nc = node.crates.slice();
          nc[i] = land;
          const settled = settle(c, nc);
          if (!settled) continue;
          const e2 = prepare(c, settled);
          const gx = ci % W, gy = (ci / W) | 0;
          if (!fits(c, e2, gx, gy)) continue;
          const ny = fall(c, e2, gx, gy);
          if (ny < 0) continue;
          queue.push({ crates: settled, p: ny * W + gx, parent: node, move: { crate: i, dir }, depth: node.depth + 1 });
        }
      }
    }
    return { solvable: false, pushes: null, path: [], visited };
  }

  function reachable(model, state, opts) {
    const c = build(model, opts || {});
    const st = toIdx(c, state);
    const out = new Set();
    if (st.player < 0) return out;
    const fl = flood(c, prepare(c, st.crates), st.player % c.W, (st.player / c.W) | 0);
    for (const i of fl.cells) out.add(((i % c.W) + c.ox) + ',' + (((i / c.W) | 0) + c.oy));
    return out;
  }

  return { solve, reachable };
})();

if (typeof module !== 'undefined') module.exports = PuzzleSolver;
