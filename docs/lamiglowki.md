# Łamigłówki w stylu Boulder Dash / Robbo

Część specyfikacji przeniesiona z `docs/spec.md` bez zmian treści (indeks: `docs/spec.md` §9–10).

### Łamigłówki w stylu Boulder Dash / Robbo (etapy 1–4 zrobione: 15 obowiązkowych pokoi)

Pomysł: od środka gry zręcznościówka miesza się z **logiką**. Poziomy dostają **pokoje-łamigłówki**: miejsca, gdzie trzeba chwilę pomyśleć, zanim się skoczy. Gra dalej jest platformówką czasu rzeczywistego (bez ruchów turowych), a łamigłówki są osadzone w układzie kafli, więc silnik kafli nie zmienia się zasadniczo. Wzór to Robbo (skrzynie, klucze, drzwi, teleporty, magnesy) i Boulder Dash (kamienie spadające, kopanie ziemi).

**Zasady projektowe (żeby nie zepsuć zabawy):**
- **Ślepy zaułek sam się naprawia.** Jeśli jakikolwiek ruch (skrzynia w kącie, zużyty klucz, beczka wysadzona za wcześnie, głaz na złym miejscu) sprawi, że pokój **nie da się już rozwiązać**, gra to wykrywa, pokazuje komunikat **„To był ślepy zaułek! Zaczynamy od nowa”**, **po 3 sekundach** przenosi gracza (w 2P obu) do ostatniego checkpointu i przywraca pokój do stanu początkowego. Bez kary w tortach, bez utraty czasu poza tymi 3 sekundami (patrz „Wykrywanie ślepego zaułka” niżej). Dodatkowo klawisz **R** (z krótkim przytrzymaniem, żeby nie kliknąć przypadkiem) zaczyna pokój od nowa na żądanie, bez czekania, i też zeruje tylko elementy tego pokoju. Rozstawienie skrzyń projektujemy tak, żeby ślepy zaułek zdarzał się rzadko, a test automatyczny sprawdza rozwiązalność każdego pokoju i działanie detektora.
- **Trudność rośnie z poziomem** (patrz „Trudność i zamknięte obejścia” niżej: pokoje 1–2 to wprowadzenie, późniejsze wymagają 5 i więcej ruchów). **Decyzja Głównego Testera: żadna łamigłówka nie jest opcjonalna.** Każdy pokój leży na trasie głównej i jego obejście (skok, most nad nim, inna droga) jest niemożliwe: żeby iść dalej, trzeba zrobić to, czego wymaga pokój. Trudniejsze pokoje stoją w późniejszych poziomach, a prezent w pokoju jest zwykłym prezentem poziomu.
- **Banan jest narzędziem**, nie tylko bronią: trafia w przełączniki i rozbija kruche bloki. To pasuje do „serca” gry, a nie dokłada nowego przycisku.
- **Każdy pokój da się rozwiązać jedną małpą.** Skrzynia zastępuje drugiego gracza na płycie. W 2P druga małpa tylko skraca drogę (stoi na płycie zamiast skrzyni), więc nie ma pokoi tylko dla dwóch graczy ani dla jednego.
- **Pokój to stanowisko na trasie, nie osobny ekran:** odcinek poziomu szerokości najwyżej 24 kafli (ekran to 24 × 13,5 kafla), w którym kamera stoi w miejscu, żeby cała zagadka była widoczna (jak przy arenie minibossa, `lockCamera`). Wejście i wyjście są w poziomie ścieżki, bez ładowania.
- Wszystko to dane poziomu (`L.add(typ, …)` i znaki kafli), logika w osobnym pliku `js/puzzle/puzzle.js`.

**Elementy (słownik):**

