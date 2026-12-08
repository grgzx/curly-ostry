defineLevel({
  id: 'cave-1',
  name: 'Jaskinia: Echo Kolców',
  tileset: 'cave',
  bg: 'cave',
  w: 279,
  h: 32,
  build(L) {
    L.ground(0, 30, 26);
    L.ground(34, 60, 24);
    L.ground(64, 91, 21);
    L.ground(95, 123, 24);
    L.ground(127, 155, 20);
    L.ground(159, 188, 22);
    L.ground(192, 221, 18);
    L.ground(225, 278, 20);
    L.wall(277, 0, 19);
    L.cliff(256, 276, 11);
    L.start = { x: 2, y: 25 };

    L.plat(27, 24, 3);
    L.plat(31, 23, 3);
    L.plat(58, 22, 3);
    L.plat(61, 20, 3);
    L.plat(89, 20, 3);
    L.plat(92, 22, 3);
    L.plat(121, 22, 3);
    L.plat(124, 20, 3);
    L.plat(153, 18, 3);
    L.plat(156, 20, 3);
    L.plat(189, 18, 3);
    L.plat(191, 14, 3);
    L.plat(189, 11, 3);
    L.plat(219, 16, 3);
    L.plat(222, 18, 3);
    L.plat(236, 16, 4);

    L.cliff(9, 11, 5);
    L.cliff(18, 20, 7);
    L.cliff(39, 41, 8);
    L.cliff(48, 50, 5);
    L.cliff(70, 72, 9);
    L.cliff(78, 80, 6);
    L.cliff(102, 105, 8);
    L.cliff(113, 115, 5);
    L.cliff(133, 136, 7);
    L.cliff(145, 147, 10);
    L.cliff(168, 170, 6);
    L.cliff(178, 181, 9);
    L.cliff(202, 205, 7);
    L.cliff(212, 214, 5);
    L.cliff(231, 233, 8);

    L.spikes(20, 21, 25);
    L.spikes(46, 47, 23);
    L.spikes(72, 73, 20);
    L.spikes(83, 84, 20);
    L.spikes(108, 109, 23);
    L.spikes(116, 117, 23);
    L.spikes(203, 204, 17);
    L.spikes(213, 214, 17);
    L.spikes(232, 233, 19);
    L.spikes(251, 251, 19);

    L.add('vine', 60, 15, { len: 72 });
    L.add('vine', 93, 15, { len: 72 });
    L.add('vine', 155, 14, { len: 72 });
    L.add('vine', 190, 7, { len: 88 });
    L.add('mplat', 116, 19, { w: 3, axis: 'x', range: 5, speed: 0.55 });
    L.add('mplat', 218, 16, { w: 3, axis: 'x', range: 4, speed: 0.6 });

    for (const [x, y] of [[14, 25], [38, 23], [68, 20], [77, 20], [99, 23], [132, 19], [111, 23], [162, 21], [160, 21], [198, 17], [208, 17], [229, 19], [200, 17]]) L.add('hedgehog', x, y);
    for (const [x, y] of [[26, 25], [57, 23], [121, 23], [158, 21], [210, 17]]) L.add('dachshund', x, y);
    for (const [x, y] of [[86, 20], [153, 19], [218, 17]]) L.add('jrt', x, y);

    for (const [x, y] of [[7, 25], [33, 23], [63, 20], [94, 23], [126, 19], [158, 21], [191, 17], [224, 19]]) L.add('heart', x, y);
    for (const [x, y] of [[29, 22], [59, 19], [90, 18], [123, 19], [156, 17], [189, 16], [221, 14], [247, 18]]) L.add('gift', x, y);
    L.add('cake', 113, 18);
    L.add('balloon', 217, 14);
    const mathGates = [[24, 26], [76, 21], [100, 24], [164, 22], [217, 18]];
    mathGates.forEach(([x, floor], order) => {
      L.add('mathgate', x, floor - 2, { order });
      if (x + 1 < 165 || x + 1 > 188) L.spikes(x + 1, x + 1, floor - 1);
    });
    L.add('checkpoint', 35, 23, { n: 1 });
    L.add('checkpoint', 66, 20, { n: 2 });
    L.add('checkpoint', 97, 23, { n: 3 });
    L.add('checkpoint', 128, 19, { n: 4 });
    L.add('checkpoint', 130, 17, { n: 5 });
    L.add('checkpoint', 160, 21, { n: 6 });
    L.add('checkpoint', 193, 17, { n: 7 });
    L.add('checkpoint', 226, 19, { n: 8 });
    L.add('checkpoint', 235, 19, { n: 9 });
    L.add('checkpoint', 252, 19, { n: 10 });

    // Main-route room "Zapalnik" (x 135-151): rock fills the space under the shelf, so the only way on is up the steps 129-134,
    // through the chamber with three tough crack plugs (140, 145, 150) and out of the pocket at 151 down to the floor at 152.
    // Barrels 136, 142, 147 sit 3+ tiles from each other (a blast reaches 2): push each one against its plug, step back 3 tiles, throw a banana.
    L.plat(129, 18, 3);
    L.plat(132, 16, 3);
    L.plat(133, 14, 2);
    L.plat(135, 13, 17, '#');
    for (const x of [140, 145, 150]) { L.wall(x, 0, 9); L.add('crack', x, 10, { w: 1, h: 3, tough: true }); }
    L.wall(151, 0, 9);
    for (let x = 135; x <= 151; x++) for (let y = 14; y <= 19; y++) L.set(x, y, '#');
    for (const x of [136, 142, 147]) L.add('barrel', x, 12);
    L.add('gift', 151, 12);
    L.add('puzzle', 135, 8, { id: 'zapalnik', w: 17, h: 5, goal: { x: 151, y: 8, w: 1, h: 5 }, main: true });

    // Main-route room "Wysadzanie" (x 236-250): three tough crack plugs (239, 244, 249) under rock curtains, barrels 237, 241, 246 (3+ tiles apart).
    // Push a barrel against its plug, step back 3 tiles (the first throw is from 235, before the room), throw a banana; the next barrel waits behind the plug.
    for (const x of [239, 244, 249]) { L.wall(x, 0, 16); L.add('crack', x, 17, { w: 1, h: 3, tough: true }); }
    for (const x of [237, 241, 246]) L.add('barrel', x, 19);
    L.add('puzzle', 236, 12, { id: 'wysadzanie', w: 15, h: 8, goal: { x: 250, y: 12, w: 1, h: 8 }, main: true });
    // Main-route room "Glaz na plyte" (x 165-188): five moves. 1) barrel 165 -> 167 and a banana break the plug 169; 2) dig the dirt (174-175), the boulder
    // drops onto plate a in the shaft (175) and opens gate a (178); 3) crate 179 onto plate b (181) opens gate b (183); 4) crate 184 onto plate c (185) opens gate c (187).
    // A plate is never next to its gate (a monkey running off the plate would be inside the gate cell before it closes).
    for (let x = 170; x <= 174; x++) { L.set(x, 22, '.'); L.set(x, 23, 'G'); }
    L.set(175, 23, '.'); L.set(175, 24, '.');
    L.wall(169, 0, 19);
    L.add('crack', 169, 20, { w: 1, h: 3, tough: true });
    L.add('barrel', 165, 21);
    L.add('dirt', 174, 22, { w: 2, h: 1 });
    L.add('boulder', 175, 21);
    L.add('plate', 175, 24, { color: 'a' });
    L.wall(178, 0, 18);
    L.add('gate', 178, 19, { h: 3, color: 'a' });
    L.add('crate', 179, 21);
    L.add('plate', 181, 21, { color: 'b' });
    L.wall(183, 0, 18);
    L.add('gate', 183, 19, { h: 3, color: 'b' });
    L.add('crate', 184, 21);
    L.add('plate', 185, 21, { color: 'c' });
    L.wall(187, 0, 18);
    L.add('gate', 187, 19, { h: 3, color: 'c' });
    L.add('puzzle', 165, 15, { id: 'glaz', w: 24, h: 12, goal: { x: 188, y: 18, w: 1, h: 4 }, main: true });
    L.add('arena', 254, 19, { boss: 'nietoperz' });
    L.add('candle', 275, 19);
  },
  coins(L) {
    [
      [40, 23], [41, 22], [42, 23], [45, 22], [46, 21], [47, 22], [56, 23], [57, 23],
      [58, 23], [79, 20], [80, 19], [81, 20], [82, 19], [83, 18], [84, 19], [115, 22],
      [116, 21], [117, 22], [153, 16], [208, 17], [209, 17], [210, 17],
    ].forEach(([x, y]) => L.add('coin', x, y));
  },
});
