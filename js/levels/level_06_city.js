defineLevel({
  id: 'city-2',
  name: 'Miasto: Neonowy Deszcz',
  tileset: 'city',
  bg: 'city',
  funfair: { from: 202, to: 242 },
  w: 300,
  h: 32,
  build(L) {
    L.ground(0, 25, 26);
    L.ground(29, 45, 24);
    L.ground(59, 82, 29);
    L.ground(103, 123, 17);
    L.ground(124, 130, 29);
    L.ground(149, 163, 23);
    L.ground(176, 201, 15);
    L.ground(202, 213, 23);
    L.ground(221, 240, 21);
    L.ground(249, 253, 15);
    L.ground(260, 271, 15);
    L.start = { x: 2, y: 25 };

    L.water_(46, 58, 31);
    L.water_(131, 148, 31);
    L.water_(164, 175, 31);
    L.water_(214, 220, 31);
    L.water_(254, 259, 31);

    // Dach wejściowy, zejście do kanału i zakręt rusztowania ku górze.
    for (const [x, y, w] of [
      [26, 24, 3], [46, 26, 5], [53, 28, 5],
      [83, 27, 4], [87, 25, 4], [91, 23, 4], [95, 21, 4], [99, 19, 4],
    ]) L.plat(x, y, w);
    L.add('mplat', 47, 26, { w: 4, axis: 'x', range: 7, speed: 0.65, skin: 'gondola' });
    L.add('mplat', 86, 28, { w: 3, axis: 'y', range: 8, speed: 0.55 });

    // Dolny balkon jest ślepą odnogą; winda pozwala wrócić na trasę.
    for (const [x, y, w] of [
      [124, 19, 4], [130, 21, 4], [136, 23, 5], [143, 23, 4],
      [124, 25, 3], [131, 27, 3],
    ]) L.plat(x, y, w);
    L.add('mplat', 128, 28, { w: 3, axis: 'y', range: 8, speed: 0.6 });
    L.add('mplat', 137, 21, { w: 4, axis: 'x', range: 8, speed: 0.75, skin: 'gondola' });
    L.waterfall(125, 125, 20, 28);

    // Schody szyldów mają dolną drogę powrotną i górny skrót po kablach.
    for (const [x, y, w] of [
      [164, 21, 4], [168, 19, 4], [172, 17, 4],
      [164, 27, 5], [170, 25, 5],
      [202, 17, 4], [208, 19, 4], [214, 21, 5],
      [241, 19, 4], [245, 17, 4],
      [10, 24, 4], [32, 22, 4], [60, 27, 4],
      [106, 15, 4], [150, 21, 4], [180, 13, 4], [224, 19, 4],
    ]) L.plat(x, y, w);
    L.add('mplat', 165, 26, { w: 4, axis: 'y', range: 7, speed: 0.7 });
    L.add('mplat', 211, 19, { w: 4, axis: 'x', range: 7, speed: 0.8, skin: 'gondola' });
    L.add('mplat', 242, 21, { w: 3, axis: 'y', range: 5, speed: 0.65 });

    // Room 'most' (249-272): a 6-tile gap (254-259) with a bridge under a 2-tile tunnel; the lever on the far edge answers to the banana.
    // Beyond it, under a closed roof: crates 261 and 263 go onto plates 267 and 266 (they can only be pushed one after the other),
    // which open gates 270 and 268 around the 3-high wall (269); the crates must be pushed in turn, the later one goes furthest.
    for (let x = 252; x <= 272; x++) for (let y = 0; y <= (x <= 259 ? 12 : 9); y++) L.set(x, y, '#'); // building: low roof over the gap (no jump, no balloon), high over the far side
    L.wall(269, 12, 14); // wall
    L.add('puzzle', 249, 10, { id: 'most', w: 24, h: 6, goal: { x: 271, y: 10, w: 2, h: 5 }, main: true });
    L.add('bridge', 254, 15, { w: 6, id: 'most' });
    L.add('lever', 260, 14, { id: 'dzwignia', target: 'most' });
    L.add('crate', 261, 14);
    L.add('crate', 263, 14);
    L.add('plate', 266, 14, { color: 'b' });
    L.add('plate', 267, 14, { color: 'a' });
    L.add('gate', 270, 10, { h: 5, color: 'a' });
    L.add('gate', 268, 10, { h: 5, color: 'b' });

    L.add('coaster', 204, 16);
    L.add('ferris', 216, 20);
    L.add('carousel', 237, 20);
    L.add('tickets', 225, 20);
    L.add('cottoncandy', 240, 20);
    L.add('lanterns', 229, 20);
    L.add('organ', 230, 20);
    L.add('rangebooth', 222, 18.5);

    for (const [x, y, len] of [
      [49, 21, 48], [55, 23, 44], [89, 20, 48], [97, 15, 48],
      [130, 16, 52], [137, 17, 52], [144, 18, 48],
      [166, 16, 48], [173, 12, 48], [213, 14, 48], [244, 14, 44],
    ]) L.add('vine', x, y, { len });

    for (const [x, y] of [[17, 25], [72, 28], [113, 16], [187, 14], [231, 20]]) L.spikes(x, x + 1, y);

    for (const [x, y] of [
      [13, 25], [21, 25], [34, 23], [69, 28], [110, 16], [151, 22],
      [184, 14], [192, 14], [208, 22], [228, 20], [186, 14], [193, 14],
    ]) L.add('jrt', x, y);
    for (const [x, y] of [[35, 23], [65, 28], [181, 14], [234, 20]]) L.add('hedgehog', x, y);
    for (const [x, y] of [
      [21, 20], [52, 21], [70, 22], [96, 16], [110, 11],
      [138, 17], [176, 10], [188, 9], [216, 15], [240, 10],
    ]) L.add('parrot', x, y);

    for (const [x, y] of [[7, 25], [30, 23], [60, 28], [79, 28], [104, 16], [146, 22], [159, 22], [199, 14], [223, 20], [251, 14]]) L.add('heart', x, y);
    for (const [x, y] of [[11, 23], [33, 21], [61, 26], [107, 14], [152, 20], [171, 24], [182, 12], [225, 18]]) L.add('gift', x, y);
    L.add('cake', 126, 28);
    L.add('balloon', 81, 28);
    L.add('balloon', 160, 22);
    for (const [i, x, y] of [[1, 40, 23], [2, 79, 28], [3, 119, 16], [4, 159, 22], [5, 199, 14], [6, 239, 20]]) L.add('checkpoint', x, y, { n: i });
    L.ground(272, 299, 15);
    L.wall(298, 0, 15);
    L.add('checkpoint', 274, 14, { n: 7 });
    L.add('arena', 275, 14, { boss: 'klaun' });
    L.add('candle', 296, 14);
  },
  coins(L) {
    [
      [16, 24], [17, 23], [18, 24], [44, 22], [45, 23], [67, 28], [68, 28], [69, 28],
      [84, 25], [99, 18], [101, 18], [112, 15], [113, 14], [114, 15], [125, 17], [131, 26],
      [132, 26], [168, 18], [168, 25], [169, 17], [170, 18], [186, 13], [187, 12], [188, 13],
      [206, 22], [207, 22], [245, 15],
    ].forEach(([x, y]) => L.add('coin', x, y));
  },
});
