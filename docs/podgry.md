# Podgry i dodatki

Część specyfikacji przeniesiona z `docs/spec.md` bez zmian treści (indeks: `docs/spec.md` §9–10).

### Podgry i dodatki (propozycje, do zrobienia)

Nowy pomysł z rozmów po v0.5: poziomy dostają krótkie **podgry** (1–3 min), które przerywają platformówkę, zmieniają widok albo zasady i wracają do normalnego poziomu. Podgry są **opcjonalne dla postępu** (poziom da się skończyć bez wygrywania, ale po wejściu trzeba podgrę dograć do końca), a nagrodą jest **5 prezentów dla Ostrego** (patrz „Nagrody za podgry”). Przydział do poziomów to propozycja (do potwierdzenia, patrz „Otwarte pytania”). Każda podgra to osobny stan gry i osobny plik JS (jak `js/screens/slots.js`), wchodzi się do niej tak jak do automatów: podejść do obiektu i nacisnąć ↓ / S (w 2P wystarczy, że zrobi to jeden gracz, podgra obejmuje obu).

**Zasady podgier (obowiązują wszystkie, decyzja Głównego Testera):**
- **Podgra to przerywnik: krótka (ok. 1 minuta, najwyżej 1,5), łatwa i przyjemna.** Progi wygranej i trudność są łagodne, tak by 11-latek wygrywał przy drugiej–trzeciej próbie, a często za pierwszym razem.
- **Wejście do podgry tylko na żądanie (`↓` / `S`):** żadna podgra nie włącza się sama (`autoEntry` i `wantsIn` w `js/actors/things.js` wymagają wciśnięcia `↓` / `S` przy wejściu). Wyjątkiem są tylko automaty „jednoręki bandyta” z poziomu 3 (easter egg `slotEntry`: włączają się same na ziemi w środku automatu, a skokiem z rozbiegu da się je ominąć).
- **Z podgry można wyjść ręcznie klawiszem Esc, ale dopiero po 8 sekundach** od jej początku (`Game.SKIP_T`, `Game.canSkip()`; od tej chwili na dole ekranu pojawia się „Esc - pomiń podgrę”). Wyjście jest bez nagrody i bez kary w tortach, także na „Gotowi?” i po przegranej; nie ma przycisku „Pomiń”. W neonach i bramach tabliczki Esc po 8 sekundach przerywa próbę, bez nagrody i bez kary. Każda podgra i tak **kończy się sama** (czas, liczba zadań albo limit prób na zadanie, po którym pokazuje się rozwiązanie i gra idzie dalej), więc nikt nie utknie. **Po wyjściu z podgry (Esc albo koniec) obie małpy stają po prawej stronie wejścia**, na twardym gruncie, żeby nie musiały jej obchodzić (`Game.exitMini`).
- **Intro:** Ostry cieszy się z tortu (skacze, nuty), po porwaniu jest tylko lekko zły i zdeterminowany (zmarszczone brwi, zaciśnięte pięści, bez czerwieni i bez „#!?”), chce odzyskać tort, a w scenie pościgu biegnie z małpami animowanym biegiem (`Intro.ostryPose`).
- **Przegrana nie blokuje drogi:** to po prostu brak 5 prezentów. Można iść dalej, a potem wrócić i wejść jeszcze raz (prezenty tylko za pierwszą wygraną). Podgry nie są bramą do dalszej części poziomu.
- Po przegranej plansza końcowa pokazuje „Spróbuj jeszcze raz!” i od razu ją powtarza albo wraca do poziomu (decyzja gracza klawiszem banana).

Wspólne zasady:
- Pytania i słowa są w danych (tablica w osobnym pliku), po polsku, dla 11-latka. Po złej odpowiedzi **nie ma kary w tortach**: błąd kosztuje tylko czas albo powtórkę. Po dwóch błędach z rzędu gra podpowiada (na przykład wyświetla regułę).
- Pasek postępu i licznik poprawnych odpowiedzi na górze ekranu. Wynik zapisuje się w `Save` jak czas poziomu (`lv[id].mini[nazwa]`).
- 2P: gracze współpracują, a wynik jest wspólny (poza wyścigiem, który jest z natury rywalizacją).

**Nagrody za podgry (5 prezentów za każdą):**
- **Wygrana w każdej podgrze daje 5 prezentów „dla Ostrego” (`Game.MINI_PRIZE = 5`).** Podgry z nagrodą: wyścig rowerowy (5), ortografia (2), angielski (7), tabliczka mnożenia (8), strzelnica (6), kokosowa inwazja w stylu Space Invaders (1), tort na ułamki (10), programowanie małpy (2), który kontynent (9) i ciągi i wzory (4). Razem **50 prezentów**. Poziom 2 ma dwie podgry (ortografia i programowanie), a poziom 3 żadnej, bo jest tam tylko easter egg z automatami. Kubizm (9) to sama oprawa wizualna i nagrody nie ma, a automaty z poziomu 3 zostają osobnym easter eggiem (1 prezent przy co najmniej 8 małpach).
- **Co to znaczy „wygrać”:** wyścig: pierwsze miejsce (w 1P przed botem); ortografia: co najmniej 4 z 5 dyktand; angielski: złożone co najmniej 2 z 3 słów; tabliczka: wszystkie 5 bram otwartych bez więcej niż 3 pomyłek; ułamki: 4 z 5; programowanie: 3 plansze; kontynenty: 4 z 6; wzory: 4 z 5; inwazja: 240 punktów albo wszyscy wrogowie; strzelnica: patrz niżej. Próg jest łagodny, bo to prezent urodzinowy.
- **Raz na zapis.** Pięć prezentów pada tylko za pierwszą wygraną danej podgry. Powtórki służą poprawie rekordu (`lv[id].mini[nazwa] = { won, best }`), ale nie dają nowych prezentów, więc nie da się ich nabijać.
- **Prezenty z podgier wchodzą do tej samej sumy co prezenty z poziomów** (suma z zapisu, w finale: `Σ lv[*].gifts + Σ lv[*].mini[*].won × 5`). Nie znikają po Game over, bo zapisują się od razu po wygranej, nie dopiero po końcu poziomu.
- **Przebieg wejścia:** małpa staje w strefie wejścia (budka, wypożyczalnia, tablica) i naciska **↓ / S**; nad wejściem widać podpowiedź. Po krótkiej planszy „Gotowi?” wchodzi nowy widok. W 2P wystarczy, że wejdzie jeden gracz, podgra obejmuje obu, a na czas podgry reszta poziomu stoi (wrogowie nie atakują). Po 8 sekundach można wyjść klawiszem Esc (`Game.canSkip()`). Podgry będące elementem poziomu (angielski, tabliczka) działają w trakcie biegu przez poziom, a nagrodę wypłacają po wypełnieniu progu.

#### Podgra 1 — wyścig rowerowy (poziom 5, plaża)
Małpy docierają do **wypożyczalni rowerów** na promenadzie. Po wciśnięciu ↓ / S widok zmienia się na **widok z góry**, jak w Micro Machines z lat 90.: jeden ekran z całym torem (pętla wokół wydm i palm), małpy na rowerach.
- **Zawodnicy:** 2P: Curly kontra Prosty. 1P: Curly kontra Prosty sterowany przez grę (wzorzec trudności: „gumka”, bot nie ucieka zbyt daleko i nie zostaje zbyt w tyle). Opcjonalnie jamnik na deskorolce jako trzeci bot.
- **Sterowanie** (jak w grze): lewo/prawo skręcają, skok = gaz, kucanie = hamulec, klawisz banana zostawia na torze **skórkę od banana**, na której przeciwnik się obraca. Skręt jest obrotem o dowolny kąt, rower ma bezwładność.
- **Tor:** 3 okrążenia, ok. 60–90 s. Piasek poza torem zwalnia, kałuże i parasole są przeszkodami, rampa daje skok z małym przyspieszeniem, na mecie szachownica.
- **Koniec:** kto pierwszy minie metę trzeci raz, **skacze z radości** (animacja skoku, konfetti, dźwięk), po 2–3 s widok wraca do platformówki i poziom toczy się dalej. Przegrany macha ogonem. Nagroda: zwycięzca dostaje **5 prezentów** za pierwszą wygraną (w 1P tylko po pokonaniu bota; w 2P prezenty dostaje wspólna pula, bo prezenty są dla Ostrego, a nie dla gracza). Esc przerywa wyścig bez nagrody.
- **Technika:** `js/screens/race.js`, stan gry `race`, własny render z góry (tor w kodzie, kafle 16 × 16, ten sam ekran 384 × 216).

#### Podgra 2 — tabliczka mnożenia do 100 (poziom 8, jaskinia „Echo Kolców”)
Pomysł: **bramy z działaniem i odpowiedzi do ustrzelenia bananem**, czyli to, co w tej grze najlepiej działa (banan-bumerang).
- W jaskini są **kamienne bramy** z działaniem na tablicy, np. `7 × 8 = ?`. Obok bramy unosi się **kilka świecących liczb** (np. 54, 56, 63) w bąblach. Trzeba **trafić bananem w poprawną liczbę**. Brama się otwiera. Trafienie złej liczby: bąbel pęka z „echo” i brama się nie otwiera, pojawia się następny zestaw (po kilku błędach brama podpowiada: pokazuje wynik tabliczki w formie np. 7 + 7 + … ).
- **Poziom trudności rośnie z postępem poziomu:** pierwsze bramy ×2, ×5, ×10, potem ×3, ×4, ×6, na końcu ×7, ×8, ×9 i działania do 10 × 10 = 100 (cała tabliczka). Odpowiedzi błędne są wiarygodne (np. wynik sąsiedniego mnożenia: 7 × 8 = 54 zamiast 56, odwrócone cyfry).
- **Bramy blokują drogę** w głąb jaskini (ok. 6–8 bram na poziom). Poziom da się ominąć bramą alternatywną (trudniejszy skok z kolcami), więc matematyka nie jest przymusem, ale tańszą drogą.
- **Rozstaw bąbli:** liczby są rozłożone szeroko, co 48 px (kula banana ma 24 px szerokości, więc przerwa między bąblami jednego gracza to 24 px) i wznoszą się łukiem, tak żeby dało się trafić w jedną bez zahaczenia o sąsiednią. Układ zajmuje ok. 130 px na lewo od bramy; działanie na tablicy i bąble pokazują się, gdy gracz jest bliżej niż 160 px.
- W 2P każdy gracz ma swoje bąble (kolor bananów): poprawna odpowiedź jednego otwiera bramę dla obu. Bąble drugiego gracza leżą pośrodku przerw między bąblami pierwszego i są o 14 px niżej.
- **Technika:** nowy typ obiektu poziomu `mathgate` z `a`, `b` (czynniki), tworzony w `js/actors/math.js` jako wpis w `THINGS`, reuse bumerangu z `entities.js`. Bez nowego stanu gry, bo to element poziomu. Generator zadań i dystraktorów jest w danych i testowany osobno.

#### Podgra 3 — ortografia po polsku (poziom 2, dżungla z papugą)
Pomysł: **papuga dyktuje słowo, a małpy wybierają literę wchodząc w odpowiednie drzwi** (papuga jest ptakiem, który powtarza, więc pasuje do tematu).
- Na poziomie pojawia się kilka **dyktand**: papuga siedzi na gałęzi i woła słowo z brakującą pisownią, np. `g_ra` (u / ó), `_ycie` (rz / ż), `_ata` (ch / h). Przed małpami są **dwie liany z literami** (lub dwie platformy z napisami „ó” i „u”). Trzeba **złapać właściwą lianę / wskoczyć na właściwą platformę**.
- **Zła odpowiedź:** platforma zapada się (to jest też sposób wprowadzenia zapadających się platform z oryginału), małpa spada piętro niżej bez utraty kawałka tortu (pod spodem jest siatka), papuga pokazuje zasadę, np. „góra — góry, więc **ó**”. **Dobra odpowiedź:** papuga podskakuje, dźwięk „fisz”, słowo świeci.
- Słowa dobrane do wieku (ó/u, rz/ż, ch/h, ą/om-on, ę/em-en, „nie” z czasownikami), ok. 60–80 słów w danych, po 6–8 na poziom, losowane bez powtórek w obrębie podejścia.
- **Technika:** nowe obiekty poziomu `dictation` (słowo, poprawna litera, opcje) w `js/spelling.js`, zapadające się platformy w silniku (`js/gfx/world.js`). Dane słów w osobnym pliku `js/words_pl.js`.

#### Podgra 4 — angielskie słówka (poziom 7, miasto „Dachy” nocą; przeniesione z poziomu 6, który ma strzelnicę)
Pomysł: **neonowe szyldy i zbieranie liter**, pasujące do miasta nocą.
- W mieście są **sklepiki z neonem**: pojawia się obrazek (pixel-art ikona: pies, tort, banan, kapelusz, rower, deszcz) i polski opis, np. „pies”. Na platformach poziomu **rozrzucone są neonowe litery**. Gracze mają **zebrać litery w kolejności** słowa angielskiego (`D`, `O`, `G`), a szyld zapala się litera po literze. Zła litera mruga na czerwono i wraca na miejsce.
- Po złożeniu słowa szyld czyta je dźwiękiem (krótki syntetyczny odgłos plus napis fonetyczny, bez mowy, bo gra nie ma plików audio) i daje serce (kawałek tortu). Za wygraną całej podgry (co najmniej 4 z 5 słów) dostajecie **5 prezentów**.
- Słówka tematyczne: zwierzęta, jedzenie, kolory, czasowniki z gry (jump, run, throw), ok. 40 słów w danych, poziom A1–A2. W 2P można zbierać różne litery jednocześnie.
- **Technika:** obiekty poziomu `neonword` i `letter` w `js/words_en.js` (dane) i `js/actors/neon.js` (logika i render). Ikony słów w `js/gfx/sprites.js`.

#### Podgra 5 — kokosowa inwazja na automacie (poziom 1, dżungla „Ogonowe Huśtawki”; zamiast pierwotnego Asteroids)
Na poziomie 1 stoi **automat arkadowy** z grą w stylu Space Invaders (stan gry `invaders`, `js/screens/invaders.js`, rysowanie w `invaders_draw.js`). Wejście: podejść i nacisnąć ↓ / S.
- **Gra:** statek w kształcie małpy w kosmosie, ekran zawija się na krawędziach. Lewo/prawo obracają, skok (W / ↑) daje ciąg, banan (C / `.`) strzela bananami. **Asteroidy to kokosy**: duże pękają na średnie, średnie na małe. Trafienie w statek odbiera jedno z 3 żyć (krótka nietykalność po odrodzeniu), po utracie ostatniego koniec gry. Raz na poziom leci spodek z ufo, który strzela do gracza.
- **Czas i wygrana:** 60 s. Wygrana to **co najmniej 1500 punktów** (duży kokos 20, średni 50, mały 100, ufo 200). Za pierwszą wygraną **5 prezentów** jak w innych podgrach (`Game.awardMini('asteroids', punkty, wygrana)`), rekord zapisuje się w `lv[id].mini.asteroids.best`.
- **2P:** dwa statki (Curly i Prosty) współpracują na wspólny wynik, każdy ma własne 3 życia.
- **Grafika:** wektorowo w kodzie, jak na automacie arkadowym (świecące linie, scanlines), bez plików obrazów. Esc wraca do poziomu bez nagrody i bez kary.

#### Podgra 7 — tort na ułamki (poziom 10, wieża tortu)
W komnacie przed szczytem stoi **okrągły tort pocięty na równe kawałki** (od 2 do 12). Pytanie na tablicy: „zaznacz 3/8”, „która część jest większa: 1/3 czy 1/4?”, później „1/4 + 2/4”, „połowa z 3/6” i procenty („25% tortu”). Odpowiedź to **zaznaczenie kawałków klawiszami**: D (P2: →) dokłada kolejny kawałek zgodnie z ruchem wskazówek, A (P2: ←) zdejmuje ostatni, a C (P2: kropka) rzuca banana w przycisk SPRAWDŹ (przycisk nie zdradza, czy liczba kawałków jest dobra). Przy trzech odpowiedziach jedna pod drugą wybiera się W/S (P2: ↑/↓), banan zatwierdza. Podpowiedź z klawiszami stoi na dole ekranu, pytanie jest wyświetlane dużą czcionką pod paskiem u góry. W 2P jest jedno wspólne pytanie. Zła odpowiedź: kawałki znikają i pojawia się nowy tort, po dwóch błędach podpowiedź rysuje, ile to jest. 8 pytań, wygrana przy co najmniej 6 poprawnych. Technika: stan `fractions`, `js/screens/fractions.js`, dane w kodzie; wejście: budka z tortem w komnacie.

#### Podgra 8 — programowanie małpy (poziom 2, dżungla „Skrzeczy i Kolce”; tablica `codeboard` obok ortografii)
Widok z góry na **siatkę z gąszczem** (mały labirynt z kamieniami i bananami). Gracz układa **program ze strzałek** (↑ krok, ← obrót w lewo, → obrót w prawo, skok przez kamień), potem uruchamia, a małpa wykonuje go **krok po kroku**. Cel: dojść do banana. Poziomy: najpierw 4–6 poleceń, potem **pętla „powtórz N razy”**, a na końcu **warunek** („jeśli kamień, to skocz”). 6 plansz, wygrana przy co najmniej 5. Bez kary za błąd: małpa wraca na start, a program zostaje do poprawy. Technika: stan `coder`, `js/screens/coder.js`, interpreter jako osobna funkcja z testami (czysta logika).

#### Podgra 9 — który kontynent (poziom 9, jaskinia „Niska Woda”)
Na ścianie jaskini wisi **mapa świata** (kontynenty jako płaskie kolorowe płaszczyzny w stylu kubizmu). Pytanie: „gdzie żyje kangur?”, „na którym kontynencie leży Egipt?”, później **stolice** („Stolica Francji?”: Paryż, Rzym, Madryt). Odpowiedź to **trafienie bananem w kontynent lub bąbel z nazwą**. 10 pytań, wygrana przy co najmniej 8. Zwierzęta i flagi to ikony z kodu. Technika: stan `atlas`, `js/screens/atlas.js`, rysowanie w `atlas_draw.js`, dane w `js/geo_data.js`.

#### Podgra 10 — ciągi i wzory (poziom 4, plaża „Bananowa Zatoka”)
Na plaży stoją **tablice z ciągiem**: „2, 4, 8, ?”, „A, C, E, ?”, kształty (koło, kwadrat, koło, kwadrat, ?) i proste szyfry (A=1, B=2). Dwie–trzy **platformy z odpowiedziami**, a poprawną wybiera się **wskoczeniem**. Zła odpowiedź: platforma opada (bez kary w tortach), po dwóch błędach podpowiedź pokazuje regułę (np. „razy 2”). 8 zadań z rosnącą trudnością, wygrana przy co najmniej 6. Technika: obiekt poziomu `pattern` w `js/actors/patterns.js` (jak ortografia), generator zadań z ziarnem, test poprawności reguł.

#### Podgra 6 — strzelnica w wesołym miasteczku (poziom 6, miasto „Neonowy Deszcz”)
Pomysł: w środku poziomu 6 (po przejściu głównych dachów, przed ostatnim odcinkiem) jest **wesołe miasteczko**, a w nim **strzelnica**, w której widok zmienia się na **pierwszoosobowy (FPS)**: patrzysz oczami małpy przez ladę na rząd **metalowych kaczek**, tak jak w jarmarcznych strzelnicach.

**Wesołe miasteczko (oprawa poziomu, odcinek ok. 40 kafli):**
- Na tle: **diabelski młyn** z wolno obracającymi się gondolami i żarówkami, **karuzela z konikami** (animacja obrotu, paralaksa), tor **kolejki górskiej** w oddali, girlandy lampionów, balony, baloniki na sznurkach, **kasa biletowa**, **budka z watą cukrową**. Wszystko w neonowej palecie poziomu 7 (różowy, turkus, żółć), z odbiciami w kałużach.
- Na trasie: kilka **ruchomych platform w kształcie gondoli** (użycie istniejących `mplat`, z motywem „gondola”, nie z dżunglowym drewnem), **kolce w postaci rozsypanych ostrych gwiazdek** (istniejące kolce, inny rysunek) i dwóch przeciwników z poziomu. Dźwięk: organy kolejkowe (krótka pętla chiptune w tle, tylko w tym odcinku).
- **Strefa wejścia:** budka z neonowym napisem **STRZELNICA** i kaczką na dachu. Małpa, która stanie w drzwiach budki i naciśnie **↓ / S**, uruchamia podgrę. Budkę da się odwiedzić wielokrotnie, ale 5 prezentów jest tylko za pierwszą wygraną.

**Podgra (widok FPS):**
- **Widok:** ekran 384 × 216, pseudo-3D rysowane w kodzie (bez Three.js): pasiasty namiot, **trzy rzędy kaczek** na szynach w różnych głębokościach (skala 1,0 / 0,7 / 0,5, im dalej, tym mniejsze i szybsze), lada z przodu, na dole **łapy małpy z bananem-bumerangiem** (animacja odrzutu). Rząd przedni jedzie w prawo, środkowy w lewo, tylny szybko w prawo, na końcu szyny kaczki zawracają.
- **Cele:** metalowe kaczki z **odblaskiem i dźwiękiem „dzyń”** po trafieniu (kaczka się przewraca, potem podnosi). Kaczka srebrna = **1 pkt**, **złota** (mała, szybka, rzadka) = **3 pkt**, **kaczka z kapeluszem urodzinowym** (nie strzelać do niej, to „ochrona Ostrego”) = **−2 pkt** i cofnięcie się o jeden banan w magazynku. Między kaczkami czasem przelatuje **balon z amunicją** (trafiony daje 2 banany więcej).
- **Sterowanie:** celownik porusza się klawiszami ruchu (P1: A/D/W/S, P2: strzałki), strzał to klawisz banana (P1: C, P2: `.`). Opcjonalnie w 1P także **mysz** (celowanie) i lewy przycisk (strzał). Banan leci po łuku (krótki lot, **opóźnienie 0,25 s**), więc trzeba **celować z wyprzedzeniem** na ruchomą kaczkę. Celownik ma lekki rozrzut przy szybkim ruchu.
- **Runda:** **45 sekund** i **15 bananów** w magazynku (przeładowanie 0,6 s po 5). 2P: każdy gracz ma własny celownik (kolor bananów), a wynik jest wspólny (współpraca). Pasek wyniku i czasu u góry, licznik bananów po bokach.
- **Wygrana:** **co najmniej 14 punktów w 1P** i **co najmniej 20 w 2P** (dwóch graczy ma więcej celowników, ale i więcej pomyłek). Wygrana to **5 prezentów** (za pierwszym razem), nowy rekord wynik jest zapisywany. Przy przegranej widać tabliczkę „Spróbuj jeszcze raz!” z przyciskiem Spacja, bez kary w tortach, bez limitu podejść.
- **Radość:** po wygranej małpa **skacze z radości**, kaczki wszystkie naraz „dzwonią” i tańczą, spada konfetti, a **pluszowy miś (nagroda)** ląduje na ladzie. Po 2–3 s widok wraca do wesołego miasteczka, a na ekranie widać pięć prezentów lecących do licznika.
- **Technika:** stan `range` w `js/screens/range.js` (wpis w `STATES`), dane kaczek i tabelę punktów w `js/screens/range_data.js`, obiekt poziomu `rangebooth` jako wpis w `THINGS` (`onTouch` przełącza stan, `draw` rysuje budkę). Oprawa wesołego miasteczka (`ferris`, `carousel`, `coaster`, `cottoncandy` jako dekoracje paralaksy) w `js/backgrounds/bg_funfair.js`, ułożona w poziomie przez `L.add`. Generator rozmieszczenia kaczek bierze `Engine.rand` (z ziarnem), więc test jest deterministyczny. **Test:** z ziarnem 1 strzały w znane punkty trafiają w znane kaczki, wygrana daje 5 prezentów raz, drugie wejście nie daje kolejnych.

#### Oprawa 5 — kubizm w stylu Picassa (poziom 9, jaskinia „Niska Woda”)
Jaskinia staje się **galerią malowideł**: poziom 9 dostaje oprawę wizualną w duchu kubizmu (Picasso, lata 1907–1920). Nie zmienia to mechaniki, ale zmienia wygląd.
- **Tło:** rozbite, geometryczne płaszczyzny w ochrze, szarościach, beżach i błękitach (okres błękitny i różowy), twarz „z profilu i en face naraz” jako ogromne malowidło na ścianie jaskini, gitary, arlekin, kubistyczny kot i butelki w paralaksie.
- **Kafle:** kanciaste, nachodzące na siebie trójkąty i romby zamiast łusek, wyraźne czarne kontury.
- **Wrogowie i małpy w tej scenerii** mogą mieć animację „rozkładu”: krótkie, kanciaste zniekształcenia przy ruchu (opcjonalnie, na końcu).
- **Mały element mechaniczny:** „ruchome kawałki płaszczyzn” — platformy w kształcie rombów, które przełączają się między dwiema pozycjami co kilka sekund (z użyciem istniejących `mplat`), przypominające rozsuwanie się obrazu.
- **Technika:** `Backgrounds.cubist` w `js/backgrounds/bg_cubist.js`, paleta `TILESETS.cave` albo nowy zestaw kafli.

Poziom 7 ma tło w stylu „Gwiaździstej nocy” Van Gogha (wieś i przedmieście nocą), więc w grze są dwie „galerie”: Van Gogh w mieście, Picasso w jaskini.
