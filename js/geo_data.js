// Pytania podgry „Który to kontynent” (poziom 9: mapa świata na ścianie jaskini).
// Pytanie o kontynent: a = identyfikator kontynentu z listy w js/screens/atlas.js.
// Pytanie o stolicę: a = poprawne miasto, opts = trzy opcje (poprawna + dwie błędne).
// icon: nazwa ikony rysowanej w kodzie (zwierzę albo krajobraz), flag: nazwa flagi.
const GEO_QUESTIONS = [
  // kontynenty: zwierzęta
  { q: 'Gdzie żyją kangury?', a: 'australia', icon: 'kangur', hint: 'Kangury skaczą po Australii.' },
  { q: 'Gdzie żyją koale?', a: 'australia', icon: 'koala', hint: 'Koale śpią na drzewach eukaliptusowych w Australii.' },
  { q: 'Gdzie żyją pandy wielkie?', a: 'azja', icon: 'panda', hint: 'Pandy jedzą bambus w Chinach, w Azji.' },
  { q: 'Gdzie żyją lwy?', a: 'afryka', icon: 'lew', hint: 'Lwy to królowie afrykańskiej sawanny.' },
  { q: 'Gdzie żyją zebry?', a: 'afryka', icon: 'zebra', hint: 'Zebry pasą się na afrykańskiej sawannie.' },
  { q: 'Gdzie żyją pingwiny cesarskie?', a: 'antarktyda', icon: 'pingwin', hint: 'Pingwiny cesarskie znoszą mróz na Antarktydzie.' },
  { q: 'Gdzie żyją lamy?', a: 'ameryka-poludniowa', icon: 'lama', hint: 'Lamy chodzą po górach Andy w Ameryce Południowej.' },
  { q: 'Na którym kontynencie leży Madagaskar?', a: 'afryka', icon: 'wyspa', hint: 'Madagaskar to wielka wyspa koło Afryki.' },
  { q: 'Na którym kontynencie leży Grenlandia?', a: 'ameryka-polnocna', icon: 'grenlandia', hint: 'Grenlandia to lodowa wyspa Ameryki Północnej.' },
  // kontynenty: kraje
  { q: 'Na którym kontynencie leży Egipt?', a: 'afryka', flag: 'egipt', hint: 'Egipt leży w Afryce, nad rzeką Nil.' },
  { q: 'Na którym kontynencie leży Japonia?', a: 'azja', flag: 'japonia', hint: 'Japonia to wyspy na wschodzie Azji.' },
  { q: 'Na którym kontynencie leży Brazylia?', a: 'ameryka-poludniowa', flag: 'brazylia', hint: 'Brazylia to największy kraj Ameryki Południowej.' },
  { q: 'Na którym kontynencie leży Kanada?', a: 'ameryka-polnocna', flag: 'kanada', hint: 'Kanada leży w Ameryce Północnej, nad USA.' },
  { q: 'Na którym kontynencie leży Włochy?', a: 'europa', flag: 'wlochy', hint: 'Włochy to kraj w Europie, kształtem jak but.' },
  { q: 'Na którym kontynencie leżą Chiny?', a: 'azja', flag: 'chiny', hint: 'Chiny to największy kraj Azji.' },
  { q: 'Na którym kontynencie leży Polska?', a: 'europa', flag: 'polska', hint: 'Polska leży w środku Europy.' },
  { q: 'Na którym kontynencie leżą Indie?', a: 'azja', flag: 'indie', hint: 'Indie leżą w Azji, na wielkim półwyspie.' },
  { q: 'Na którym kontynencie leży Australia... i Nowa Zelandia?', a: 'australia', flag: 'australia', hint: 'Nowa Zelandia to wyspy koło Australii.' },
  // kontynenty: miejsca
  { q: 'Gdzie leży pustynia Sahara?', a: 'afryka', icon: 'pustynia', hint: 'Sahara to największa pustynia świata, w Afryce.' },
  { q: 'Gdzie rośnie las amazoński?', a: 'ameryka-poludniowa', icon: 'las', hint: 'Las amazoński rośnie w Brazylii, w Ameryce Południowej.' },
  { q: 'Gdzie leży Mount Everest?', a: 'azja', icon: 'gora', hint: 'Najwyższa góra świata stoi w Himalajach, w Azji.' },
  { q: 'Gdzie leży Wielka Rafa Koralowa?', a: 'australia', icon: 'rafa', hint: 'Rafa ciągnie się przy wybrzeżu Australii.' },
  { q: 'Gdzie stoi wieża Eiffla?', a: 'europa', icon: 'wieza', hint: 'Wieża Eiffla stoi w Paryżu, we Francji w Europie.' },
  { q: 'Gdzie leży biegun południowy?', a: 'antarktyda', icon: 'biegun', hint: 'Biegun południowy leży na Antarktydzie.' },
  // stolice
  { q: 'Stolica Polski?', a: 'Warszawa', opts: ['Warszawa', 'Kraków', 'Gdańsk'], flag: 'polska', hint: 'Warszawa leży nad Wisłą.' },
  { q: 'Stolica Francji?', a: 'Paryż', opts: ['Paryż', 'Rzym', 'Madryt'], flag: 'francja', hint: 'To miasto nad Sekwaną.' },
  { q: 'Stolica Włoch?', a: 'Rzym', opts: ['Rzym', 'Paryż', 'Lizbona'], flag: 'wlochy', hint: 'To bardzo dawne miasto, nad Tybrem.' },
  { q: 'Stolica Hiszpanii?', a: 'Madryt', opts: ['Madryt', 'Rzym', 'Ateny'], flag: 'hiszpania', hint: 'Największe miasto Hiszpanii, w środku kraju.' },
  { q: 'Stolica Niemiec?', a: 'Berlin', opts: ['Berlin', 'Monachium', 'Wiedeń'], flag: 'niemcy', hint: 'Miasto nad rzeką Szprewą.' },
  { q: 'Stolica Wielkiej Brytanii?', a: 'Londyn', opts: ['Londyn', 'Paryż', 'Dublin'], flag: 'brytania', hint: 'Miasto nad Tamizą.' },
  { q: 'Stolica Portugalii?', a: 'Lizbona', opts: ['Lizbona', 'Madryt', 'Porto'], flag: 'portugalia', hint: 'Leży nad Oceanem Atlantyckim.' },
  { q: 'Stolica Rosji?', a: 'Moskwa', opts: ['Moskwa', 'Sankt Petersburg', 'Kijów'], flag: 'rosja', hint: 'Leży nad rzeką o tej samej nazwie.' },
  { q: 'Stolica Japonii?', a: 'Tokio', opts: ['Tokio', 'Pekin', 'Seul'], flag: 'japonia', hint: 'Jedno z największych miast świata.' },
  { q: 'Stolica Chin?', a: 'Pekin', opts: ['Pekin', 'Szanghaj', 'Tokio'], flag: 'chiny', hint: 'Leży na północy Chin.' },
  { q: 'Stolica Indii?', a: 'Nowe Delhi', opts: ['Nowe Delhi', 'Bombaj', 'Dżakarta'], flag: 'indie', hint: 'Bombaj jest większy, ale to nie stolica.' },
  { q: 'Stolica Stanów Zjednoczonych?', a: 'Waszyngton', opts: ['Waszyngton', 'Nowy Jork', 'Chicago'], flag: 'usa', hint: 'Miasto prezydentów, nie Nowy Jork!' },
  { q: 'Stolica Kanady?', a: 'Ottawa', opts: ['Ottawa', 'Toronto', 'Montreal'], flag: 'kanada', hint: 'Toronto jest większe, ale to nie stolica.' },
  { q: 'Stolica Brazylii?', a: 'Brasília', opts: ['Brasília', 'Rio de Janeiro', 'São Paulo'], flag: 'brazylia', hint: 'Miasto zbudowane od zera, w środku kraju.' },
  { q: 'Stolica Australii?', a: 'Canberra', opts: ['Canberra', 'Sydney', 'Melbourne'], flag: 'australia', hint: 'Canberra, nie Sydney!' },
  { q: 'Stolica Egiptu?', a: 'Kair', opts: ['Kair', 'Tunis', 'Marakesz'], flag: 'egipt', hint: 'Leży nad Nilem, niedaleko piramid.' },
];
