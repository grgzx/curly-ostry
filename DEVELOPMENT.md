# Development: proces, stan prac i hand-off

Jedyny dokument dla osoby (lub sesji), która przejmuje projekt. Opis gry i sterowanie są w [README.md](README.md), plan produkcji i decyzje w [SPEC.md](SPEC.md) (§18 ma statusy zmian po testach). **Zacznij od sekcji „Stan prac” i „Do zrobienia”.**

## Projekt w skrócie

- **Co:** przeglądarkowa platformówka 2D (1–2 graczy, vanilla JS + Canvas, zero zależności i builda) „Curly Monkey: Akcja u Ostrego”. Prezent na **11. urodziny Ostrego**.
- **Ludzie:** użytkownik to „Główny Tester” (Greg). Testuje wypchnięte wersje na Pages i zgłasza uwagi. Wszystko po polsku: spec, UI, rozmowa.
- **Repo:** <https://github.com/grgzx/curly-ostry>, gałąź `master`. Gra: <https://grgzx.github.io/curly-ostry/> (wdraża się sam po pushu, ok. minuty).
- **Zasada naczelna od użytkownika:** *„Nic nie będziemy obcinać, jedziemy na maxa”*. Pełny zakres, w tym tryb dotyku. Podział na „wieczory” w specu jest tylko historyczny.

## Zasady

- **Spec jest planem.** Zmiana zakresu lub mechaniki najpierw trafia do `SPEC.md`, potem do kodu. Decyzje zapadają w sekcji „Decyzje”.
- **Zero zależności w grze.** Czysty HTML, JS i Canvas, bez builda. Narzędzia testowe (`playwright-core`) są tylko w `devDependencies` i nie trafiają do gry.
- **Grafika w kodzie.** Sprite'y i kafle to pixel-mapy w `js/gfx/sprites.js` (reszta rysowana w `world.js`, `render.js`, `boss.js`), bez plików PNG. Wzorujemy się na Curly Monkey 1 (§2 w specu).
- **Ekran 384×216**, kafel 16×16, 60 FPS, skalowanie całkowitymi krotnościami.
- **Poziomy to dane.** Każdy poziom to osobny plik `js/levels/level_<numer>_<tło>.js`; klasa `Level` i rejestr są w `js/levels/level.js`.
- **Nic nie obcinamy.** Realizujemy pełny zakres ze speca (w tym dotyk i muzykę adaptacyjną), poziomów jest 11.
- **Wrogowie giną tylko od banana.** Nie dodawaj „skoku na głowę” zwykłym wrogom. Wyjątek to tylko boss.

## Układ projektu

