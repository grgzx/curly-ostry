# Święta w grudniu (v0.6)

Decyzje Głównego Testera. Indeks: [spec.md](spec.md). Rzeczy nierozstrzygnięte przez użytkownika są oznaczone jako **założenie**. Monety zrzucane przez Mikołaja trafiają od razu do portfela (ta sama pula co monety z poziomów, [sklep.md](sklep.md)), poza rekordem poziomu i bez ryzyka utraty przy śmierci.

- **Tylko w grudniu** (data systemowa, `new Date().getMonth() === 11`; w testach przez `Xmas.forceMonth`/stałą do nadpisania). Poza grudniem nic z tego rozdziału się nie pokazuje (muzyka, śnieg, Mikołaj, choinka).
- **Częstość:** zdarzenie startuje **losowo po 5–8 minutach czystego czasu gry** (liczą się tylko klatki w stanie `play` bez pauzy, bez ekranów, podgier i walk z bossem), a pierwsze nie wcześniej niż po 5 minutach od startu gry lub od końca poprzedniego zdarzenia. Trwa **ok. 60 sekund**. Czas gry mierzony globalnie (nie zeruje się przy zmianie poziomu).
- **Wstrzymanie:** zdarzenie nie startuje w arenie mini bossa, w walce z King Kongiem, w podgrze, w pokoju łamigłówki (strefa pokoju) ani w ekranach poza `play`. Jeśli start wypadnie w takiej chwili, czeka (licznik stoi na gotowości) do pierwszej wolnej chwili. Zdarzenie w trakcie trwania nie jest przerywane wejściem do podgry: wtedy po prostu cichnie wizualnie do powrotu (**założenie:** w podgrze wygasa natychmiast, muzyka podgry ma priorytet).
- **Co się dzieje (zestaw podstawowy + prezenty):**
  - **Śnieg:** płatki płynnie zaczynają padać (nakładka na ekranie, nie zmienia fizyki ani kafli), gęstnieją przez ok. 4 s, na koniec przerzedzają się.
  - **Św. Mikołaj na saniach z reniferami** przejeżdża po niebie od jednej krawędzi ekranu do drugiej (ok. 12 s, w paralaksie nad światem, dźwięk dzwonków). Zrzuca **kilka monet** (3–5), które spadają na trasę przed graczem i można je zebrać, w tym jedną „złotą” wartą 5 monet. **Założenie:** to zwykłe monety, nie prezenty liczone do finału.
  - **Choinka** z lampkami pojawia się w tle przy trasie (kilka kafli przed graczem, w warstwie dekoracji, nie blokuje ruchu) i miga światełkami. Zostaje, dopóki trwa zdarzenie.
  - **Muzyka** zmienia się na świąteczną melodię (chiptune w kodzie, wolna od praw autorskich: „Jingle Bells” i „Dzwonki saneczek” są tradycyjne i w domenie publicznej) na czas zdarzenia, z krótkim przejściem. Po zdarzeniu wraca muzyka poziomu. Mute działa jak zawsze.
- Zapis: nie zapisujemy stanu zdarzenia; licznik jest w pamięci i startuje od zera po wczytaniu gry.
- Kod: `js/gfx/xmas.js` (stan, śnieg, Mikołaj, choinka, rysowanie), muzyka w `js/core/audio.js` (świąteczny „świat” w `WORLDS`), podpięcie w `js/game.js`. Wzorzec losowości: `Engine.rand`.
- Testy: `tests/xmas.test.js` (nie w innych miesiącach; nie częściej niż co 5 min czasu gry; brak startu w pokoju, boss, podgra; wstrzymanie przy pauzie; muzyka zmienia się i wraca; Mikołaj zrzuca monety; brak błędów konsoli).