| Element | Zachowanie | Znak / typ |
| --- | --- | --- |
| **Skrzynia** (`crate`) | pchana w poziomie przez gracza (pcha się biegiem w skrzynię, prędkość połowiczna), spada pod wpływem grawitacji, **nie da się jej ciągnąć**. Można na niej stać i z niej skakać, co pozwala dostać się wyżej. Skrzynię można ułożyć na skrzyni tylko zrzutem z półki (spada i się układa), pchnąć stos się nie da. Ciężka skrzynia (`heavy`, dwie małpy) zostaje poza pierwszą wersją, bo każdy pokój ma się dać rozwiązać jedną małpą. **Skrzynia, która wpadnie w kolce, wodę lub dziurę, wraca na swoje miejsce z obłoczkiem dymu** (to zdejmuje większość ślepych zaułków) | obiekt |
| **Płyta naciskowa** (`plate`) | aktywna, gdy stoi na niej gracz albo skrzynia. Otwiera przypisane drzwi (kolor) | obiekt |
| **Drzwi / krata** (`gate`) | zamknięte, dopóki płyta, dźwignia lub klucz tego koloru ich nie otworzą | obiekt / kafel `D` |
| **Dźwignia / przełącznik** (`lever`) | przełącza się **trafieniem bananem** albo dotknięciem, zmienia stan drzwi, mostów lub platform | obiekt |
| **Klucz i zamek** (`key`, `lock`) | klucz leci za małpą i otwiera zamek kolorem. W 2P klucz niesie ten, kto go podniósł | obiekt |
| **Kruchy blok** (`crack`) | pęka od banana (nie od ciosu małpy), robi przejście. Można wysadzić też beczką | kafel `C` |
| **Beczka z prochem / bomba** (`barrel`) | pchana jak skrzynia, wybucha od banana i niszczy kruche bloki w promieniu 2 kafli (też rani małpę, jeśli stoi blisko) | obiekt |
| **Spadający głaz** (`boulder`) | styl Boulder Dash: spada, gdy pod nim znika kafel, miażdży wrogów (nie małpy: małpa dostaje tylko obrażenie), blokuje przejście, gdy leży | obiekt |
| **Kopalna ziemia** (`dirt`) | kafel, który znika, gdy się w niego **wejdzie z boku albo od góry** (jak kopanie w Boulder Dash; samo „od góry” nie wystarcza, bo głaz leży na ziemi i nie da się jej dotknąć z góry). Pozwala wydrążyć tunel i spuścić głaz | kafel `d` |
| **Teleport** (`warp`) | parami, przerzuca gracza i skrzynię, kolorami (wzór: Robbo) | obiekt |
| **Magnes** (`magnet`) | przyciąga skrzynie z żelaza w linii prostej. Można go włączyć dźwignią, używany w jaskini i w wieży | obiekt |
| **Lód i ślizg** | kafle, na których skrzynia i małpa się ślizgają do zderzenia z ścianą (zagadki z pchnięciem) | kafel `i` |
| **Zapadająca się platforma** | rozpada się po sekundzie po wejściu. Używa jej też podgra ortografii | obiekt |
| **Działo z kremem** (`cannon`) | wzór: działka laserowe z Robbo. Co ok. 2 s strzela poziomą wstęgą kremu (zapowiedź: lufa błyska). Trafienie zabiera kawałek tortu, wstęgę zatrzymuje skrzynia, beczka i ściana | obiekt |
| **Orzech** (`nut`) | wzór: śruby z Robbo. Kilka orzechów w pokoju, a wyjście (drzwi) otwiera się, gdy zebrane są wszystkie | obiekt |
| **Pływanie skrzyń** | skrzynia wepchnięta do wody pływa po powierzchni jak platforma. **Banan trafiony w pływającą skrzynię popycha ją o kafel** (tylko w wodzie, na lądzie banan skrzyń nie rusza) | zasada |

**Co bierzemy z Robbo, a czego nie.** Robbo to gra z Atari 8-bit (1989, Janusz Pelc): robot zbiera śruby na ekranach pełnych skrzyń, bomb, magnesów, teleportów, kluczy i działek, a potem odlatuje kapsułą. Bierzemy to, co daje „aha!”: pchanie skrzyń, klucze i drzwi, teleporty, magnesy, bomby z reakcją łańcuchową, działka (jako cień do zasłonięcia), zbieranie wszystkich „śrub” przed wyjściem (u nas orzechy). **Nie bierzemy:** ruchów turowych (u nas czas rzeczywisty i skok), ograniczonej amunicji, wrogów-oczu i nietoperzy ani ślepych uliczek bez wyjścia.

