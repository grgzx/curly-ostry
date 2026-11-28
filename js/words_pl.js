// Dyktanda papugi: [słowo z luką _, poprawna pisownia, podpowiedź]. Zła opcja to pierwszy element z pary w WORD_WRONG.
const WORD_WRONG = { 'ó': 'u', 'u': 'ó', 'rz': 'ż', 'ż': 'rz', 'ch': 'h', 'h': 'ch', 'ą': 'ę', 'ę': 'ą' };

const WORDS_PL = [
  ['st_ł', 'ó', 'stół, stoły: ó zmienia się w o'],
  ['n_ż', 'ó', 'nóż, noże: ó zmienia się w o'],
  ['mr_z', 'ó', 'mróz, mrozy: ó zmienia się w o'],
  ['d_ł', 'ó', 'dół, doły: ó zmienia się w o'],
  ['w_ł', 'ó', 'wół, woły: ó zmienia się w o'],
  ['wr_cić', 'ó', 'wrócić, wracać: ó zmienia się w a'],
  ['m_wić', 'ó', 'mówić, mowa: ó zmienia się w o'],
  ['g_ra', 'ó', 'góra, góry: ó zmienia się w y'],
  ['ogr_d', 'ó', 'ogród, ogrody: ó zmienia się w o'],
  ['_lica', 'u', 'ulica: na początku wyrazu piszemy u'],
  ['_cho', 'u', 'ucho: na początku wyrazu piszemy u'],
  ['_czeń', 'u', 'uczeń: na początku wyrazu piszemy u'],
  ['_śmiech', 'u', 'uśmiech: na początku wyrazu piszemy u'],
  ['kup_je', 'u', 'kupuje: końcówka -uje piszemy przez u'],
  ['mal_je', 'u', 'maluje: końcówka -uje piszemy przez u'],
  ['rys_nek', 'u', 'rysunek: końcówka -unek piszemy przez u'],
  ['b_ty', 'u', 'buty: tu u nie zmienia się w o'],
  ['_branie', 'u', 'ubranie: na początku wyrazu piszemy u'],
  ['p_yjaciel', 'rz', 'przyjaciel: po p piszemy rz'],
  ['t_y', 'rz', 'trzy: po t piszemy rz'],
  ['k_esło', 'rz', 'krzesło: po k piszemy rz'],
  ['b_eg', 'rz', 'brzeg: po b piszemy rz'],
  ['d_ewo', 'rz', 'drzewo: po d piszemy rz'],
  ['g_yb', 'rz', 'grzyb: po g piszemy rz'],
  ['w_esień', 'rz', 'wrzesień: po w piszemy rz'],
  ['ch_an', 'rz', 'chrzan: po ch piszemy rz'],
  ['wie_yć', 'rz', 'wierzyć, wiara: rz zmienia się w r'],
  ['mie_yć', 'rz', 'mierzyć, miara: rz zmienia się w r'],
  ['_aba', 'ż', 'żaba: trzeba zapamiętać, że ż'],
  ['_ycie', 'ż', 'życie: trzeba zapamiętać, że ż'],
  ['_uk', 'ż', 'żuk: trzeba zapamiętać, że ż'],
  ['_ółw', 'ż', 'żółw: trzeba zapamiętać, że ż'],
  ['ksią_ka', 'ż', 'książka, księga: ż zmienia się w g'],
  ['śnie_ka', 'ż', 'śnieżka, śnieg: ż zmienia się w g'],
  ['bie_nia', 'ż', 'bieżnia, biegać: ż zmienia się w g'],
  ['dru_yna', 'ż', 'drużyna, druh: ż zmienia się w h'],
  ['kału_a', 'ż', 'kałuża: trzeba zapamiętać, że ż'],
  ['_leb', 'ch', 'chleb: trzeba zapamiętać, że ch'],
  ['_mura', 'ch', 'chmura: trzeba zapamiętać, że ch'],
  ['_łopiec', 'ch', 'chłopiec: trzeba zapamiętać, że ch'],
  ['u_o', 'ch', 'ucho, uszy: ch zmienia się w sz'],
  ['mu_a', 'ch', 'mucha, muszka: ch zmienia się w sz'],
  ['su_y', 'ch', 'suchy, susza: ch zmienia się w sz'],
  ['stra_', 'ch', 'strach, strasznie: ch zmienia się w sz'],
  ['_ór', 'ch', 'chór: trzeba zapamiętać, że ch'],
  ['_ałas', 'h', 'hałas: trzeba zapamiętać, że h'],
  ['_erbata', 'h', 'herbata: trzeba zapamiętać, że h'],
  ['_otel', 'h', 'hotel: trzeba zapamiętać, że h'],
  ['_istoria', 'h', 'historia: trzeba zapamiętać, że h'],
  ['_amak', 'h', 'hamak: trzeba zapamiętać, że h'],
  ['_uśtawka', 'h', 'huśtawka: trzeba zapamiętać, że h'],
  ['_arcerz', 'h', 'harcerz: trzeba zapamiętać, że h'],
  ['_ulajnoga', 'h', 'hulajnoga: trzeba zapamiętać, że h'],
  ['w_ż', 'ą', 'wąż, węże: ą zmienia się w ę'],
  ['d_b', 'ą', 'dąb, dęby: ą zmienia się w ę'],
  ['m_ka', 'ą', 'mąka: trzeba zapamiętać, że ą'],
  ['ł_ka', 'ą', 'łąka: trzeba zapamiętać, że ą'],
  ['g_ska', 'ą', 'gąska: trzeba zapamiętać, że ą'],
  ['z_by', 'ę', 'zęby, ząb: ę zmienia się w ą'],
  ['r_ka', 'ę', 'ręka: trzeba zapamiętać, że ę'],
  ['g_si', 'ę', 'gęsi, gęś: trzeba zapamiętać, że ę'],
  ['gał_zie', 'ę', 'gałęzie, gałąź: ę zmienia się w ą'],
  ['p_dzel', 'ę', 'pędzel: trzeba zapamiętać, że ę'],
];

// 8 słów na podejście, bez powtórek; tasowanie przez Engine.rand. Zużyte słowa wracają do puli dopiero, gdy się skończą.
function pickWords(n, used) {
  let pool = WORDS_PL.map((w, i) => i).filter(i => !used.has(i));
  if (pool.length < n) { used.clear(); pool = WORDS_PL.map((w, i) => i); }
  const out = [];
  while (out.length < n) {
    const k = Math.floor(Engine.rand() * pool.length);
    out.push(pool.splice(k, 1)[0]);
  }
  for (const i of out) used.add(i);
  return out;
}
