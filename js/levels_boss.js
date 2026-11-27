defineLevel({
  id: 'boss',
  name: 'Wieża: Szczyt',
  tileset: 'tower',
  w: 24,
  boss: true,
  build(L) {
    L.ground(0, 23, 11);
    L.start = { x: 1, y: 9 };
    L.plat(2, 8, 3);
    L.plat(10, 7, 4);
    L.plat(19, 8, 3);
    L.add('heart', 3, 7);
    L.add('heart', 20, 7);
  },
});