**Wzorce i wskazówki projektowe (liczby oparte na fizyce gry):** skok dosięga ok. 2,7 kafla w górę i ok. 3,5 kafla w dal (`JUMP_V` −4,7, `GRAV` 0,25, `RUN` 1,5). Mur 3-kafelkowy jest więc za wysoki na skok, ale z jedną skrzynią (1 + 2,7) już się da; mur 4-kafelkowy wymaga dwóch skrzyń (stosu). Pchanie skrzyni idzie z połową prędkości biegu (ok. 0,35 s na kafel). **Ruch** w opisach poniżej to jedno ciągłe pchnięcie (dowolna liczba kafli), nie jeden kafel.

**Legenda szkiców** (widok z boku, jeden znak = kafel; szkice są poglądowe, dokładne wymiary wyjdą z poziomu i z testu rozwiązalności): `#` ściana, `.` pusto, `@` start małpy, `B` skrzynia, `P` płyta, `D` brama, `>` wyjście, `C` kruchy blok, `o` beczka, `O` głaz, `d` ziemia, `i` lód, `T` teleport, `^` kolce, `~` woda, `G` prezent, `K` klucz, `Z` zamek.

### Trudność i zamknięte obejścia (decyzja v0.6)

- **Decyzja Głównego Testera:** pokoje są za proste. Podnosimy trudność **mocno** (**5 lub więcej ruchów** w rozwiązaniu) dla pokoi późniejszych poziomów i **zamykamy wszystkie możliwości obejścia**. Gra jest dla 11-latka i często w 2P, więc trudność narasta stopniowo (pokoje 1–2 zostają łatwe jako wprowadzenie, pokoje 3–15 stopniowo wymagają coraz więcej).
- **Brak obejść:** nie może być drogi dalej bez rozwiązania pokoju. Dotyczy:
  - przeskoku (mur, brama, przepaść nie mogą dać się pokonać skokiem z bieganiem, z balonem ani z podwójnym skokiem po skrzyni lub wrogu),
  - ominięcia górą lub dołem (sufit, podłoga i ściany zamykają pokój; dolna część jest dostępna tylko przez wyjście),
  - hakiem Curly'ego (kotwice nie mogą skracać drogi poza zamierzoną) i dashem Prostego (brama i mur muszą być wyższe/szersze niż dash),
  - zadziałania „sąsiedniego” mechanizmu spoza pokoju,
  - cofnięcia się i obejścia drugą trasą (jedyne wyjście z pokoju prowadzi przez to, co trzeba zrobić).
- **Mocniejsze łamigłówki (5+ ruchów):** dodajemy kombinacje mechanizmów, np. skrzynia + płyta + dźwignia banana + klucz w jednym pokoju, kilka płyt w kolejności, brama otwierana kilkoma dźwigniami, beczka + kruche bloki + głaz razem, lód z kilkoma zderzeniami. Mechanizmy ze słownika zostają te same; zmienia się liczba i układ elementów w pokojach `schodek`, `zrzut`, `pietrowy`, `most`, `schodek2`, `zapalnik`, `wysadzanie`, `glaz`, `tratwa`, `slizg`, `magnes`, `portal`, `dzialo`, `klucze`, `torcik`.
- **Rozwiązalność wciąż jest pilnowana:** solver (`js/puzzle/solver.js`, `tests/puzzle_solver.test.js`) dla każdego pokoju znajduje rozwiązanie z minimalną liczbą ruchów; test sprawdza, że minimalna liczba ruchów dla pokoi 3–15 wynosi co najmniej **5** (pokoje 1–2: wprowadzenie, mogą być krótsze). Detektor ślepego zaułka i R działają jak dotąd.
- **Test braku obejścia:** dla każdego pokoju test gry (`tests/puzzle_room_*.test.js`) próbuje przejść bez rozwiązania (bieg, skok, podwójny skok z balonem, hak, dash, brak skrzyń) i sprawdza, że gracz nie przekracza wyjścia z pokoju (prawa strona bramy/wyjścia nie jest osiągalna). Sprawdzenie osiągalności z użyciem modelu `PuzzleSolver` bez obiektów łamigłówek (płyty bez skrzyń, brak kluczy).
- **Trudność a podpowiedzi:** podpowiedź o klawiszu R i podpowiedzi po 2 i 4 resetach zostają, ale wskazują ogólny kierunek, nie rozwiązanie wprost (do 5+ ruchów podpowiedź krokowa byłaby nadmiarowa). **Założenie:** po 4 resetach podświetla tylko pierwszy ruch.
- Pokój musi pozostać w obrębie 24 kafli szerokości i mieścić kamerę (pozostałe zasady z tego dokumentu bez zmian).

