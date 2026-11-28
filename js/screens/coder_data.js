const CoderData = (() => {
  const step = 'step', left = 'left', right = 'right', jump = 'jump', end = 'end';
  const repeat = n => ({ op: 'repeat', n });
  const make = (name, start, goal, rocks, solution, hint) => ({
    name, start: { x: start[0], y: start[1], dir: 1 }, goal: { x: goal[0], y: goal[1] },
    grid: Array.from({ length: 7 }, (_, y) => Array.from({ length: 9 }, (_, x) =>
      x === 0 || x === 8 || y === 0 || y === 6 ? '#' : rocks.some(r => r[0] === x && r[1] === y) ? 'O' : '.').join('')),
    solution, hint,
  });
  return [
    make('Prosto po banana', [1, 3], [5, 3], [], [step, step, step, step], 'Cztery kroki prosto. Strzałka małpy pokazuje kierunek.'),
    make('Zakręt w gąszczu', [1, 3], [3, 1], [], [step, step, left, step, step], 'Dwa kroki, obrót w lewo i jeszcze dwa kroki.'),
    make('Kamień na drodze', [1, 3], [4, 2], [[2, 3]], [jump, step, left, step], 'Skok mija jeden kamień. Potem krok, lewo, krok.'),
    make('Pierwsze pętle', [1, 4], [5, 1], [], [repeat(4), step, end, left, repeat(3), step, end], 'Powtórz 4: krok, koniec. Lewo. Powtórz 3: krok, koniec.'),
    make('Schodki z poleceń', [1, 4], [4, 1], [[3, 4], [4, 3], [5, 2]], [repeat(3), step, left, step, right, end], 'Powtórz 3 razy: krok, lewo, krok, prawo. Zamknij pętlę.'),
    make('Jeśli kamień...', [1, 2], [7, 2], [[2, 2], [5, 2]], [repeat(4), 'ifRock', end], 'Powtórz 4: jeśli kamień — skok, inaczej krok. Koniec pętli.'),
  ];
})();
