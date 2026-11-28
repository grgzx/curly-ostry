// Słówka do podgry „Angielskie słówka” (neonowe szyldy na dachach miasta).
// Format: [polski opis, angielskie słowo, wymowa dla 11-latka, klucz ikony].
// Ikony (pixel-mapy 12×12) rysuje js/actors/neon.js.
const WORDS_EN = [
  ['pies', 'DOG', 'dok', 'dog'],
  ['kot', 'CAT', 'kat', 'cat'],
  ['ptak', 'BIRD', 'berd', 'bird'],
  ['kaczka', 'DUCK', 'dak', 'duck'],
  ['ryba', 'FISH', 'fysz', 'fish'],
  ['żaba', 'FROG', 'frog', 'frog'],
  ['mysz', 'MOUSE', 'maus', 'mouse'],
  ['koń', 'HORSE', 'hors', 'horse'],
  ['świnia', 'PIG', 'pig', 'pig'],
  ['pszczoła', 'BEE', 'bi', 'bee'],
  ['miś', 'BEAR', 'ber', 'bear'],
  ['małpa', 'MONKEY', 'manki', 'monkey'],
  ['tort', 'CAKE', 'kejk', 'cake'],
  ['banan', 'BANANA', 'banana', 'banana'],
  ['jabłko', 'APPLE', 'apl', 'apple'],
  ['chleb', 'BREAD', 'bred', 'bread'],
  ['mleko', 'MILK', 'milk', 'milk'],
  ['jajko', 'EGG', 'eg', 'egg'],
  ['sok', 'JUICE', 'dżus', 'juice'],
  ['zupa', 'SOUP', 'sup', 'soup'],
  ['herbata', 'TEA', 'ti', 'tea'],
  ['czerwony', 'RED', 'red', 'red'],
  ['niebieski', 'BLUE', 'blu', 'blue'],
  ['zielony', 'GREEN', 'grin', 'green'],
  ['różowy', 'PINK', 'pink', 'pink'],
  ['czarny', 'BLACK', 'blek', 'black'],
  ['biały', 'WHITE', 'łajt', 'white'],
  ['żółty', 'YELLOW', 'jeloł', 'yellow'],
  ['skakać', 'JUMP', 'dżamp', 'jump'],
  ['biegać', 'RUN', 'ran', 'run'],
  ['rzucać', 'THROW', 'sroł', 'throw'],
  ['pływać', 'SWIM', 'suim', 'swim'],
  ['śpiewać', 'SING', 'sing', 'sing'],
  ['tańczyć', 'DANCE', 'dans', 'dance'],
  ['latać', 'FLY', 'flaj', 'fly'],
  ['kapelusz', 'HAT', 'hat', 'hat'],
  ['rower', 'BIKE', 'bajk', 'bike'],
  ['deszcz', 'RAIN', 'rejn', 'rain'],
  ['gwiazda', 'STAR', 'star', 'star'],
  ['księżyc', 'MOON', 'mun', 'moon'],
  ['dom', 'HOUSE', 'haus', 'house'],
  ['klucz', 'KEY', 'ki', 'key'],
];

// n słów na podejście (po jednym na szyld), bez powtórek; zużyte wracają do puli,
// gdy się skończy. Tasowanie tylko przez Engine.rand.
function pickEnWords(n, used) {
  let pool = WORDS_EN.map((w, i) => i).filter(i => !used.has(i));
  if (pool.length < n) { used.clear(); pool = WORDS_EN.map((w, i) => i); }
  const out = [];
  while (out.length < n) {
    const k = Math.floor(Engine.rand() * pool.length);
    out.push(pool.splice(k, 1)[0]);
  }
  for (const i of out) used.add(i);
  return out;
}