Szkice poniżej pokazują układy pokoi; po przebudowie v0.6 aktualny układ i liczbę ruchów pilnują testy `tests/puzzle_room_*.test.js` i `tests/puzzle_solver.test.js`.

#### Poziom 3 (Dżungla: Prosta Ścieżka, `jungle-1`) — wprowadzenie: jedna skrzynia

**Pokój 1 „Schodek” (trasa główna, 1 ruch, zostaje wprowadzeniem; obejścia zamknięte testem losowych skoków).** Mur 3 kafle, jedna skrzynia. Przepchnij ją pod mur, wejdź na nią i skocz.
```
.......................
............##.........
............##.........
.@....B.....##....>....
#######################
```

#### Poziom 4 (Plaża: Bananowa Zatoka) — skrzynia i płyta

**Pokój 2 „Zrzut na płytę” (trasa główna, 1 ruch).** Skrzynia stoi na półce; zepchnięta z krawędzi spada na płytę i trzyma bramę otwartą. Uczy, że skrzynia ma grawitację i że płyta „trzyma”, dopóki coś na niej leży.
```
.......................
.@.B........D..........
######......D..........
######P.....D...>......
#######################
```

#### Poziom 5 (Plaża: Fala za Falą)

**Pokój 3 „Piętrowy mur” (trasa główna, 6 ruchów, 10 pchnięć).** Pokój ma zamknięty sufit i szerokość 21 kafli. Trzy kraty stoją szeregowo, płyty leżą przed każdą z nich, więc trzy pierwsze skrzynie otwierają je po kolei (każda krata puszcza dopiero po wciśnięciu swojej płyty). Dalej jest półka z niskim sufitem i mur 4 kafle. Dwie ostatnie skrzynie (jedna na podłodze, jedna na półce) trzeba złożyć w stos pod murem: półka sama nie dosięga szczytu. Pięć skrzyń, każda potrzebna (sprawdza to test).
```
#####################
...D..E..F..####.....
...D..E..F...........
...D..E..F...B...##..
...D..E..F..####.##..
...D..E..F.......##>>
@BPDBQEBRF#.B....##>>
#####################
```

#### Poziom 6 (Miasto: Neonowy Deszcz) — banan jako narzędzie

**Pokój 4 „Most z bumerangu” (trasa główna, rzut + 9 pchnięć).** Przepaść 6 kafli leży pod niskim sufitem (skok ani balon jej nie pokonają), dźwignia wisi na drugim brzegu. Rzuć banan z krawędzi: most się wysuwa, potem wraca do ręki. Za mostem są dwie skrzynie i dwie płyty obok muru 3 kafle, krata po jednej i po drugiej stronie muru: skrzynie trzeba pchać na zmianę (jedna przed drugą), a kraty trzymają je w środku. Detektor ślepego zaułku jest wyłączony, dopóki most jest schowany, a po wysunięciu działa.
```
#############
........E.D..
........E.D..
........E.D..
........E#D..
........E#D>>
@B.B..QPE#D>>
#############
```

#### Poziom 7 (Miasto: Dachy)

**Pokój 5 „Płyta pod schodkiem” (trasa główna, 8 pchnięć).** Zamknięty dach, szerokość 21 kafli. Dwie kraty szeregowo (płyty przed każdą), dalej półka z niskim sufitem i mur 4 kafle. Pierwsze dwie skrzynie otwierają kraty, trzecia (na podłodze) i czwarta (na półce) składają się w stos pod murem. Każda skrzynia jest potrzebna.
```
#####################
.....D..E..####......
.....D..E............
.....D..E...B...##...
.....D..E..####.##...
.....D..E.......##.>>
@BP.QDB.E#...B..##.>>
#####################
```

#### Poziom 8 (Jaskinia: Echo Kolców) — kruche bloki, beczki, głazy

