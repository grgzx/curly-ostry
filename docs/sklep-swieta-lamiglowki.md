# Sklep ze strojami, święta w grudniu i trudniejsze łamigłówki (v0.6)

Trzy nowe funkcje z decyzjami Głównego Testera. Indeks: [spec.md](spec.md). Rzeczy, których użytkownik nie rozstrzygnął, oznaczone są jako **założenie** (do weryfikacji po wdrożeniu).

## 1. Monety i sklep ze strojami

### Monety

- **Moneta** (w kodzie: `coin`) to nowa znajdźka, osobna od prezentów. Prezenty nadal liczą się do fajerwerków w finale i nie dają monet.
- **Na poziom 20–30 monet rozsianych na trasie** (część w trudniej dostępnych miejscach, np. nad kolcami albo w nagrodowych zakamarkach). Dotyczy poziomów 1–10; poziom 11 (King Kong) nie ma monet.
- **Monety z wrogów:** zwykły wróg trafiony bananem zostawia 1 monetę z szansą 1 do 3 (deterministycznie przez `Engine.rand`, żeby testy były powtarzalne). Mini bossy zostawiają 5 monet. Monety z wrogów nie zwiększają limitu 20–30 z trasy.
- **Bonus na koniec poziomu:** 5 monet za każdy kawałek tortu (HP) najsłabszego gracza w chwili ukończenia, **tylko jeśli nikt nie wrócił do checkpointu** (żaden `respawn`, także po upadku w przepaść ani po ślepym zaułku łamigłówki). Przy choć jednym powrocie bonus wynosi 0.
- **Moneta zebrana w poziomie liczy się dopiero po jego ukończeniu** (jak prezenty): śmierć i wyjście z poziomu gubią monety z tej próby. Po ponownym przejściu do portfela trafia tylko nadwyżka ponad dotychczasowy rekord monet poziomu (`lv[id].coinsBest`), więc powtarzanie poziomu nie pozwala „farmić”. **Założenie:** monety zebrane przed checkpointem i tak zostają w próbie (po respawnie nie znikają i nie pojawiają się znów).
- **HUD:** licznik monet (ikona + liczba zebranych w tym poziomie) obok licznika prezentów. Ekran końca poziomu pokazuje: „Monety: zebrane + bonus = razem” i saldo.
- **Dźwięk:** krótki „brzdęk” (SFX `coin`) przy podniesieniu, wyższy przy bonusie.
- 2P: monety zbiera każdy gracz, wszystkie idą do **jednej wspólnej puli**.

### Skiny (stroje)

