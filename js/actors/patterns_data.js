// Podgra „Ciągi i wzory”: generator zadań. Czyste funkcje: to samo ziarno daje te same zadania.
// Zadanie: { kind, shown, ask, choices, correct, answer, hint, sig, ... } (kind: num, letter, shape).
// Są tylko łatwe reguły: dodawanie stałej, mnożenie przez 2, litery po kolei lub co jedną, powtarzające się kształty.
// Każde zadanie ma dokładnie jedną poprawną odpowiedź: `check` sprawdza to osobno od generatora.
const PatternData = (() => {
  const ROUNDS = 5;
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

  // Wszystkie następne wyrazy, jakie wynikają z prostej reguły: stała różnica albo stały iloraz.
  function candidates(seq) {
    const n = seq.length, out = new Set();
    if (n < 2) return out;
    const d = seq[1] - seq[0];
    if (seq.every((v, i) => i === 0 || v - seq[i - 1] === d)) out.add(seq[n - 1] + d);
    if (seq[0] !== 0 && seq[1] % seq[0] === 0) {
      const q = seq[1] / seq[0];
      if (q !== 1 && seq.every((v, i) => i === 0 || v === seq[i - 1] * q)) out.add(seq[n - 1] * q);
    }
    return out;
  }

  function minPeriod(tokens) {
    for (let q = 1; q < tokens.length; q++) if (tokens.every((v, i) => i < q || v === tokens[i - q])) return q;
    return tokens.length;
  }

  function numChoices(r, count, shown, answer) {
    const last = shown[shown.length - 1], prev = shown[shown.length - 2];
    const pool = [last + (last - prev), last * 2, last + prev, answer - 1, answer + 1, answer - 2, answer + 2, answer + 10];
    const wrong = [...new Set(pool)].filter(v => Number.isInteger(v) && v > 0 && v !== answer);
    return shuffle(r, shuffle(r, wrong).slice(0, count - 1).concat([answer]));
  }

  function makeAdd(r, count) {
    const d = pick(r, [2, 3, 5, 10]), a = range(r, 1, 9);
    const shown = [a, a + d, a + 2 * d], answer = a + 3 * d;
    const choices = numChoices(r, count, shown, answer);
    return { kind: 'num', values: shown, shown: shown.map(String), ask: '?', answer: String(answer), choices: choices.map(String), correct: choices.indexOf(answer), hint: 'Za każdym razem dodajemy ' + d + '.' };
  }

  function makeDouble(r, count) {
    const a = range(r, 1, 9);
    const shown = [a, a * 2, a * 4], answer = a * 8;
    const choices = numChoices(r, count, shown, answer);
    return { kind: 'num', values: shown, shown: shown.map(String), ask: '?', answer: String(answer), choices: choices.map(String), correct: choices.indexOf(answer), hint: 'Każda liczba jest dwa razy większa od poprzedniej.' };
  }

  function makeLetter(r, count) {
    const step = pick(r, [1, 2]), a = range(r, 0, LETTERS.length - 1 - 3 * step);
    const shown = [a, a + step, a + 2 * step], answer = a + 3 * step;
    const pool = [answer - 1, answer + 1, answer - 2, answer + 2, answer + 3].filter(v => v >= 0 && v < LETTERS.length && v !== answer && v !== answer - step);
    const choices = shuffle(r, shuffle(r, [...new Set(pool)]).slice(0, count - 1).concat([answer]));
    return {
      kind: 'letter', values: shown, shown: shown.map(v => LETTERS[v]), ask: '?',
      answer: LETTERS[answer], choices: choices.map(v => LETTERS[v]), correct: choices.indexOf(answer),
      hint: step === 1 ? 'Litery idą po kolei w alfabecie.' : 'Przeskakujemy co jedną literę w alfabecie.',
    };
  }

  function makeShape(r, period, count) {
    const two = shuffle(r, SHAPE_IDS);
    let base;
    if (period === 2) base = [two[0], two[1]];
    else base = pick(r, [[two[0], two[0], two[1]], [two[0], two[1], two[1]], [two[0], two[1], two[2]]]);
    const full = Array.from({ length: 9 }, (_, i) => base[i % base.length]);
    const n = period === 2 ? range(r, 4, 5) : range(r, 6, 7), answer = full[n];
    const others = shuffle(r, SHAPE_IDS.filter(s => s !== answer)).slice(0, count - 1);
    const choices = shuffle(r, others.concat([answer]));
    return {
      kind: 'shape', shown: full.slice(0, n), ask: '?', answer, choices, correct: choices.indexOf(answer),
      hint: 'Wzór się powtarza: ' + base.map(s => SHAPES[s]).join(', ') + '…',
    };
  }

  // 5 zadań o rosnącej trudności: liczby (+), litery, kształty, liczby (×2), kształty; odpowiedzi 2, 2, 2, 3, 3.
  const SLOTS = [
    (r) => makeAdd(r, 2),
    (r) => makeLetter(r, 2),
    (r) => makeShape(r, 2, 2),
    (r) => makeDouble(r, 3),
    (r) => makeShape(r, 3, 3),
  ];

  function build(slot, r) {
    const t = SLOTS[slot](r);
    t.slot = slot;
    t.sig = t.kind + ':' + t.shown.join(',') + '>' + t.answer;
    return t;
  }

  // `avoid` to zbiór podpisów zadań z poprzednich podejść (powtórki w nowym podejściu są wtedy rzadkie).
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
      const val = x => t.kind === 'letter' ? LETTERS.indexOf(x) : Number(x);
      const c = candidates(t.values);
      if (c.size !== 1 || !c.has(val(t.answer))) errors.push('reguła niejednoznaczna: ' + [...c].join('/'));
      if (t.choices.filter(x => c.has(val(x))).length !== 1) errors.push('więcej niż jedna pasująca odpowiedź');
      if (t.choices.some(x => val(x) < 0 || !Number.isInteger(val(x)))) errors.push('zła odpowiedź poza zakresem');
    }
    return errors;
  }

  return { generate, check, candidates, minPeriod, ROUNDS, SHAPES, LETTERS };
})();