**Pokój 6 „Wysadzanie” (trasa główna, 6 ruchów + 3 rzuty).** Trzy twarde zatyczki (murki 3 kafle wysokości pod kurtyną skały, więc nie da się ich ominąć górą) i trzy beczki w rzędzie. Każdą beczkę dopchnij do swojej zatyczki, cofnij się co najmniej 3 kafle (wybuch rani w promieniu 2, a beczka obok żywej wybucha łańcuchem i przepada) i trafij ją bananem. Następna beczka czeka za zatyczką.
```
.......................
...........CC..........
...........CC..........
.@....o....CC.......>..
#######################
```

**Pokój 7 „Zapalnik” (trasa główna, 6 ruchów + 3 rzuty).** Najłatwiejszy z trzech pokoi z beczkami: komora z trzema twardymi zatyczkami i trzema beczkami co 3–5 kafli. Wzór jak w „Wysadzaniu”, ale w jednej wąskiej komorze: dosuń, cofnij się o 3, banan, i tak trzy razy. Beczki stoją zbyt blisko, by wysadzić dwie naraz.

**Pokój 8 „Głaz na płytę” (trasa główna, 10+ ruchów).** Pokój 24 kafle: 1) beczka i banan rozbijają zatyczkę przed szybem; 2) kopiesz ziemię, głaz spada na płytę i otwiera pierwszą bramę; 3) skrzynia na płytę drugą bramę; 4) skrzynia na płytę trzecią. Płyty stoją daleko od swoich bram, a wrogów nie ma w pokoju.

#### Poziom 9 (Jaskinia: Niska Woda) — lód, woda, magnes; kubizm przestawia „płaszczyzny”

**Pokój 9 „Ślizg do płyty” (trasa główna, 6+ ruchów).** Korytarz z lodem (12 kafli) i trzy skrzynie. Najpierw beczka z bananem rozbija twardą zatyczkę, dalej skrzynie jadą po lodzie aż do ściany, a trzy płyty (c, b, a) otwierają trzy bramy w odwrotnej kolejności. Kolejność pchnięć: najdalsza skrzynia najpierw (ogranicznik), potem kolejne; zła kolejność zacina, R naprawia.

**Pokój 10 „Tratwa” (trasa główna, 7+ ruchów + rzuty).** Woda 7 kafli szerokości (skok ma 3,5), za nią mur z twardej zatyczki. Wepchnij skrzynie do wody i popchnij je bananem, wejdź na nie, a po drugiej stronie dopchnij beczkę do zatyczki, cofnij się i rzuć bananem. Skrzynie pływają tylko na wodzie i nie toną.

**Pokój 11 „Magnes” (trasa główna, 10+ ruchów).** Wyspa 24 kafle. Beczka i banan rozbijają twardą zatyczkę, schodki prowadzą nad kolcami do żelaznej skrzyni. Magnes ciągnie ją na płytę i otwiera bramę a, zwykła skrzynia na drugą płytę otwiera bramę b, a ostatnia beczka z zatyczką zamyka drogę do prezentu.

#### Poziom 10 (Wieża: Schody Torciakowe) — łączenie technik

**Pokój 12 „Teleporty” (trasa główna, 6 pchnięć wg solvera).** Dwie skrzynie i jeden portal. Pierwszą wepchnij w portal: wyjedzie z drugiej strony muru i ślizga się na płytę b (22), druga zostanie na płycie a (21). Obie kraty (24, 25) otwierają się dopiero przy dwóch płytach. Małpa teleportuje się tak samo, ale musi przeskoczyć skrzynie. Odwrotna kolejność zakleszcza skrzynie na portalu (R).

**Pokój 13 „Klucze w kolejności” (trasa główna, złoty kawałek tortu, 10 ruchów).** Trzy klucze (żółty, czerwony, żółty), trzy zamki w drzwiach stojących na podłodze, bez wabików. Każdy klucz trzeba zdobyć: żółty wisi w kieszeni dachu, a schodkiem jest skrzynia, którą zatrzymuje zamek; czerwony leży za twardą zatyczką, więc najpierw beczka i banan; drugi żółty wisi w kieszeni, a schodkiem jest skrzynia, która staje na płycie i otwiera kratę przed ostatnim zamkiem. Klucz jest niesiony nad głową i jednorazowy. Zużyty klucz bez otwarcia zamka (pułapka w kolejności) wykrywa detektor, a R przywraca pokój.