Kod jest w podkatalogach `js/`: `core/` (silnik, zapis, dźwięk), `gfx/` (sprite'y, rysowanie, świat), `levels/` (poziomy), `backgrounds/` (tła), `actors/` (gracze, wrogowie, boss) i `screens/` (intro, automaty, finał). Nowy plik trafia do katalogu według roli i do `js/files.js`.

| Plik | Zawartość |
| --- | --- |
| `index.html` | strona, kolejność ładowania skryptów, rejestracja service workera |
| `js/core/engine.js` | pętla, wejście z klawiatury, kolizje z kaflami |
| `js/core/save.js` | zapis postępu: `localStorage` plus kopia w ciasteczku |
| `js/gfx/sprites.js` | pixel-mapy, palety, kafle i tilesety |
| `js/levels/level.js` | klasa `Level`, rejestr (`LEVEL_ORDER`, `defineLevel`, `finalizeLevels`) |
| `js/levels/level_<nr>_<tło>.js` | jeden poziom na plik; numer = pozycja w `LEVEL_ORDER`, tło = `bg` poziomu (pilnuje tego `tests/structure.test.js`) |
| `js/backgrounds/bg_<świat>.js` | tła poziomów (`Backgrounds.<nazwa>`) |
| `js/actors/enemy_<nazwa>.js` | warianty wrogów (np. `enemy_rolldog.js`) |
| `js/files.js` | lista plików i kolejność ładowania, jedyne źródło dla `index.html` i `sw.js` |
| `js/gfx/render.js` | kamera, tło, kafle, HUD, tło wieży (boss), elementy ekranu tytułowego |
| `js/gfx/world.js` | świat dżungli: ruchome platformy, liany, wodospady, kłody, warstwy tła |
| `js/core/audio.js` | efekty dźwiękowe, pętla muzyczna chiptune (sekwencer), `note()` dla finału |
| `js/actors/entities.js` | gracze (ruch, graplin, liany, dash) i bumerang |
| `js/actors/enemies.js` | wrogowie i ich pociski |
| `js/screens/intro.js` | intro: 4 sceny z tekstem, raz na zapis (`introSeen`); eksportuje `ostrySprite()` |
| `js/screens/slots.js` | automaty „jednoręki bandyta” (stan `slots`), PvP na małpy |
| `js/actors/boss.js` | boss Ostry (`Boss`) i jego prezenty (`BossGift`) |
| `js/screens/finale.js` | finał: „Sto lat”, dmuchanie świeczek, fajerwerki, napisy (stan `finale`) |
| `js/game.js` | stany gry, walka, zbieranie, przejścia między poziomami, ekran tytułowy |
| `sw.js` | cache dla trybu offline |
| `tests/` | `structure.test.js` (w Node, bez przeglądarki), testy w przeglądarce (`browser.test.js`, `levels_3_6.test.js`, `helper.js`, `serve.js`; zrzuty w `tests/out/`, poza gitem) |

## Codzienny cykl pracy

1. Uruchom grę lokalnie: `npm run serve`, potem `http://127.0.0.1:8000/`.
2. Zmień kod, odśwież stronę (Cmd/Ctrl + Shift + R).
3. Sprawdź składnię: `npm run check`.
4. Uruchom testy: `npm test`. Wymagają Google Chrome w standardowej lokalizacji, inną ścieżkę podaje `CHROME_PATH`.
5. Obejrzyj zrzuty z `tests/out/` i **sam zagraj** przynajmniej jeden poziom. Testy łapią błędy i regresje, ale nie powiedzą, czy gra się dobrze czuje.
6. Zaktualizuj `SPEC.md` (§18), `README.md` i tabelę „Stan prac” poniżej.
7. Commit i push na `master`. GitHub Pages wdraża się sam po około minucie.
8. Po wdrożeniu otwórz <https://grgzx.github.io/curly-ostry/> i sprawdź, czy działa.

**Commity:** krótkie, opisowe komunikaty po polsku, jedna sprawa na commit.

## Testowanie w przeglądarce

`npm test` uruchamia prawdziwego Chrome'a przez `playwright-core`. Pomocnik `tests/helper.js` startuje serwer statyczny, otwiera grę, zbiera błędy z konsoli (w tym 404) i daje dostęp do stanu gry przez `Game` oraz `Save`. Obecnie jest **22 testów**, które sprawdzają:

- ładowanie bez błędów, rozmiar canvasu i ekran tytułowy,
- start gry, bieg, skok, bumerang (leci i wraca), pauzę i wyjście z pauzy do menu,
- dwóch graczy na jednej klawiaturze,
- zapis postępu i reset po potwierdzeniu,
- intro: pokazuje się raz, da się je pominąć i obejrzeć do końca,
- game over, czas poziomu i historię wyników,
- muzykę (gra w rozgrywce, nie na tytule i nie w pauzie),
- poziom 1 (samo bieganie w prawo go nie przechodzi) i przejście 1 → 2,
- automaty: dwa w 2P z wynikiem PvP, jeden w 1P,
- bossa: trzy śmiechy (banan i wskok), finał, dmuchanie świeczek, fajerwerki,
- rejestrację service workera i zawartość cache.

Każdy test kończy się asercją, że w konsoli nie było błędów.

**Co dopisywać przy nowych funkcjach:** dla poziomu test, że się ładuje, da się go przejść do świeczki i nie ma błędów. Dla wroga test, że szkodzi i da się go pokonać bananem. Dla mechaniki test sterowania klawiszami z README.

## Publikacja, cache offline i zapis

- Strona stoi na GitHub Pages z gałęzi `master`, katalog główny.
- **Lista plików jest w jednym miejscu: `js/files.js`** (`GAME_FILES`, kolejność = kolejność ładowania). Czytają ją `index.html` i `sw.js`. Przy nowym pliku JS dopisz go tylko tam. Nazwę cache (`CACHE` w `sw.js`, teraz `curly-ostry-v22`) podbij przy zmianie plików. Test czyta ją z `sw.js`, więc nie trzeba jej zmieniać w teście. `tests/structure.test.js` (bez przeglądarki) pilnuje zgodności listy z katalogiem `js/`, powtórzonych nazw globalnych, `id` poziomów i migracji zapisu.
- Zapis: `localStorage` plus kopia w ciasteczku `curly-ostry-save` (rok, ścieżka katalogu gry). Odczyt idzie najpierw z `localStorage`, potem z ciasteczka. Pola: `maxHp`, `l<N>` (`done`, `gifts`, `best`, `history`, N od 0), `mute`, `introSeen`. Reset (R na tytule) kasuje oba miejsca, ale zostawia wyciszenie. Zmiana formatu wymaga migracji, bo gracze mają zapisy w przeglądarkach.

## Stan prac

Legenda: ✔ zrobione i sprawdzone testem lub zrzutem, ◐ zrobione, ale wymaga oceny testera, ○ nie zrobione.

| Obszar | Status | Uwagi |
| --- | --- | --- |
| Silnik, ruch, banan-bumerang, kucanie, drwina | ✔ | |
| Graplin i liany (Curly ogonem, Prosty rękami), dash Prostego | ◐ | „czucie” huśtawki niezweryfikowane ręcznie |
| Kawałki tortu (3, max 5), game over, upadek kosztuje kawałek | ✔ | |
| Licznik czasu, rekord, 5 ostatnich wyników | ✔ | |
| Zapis i reset postępu | ✔ | |
| Offline (service worker) | ✔ | |
| Małpy (uszy, ogon, fryzury), wrogowie, sprite'y | ✔ | |
| Ekran tytułowy w stylu oryginału | ✔ | |
| Intro, 4 sceny, mapa 11 światów | ◐ | tekst sceny 4 roboczy, niezatwierdzony |
| Muzyka chiptune w grze (pętla 148 BPM) | ◐ | brzmienia nie słyszały testy |
| Pauza (Esc, Q = menu, M = dźwięk) | ✔ | |
| Poziom 1 (260 × 32, wielopiętrowy) | ◐ | wykonalność skoków i trudność niezweryfikowane |
| Poziom 2 (240 × 32, wielopiętrowy) | ◐ | j.w. |
| Liany, kłody, ruchome platformy, wodospady | ✔ | platforma pionowa niesie gracza (test) |
| Przejście poziom → następny poziom | ✔ | Spacja na ekranie wyniku |
| Automaty (2 w 2P z PvP, 1 w 1P) | ✔ | zasady PvP niezatwierdzone |
| Boss Ostry (3 śmiechy, 2 fazy) | ◐ | tymczasowo `LEVELS[2]`, uczciwość walki nieznana |
| Finał „Sto lat”, świeczki, fajerwerki, napisy | ◐ | trzecia linia melodii mogła wyjść niedokładnie |
| Poziomy 3–10 (plaża, miasto, jaskinia, wieża) | ○ | |
| Tła i tilesety poza dżunglą | ○ | `buildBackground` zwraca `null` poza `jungle` |
| Wrogowie żaba, jeż, papuga, Jack Russell na poziomach | ○ | kod i sprite'y są, poziomów z nimi nie ma |
| Złoty kawałek tortu (`cake`), balony, zapadające się platformy | ○ | `cake` i `balloon` mają kod, zapadających się platform brak |
| Mapa-tort (wybór poziomu, świece, „zacznij od nowa”) | ○ | |
| Muzyka adaptacyjna i motywy zwierzaków, loopy per świat | ○ | |
| Tryb dotyku (tylko 1P), skalowanie pod telefon | ○ | |
| Kartki ze zdaniem zwierzaka między poziomami | ○ | |
| Testy na tablecie i telefonie, balans trudności | ○ | |
| Łamigłówki Robbo / Boulder Dash: skrzynie, płyty, dźwignie, beczki, głazy, lód (poziomy 6–10) | ○ | opis w SPEC „Łamigłówki”, plik `js/puzzle.js`, test rozwiązalności |
| Poziomy 3–6 (Dżungla, Plaża ×2, Miasto: Dachy), tła plaży i „Gwiaździstej nocy”, wróg `rolldog` | ✔ | `js/levels/level_03_…06_*.js`, `tests/levels_3_6.test.js` (graf osiągalności, zrzuty). Wygląd i trudność niesprawdzone ręcznie |
| Poziomy 7, 8, 10 (miasto nocą, jaskinia, wieża) | ✔ | `js/levels/level_07_city.js`, `level_08_cave.js`, `level_10_tower.js`, testy `tests/level_07.test.js`, `level_08.test.js`, `level_10.test.js` (graf osiągalności). Wygląd widziany na zrzutach, trudność i przejście ręczne niesprawdzone; graf nie uwzględnia sufitów |
| Poziom 9 (jaskinia z wodą, kubizm) | ✔ | `js/levels/level_09_cubist.js`, `js/backgrounds/bg_cubist.js`, `tests/level_09.test.js`. Wygląd tła i czytelność platform na gęstym tle niesprawdzone na żywo |
| Podgra: wyścig rowerowy z góry (poziom 5) | ○ | opis w SPEC „Podgry i dodatki”, plik `js/race.js` |
| Podgra: ortografia, papuga dyktuje (poziom 3) | ○ | wymaga zapadających się platform, dane `js/words_pl.js` |
| Podgra: angielskie słówka, neonowe litery (poziom 7) | ○ | `js/neon.js`, `js/words_en.js` |
| Podgra: tabliczka mnożenia do 100, bramy i banan (poziom 8) | ○ | `js/math.js` |
| Oprawa kubistyczna Picassa (poziom 9), tło Van Gogha (poziom 6) | ○ | poziom 6 robi osobny agent, `js/backgrounds/bg_starry.js`; kubizm `js/backgrounds/bg_cubist.js` |

## Do zrobienia

Kolejność sugerowana. Pierwsze zadanie ma zawsze pierwszeństwo.

| # | Zadanie | Szczegóły |
| --- | --- | --- |
| 1 | **Wnioski z testów użytkownika** | Zapytaj, co zgłosił, i napraw, zanim ruszysz nowe poziomy. Jego uwagi są najcenniejszym źródłem prawdy. Sprawdzić zwłaszcza: wykonalność poziomów 1–2, uczciwość bossa, czucie huśtawki, brzmienie muzyki i „Sto lat” |
| 2 | **Poziomy 3–10** | Zgodnie z tabelą w §9 specu: dżungla 3, plaża 4–5, miasto 6–7, jaskinia 8–9, wieża 10. Każdy 3–5 min, wielopiętrowy (`h: 32` lub więcej). Wzorzec: `LEVELS[0]` i `LEVELS[1]` w `js/levels/level.js`. Do każdego test (ładuje się, da się dojść do świeczki) |
| 3 | **Tła i tilesety** | Pełne tło ma dziś tylko dżungla. Dla plaży, miasta, jaskini i wieży trzeba osobnych warstw tła w stylu `buildBackground('jungle')` oraz palet w `TILESETS` |
| 4 | **Rozstawić elementy** | Złoty kawałek tortu na poziomach 3 i 6, balony, wrogowie (żaba od 4, papuga i jeż od 3, Jack Russell od 6). Dopisać zapadające się platformy (z oryginału) |
| 5 | **Przestawić bossa na koniec** | `LEVELS[2]` (Wieża: Szczyt) ma zostać poziomem 11. Nowe poziomy wstawiaj przed nim. `Game.beatBoss` korzysta z `level.boss`, nie z indeksu. Test bossa używa `Game.start(2, …)`, więc popraw indeks |
| 6 | **Mapa-tort** | Tort z 11 świeczkami, zaliczony poziom = świecąca świeca, wybór poziomu, „zacznij od nowa”. Dziś `Game.begin` od razu startuje poziom 0 |
| 7 | **Muzyka adaptacyjna** | Tempo i gęstość zależne od odległości do wrogów, motyw każdego zwierzaka. Sekwencer w `js/core/audio.js` (`playStep`, `tick`, `music`, dane `LEAD`, `ROOTS`, `ARP`). Loopy per tileset |
| 8 | **Tryb dotyku** | Wirtualne przyciski (tylko 1P), skalowanie canvasu pod telefon w portrecie. Dziś brak jakiejkolwiek obsługi dotyku |
| 9 | **Kartki między poziomami** | 1 zdanie od zwierzaka z danego poziomu (żartobliwe, bez imion) |
| 10 | **Podgry** | Pięć dodatków opisanych w SPEC (sekcja „Podgry i dodatki”): wyścig rowerowy (poz. 5), ortografia (3), angielski (7), tabliczka mnożenia (8), kubizm (9). Najpierw poziomy, potem podgry. Każda podgra to osobny plik i stan gry, jak `js/screens/slots.js`, z testem i wpisem w `index.html`, `sw.js` i cache |
| 11 | **Łamigłówki** | Skrzynie, płyty naciskowe, dźwignie (banan), kruche bloki, beczki, głazy, lód, teleporty, magnesy. Opisane w SPEC („Łamigłówki w stylu Boulder Dash / Robbo”). Najpierw `Crate` i płyta z drzwiami (poziom 6), restart pokoju (R), test rozwiązalności, potem reszta na poziomach 7–10. Uwaga na `tetherPlayers` w 2P |
| 12 | **Doszlifowanie** | Grafika postaci względem screenshotów oryginału, balans, ostateczna liczba prezentów (plan 3 × 11 = 33, dziś poziomy 1–2 mają po 5), testy na laptopie i tablecie |

## Czego NIE sprawdzono

Nikt, łącznie z autorem kodu, **nie przeszedł ręcznie** poziomów 1–2 ani walki z bossem. Testy teleportują gracza i wymuszają stany. Nie wiadomo więc:

- czy skoki między kłodami i lianami są wykonalne i czy trudność jest sensowna,
- czy czucie huśtawki na ogonie i lianach jest dobre (to „serce gry” wg specu),
- czy walka z bossem jest uczciwa (prezenty da się unikać, nietykalność po śmiechu),
- jak brzmi muzyka i „Sto lat” (testy nie słuchają dźwięku),
- jak gra działa na telefonie i tablecie (dotyku nie ma).

## Otwarte decyzje (do potwierdzenia przez użytkownika)

1. **Wskok na głowę bossa** jest wyjątkiem od „skok nie zabija wrogów”. Obecnie boss śmieje się od banana **albo** skoku. Zatwierdzić albo zostawić tylko banan.
2. **PvP w automacie:** 10 ciągnięć na gracza, wygrywa więcej małp. Alternatywa: runda na czas (np. 20 s). Użytkownik nie odpowiedział, więc zostało 10 ciągnięć.
3. **Tekst intro sceny 4:** „Curly i Prosty ruszają w pościg. Odzyskajcie wszystkie świeczki!” (roboczy).
4. **Liczba prezentów:** ustalić po zbudowaniu wszystkich poziomów.

## Architektura: co trzeba wiedzieć

- **Skrypty** ładują się w kolejności z `js/files.js` i korzystają z globali. Nowe pliki najlepiej pisać jako rejestry (`Backgrounds.x = …`) albo IIFE, bez nowych globali.
- **Poziomy mają stałe `id`** (`LEVEL_ORDER` w `js/levels/level.js`). Poziom rejestruje się przez `defineLevel({ id, … })`, a `finalizeLevels()` buduje `LEVELS` w kolejności z `LEVEL_ORDER`. Zapis trzyma postęp w `lv[id]` (wersja zapisu `v: 2`, stare `l0`, `l1`, `l2` migrują do `jungle-1`, `jungle-2`, `boss`). Nowy poziom: dopisz `id` do `LEVEL_ORDER`.
- **Poziomy:** `LEVELS.push({ name, tileset, w, h, boss?, build(L) })`. Pomocniki: `L.ground`, `L.log`, `L.plat`, `L.waterfall`, `L.spikes`, `L.water_`, `L.add(typ, kafelX, kafelY, dodatki)`. Znaki kafli: `#` skała, `G` trawa, `B` klocek, `=` platforma jednokierunkowa, `L` kłoda (też jednokierunkowa), `W` wodospad, `^` kolce, `~` woda. `L.add` bierze kafle, a `new Enemy(typ, x, y)` piksele. `Level` musi kopiować flagi z definicji (np. `this.boss`), inaczej flaga zniknie po cichu.
- **Stany `Game.state`:** `title`, `intro`, `play`, `slots`, `done`, `gameover`, `finale`. Spacja na ekranie `done` startuje następny poziom, a po ostatnim wraca do menu.
- **Gracz** (`js/actors/entities.js`): graplin działa na `hook` i `vine` (liany), oba przyciskiem specjalnym w powietrzu. Hitbox 10 × 20, sprite 20 × 24 z przesunięciem `-5, -3`.
- **Ruchome platformy:** `MovingPlatform` w `js/gfx/world.js`, gracz niesiony przez `Game.ridePlatforms` (używa `p.prevFeet`).
- **Boss** nie jest `Enemy`. `Game.boss` powstaje, gdy `level.boss`. `boss.update(game)` i `boss.interact(game)` są wołane w `Game.update` po `checkCombat`.
- **Audio:** obiekt `Audio_` (nie `Audio`, bo koliduje z wbudowanym). `Audio_.play(nazwa)`, `Audio_.note(midi, czas, akord)`, `Audio_.music(on)` wołane co klatkę.
- Kafle `W` i `L` rysuje `drawTiles`, nie obraz z tilesetu.

## Pułapki, na które już wpadliśmy

- **Zrzuty ekranu:** po zrobieniu zrzutu skopiuj go pod nową nazwę i czytaj w osobnym kroku. Odczyt równolegle z `cp` zawodzi. Tymczasowe skrypty trzymaj poza repo.
- **Testy z teleportacją:** w 2P działa „gumka” (`tetherPlayers`), więc przenieś **obu** graczy, inaczej partner cię ściągnie. Test automatów używa pozycji z poziomu 2 (kafle 85–87, wiersz 12), więc zmiana układu poziomu 2 go psuje.
- **Nazwa cache w teście** trzeba zmieniać razem z `sw.js`.

## Historia (commity na `master`)

`d47a661` pierwsza wersja, `aa5a514` intro/game over/nowe małpy, `816fbaa` muzyka/pauza/fryzury/spec v0.4, `ff5c080` poziom 1 przebudowany, `e75fc82` automaty, `2202c2f` poziom 2 wielopiętrowy, boss, finał, ekran startowy, `2c267e9` dokumentacja zgodna z kodem.

## Styl pracy z użytkownikiem

- Odpowiadaj po polsku, zwięźle, bez żargonu. Mów wprost, czego nie sprawdziłeś (użytkownik to docenia).
- Po większych zmianach: `npm run check`, `npm test`, obejrzyj zrzuty, zaktualizuj SPEC §18, README i tabelę „Stan prac”, commit, push na `master` („wypchnij do testów”).
- Komentarzy w kodzie jest mało, trzymaj ten styl.
