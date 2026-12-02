// Pytania podgry „Tort na ułamki” (docs/podgry.md „Podgra 7”): czysta logika bez rysowania i DOM.
// Pięć pytań rosnących w trudności (łatwe, średnie, trudne). Dwa rodzaje:
//   pick    zaznacz k kawałków okrągłego tortu o n kawałkach (n od 2 do 12)
//   choice  wybierz jedną z trzech odpowiedzi (porównanie, dodawanie, procenty, zadania słowne)
// Każde pytanie niesie też dane do sprawdzenia: `ans` (wartość poprawnej odpowiedzi) i `vals`.
const FractionData = (() => {
  const COUNT = 5, WIN = 4;
  const PLAN = [
    { tier: 0, kind: 'pick' }, { tier: 0, kind: 'choice' },
    { tier: 1, kind: 'pick' }, { tier: 1, kind: 'choice' },
    { tier: 2, kind: null },
  ];

  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const lcm = (a, b) => a * b / gcd(a, b);
  const plural = n => (n === 1 ? 'kawałek' : n % 10 >= 2 && n % 10 <= 4 && (n < 10 || n > 20) ? 'kawałki' : 'kawałków');
  const F = (num, den) => { const g = gcd(num, den), a = num / g, b = den / g; return { s: b === 1 ? String(a) : a + '/' + b, v: num / den }; };
  const N = x => ({ s: String(x), v: x });
  const SAME = { s: 'tyle samo', v: -1 };
  const same = (a, b) => Math.abs(a.v - b.v) < 1e-9;
  const pick = (arr, rand) => arr[Math.floor(rand() * arr.length)];
  function shuffle(arr, rand) {
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  }
  const pctFrac = p => { const g = gcd(p, 100); return [p / g, 100 / g]; };
  const whyFrac = (num, den, n) => num + '/' + den + ' z ' + n + ' kawałków: ' + n + ' : ' + den + ' = ' + n / den + (num > 1 ? ', razy ' + num + ' = ' + n * num / den : '') + '.';

  function choice(tier, key, lines, correct, wrong, why, bars, rand) {
    const opts = [correct];
    for (const w of wrong) if (opts.length < 3 && opts.every(o => !same(o, w))) opts.push(w);
    if (opts.length < 3) throw new Error('Za mało odpowiedzi do wyboru: ' + key);
    shuffle(opts, rand);
    return {
      kind: 'choice', tier, key, lines, n: 0, k: 0, options: opts.map(o => o.s), vals: opts.map(o => o.v),
      answer: opts.indexOf(correct), ans: correct.v, hint: why, solution: why, bars,
    };
  }

  function pickQ(tier, key, lines, n, k, why, bars) {
    return {
      kind: 'pick', tier, key, lines, n, k, options: [], vals: [], answer: -1, ans: k / n,
      hint: why, solution: why + ' Razem ' + k + ' ' + plural(k) + '.', bars,
    };
  }

  // jedno pytanie z jednej wartości ułamka na torcie o n kawałkach
  const simplePick = (tier, num, den, ns) => ({ tier, kind: 'pick', make: r => {
    const n = pick(ns, r);
    return pickQ(tier, 'p' + num + '/' + den + '@' + n, ['Zaznacz ' + num + '/' + den + ' tortu'], n, n * num / den, whyFrac(num, den, n), [[num, den]]);
  } });

  const percentPick = (tier, list) => ({ tier, kind: 'pick', make: r => {
    const [p, n] = pick(list, r), [a, b] = pctFrac(p), k = n * p / 100;
    return pickQ(tier, 'pc' + p + '@' + n, ['Zaznacz ' + p + '% tortu'], n, k, p + '% to ' + a + '/' + b + '. ' + whyFrac(a, b, n), [[a, b]]);
  } });

  const compare = (tier, pool) => ({ tier, kind: 'choice', make: r => {
    let [a, b, c, d] = pick(pool, r);
    if (r() < 0.5) [a, b, c, d] = [c, d, a, b];
    const x = F(a, b), y = F(c, d), big = x.v > y.v ? x : y, small = x.v > y.v ? y : x;
    return choice(tier, 'c' + Math.min(a / b, c / d).toFixed(3) + (a / b < c / d ? '<' : '>'),
      ['Co jest większe: ' + a + '/' + b + ' czy ' + c + '/' + d + '?'],
      { s: big === x ? a + '/' + b : c + '/' + d, v: big.v },
      [{ s: small === x ? a + '/' + b : c + '/' + d, v: small.v }, SAME],
      'Zamień na wspólny mianownik albo narysuj paski: większy ma ' + (x.v > y.v ? a + '/' + b : c + '/' + d) + '.',
      [[a, b], [c, d]], r);
  } });

  const addFrac = (tier, list, sameDen) => ({ tier, kind: 'choice', make: r => {
    let a, b, c, d;
    if (sameDen) {
      b = d = pick([4, 5, 6, 8, 10], r);
      a = 1 + Math.floor(r() * (b - 2)); c = 1 + Math.floor(r() * (b - 1 - a));
    } else [a, b, c, d] = pick(list, r);
    const L = lcm(b, d), s = a * L / b + c * L / d;
    const wrong = [F(a + c, b + d), F(s + 1, L), F(s - 1 > 0 ? s - 1 : s + 2, L), F(s, L * 2), F(s + 2, L)].filter(w => w.v <= 1);
    return choice(tier, 'a' + a + '/' + b + '+' + c + '/' + d, [a + '/' + b + ' + ' + c + '/' + d + ' = ?'],
      F(s, L), wrong,
      b === d ? 'Mianowniki są takie same: dodaj liczniki, ' + a + ' + ' + c + ' = ' + (a + c) + ', mianownik zostaje ' + b + '.'
        : 'Wspólny mianownik ' + L + ': ' + a * L / b + '/' + L + ' + ' + c * L / d + '/' + L + ' = ' + s + '/' + L + '.',
      [[a, b], [c, d]], r);
  } });

  const TEMPLATES = [
    simplePick(0, 1, 2, [4, 6, 8, 10]), simplePick(0, 1, 4, [4, 8, 12]), simplePick(0, 1, 3, [3, 6, 9, 12]), simplePick(0, 3, 4, [4, 8, 12]),
    compare(0, [[1, 2, 1, 4], [1, 2, 1, 3], [3, 4, 1, 4], [2, 3, 1, 3]]),
    { tier: 0, kind: 'choice', make: r => {
      const [p, wr] = pick([[50, [[1, 4], [3, 4], [1, 3]]], [25, [[1, 2], [1, 3], [3, 4]]], [75, [[1, 4], [2, 3], [1, 2]]]], r);
      const [a, b] = pctFrac(p);
      return choice(0, 'pct' + p, [p + '% tortu to:'], F(a, b), wr.map(w => F(w[0], w[1])),
        p + '% to ' + p + ' ze 100, czyli ' + a + '/' + b + '.', [[a, b]], r);
    } },

    { tier: 1, kind: 'pick', make: r => {
      const den = pick([5, 6, 7, 8, 9, 10, 12], r), num = 2 + Math.floor(r() * (den - 3));
      return pickQ(1, 'f' + num + '/' + den, ['Zaznacz ' + num + '/' + den + ' tortu'], den, num,
        'Tort ma ' + den + ' kawałków, każdy to 1/' + den + '. Weź ' + num + '.', [[num, den]]);
    } },
    simplePick(1, 2, 3, [6, 9, 12]), simplePick(1, 5, 6, [6, 12]), simplePick(1, 3, 5, [5, 10]),
    percentPick(1, [[25, 8], [25, 12], [75, 8], [75, 12], [50, 10]]),
    compare(1, [[1, 3, 1, 4], [1, 5, 1, 6], [2, 3, 3, 4], [3, 5, 1, 2], [5, 8, 1, 2], [2, 3, 5, 8], [3, 4, 4, 5]]),
    addFrac(1, null, true),
    { tier: 1, kind: 'choice', make: r => {
      const n = pick([6, 8, 10, 12], r), e = 2 + Math.floor(r() * (n - 4));
      return choice(1, 'e' + e + '/' + n, ['Tort ma ' + n + ' kawałków. Ostry zjadł ' + e + '.', 'Jaka to część tortu?'],
        F(e, n), [F(n - e, n), F(e, n - e), F(e + 1, n), F(e, n + 2)],
        'Zjedzone ' + e + ' z ' + n + ' kawałków to ' + e + '/' + n + (F(e, n).s !== e + '/' + n ? ', czyli po skróceniu ' + F(e, n).s : '') + '.', [[e, n]], r);
    } },

    percentPick(2, [[40, 10], [60, 10], [30, 10], [20, 10], [80, 10], [75, 12]]),
    { tier: 2, kind: 'pick', make: r => {
      const [a, b, c, d] = pick([[1, 2, 1, 4], [1, 2, 1, 3], [1, 3, 1, 6], [2, 3, 1, 6], [1, 4, 1, 3], [1, 2, 1, 6], [3, 4, 1, 6]], r);
      const L = lcm(b, d), s = a * L / b + c * L / d, n = 12, k = s * n / L;
      return pickQ(2, 'ap' + a + '/' + b + '+' + c + '/' + d, ['Zaznacz ' + a + '/' + b + ' + ' + c + '/' + d + ' tortu'], n, k,
        'Wspólny mianownik ' + L + ': razem ' + s + '/' + L + ' tortu, a tort ma ' + n + ' kawałków.', [[a, b], [c, d]]);
    } },
    { tier: 2, kind: 'pick', make: r => {
      const [a, b, n] = pick([[2, 3, 12], [3, 4, 8], [1, 2, 12], [5, 6, 12]], r), whole = n * a / b;
      return pickQ(2, 'hp' + a + '/' + b + '@' + n, ['Zaznacz połowę z ' + a + '/' + b + ' tortu'], n, whole / 2,
        a + '/' + b + ' tortu to ' + whole + ' kawałków, a połowa z tego to ' + whole / 2 + '.', [[a, b]]);
    } },
    addFrac(2, [[1, 2, 1, 4], [1, 3, 1, 6], [2, 3, 1, 6], [1, 2, 1, 3], [3, 4, 1, 8], [1, 4, 1, 3], [3, 5, 1, 10], [1, 2, 3, 8]], false),
    { tier: 2, kind: 'choice', make: r => {
      const [a, b] = pick([[3, 6], [2, 3], [3, 4], [4, 5], [1, 2]], r);
      return choice(2, 'h' + a + '/' + b, ['Połowa z ' + a + '/' + b + ' to:'], F(a, 2 * b),
        [F(a, b), F(2 * a, b), F(a, 3 * b), F(a + 1, 2 * b)].filter(w => w.v <= 1),
        'Połowa z ' + a + '/' + b + ' to ' + a + '/' + 2 * b + ' (kawałki robią się dwa razy mniejsze).', [[a, b], [a, 2 * b]], r);
    } },
    { tier: 2, kind: 'choice', make: r => {
      const [p, n] = pick([[25, 12], [75, 8], [40, 10], [75, 12], [30, 10], [60, 10]], r), ans = n * p / 100, [a, b] = pctFrac(p);
      return choice(2, 'pn' + p + '@' + n, [p + '% z ' + n + ' kawałków to ile kawałków?'], N(ans),
        [N(ans + 1), N(ans - 1), N(ans * 2), N(n - ans)].filter(w => w.v > 0),
        p + '% to ' + a + '/' + b + ', a ' + a + '/' + b + ' z ' + n + ' to ' + ans + '.', [[a, b]], r);
    } },
    { tier: 2, kind: 'choice', make: r => {
      const [a, b, c, d] = pick([[1, 4, 1, 3], [1, 2, 1, 4], [1, 3, 1, 6], [1, 4, 1, 2], [1, 6, 1, 3], [1, 2, 1, 6]], r);
      const n = 12, e1 = n * a / b, e2 = n * c / d, rest = n - e1 - e2;
      return choice(2, 'w' + a + '/' + b + ',' + c + '/' + d, ['Tort ma 12 kawałków. Ostry zjadł ' + a + '/' + b + ', a Curly ' + c + '/' + d + '.', 'Ile kawałków zostało?'],
        N(rest), [N(e1 + e2), N(n - e1), N(n - e2), N(rest + 1), N(rest - 1)].filter(w => w.v > 0),
        'Ostry zjadł ' + e1 + ', Curly ' + e2 + ', razem ' + (e1 + e2) + '. Zostało 12 - ' + (e1 + e2) + ' = ' + rest + '.', [[a, b], [c, d]], r);
    } },
  ];

  // rand: funkcja [0,1); avoid: zbiór kluczy z poprzedniego podejścia (unikamy ich, gdy jest wybór)
  function makeQuestions(rand, count, avoid) {
    const out = [], taken = new Set();
    for (let i = 0; i < (count || COUNT); i++) {
      const slot = PLAN[Math.min(i, PLAN.length - 1)];
      const pool = TEMPLATES.filter(t => t.tier === slot.tier && (!slot.kind || t.kind === slot.kind));
      let q = null;
      for (let tries = 0; tries < 40 && !q; tries++) {
        const c = pick(pool, rand).make(rand);
        if (!taken.has(c.key) && !(avoid && avoid.has(c.key) && tries < 30)) q = c;
      }
      if (!q) q = pick(pool, rand).make(rand);
      taken.add(q.key);
      out.push(q);
    }
    return out;
  }

  // numer kawałka (0..n-1, liczony od góry zgodnie z ruchem wskazówek, tacka obrócona o rot)
  // w punkcie (dx, dy) względem środka tortu; -1 poza tortem
  function sliceAt(dx, dy, n, R, rot) {
    if (dx * dx + dy * dy > R * R) return -1;
    const T = Math.PI * 2;
    let a = (Math.atan2(dy, dx) + Math.PI / 2 - (rot || 0)) % T;
    if (a < 0) a += T;
    return Math.min(n - 1, Math.floor(a / (T / n)));
  }

  // zawija tekst podpowiedzi do linii o najwyżej `max` znakach
  function wrap(text, max) {
    const lines = [];
    let cur = '';
    for (const w of text.split(' ')) {
      if (cur && (cur + ' ' + w).length > max) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  return { COUNT, WIN, PLAN, TEMPLATES, makeQuestions, sliceAt, wrap, plural, gcd, pctFrac };
})();