**Pokój 14 „Działo z kremem” (trasa główna, prezent, 5+ ruchów).** Korytarz 18 kafli podzielony dwoma murami: skrzynia i małpa przechodzą tylko przez dwa portale (czerwony, żółty). Za drugim portalem skrzynia jest tarczą przed działem: pchaj ją przed sobą (zasłania małpę) aż do celu.

**Pokój 15 „Pokój Torcika” (trasa główna, złoty kawałek tortu + prezent, 9 ruchów).** Finałowa zagadka: trzy orzechy, żółty klucz, zamek i płyta, a brama wyjściowa otwiera się po zebraniu wszystkich orzechów. Skrzynia-schodek daje orzech i klucz na bloku, druga skrzynia na płytę otwiera kratę, klucz otwiera zamek między orzechami, a krem z działa pilnuje ostatniego odcinka.

**Podsumowanie rozłożenia (łamigłówki zaczynają się od poziomu 3):** poziom 3: 1 pokój (`schodek`), 4: 1 (`zrzut`), 5: 1 (`pietrowy`), 6: 1 (`most`), 7: 1 (`schodek2`), 8: 3 (`zapalnik`, `wysadzanie`, `glaz`), 9: 3 (`tratwa`, `slizg`, `magnes`), 10: 4 (`portal`, `dzialo`, `klucze`, `torcik`), razem **15 pokoi**, wszystkie obowiązkowe na trasie głównej. Poziomy 1–2 i 11 (boss) bez łamigłówek. **Stopniowanie:** poziomy 3–5 używają wyłącznie skrzyni, płyty i kraty (gracz uczy się pchać, spadać i stawiać skrzynię na płycie), 6–7 dokładają dźwignię na banan, 8 kruche bloki, beczki, głaz i ziemię, 9 lód, wodę i magnes, 10 teleporty, klucze i działo. Pierwsza skrzynia pojawia się więc już w trzecim poziomie, na trasie głównej, w pokoju, który da się przejść w kilka sekund, żeby nikt nie utknął na początku.

**Klawisz R (przytrzymanie 40 klatek) = to samo co ślepy zaułek, tylko od razu:** pokój wraca do początku, a gracze (obaj w 2P) wracają do checkpointu przed pokojem. Nie liczy się jako śmierć, więc nie odbiera premii za poziom bez respawnu.

**Podpowiedź o klawiszu R.** Gdy gracz spędzi ok. 40 s (2400 klatek) w pokoju albo do 5 kafli przed nim, a pokój nie jest rozwiązany i gracz jeszcze nie użył R, na 7 s pojawia się plansza „Zacięło się? Przytrzymaj klawisz R: wróć przed pokój” (na dotyku: „przycisk R”). Podpowiedź wraca co minutę pobytu. Na dotyku w nierozwiązanym pokoju widać przycisk **R** (lewy bok ekranu).

**Nagrody i zapis.** Pokoje nie dają osobnej nagrody (nie ma już pokoi opcjonalnych); prezent stojący w pokoju to zwykły prezent poziomu. Zapis: `lv[id].puz[pokój] = { done, resets }`, a prezenty liczą się do tej samej sumy co z poziomów i podgier. Pokoje na trasie głównej nagrody nie dają.

