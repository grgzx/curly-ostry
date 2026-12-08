defineLevel({
  id: 'jungle-3',
  name: 'Dżungla: Skrzeczy i Kolce',
  tileset: 'jungle',
  w: 276,
  h: 32,
  build(L) {
    L.ground(0, 33, 28);
    L.ground(34, 66, 26);
    L.ground(67, 70, 30); // dno jamy z ukrytym tortem
    L.waterfall(67, 67, 26, 29);
    L.ground(71, 96, 26);
    L.ground(100, 118, 28);
    L.ground(119, 150, 26);
    L.ground(151, 178, 16);
    L.waterfall(179, 179, 16, 21);
    L.ground(182, 205, 22);
    L.ground(214, 247, 28);
    L.waterfall(206, 206, 22);
    L.start = { x: 2, y: 26 };
    L.add('codeboard', 20, 26);

    // wyjście z jamy (kłoda + liana) i przejście górą przez wodospad
    L.log(68, 28, 3);
    L.add('vine', 68, 20, { len: 46 });
    L.add('vine', 70, 20, { len: 46 });
    L.add('vine', 70, 22, { len: 40 });

    L.log(50, 24, 3);
    L.log(88, 24, 3);
    L.log(114, 26, 3);
    // schody z kłód na górne piętro
    L.log(138, 24, 3);
    L.log(141, 22, 3);
    L.log(144, 20, 3);
    L.log(147, 18, 3);

    L.spikes(30, 31, 27);
    L.spikes(47, 48, 25);
    L.spikes(82, 83, 25);
    L.spikes(93, 94, 25);
    L.spikes(106, 107, 27);
    L.spikes(130, 131, 25);
    L.spikes(172, 173, 15);
    L.spikes(195, 196, 21);
    L.spikes(228, 229, 27);

    L.add('mplat', 207, 21, { w: 3, axis: 'x', range: 3, speed: 0.6 });
    L.add('vine', 209, 15, { len: 44 });
    L.add('vine', 212, 15, { len: 44 });

    for (const [x, y] of [[14, 27], [62, 25], [78, 25], [90, 25], [137, 25], [170, 15], [190, 21], [224, 27]]) L.add('dachshund', x, y);
    for (const [x, y] of [[24, 27], [44, 25], [115, 27], [143, 25], [158, 15], [200, 21], [232, 27]]) L.add('hedgehog', x, y);
    L.add('parrot', 55, 21);
    L.add('parrot', 105, 23);
    L.add('parrot', 163, 11);
    L.add('parrot', 188, 18);

    L.add('heart', 8, 27);
    L.add('heart', 60, 25);
    L.add('heart', 89, 23);
    L.add('heart', 108, 27);
    L.add('heart', 148, 17);
    L.add('heart', 156, 15);
    L.add('heart', 198, 21);
    L.add('heart', 226, 27);
    L.add('gift', 51, 23);
    L.add('gift', 69, 22);
    L.add('gift', 115, 25);
    L.add('gift', 176, 14);
    L.add('gift', 210, 20);
    L.add('cake', 67, 29); // ukryty za wodospadem, na dnie jamy
    L.add('dictation', 124, 21, { gy: 26 }); // papuga dyktuje na płaskim odcinku 119–129
    L.add('checkpoint', 38, 24, { n: 1 });
    L.add('checkpoint', 76, 24, { n: 2 });
    L.add('checkpoint', 112, 26, { n: 3 });
    L.add('checkpoint', 148, 24, { n: 4 });
    L.add('checkpoint', 184, 20, { n: 5 });
    L.add('checkpoint', 220, 26, { n: 6 });
    L.ground(248, 275, 28);
    L.wall(273, 0, 28);
    L.add('checkpoint', 249, 26, { n: 7 });
    L.add('arena', 250, 27, { boss: 'papuga' });
    L.add('candle', 271, 27);
  },
  coins(L) {
    [
      [27, 27], [28, 26], [29, 27], [30, 25], [31, 26], [42, 25], [44, 25], [46, 24],
      [47, 23], [48, 24], [103, 26], [104, 27], [124, 25], [125, 25], [140, 22], [141, 20],
      [142, 20], [166, 15], [167, 14], [168, 15], [171, 14], [173, 14], [192, 21], [193, 21],
      [194, 21], [236, 26], [237, 27],
    ].forEach(([x, y]) => L.add('coin', x, y));
  },
});
