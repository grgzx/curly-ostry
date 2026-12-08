defineLevel({
  id: 'city-1',
  name: 'Miasto: Dachy',
  tileset: 'city',
  bg: 'starry',
  w: 284,
  h: 32,
  build(L) {
    L.ground(0, 25, 26);
    L.ground(29, 52, 26);
    L.ground(59, 82, 26);
    L.ground(87, 108, 22);
    L.ground(110, 114, 29); // tajemniczy balkon nad ulicą
    L.ground(117, 138, 24);
    L.ground(143, 166, 27);
    L.ground(177, 196, 19);
    L.ground(201, 228, 21);
    L.ground(242, 283, 13);
    // arena Kocura Dachowego: kominy (1x2) na kolumnach 265/270/275, zgodne z miniboss_kocur.js
    L.wall(265, 11, 12); L.wall(270, 11, 12); L.wall(275, 11, 12);
    L.wall(282, 0, 12); // ściana końcowa za świeczką
    L.start = { x: 2, y: 24 };

    // przejścia między dachami: ruchome platformy i schody z belek
    L.add('mplat', 54, 24, { w: 3, axis: 'x', range: 3, speed: 0.55 });
    L.add('mplat', 84, 24, { w: 3, axis: 'y', range: 4, speed: 0.5 });
    L.add('mplat', 110, 20, { w: 3, axis: 'x', range: 4, speed: 0.6 });
    L.add('mplat', 113, 27, { w: 3, axis: 'y', range: 4, speed: 0.5 });
    L.add('mplat', 198, 17, { w: 3, axis: 'x', range: 3, speed: 0.6 });
    L.plat(168, 25, 3);
    L.plat(171, 23, 3);
    L.plat(174, 21, 3);
    L.plat(230, 19, 3);
    L.plat(234, 17, 3);
    L.plat(238, 15, 3);
    L.plat(66, 24, 2);
    L.plat(69, 22, 2);

    // belki i balkony na dachach
    L.log(41, 24, 3);
    L.log(77, 24, 3);
    L.log(135, 22, 3);
    L.log(193, 17, 3);

    L.spikes(22, 23, 25);
    L.spikes(48, 49, 25);
    L.spikes(71, 72, 25);
    L.spikes(99, 100, 21);
    L.spikes(129, 130, 23);
    L.spikes(188, 189, 18);
    L.spikes(213, 214, 20);

    for (const [x, y] of [[16, 25], [38, 25], [68, 25], [96, 21], [126, 23], [186, 18], [210, 20], [248, 12]]) L.add('jrt', x, y);
    for (const [x, y] of [[44, 25], [74, 25], [102, 21], [132, 23], [191, 18], [216, 20], [246, 12]]) L.add('hedgehog', x, y);

    L.add('heart', 8, 25);
    L.add('heart', 35, 25);
    L.add('heart', 65, 25);
    L.add('heart', 93, 21);
    L.add('heart', 123, 23);
    L.add('heart', 145, 26);
    L.add('heart', 183, 18);
    L.add('heart', 207, 20);
    L.add('gift', 42, 23);
    L.add('gift', 69, 21);
    L.add('gift', 78, 23);
    L.add('gift', 136, 21);
    L.add('gift', 194, 16);
    // Mandatory room 'schodek2' (146-166, under a closed roof): gate a (plate 148) and gate b (plate 150) in series, then a 4-high wall (162-163).
    // Crates 147 and 152 serve the plates; the shelf (157-160, low ceiling above it) crate and crate 159 must be stacked against the wall.
    L.plat(146, 20, 21, '#'); // roof
    L.plat(157, 21, 4, '#'); // low ceiling over the shelf
    L.plat(157, 24, 4, '#'); // shelf 157-160
    L.set(155, 26, '#'); // step to the shelf
    for (let x = 162; x <= 163; x++) L.wall(x, 23, 26); // wall
    L.wall(166, 21, 23); // exit at 166 rows 24-26 leads out to the stairs 168+
    L.add('puzzle', 146, 21, { id: 'schodek2', w: 21, h: 6, goal: { x: 164, y: 21, w: 3, h: 6 }, main: true });
    for (const [x, y] of [[147, 26], [152, 26], [159, 26], [158, 23]]) L.add('crate', x, y);
    L.add('plate', 148, 26, { color: 'a' });
    L.add('plate', 150, 26, { color: 'b' });
    L.add('gate', 151, 21, { h: 6, color: 'a' });
    L.add('gate', 154, 21, { h: 6, color: 'b' });
    L.add('gift', 165, 26);
    L.add('cake', 112, 28); // ukryty na balkonie pod trasą ruchomej platformy
    L.add('balloon', 94, 21);

    // podgra „Angielskie słówka”: trzy neonowe szyldy na dachach,
    // litery wiszą trzy kafle nad dachem (do zebrania w skoku)
    L.add('neonword', 9, 21, { w: 0 });
    for (const [x, i] of [[5, 0], [6, 1], [7, 2], [11, 3], [12, 4], [13, 5]]) L.add('letter', x, 23, { w: 0, i });
    L.add('neonword', 33, 21, { w: 1 });
    for (const [x, i] of [[29, 0], [30, 1], [31, 2], [35, 3], [36, 4], [37, 5]]) L.add('letter', x, 23, { w: 1, i });
    L.add('neonword', 91, 17, { w: 2 });
    for (const [x, i] of [[88, 0], [89, 1], [93, 2], [94, 3], [95, 4], [96, 5]]) L.add('letter', x, 19, { w: 2, i });
    L.add('checkpoint', 40, 24, { n: 1 });
    L.add('checkpoint', 81, 24, { n: 2 });
    L.add('checkpoint', 118, 22, { n: 3 });
    L.add('checkpoint', 144, 25, { n: 4 });
    L.add('checkpoint', 204, 19, { n: 5 });
    L.add('checkpoint', 244, 11, { n: 6 });
    L.add('checkpoint', 255, 12, { n: 7 });
    L.add('arena', 259, 12, { boss: 'kocur' });
    L.add('candle', 280, 12);
  },
  coins(L) {
    [
      [16, 25], [17, 24], [47, 24], [48, 23], [49, 24], [59, 25], [61, 25], [101, 21],
      [102, 20], [103, 21], [127, 23], [128, 22], [128, 23], [129, 21], [173, 21], [174, 20],
      [175, 19], [187, 17], [188, 16], [189, 17], [210, 20], [212, 20], [225, 20], [226, 19],
      [227, 20], [236, 15], [239, 13],
    ].forEach(([x, y]) => L.add('coin', x, y));
  },
});