**Wykrywanie ślepego zaułka (automatyczny reset).**
- **Definicja:** stan pokoju (pozycje skrzyń, beczek, głazów, stan płyt, drzwi, kluczy i dźwigni, plus pole, na którym stoi małpa), z którego **żadna sekwencja ruchów nie prowadzi do wyjścia lub nagrody**. Chodzi też o uwięzioną małpę (np. wykopała się do dołu bez drogi powrotnej) i o skrzynię zasłaniającą jedyne przejście.
- **Jak:** każdy pokój ma w danych **graf stanów** liczony przez solver z testu rozwiązalności (`js/puzzle/puzzle.js`, ten sam kod w grze i w teście). Po każdej **zmianie**, która się „ustabilizowała” (skrzynia przestała spadać, beczka wybuchła, klucz użyty, głaz spadł, ziemia wykopana), gra sprawdza stan jednym przeszukaniem w głąb; nie liczy co klatkę. Solver używa tego samego modelu ruchu co `tests/level_kit.js` (skok ok. 2,7 kafla w górę i 3,5 w dal), więc „da się dojść” znaczy to samo w grze i w teście.
- **Ostrożność:** detektor odpala **tylko wtedy, gdy ma pewność** (przeszukanie przeszło całą przestrzeń stanów i nie znalazło rozwiązania). Przy przekroczeniu limitu stanów (np. 200 tys.) gra uznaje stan za „możliwy do rozwiązania” i zostawia R. Test pilnuje, że żaden poprawny stan nie jest uznany za ślepy zaułek, a każdy ślepy jest wykryty.
- **Kiedy tylko w pokoju:** sprawdzenie działa, gdy co najmniej jedna małpa jest w strefie pokoju (24 kafle). Jeśli gracze wyjdą z pokoju, stan zostaje; po powrocie (lub po „Spacji” po game over) pokój jest zerowany, jeśli był w ślepym zaułku, a nierozwiązany pokój wraca do stanu początkowego (reguła powyżej).
- **Komunikat i odliczanie:** w chwili wykrycia u góry ekranu pojawia się napis **„To był ślepy zaułek! Za chwilę zaczynamy od nowa”** (kolor i ramka jak plansze podgier, bez czerwieni i bez dźwięku obrażeń). Przez **3 sekundy (180 klatek)** gra toczy się dalej, żeby gracz zobaczył, co poszło nie tak (skrzynię w kącie, zamknięte drzwi). Po 3 sekundach: **przejście do ostatniego checkpointu** jak po respawnie (`Game.respawn`), krótki efekt dymu u źródła i u celu, pokój wraca do stanu początkowego. W 2P przenoszeni są **obaj** gracze (gumka `tetherPlayers` wciąga drugiego i tak).
- **Anulowanie:** odliczanie przerywa się, jeśli gracz sam wciśnie R albo wyjdzie z pokoju przed upływem 3 sekund. Pauza zatrzymuje licznik. Śmierć gracza w trakcie odliczania działa jak zwykły respawn (pokój i tak wraca do stanu początkowego), więc nie ma podwójnego przeniesienia.
- **Bez kary:** brak utraty tortu, brak wpisu „porażka” w zapisie, czas poziomu nie jest cofany, prezenty i orzechy zebrane poza pokojem zostają. Licznik prób pokoju (`lv[id].puz[pokój].resets`) rośnie, ale służy tylko statystyce i ewentualnej podpowiedzi.
- **Podpowiedź po 2 resetach:** po drugim resecie tego samego pokoju w jednej sesji gra pokazuje krótką podpowiedź („Spróbuj najpierw przepchnąć skrzynię pod mur”) pod komunikatem; po czwartym dodatkowo zaznacza miejsce, gdzie ma stanąć skrzynia (jak w podgrach „po dwóch błędach gra podpowiada”).
- **Test:** `tests/puzzle.test.js` przechodzi wszystkie osiągalne stany każdego pokoju (przeszukanie wszerz po pchnięciach) i sprawdza trzy rzeczy: (1) rozwiązanie istnieje ze stanu początkowego, (2) stan ślepy wywołuje komunikat, a po 180 klatkach gracz jest na checkpoincie z pokojem w stanie początkowym i bez utraty tortu, (3) stan rozwiązywalny nigdy nie wywołuje komunikatu.

**Etapy wdrożenia (propozycja).**
1. `Crate` i płyta z bramą, pokoje 1–2, przycisk R, solver w teście i **detektor ślepego zaułka z odliczaniem 3 s** (musi być od pierwszego etapu, bo bez niego pokój z jedną skrzynią może zablokować grę). Dzięki temu poziomy 3, 4 i 5 mają swoje pokoje (1, 2 i opcjonalny 3).
2. Dźwignia na banan i most (pokój 4), kruche bloki i beczki (6–7), głaz i ziemia (8).
3. Lód (9), woda i pływające skrzynie (10), magnes (11).
4. Teleporty, klucze, działo (12–14) i pokój finałowy (15).

