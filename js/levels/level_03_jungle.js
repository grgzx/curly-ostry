defineLevel({
  id: 'jungle-1',
  name: 'Dżungla: Prosta Ścieżka',
  tileset: 'jungle',
  w: 291,
  h: 32,
  build(L) {
    L.ground(0, 39, 28);
    L.ground(40, 80, 12);
    L.ground(81, 99, 20);
    L.ground(105, 125, 20);
    L.ground(126, 165, 8);
    L.ground(173, 200, 8);
    L.ground(201, 227, 28);
    L.ground(233, 290, 12);
    L.wall(289, 0, 11);
    L.waterfall(81, 81, 12, 19);
    L.waterfall(166, 166, 8);
    L.waterfall(201, 201, 8, 27);
    L.start = { x: 2, y: 26 };

    // pokój „Schodek”: mur 3 kafle (x 18..19), skrzynię trzeba przepchnąć pod mur i wejść na nią
    for (let y = 25; y <= 27; y++) { L.set(18, y, '#'); L.set(19, y, '#'); }
    L.add('puzzle', 4, 18, { id: 'schodek', w: 24, h: 10, goal: { x: 21, y: 24, w: 7, h: 4 }, main: true });
    L.add('crate', 10, 27);

    [[26, 'R'], [24, 'L'], [22, 'R'], [20, 'L'], [18, 'R'], [16, 'L'], [14, 'R']].forEach(([r, s]) => L.log(s === 'R' ? 36 : 30, r, 4));
    [[18, 'R'], [16, 'L'], [14, 'R'], [12, 'L'], [10, 'R']].forEach(([r, s]) => L.log(s === 'R' ? 122 : 115, r, 4));

    L.log(55, 10, 3);
    L.log(68, 10, 3);
    L.log(135, 5, 4);
    L.log(146, 5, 3);
    L.log(180, 5, 3);
    L.log(190, 5, 3);
    L.log(212, 25, 4);
    L.log(245, 9, 3);

    L.spikes(62, 63, 11);
    L.spikes(74, 75, 11);
    L.spikes(88, 89, 19);
    L.spikes(110, 111, 19);
    L.spikes(150, 151, 7);
    L.spikes(158, 158, 7);
    L.spikes(186, 187, 7);
    L.spikes(208, 209, 27);
    L.spikes(218, 219, 27);
    L.spikes(246, 247, 11);

    L.add('slot1', 59, 10);
    L.add('slot2', 64, 10);
    L.add('mplat', 100, 20, { w: 3, axis: 'x', range: 2, speed: 0.55 });
    L.add('mplat', 229, 28, { w: 3, axis: 'y', range: 16, speed: 0.6 });
    L.add('vine', 164, 3, { len: 56 });
    L.add('vine', 168, 3, { len: 56 });
    L.add('vine', 171, 3, { len: 56 });

    for (const x of [32, 35]) L.add('dachshund', x, 27);
    for (const x of [46, 52, 73, 78]) L.add('dachshund', x, 11);
    for (const x of [85, 92, 96]) L.add('dachshund', x, 19);
    for (const x of [108, 113, 118]) L.add('dachshund', x, 19);
    for (const x of [130, 138, 142, 148, 154, 160]) L.add('dachshund', x, 7);
    for (const x of [176, 183, 193, 197]) L.add('dachshund', x, 7);
    for (const x of [205, 214, 222]) L.add('dachshund', x, 27);
    for (const x of [238, 243, 250, 254]) L.add('dachshund', x, 11);

    L.add('gift', 31, 19);
    L.add('gift', 56, 8);
    L.add('gift', 116, 11);
    L.add('gift', 136, 3);
    L.add('gift', 213, 24);
    L.add('heart', 32, 15);
    L.add('heart', 69, 9);
    L.add('heart', 90, 18);
    L.add('heart', 117, 15);
    L.add('heart', 156, 6);
    L.add('heart', 196, 6);
    L.add('heart', 224, 26);
    L.add('checkpoint', 3, 26, { n: 1 });
    L.add('checkpoint', 42, 10, { n: 2 });
    L.add('checkpoint', 84, 18, { n: 3 });
    L.add('checkpoint', 128, 6, { n: 4 });
    L.add('checkpoint', 175, 6, { n: 5 });
    L.add('checkpoint', 203, 26, { n: 6 });
    L.add('checkpoint', 235, 10, { n: 7 });
    L.add('checkpoint', 262, 10, { n: 8 });
    L.add('arena', 266, 11, { boss: 'jamnik' });
    L.add('candle', 287, 11);
  },
  coins(L) {
    [
      [31, 22], [34, 27], [36, 27], [37, 20], [38, 12], [54, 11], [56, 11], [73, 10],
      [74, 9], [75, 10], [114, 18], [115, 19], [140, 7], [141, 7], [149, 6], [150, 5],
      [151, 6], [164, 6], [165, 7], [190, 7], [191, 7], [192, 7], [217, 26], [218, 25],
      [219, 26], [246, 7], [247, 8],
    ].forEach(([x, y]) => L.add('coin', x, y));
  },
});