- **4 pełne stroje** (poza klasycznym, który jest domyślny i darmowy): **Pirat** (100 monet), **Kowboj** (150), **Kosmonauta** (200), **Mikołaj** (250). Ceny w tablicy `Wallet.SKINS` (`js/core/wallet.js`); przy 20–30 monetach na poziom, monetach z wrogów i bonusie wychodzi 2–3 stroje na przejście całej gry.
- **Stroje są wspólne dla obu małp:** kupiony strój odblokowuje się dla Curly'ego i Prostego (jeden zakup, dwa wyglądy). Każda małpa ma **własny wybór** założonego stroju (`look.curly`, `look.prosty`), więc w 2P mogą nosić różne.
- Strój to wyłącznie wygląd: nie zmienia hitboxa, szybkości ani umiejętności (dash Prostego i hak Curly'ego działają jak zawsze). Wszystkie klatki animacji (`stand`, `run1..3`, `jump`, kierunki L i R) mają wariant dla każdego stroju. Rysunek w kodzie, bez plików graficznych, w stylu istniejących sprite'ów małp (`buildMonkey` w `js/gfx/sprites.js`).
- **Mikołaj** jest strojem „świątecznym” (czerwona czapka i płaszcz), ale można go kupić i nosić o każdej porze roku.
- Zapis: `coins` (saldo), `coinsEarned` (suma zarobiona), `skins` (lista kupionych id), `look` (`{ curly, prosty }`), `lv[id].coinsBest`. Klucze są dodatkowe, bez migracji; brak kluczy = klasyczne stroje i 0 monet.

### Ekran sklepu (stan `shop`)

- **Kiedy:** po ukończeniu każdego z poziomów 1–10, po ekranie końca poziomu i kartce, przed mapą-tortem (kolejność: koniec poziomu → kartka → **sklep** → mapa-tort). Po King Kongu (poziom 11) sklepu nie ma, od razu idzie finał.
- **Wygląd:** u góry saldo monet; w środku siatka 5 strojów (klasyczny + 4) jako podgląd postaci w pozie `stand`, pod każdym nazwa, cena albo „Kupione”/„Założony”. Po lewej podgląd Curly'ego, po prawej Prostego z aktualnie założonym strojem. Tło i muzyka jak ekrany pośrednie (wystarczy proste tło w kolorach mapy-tortu).
- **Sterowanie:** A/D lub ←/→ zmiana wybranego stroju; **Enter/Spacja** kupuje (gdy stać) albo zakłada na aktywną małpę; **Tab** przełącza, dla której małpy zakładamy strój (Curly ↔ Prosty); **Esc** albo wybór „Dalej” zamyka sklep. W 2P Tab/Enter działają dla obu. Dotyk: stuknięcie w strój wybiera, drugie stuknięcie kupuje albo zakłada; przycisk „Dalej” i „Curly/Prosty”.
- Gdy nie stać na strój, Enter odtwarza krótki dźwięk odmowy i wyświetla „Brakuje X monet”. **Sklep zawsze można pominąć** jednym klawiszem (Esc), nie jest przymusem.
- Sklep dostępny jest też z **mapy-tortu** (klawisz `K` lub przycisk „Sklep”), żeby można było wrócić do zakupów później. **Założenie.**
- Wyjście do mapy-tortu przez `CakeMap.open(game, levelIndex + 1)` (jak dotąd po kartce).
- Kod: `js/screens/shop.js` (stan `shop` w `js/screens/states.js`), rysowanie skinów w `js/gfx/skins.js`, logika portfela w `js/core/wallet.js`. Nowe pliki wpisujemy w `js/files.js`.
- **Przymierzalnia (tryb testowy):** na ekranie tytułowym klawisz `K` otwiera sklep z odblokowanymi wszystkimi strojami (bez monet, bez zapisu zakupów; w sklepie widać napis „TRYB TESTOWY”). To samo daje adres z `?skiny` (też na telefonie). Tryb trwa do odświeżenia strony i działa w grze, więc stroje można obejrzeć w poziomie. Założony strój zapisuje się w `look`, ale bez zakupu po wyjściu z trybu wraca klasyczny. Test: `tests/shop_tester.test.js`.
- Testy: `tests/shop.test.js` (zakup, brak środków, zapis, założenie per małpa, 2P, dotyk), `tests/coins.test.js` (zbieranie, drop z wrogów, bonus, brak farmienia, brak monet na bossie), test sprite'ów (każdy strój ma pełny komplet klatek, bez wyjątku przy rysowaniu).

## 2. Święta w grudniu

- **Tylko w grudniu** (data systemowa, `new Date().getMonth() === 11`; w testach przez `Xmas.forceMonth`/stałą do nadpisania). Poza grudniem nic z tego rozdziału się nie pokazuje (muzyka, śnieg, Mikołaj, choinka).
- **Częstość:** zdarzenie startuje **losowo po 5–8 minutach czystego czasu gry** (liczą się tylko klatki w stanie `play` bez pauzy, bez ekranów, podgier i walk z bossem), a pierwsze nie wcześniej niż po 5 minutach od startu gry lub od końca poprzedniego zdarzenia. Trwa **ok. 60 sekund**. Czas gry mierzony globalnie (nie zeruje się przy zmianie poziomu).
- **Wstrzymanie:** zdarzenie nie startuje w arenie mini bossa, w walce z King Kongiem, w podgrze, w pokoju łamigłówki (strefa pokoju) ani w ekranach poza `play`. Jeśli start wypadnie w takiej chwili, czeka (licznik stoi na gotowości) do pierwszej wolnej chwili. Zdarzenie w trakcie trwania nie jest przerywane wejściem do podgry: wtedy po prostu cichnie wizualnie do powrotu (**założenie:** w podgrze wygasa natychmiast, muzyka podgry ma priorytet).
- **Co się dzieje (zestaw podstawowy + prezenty):**
  - **Śnieg:** płatki płynnie zaczynają padać (nakładka na ekranie, nie zmienia fizyki ani kafli), gęstnieją przez ok. 4 s, na koniec przerzedzają się.
  - **Św. Mikołaj na saniach z reniferami** przejeżdża po niebie od jednej krawędzi ekranu do drugiej (ok. 12 s, w paralaksie nad światem, dźwięk dzwonków). Zrzuca **kilka monet** (3–5), które spadają na trasę przed graczem i można je zebrać, w tym jedną „złotą” wartą 5 monet. **Założenie:** to zwykłe monety, nie prezenty liczone do finału.
  - **Choinka** z lampkami pojawia się w tle przy trasie (kilka kafli przed graczem, w warstwie dekoracji, nie blokuje ruchu) i miga światełkami. Zostaje, dopóki trwa zdarzenie.
  - **Muzyka** zmienia się na świąteczną melodię (chiptune w kodzie, wolna od praw autorskich: „Jingle Bells” i „Dzwonki saneczek” są tradycyjne i w domenie publicznej) na czas zdarzenia, z krótkim przejściem. Po zdarzeniu wraca muzyka poziomu. Mute działa jak zawsze.
- Zapis: nie zapisujemy stanu zdarzenia; licznik jest w pamięci i startuje od zera po wczytaniu gry.
- Kod: `js/gfx/xmas.js` (stan, śnieg, Mikołaj, choinka, rysowanie), muzyka w `js/core/audio.js` (świąteczny „świat” w `WORLDS`), podpięcie w `js/game.js`/`js/gfx/render.js`. Wzorzec losowości: `Engine.rand`.
- Testy: `tests/xmas.test.js` (nie w innych miesiącach; nie częściej niż co 5 min czasu gry; brak startu w pokoju, boss, podgra; wstrzymanie przy pauzie; muzyka zmienia się i wraca; Mikołaj zrzuca monety; brak błędów konsoli).

## 3. Trudniejsze łamigłówki (stan v0.6)

- **Decyzja Głównego Testera:** pokoje są za proste. Podnosimy trudność **mocno** (**5 lub więcej ruchów** w rozwiązaniu) dla pokoi późniejszych poziomów i **zamykamy wszystkie możliwości obejścia**. Gra jest dla 11-latka i często w 2P, więc trudność narasta stopniowo (pokoje 1–2 zostają łatwe jako wprowadzenie, pokoje 3–15 stopniowo wymagają coraz więcej).
- **Brak obejść:** nie może być drogi dalej bez rozwiązania pokoju. Dotyczy:
  - przeskoku (mur, brama, przepaść nie mogą dać się pokonać skokiem z bieganiem, z balonem ani z podwójnym skokiem po skrzyni lub wrogu),
  - ominięcia górą lub dołem (sufit, podłoga i ściany zamykają pokój; dolna część jest dostępna tylko przez wyjście),
  - hakiem Curly'ego (kotwice nie mogą skracać drogi poza zamierzoną) i dashem Prostego (brama i mur muszą być wyższe/szersze niż dash),
  - zadziałania „sąsiedniego” mechanizmu spoza pokoju,
  - cofnięcia się i obejścia drugą trasą (jedyne wyjście z pokoju prowadzi przez to, co trzeba zrobić).
- **Mocniejsze łamigłówki (5+ ruchów):** dodajemy kombinacje mechanizmów, np. skrzynia + płyta + dźwignia banana + klucz w jednym pokoju, kilka płyt w kolejności, brama otwierana kilkoma dźwigniami, beczka + kruche bloki + głaz razem, lód z kilkoma zderzeniami. Mechanizmy ze słownika w [lamiglowki.md](lamiglowki.md) zostają te same; zmienia się liczba i układ elementów w pokojach `schodek`, `zrzut`, `pietrowy`, `most`, `schodek2`, `zapalnik`, `wysadzanie`, `glaz`, `tratwa`, `slizg`, `magnes`, `portal`, `dzialo`, `klucze`, `torcik`.
- **Rozwiązalność wciąż jest pilnowana:** solver (`js/puzzle/solver.js`, `tests/puzzle_solver.test.js`) dla każdego pokoju znajduje rozwiązanie z minimalną liczbą ruchów; test sprawdza, że minimalna liczba ruchów dla pokoi 3–15 wynosi co najmniej **5** (pokoje 1–2: wprowadzenie, mogą być krótsze). Detektor ślepego zaułka i R działają jak dotąd.
- **Test braku obejścia:** dla każdego pokoju test gry (`tests/puzzle_room_*.test.js`) próbuje przejść bez rozwiązania (bieg, skok, podwójny skok z balonem, hak, dash, brak skrzyń) i sprawdza, że gracz nie przekracza wyjścia z pokoju (prawa strona bramy/wyjścia nie jest osiągalna). Sprawdzenie osiągalności z użyciem modelu `PuzzleSolver` bez obiektów łamigłówek (płyty bez skrzyń, brak kluczy).
- **Trudność a podpowiedzi:** podpowiedź o klawiszu R i podpowiedzi po 2 i 4 resetach zostają, ale wskazują ogólny kierunek, nie rozwiązanie wprost (do 5+ ruchów podpowiedź krokowa byłaby nadmiarowa). **Założenie:** po 4 resetach podświetla tylko pierwszy ruch.
- Pokój musi pozostać w obrębie 24 kafli szerokości i mieścić kamerę (zasady z [lamiglowki.md](lamiglowki.md) bez zmian).

## Kolejność wdrożenia i podział

1. **Wspólne podstawy (zrobione):** `js/core/wallet.js` (Wallet: saldo, stroje, bonus, rozliczenie poziomu) wpisany w `js/files.js`.
2. **Agent A — monety:** obiekt `coin`, rozsianie monet na poziomach 1–10, drop z wrogów i mini bossów, HUD, ekran końca poziomu, `Wallet.settle`.
3. **Agent B — skiny i sklep:** `js/gfx/skins.js`, rysowanie 5 strojów × 2 małpy, stan `shop`, podpięcie po kartce i z mapy-tortu, dotyk.
4. **Agent C — święta:** `js/gfx/xmas.js`, muzyka świąteczna, podpięcie w grze.
5. **Agent D — łamigłówki:** przebudowa pokoi 3–15, nowe testy braku obejścia.
6. **Review i testy:** osobni agenci w tle po scaleniu każdej gałęzi; `npm run done` przed pushem.
