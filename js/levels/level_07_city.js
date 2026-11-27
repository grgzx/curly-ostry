// ATRAPA do podmiany: pełny poziom ma zastąpić całą zawartość tego pliku.
defineLevel({
  id: 'city-2',
  name: 'Miasto: Neonowy Deszcz',
  tileset: 'city',
  bg: 'city',
  w: 40,
  h: 32,
  build(L) {
    L.ground(0, 39, 28);
    L.start = { x: 2, y: 27 };
    L.add('candle', 36, 27);
  },
});
