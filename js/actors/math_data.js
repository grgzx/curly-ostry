const MathGateData = (() => {
  // Pięć bram na trasie: od ×2, ×5, ×10 do łagodnych ×6–×9. Indeks większy niż tablica daje ostatnią grupę.
  const factors = [[2, 5, 10], [2, 5, 10], [3, 4], [3, 4, 6], [6, 7, 8, 9]];

  // Losy są argumentem: te same dane wejściowe zawsze dają to samo zadanie.
  function make(index, rolls, a, b) {
    const group = factors[Math.min(factors.length - 1, Math.max(0, index))];
    a = a || group[Math.min(group.length - 1, Math.floor(rolls[0] * group.length))];
    b = b || 2 + Math.min(8, Math.floor(rolls[1] * 9));
    const answer = a * b;
    const reversed = Number(String(answer).split('').reverse().join(''));
    const candidates = [a * (b - 1), a * (b + 1), (a - 1) * b, (a + 1) * b, reversed, answer - 2, answer + 2];
    const wrong = [...new Set(candidates)].filter(n => n >= 1 && n <= 100 && n !== answer);
    const offset = Math.min(wrong.length - 1, Math.floor(rolls[2] * wrong.length));
    const choices = [wrong[offset], wrong[(offset + 1) % wrong.length]];
    choices.splice(Math.min(2, Math.floor(rolls[3] * 3)), 0, answer);
    return { a, b, answer, choices, hint: Array(b).fill(a).join(' + ') + ' = ' + answer };
  }
  return { make, COUNT: factors.length };
})();
