defineLevel({
  id: 'jungle-2',
  name: 'Dżungla: Ogonowe Huśtawki',
  tileset: 'jungle',
  w: 272,
  h: 32,
  build(L) {
    L.ground(0, 27, 28);
    L.ground(35, 50, 26);
    L.ground(71, 95, 14);
    L.ground(104, 125, 12);
    L.ground(147, 170, 24);
    L.ground(181, 195, 22);
    L.ground(221, 239, 8);
    L.ground(240, 241, 10);
    L.ground(242, 271, 12);
    L.wall(270, 0, 11);
    L.start = { x: 2, y: 26 };

    [[51, 24], [55, 22], [59, 20], [63, 18], [67, 16]].forEach(([x, y]) => L.log(x, y, 3));
    [[127, 14], [131, 16], [135, 18], [139, 20], [143, 22]].forEach(([x, y]) => L.log(x, y, 3));
    [[197, 20], [201, 18], [205, 16], [209, 14], [213, 12], [217, 10]].forEach(([x, y]) => L.log(x, y, 3));
    L.waterfall(130, 130, 10, 23);
    L.waterfall(138, 138, 16, 23);

    L.spikes(41, 42, 25);
    L.spikes(76, 77, 13);
    L.spikes(111, 112, 11);
    L.spikes(120, 121, 11);
    L.spikes(153, 154, 23);
    L.spikes(163, 164, 23);
    L.spikes(202, 202, 17);
    L.spikes(206, 206, 15);
    L.spikes(214, 214, 11);
    L.spikes(228, 229, 7);

    L.add('vine', 29, 21, { len: 40 });
    L.add('vine', 33, 21, { len: 40 });
    L.add('vine', 158, 16, { len: 40 });
    L.add('vine', 173, 17, { len: 40 });
    L.add('vine', 177, 17, { len: 40 });
    L.add('vine', 180, 17, { len: 40 });
    L.add('mplat', 96, 14, { w: 3, axis: 'x', range: 4, speed: 0.6 });

    for (const x of [12, 20]) L.add('dachshund', x, 27);
    for (const x of [38, 45, 48]) L.add('dachshund', x, 25);
    for (const x of [75, 79, 93]) L.add('dachshund', x, 13);
    for (const x of [108, 114, 118, 123]) L.add('dachshund', x, 11);
    for (const x of [150, 156, 160, 167]) L.add('dachshund', x, 23);
    for (const x of [185, 190]) L.add('dachshund', x, 21);
    for (const x of [225, 231, 236]) L.add('dachshund', x, 7);

    L.add('arcade', 81, 12);

    L.add('gift', 31, 17);
    L.add('gift', 65, 16);
    L.add('gift', 91, 12);
    L.add('gift', 159, 18);
    L.add('gift', 178, 14);
    L.add('heart', 47, 25);
    L.add('heart', 79, 13);
    L.add('heart', 116, 11);
    L.add('heart', 157, 23);
    L.add('heart', 188, 21);
    L.add('heart', 232, 7);
    L.add('checkpoint', 36, 24, { n: 1 });
    L.add('checkpoint', 73, 12, { n: 2 });
    L.add('checkpoint', 106, 10, { n: 3 });
    L.add('checkpoint', 148, 22, { n: 4 });
    L.add('checkpoint', 183, 20, { n: 5 });
    L.add('checkpoint', 222, 6, { n: 6 });
    L.add('checkpoint', 243, 10, { n: 7 });
    L.add('arena', 247, 11, { boss: 'goryl' });
    for (const x of [251, 258, 265]) L.add('vine', x, 3, { len: 40 });
    L.add('candle', 268, 11);
  },
  coins(L) {
    [
      [18, 27], [19, 26], [55, 21], [56, 21], [57, 21], [68, 14], [87, 12], [88, 13],
      [119, 10], [120, 9], [127, 13], [128, 13], [129, 13], [133, 14], [152, 22], [153, 21],
      [154, 22], [163, 21], [164, 22], [166, 23], [167, 22], [197, 19], [198, 19], [199, 19],
      [205, 14], [214, 10], [215, 11],
    ].forEach(([x, y]) => L.add('coin', x, y));
  },
});