**Do rozstrzygnięcia (decyzje Głównego Testera):**
- **Głaz a „wrogowie giną tylko od banana”:** zasada projektu zabrania skoku na głowę. Proponuję, żeby głaz **nie zabijał** (pokój 8 działa na płytę), a wersja ze zrzutem na jamnika została ewentualnie jako opcjonalny dodatek. Wcześniejszy zapis „miażdży wrogów” należy wtedy uznać za przestarzały.
- **Ziemia z boku:** kopanie wyłącznie od góry nie działa dla głazu leżącego na ziemi, więc zmieniam na „z boku lub od góry” (patrz słownik).
- **Skala:** 15 pokoi to dużo pracy przy jednym solverze. Pierwsza wersja może zawierać 7 pokoi na trasie i 3 opcjonalne (3, 7, 13), a reszta dojdzie, jeśli się spodoba.
- **Komunikat i czas:** 3 sekundy odliczania to decyzja Głównego Testera. Do potwierdzenia: czy napis ma mieć licznik („3… 2… 1…”), czy sam napis, oraz czy po resecie gra ma zachować rozwiązane już elementy w pokoju (propozycja: nie, pokój wraca do początku).
- **Czy prezenty z pokoi mają zwiększać sumę w finale** (więcej fajerwerków), czy zastępować istniejące ukryte prezenty poziomu. Propozycja: zwiększają.

**Pułapki techniczne (do uwzględnienia przy implementacji):**
- **Fizyka skrzyń** to osobny byt (`Crate`) z hitboxem na siatce kafli, ruszany po jednym kaflu, żeby nie psuć kolizji graczy (`moveBody` jest dla jednego ciała). Skrzynia na ruchomej platformie jedzie razem z nią, ale tylko w wersji pierwszej, bez łańcuchów skrzyń.
- **Restart pokoju:** `Level` trzyma kopię początkowych pozycji elementów łamigłówki (`Puzzle.reset(room)`). Po rozwiązaniu pokój zostaje rozwiązany na stałe (otwarty most, brama, zabrany prezent). Nierozwiązany pokój wraca do stanu początkowego przy każdym powrocie do checkpointu (śmierć, ślepy zaułek, R); stanu zagadki **nie zapisujemy** w checkpoincie, bo gracz po śmierci i tak startuje przed wejściem.
- **Test rozwiązalności:** prosty solver w teście (przeszukiwanie stanów na siatce) dla pokoi z skrzyniami. Nie rozwiązuje całej gry, tylko sprawdza, że istnieje sekwencja pchnięć prowadząca do wyjścia.
- **Gumka 2P** (`tetherPlayers`): łamigłówki z płytami wymagają, żeby gracze mogli się rozdzielić na kilka ekranów. Trzeba zwiększyć dozwoloną odległość w pokojach z płytą albo wyłączyć gumkę w tych pokojach.
- **Trudność dla wieku 11:** zagadki mają dawać „aha!”, a nie wymagać planowania na kilkanaście ruchów. Mimo to decyzja v0.6 podnosi poprzedni limit 3–4 ruchów: patrz „Trudność i zamknięte obejścia”.
- **Skrzynia w wąskim przejściu:** jeśli skrzyni nie da się obejść i zasłania drogę, to jest ślepy zaułek jak każdy inny (detektor odpala reset). Skrzynia, która wpadnie w kolce, wodę lub dziurę, wraca na swoje miejsce (patrz słownik), więc to nie jest zaułek.
- **Kamera i checkpoint:** na stanowisku kamera jest zablokowana (`lockCamera`), a **checkpoint stoi tuż przed wejściem do każdego pokoju** (test: najbliższy checkpoint na lewo od pokoju jest nie dalej niż 12 kafli i nie za nim). Dzięki temu przeniesienie z ślepego zaułka kończy się u wejścia, a nie kilka ekranów wcześniej.
- **Pokoje a zasady podgier:** pokój nie ma limitu czasu ani Esc po 8 s, bo nie jest podgrą: można go zostawić (wyjść na trasę) w dowolnej chwili, a nagroda jest tylko za rozwiązanie.
