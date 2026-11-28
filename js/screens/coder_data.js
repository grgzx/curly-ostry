const CoderData = (() => {
  const step = 'step', left = 'left', jump = 'jump', end = 'end';
  const repeat = n => ({ op: 'repeat', n });
  const make = (name, start, goal, rocks, solution, hint) => ({
    name, start: { x: start[0], y: start[1], dir: 1 }, goal: { x: goal[0], y: goal[1] },
    grid: Array.from({ length: 7 }, (_, y) => Array.from({ length: 9 }, (_, x) =>
      x === 0 || x === 8 || y === 0 || y === 6 ? '#' : rocks.some(r => r[0] === x && r[1] === y) ? 'O' : '.').join('')),
    solution, hint,
  });
  return [
    make('Prosto po banana', [1, 3], [4, 3], [], [step, step, step], 'Trzy kroki prosto. Strzałka małpy pokazuje kierunek.'),
    make('Zakręt w gąszczu', [1, 3], [3, 2], [], [step, step, left, step], 'Dwa kroki, obrót w lewo i jeszcze jeden krok.'),
    make('Kamień na drodze', [1, 3], [4, 2], [[2, 3]], [jump, step, left, step], 'Skok mija jeden kamień. Potem krok, lewo, krok.'),
    make('Pętla powtarza kroki', [1, 4], [4, 1], [], [repeat(3), step, end, left, repeat(3), step, end], 'Powtórz 3: krok, koniec. Lewo. Powtórz 3: krok, koniec.'),
  ];
})();
