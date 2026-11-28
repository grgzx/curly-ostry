// Podgra „Ciągi i wzory”: generator zadań. Czyste funkcje: to samo ziarno daje te same zadania.
// Zadanie: { kind, shown, ask, choices, correct, answer, hint, sig, ... } (kind: num, letter, shape, cipher).
// Każde zadanie ma dokładnie jedną poprawną odpowiedź: `check` sprawdza to osobno od generatora.
const PatternData = (() => {
  const ROUNDS = 8;
  const LETTERS = 'ABCDEFGHIJKL';
  const SHAPES = { o: 'koło', q: 'kwadrat', t: 'trójkąt', s: 'gwiazdka' };
  const SHAPE_IDS = Object.keys(SHAPES);

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, list) => list[Math.floor(r() * list.length)];
  const range = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  function shuffle(r, list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  }

  // Wszystkie następne wyrazy, jakie da się uzasadnić prostą regułą (różnica, iloraz, rosnące różnice, suma dwóch ostatnich).
  function candidates(seq) {
    const n = seq.length, out = new Set();
    if (n < 2) return out;
    const diffs = seq.slice(1).map((v, i) => v - seq[i]);
    if (diffs.every(d => d === diffs[0])) out.add(seq[n - 1] + diffs[0]);
    if (seq[0] !== 0 && seq[1] % seq[0] === 0) {
      const q = seq[1] / seq[0];
      if (q !== 1 && seq.every((v, i) => i === 0 || v === seq[i - 1] * q)) out.add(seq[n - 1] * q);
    }
    if (n >= 3) {
      const second = diffs.slice(1).map((d, i) => d - diffs[i]);
      if (second.every(d => d === second[0])) out.add(seq[n - 1] + diffs[n - 2] + second[0]);
      if (seq.every((v, i) => i < 2 || v === seq[i - 1] + seq[i - 2])) out.add(seq[n - 1] + seq[n - 2]);
    }
    return out;
  }

  function minPeriod(tokens) {
    for (let q = 1; q < tokens.length; q++) if (tokens.every((v, i) => i < q || v === tokens[i - q])) return q;
    return tokens.length;
  }

  // Najkrótszy początek ciągu, po którym reguła jest jednoznaczna.
  function fit(full, minShown) {
    for (let n = minShown; n <= 6 && n < full.length; n++) {
      const c = candidates(full.slice(0, n));
      if (c.size === 1 && c.has(full[n])) return n;
    }
    return -1;
  }

  function numChoices(r, count, shown, answer, extra) {
    const last = shown[shown.length - 1], prev = shown[shown.length - 2];
    const pool = [last + (last - prev), last * 2, last + prev, answer - 1, answer + 1, answer - 2, answer + 2, answer + 10, answer - 10].concat(extra || []);
    const wrong = [...new Set(pool)].filter(v => Number.isInteger(v) && v > 0 && v !== answer);
    return shuffle(r, shuffle(r, wrong).slice(0, count - 1).concat([answer]));
  }

  const NUM_RULES = [
    // 0: dodawanie stałej
    (r) => {
      const d = pick(r, [2, 3, 4, 5, 10]), a = range(r, 1, 9);
      return { full: Array.from({ length: 8 }, (_, i) => a + i * d), min: 3, hint: 'Za każdym razem dodajemy ' + d + '.' };
    },
    // 3: mnożenie
    (r) => {
      const q = pick(r, [2, 3]), a = range(r, 1, 3);
      return { full: Array.from({ length: 8 }, (_, i) => a * q ** i), min: 4, hint: 'Każda liczba jest ' + (q === 2 ? 'dwa' : 'trzy') + ' razy większa od poprzedniej.' };
    },
    // 5: rosnące różnice albo kwadraty
    (r) => {
      if (r() < 0.5) return { full: Array.from({ length: 8 }, (_, i) => (i + 1) ** 2), min: 4, hint: 'To kwadraty: 1×1, 2×2, 3×3, 4×4…' };
      const a = range(r, 1, 5), g = pick(r, [1, 2]), full = [a];
      for (let i = 0; i < 7; i++) full.push(full[i] + g * (i + 1));
      const d = full.slice(1, 5).map((v, i) => v - full[i]);
      return { full, min: 4, hint: 'Dodajemy coraz więcej: +' + d.join(', +') + '…' };
    },
    // 7: dwa ostatnie wyrazy dają następny
    (r) => {
      const a = range(r, 1, 3), b = range(r, 1, 3), full = [a, b];
      for (let i = 2; i < 8; i++) full.push(full[i - 1] + full[i - 2]);
      return { full, min: 5, hint: 'Dodaj dwie ostatnie liczby, a dostaniesz następną.' };
    },
  ];

  function makeNum(r, slot, count) {
    const rule = NUM_RULES[{ 0: 0, 3: 1, 5: 2, 7: 3 }[slot]](r);
    const n = fit(rule.full, rule.min);
    const shown = rule.full.slice(0, n), answer = rule.full[n];
    const choices = numChoices(r, count, shown, answer);
    return { kind: 'num', values: shown, shown: shown.map(String), ask: '?', answer: String(answer), choices: choices.map(String), correct: choices.indexOf(answer), hint: rule.hint };
  }

  function makeLetter(r, count) {
    const step = pick(r, [1, 2]), a = range(r, 0, LETTERS.length - 6 * step - 1);
    const full = Array.from({ length: 8 }, (_, i) => a + i * step);
    const n = fit(full, 3), answer = full[n];
    const pool = [answer - 1, answer + 1, answer - 2, answer + 2, answer + 3].filter(v => v >= 0 && v < LETTERS.length && v !== answer);
    const choices = shuffle(r, shuffle(r, [...new Set(pool)]).slice(0, count - 1).concat([answer]));
    return {
      kind: 'letter', values: full.slice(0, n), shown: full.slice(0, n).map(v => LETTERS[v]), ask: '?',
      answer: LETTERS[answer], choices: choices.map(v => LETTERS[v]), correct: choices.indexOf(answer),
      hint: step === 1 ? 'Litery idą po kolei w alfabecie.' : 'Przeskakujemy co jedną literę w alfabecie.',
    };
  }

  function makeCipher(r, count) {
    const m = pick(r, [2, 3, 4, 5]), start = range(r, 0, 3);
    const full = Array.from({ length: 8 }, (_, i) => (start + i + 1) * m);
    const n = fit(full, 3), answer = full[n];
    const choices = numChoices(r, count, full.slice(0, n), answer, [answer - m, answer + m]);
    return {
      kind: 'cipher', values: full.slice(0, n), shown: full.slice(0, n).map((v, i) => LETTERS[start + i] + '=' + v), ask: LETTERS[start + n] + '=?',
      answer: String(answer), choices: choices.map(String), correct: choices.indexOf(answer),
      hint: 'Numer litery razy ' + m + ' (A to 1, B to 2, C to 3…).',
    };
  }

  function makeShape(r, period, count) {
    const two = shuffle(r, SHAPE_IDS);
    let base;
    if (period === 2) base = [two[0], two[1]];
    else base = pick(r, [[two[0], two[0], two[1]], [two[0], two[1], two[1]], [two[0], two[1], two[2]]]);
    const full = Array.from({ length: 9 }, (_, i) => base[i % base.length]);
    const n = period === 2 ? range(r, 4, 6) : range(r, 6, 7), answer = full[n];
    const others = shuffle(r, SHAPE_IDS.filter(s => s !== answer)).slice(0, count - 1);
    const choices = shuffle(r, others.concat([answer]));
    return {
      kind: 'shape', shown: full.slice(0, n), ask: '?', answer, choices, correct: choices.indexOf(answer),
      hint: 'Wzór się powtarza: ' + base.map(s => SHAPES[s]).join(', ') + '…',
    };
  }

  // 8 zadań o rosnącej trudności (liczba odpowiedzi: 2, potem 3). `avoid` to zbiór podpisów zadań z poprzednich podejść.
  function build(slot, r) {
    const count = slot < 3 ? 2 : 3;
    const t = [() => makeNum(r, 0, count), () => makeLetter(r, count), () => makeShape(r, 2, count), () => makeNum(r, 3, count),
      () => makeShape(r, 3, count), () => makeNum(r, 5, count), () => makeCipher(r, count), () => makeNum(r, 7, count)][slot]();
    t.slot = slot;
    t.sig = t.kind + ':' + t.shown.join(',') + '>' + t.answer;
    return t;
  }

  function generate(seed, avoid) {
    const r = rng(seed), seen = new Set(avoid || []), out = [];
    for (let slot = 0; slot < ROUNDS; slot++) {
      let t = build(slot, r);
      for (let tries = 0; seen.has(t.sig) && tries < 40; tries++) t = build(slot, r);
      seen.add(t.sig);
      out.push(t);
    }
    return out;
  }

  // Lista błędów zadania (pusta = dobre): jedna poprawna odpowiedź, bez powtórzeń, reguła jednoznaczna.
  function check(t) {
    const errors = [];
    if (new Set(t.choices).size !== t.choices.length) errors.push('powtórzone odpowiedzi');
    if (t.choices[t.correct] !== t.answer || t.choices.filter(c => c === t.answer).length !== 1) errors.push('poprawna odpowiedź nie jest jedna');
    if (t.choices.length < 2 || t.choices.length > 3) errors.push('liczba odpowiedzi');
    if (t.kind === 'shape') {
      const q = minPeriod(t.shown);
      if (t.shown.length < 2 * q) errors.push('wzór powtórzony mniej niż dwa razy');
      if (t.shown[t.shown.length - q] !== t.answer) errors.push('odpowiedź nie kontynuuje wzoru');
      if (!t.choices.every(c => SHAPES[c])) errors.push('nieznany kształt');
    } else {
      const next = t.kind === 'letter' ? LETTERS.indexOf(t.answer) : Number(t.answer);
      const c = candidates(t.values);
      if (c.size !== 1 || !c.has(next)) errors.push('reguła niejednoznaczna: ' + [...c].join('/'));
      const fits = t.choices.filter(x => c.has(t.kind === 'letter' ? LETTERS.indexOf(x) : Number(x)));
      if (fits.length !== 1) errors.push('więcej niż jedna pasująca odpowiedź');
    }
    return errors;
  }

  return { generate, check, candidates, minPeriod, ROUNDS, SHAPES, LETTERS };
})();
