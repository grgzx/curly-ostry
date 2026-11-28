defineLevel({
  id: 'boss',
  name: 'Wieża: Szczyt',
  tileset: 'tower',
  w: 24,
  boss: true,
  build(L) {
    L.ground(0, 23, 11);
    L.start = { x: 1, y: 9 };
    L.plat(3, 8, 2);
    L.plat(10, 7, 2);
    L.plat(18, 8, 2);
    L.plat(14, 4, 2);
    L.add('heart', 3, 7);
  },
});
