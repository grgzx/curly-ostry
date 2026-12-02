# Development: proces, stan prac i hand-off

Jedyny dokument dla osoby (lub sesji), która przejmuje projekt. **Zacznij od sekcji „Stan prac” i „Do zrobienia”.**

## Spis dokumentacji

- [README.md](README.md): opis gry, sterowanie, uruchamianie.
- [SPEC.md](SPEC.md): plan produkcji i decyzje (§18 ma statusy zmian po testach).
- [docs/bossowie.md](docs/bossowie.md), [docs/podgry.md](docs/podgry.md), [docs/lamiglowki.md](docs/lamiglowki.md): pełne opisy mini bossów, podgier i łamigłówek (wydzielone ze specu).
- [docs/stan-prac.md](docs/stan-prac.md): pełna tabela „Stan prac” (wyniki botów, liczby testów); tu są tylko skróty.
- [docs/testy.md](docs/testy.md): co sprawdzają testy; [docs/historia.md](docs/historia.md): zrobione zadania, stare commity, dawny układ plików.
- [AGENTS.md](AGENTS.md): instrukcje dla sesji pracujących nad repo.

## Projekt w skrócie

- **Co:** przeglądarkowa platformówka 2D (1–2 graczy, vanilla JS + Canvas, zero zależności i builda) „Curly Monkey: Akcja u Ostrego”. Prezent na **11. urodziny Ostrego**.
- **Ludzie:** użytkownik to „Główny Tester” (Greg). Testuje wypchnięte wersje na Pages i zgłasza uwagi. Wszystko po polsku: spec, UI, rozmowa.
- **Repo:** <https://github.com/grgzx/curly-ostry>, gałąź `master`. Gra: <https://grgzx.github.io/curly-ostry/> (wdraża się sam po pushu, ok. minuty).
- **Zasada naczelna od użytkownika:** *„Nic nie będziemy obcinać, jedziemy na maxa”*. Pełny zakres, w tym tryb dotyku. Podział na „wieczory” w specu jest tylko historyczny.

## Zasady

- **Spec jest planem.** Zmiana zakresu lub mechaniki najpierw trafia do `SPEC.md`, potem do kodu. Decyzje zapadają w sekcji „Decyzje”.
- **Zero zależności w grze.** Czysty HTML, JS i Canvas, bez builda. Narzędzia testowe (`playwright-core`) są tylko w `devDependencies` i nie trafiają do gry.
- **Grafika w kodzie.** Sprite'y i kafle to pixel-mapy w `js/gfx/sprites.js` (reszta rysowana w `world.js`, `render.js`, `boss.js`), bez plików PNG. Wzorujemy się na Curly Monkey 1 (§2 w specu).
- **Ekran 384×216**, kafel 16×16, 60 FPS, skalowanie całkowite, a gdy się nie mieści z zapasem > 85% okna, ułamkowe do pełnego okna (`image-rendering: pixelated`).
- **Poziomy to dane.** Każdy poziom to osobny plik `js/levels/level_<numer>_<tło>.js`; klasa `Level` i rejestr są w `js/levels/level.js`.
- **Nic nie obcinamy.** Realizujemy pełny zakres ze speca (w tym dotyk i muzykę adaptacyjną), poziomów jest 11.
- **Wrogowie giną tylko od banana.** Nie dodawaj „skoku na głowę” zwykłym wrogom. Wyjątek to tylko boss.


## Układ projektu

Kod jest w `js/`; nowy plik JS trafia do katalogu według roli i do `js/files.js` (jedyne źródło kolejności ładowania dla `index.html` i `sw.js`). Dawna, szczegółowa tabela plików: [docs/historia.md](docs/historia.md).

| Katalog / plik | Zawartość |
| --- | --- |
| `js/core/` | `engine.js` (pętla odporna na wyjątki, auto-pauza, wejście i wirtualne, skala, `Engine.rand`/`seed`/`step`/`frame`, kolizje), `save.js` (zapis), `audio.js` (efekty, muzyka chiptune, adaptacja) |
| `js/gfx/` | `sprites.js` (pixel-mapy, palety, tilesety), `render.js` (kamera, tło, kafle, HUD), `world.js` (ruchome platformy, liany, wodospady, kłody), `themes.js` (motywy trasy per świat), `puzzle_art.js` (grafika łamigłówek) |
| `js/levels/` | `level.js` (klasa `Level`, rejestr `LEVEL_ORDER`, `defineLevel`, `finalizeLevels`) i `level_<nr>_<tło>.js`: jeden poziom na plik (11 poziomów; numer = pozycja w `LEVEL_ORDER`, tło = `bg`, pilnuje tego `tests/structure.test.js`) |
| `js/backgrounds/` | `bg_<świat>.js`: tła poziomów (`Backgrounds.<nazwa>`) |
| `js/actors/` | `entities.js` (gracze, graplin, dash, bumerang), `enemies.js` (`ENEMY_DEFS`, `ENEMY_AI`) i `enemy_*.js` (warianty), `things.js` (rejestr obiektów poziomu `THINGS`), `boss.js` (King Kong), `miniboss.js` (wspólna część) i `miniboss_<id>.js` (10 mini bossów), `ostry.js` (pomocnik w walkach), pliki podgier (`math*`, `neon`, `patterns*`, `codeboard`) |
| `js/puzzle/` | łamigłówki: `puzzle.js` (rdzeń, `Puzzle.register`), `solver.js` (detektor ślepego zaułka), moduły `lever`, `blast`, `boulder`, `ice`, `magnet`, `warp`, `key`, `cannon`, `nut` |
| `js/screens/` | `states.js` (rejestr `STATES`), `intro.js`, `slots.js` (automaty), `cakemap.js` (mapa-tort), `card.js` (kartki), `finale.js`, `touch.js` (dotyk), podgry (`race*`, `range*`, `coder*`, `fractions*`, `atlas`, `invaders`, `spelling`) |
| `js/game.js`, `js/files.js` | logika rozgrywki, walka, przejścia, ekran tytułowy; lista plików i kolejność ładowania |
| `js/words_pl.js`, `words_en.js`, `geo_data.js` | dane podgier (ortografia, angielski, kontynenty) |
| `sw.js`, `index.html` | cache offline; strona i rejestracja service workera |
| `tests/` | testy (`*.test.js`), `helper.js`, `serve.js`, wspólne `level_kit.js`, `theme_kit.js`; zrzuty w `tests/out/`, poza gitem |
| `tools/` | `shot.js`, `eval.js`, `count.js`, `t.js`, `done.js` (narzędzia sesji, zob. `npm run t`, `npm run done`) |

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

Jest 68 plików `tests/*.test.js` (`ls tests/*.test.js | wc -l`); `structure.test.js` działa w Node, reszta w prawdziwym Chrome przez `playwright-core`. Pomocnik `tests/helper.js` startuje serwer statyczny, otwiera grę, zbiera błędy z konsoli (w tym 404) i daje dostęp do `Game` oraz `Save`: `g.shot(nazwa)` robi zrzut do `tests/out/`, `g.step(n)` przesuwa logikę o `n` klatek (`Engine.step`) zamiast czekać zegarem. Każdy test kończy się asercją, że w konsoli nie było błędów.

- Chrome: standardowa ścieżka na macOS albo headless shell z cache Playwrighta, inną podaje `CHROME_PATH`.
- Wybrane testy: `npm run t -- <fragment nazwy pliku>` (np. `npm run t -- ostry puzzle`), równolegle po 2 (`--test-concurrency=2`).
- Po zmianie w grze: `npm run done` (składnia, zgodność nazwy cache z tym plikiem, `js/files.js`, pełne testy; wypisuje kilka linii). Samo `npm test` trwa kilkanaście minut.
- Co pokrywają testy i co dopisywać przy nowych funkcjach: [docs/testy.md](docs/testy.md).

## Publikacja, cache offline i zapis

- Strona stoi na GitHub Pages z gałęzi `master`, katalog główny.
- **Lista plików jest w jednym miejscu: `js/files.js`** (`GAME_FILES`, kolejność = kolejność ładowania). Czytają ją `index.html` i `sw.js`. Przy nowym pliku JS dopisz go tylko tam. Nazwę cache (`CACHE` w `sw.js`, teraz `curly-ostry-v71`) podbij przy zmianie plików. Test czyta ją z `sw.js`, więc nie trzeba jej zmieniać w teście. `tests/structure.test.js` (bez przeglądarki) pilnuje zgodności listy z katalogiem `js/`, powtórzonych nazw globalnych, `id` poziomów i migracji zapisu.
- Zapis: `localStorage` plus kopia w ciasteczku `curly-ostry-save` (rok, ścieżka katalogu gry). Odczyt idzie najpierw z `localStorage`, potem z ciasteczka. Pola: `v` (2), `maxHp`, `lv[id]` (`done`, `gifts`, `best`, `history`), `mute`, `introSeen`. Reset („Nowa gra” na tytule, potwierdzenie T/Enter) kasuje oba miejsca, ale zostawia wyciszenie. Zmiana formatu wymaga migracji, bo gracze mają zapisy w przeglądarkach.

## Stan prac

Legenda: ✔ zrobione i sprawdzone testem lub zrzutem, ◐ zrobione, ale wymaga oceny testera, ○ nie zrobione.

| Obszar | Status | Uwagi |
| --- | --- | --- |
| Ukryty start od wybranego poziomu | ✔ | Na ekranie tytułowym: L, potem 1…9, 0 (poziom 10) lub - (poziom 11), potem 1 lub 2 graczy; Esc anuluje; `Game.hiddenStart` … (całość: `docs/stan-prac.md`) |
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
| Mini bossy: szkielet i Wielki Jamnik (`jungle-1`) | ◐ | `js/actors/miniboss.js`, `miniboss_jamnik.js`, arena i checkpoint 7 w poziomie `jungle-1`, 8 testów. (całość: `docs/stan-prac.md`) |
| Mini bossy v2: zróżnicowanie zasad trafienia | ◐ | papuga (przelot), krab (pancerz), żabi (szczyt skoku), klaun (balony), kocur (iluzje), nietoperz (ciemność i pisk), rekin (pływ), cukiernik (taśma z … (całość: `docs/stan-prac.md`) |
| Ostry pomaga w walkach z bossami | ✔ | `js/actors/ostry.js`: dymek z podpowiedzią, tort raz na fazę po utracie życia, dłuższa przerwa bossa (nie u żaby i nietoperza); 48 testów w … (całość: `docs/stan-prac.md`) |
| Boss King Kong (dawniej Ostry; 5 trafień-karmień, 3 fazy) | ◐ | Tarcza-kapelusz, okna po atakach, 24 klatki śmiechu, 10 testów. (całość: `docs/stan-prac.md`) |
| Finał „Sto lat”, świeczki, fajerwerki, napisy | ◐ | trzecia linia melodii mogła wyjść niedokładnie |
| Finał: wysyp prezentów, fajerwerki w 3 falach, plansza na dowolny klawisz, 8 dzieci, lista zespołu | ◐ | `tests/finale.test.js` (liczby, blokada klawisza, pętla listy); wygląd, rytm i dźwięk „plum” niesprawdzone okiem i uchem |
| Poziomy 3–10 (plaża, miasto, jaskinia, wieża) | ✔ | patrz wiersze poniżej i `js/levels/` |
| Tła i tilesety poza dżunglą | ✔ | `js/backgrounds/bg_*.js` |
| Motywy trasy per świat (liany, kłody, platformy, kafel `=`, wodospady) | ◐ | `js/gfx/themes.js`, `TILESETS[...].theme`, `skin: 'gondola'` w `mplat` (poziom 6); dżungla bez zmian (test skrótów kadrów). (całość: `docs/stan-prac.md`) |
| Wrogowie żaba, jeż, papuga, Jack Russell na poziomach | ✔ | sprawdzone w uruchomionej grze (zliczone `Game.enemies`): jamnik na poz. (całość: `docs/stan-prac.md`) |
| Złoty kawałek tortu (`cake`), balony, zapadające się platformy | ◐ | `cake` stoi na poz. 2, 6, 7, 8, 9, 10, `balloon` na poz. 4, 6, 7, 8, 9 (zliczone w uruchomionej grze); zapadających się platform nadal brak (typu nie … (całość: `docs/stan-prac.md`) |
| Mapa-tort (wybór poziomu, świece, „zacznij od nowa”) | ◐ | `js/screens/cakemap.js`, stan `cakemap`, `tests/cakemap.test.js`; po tytule, intro i ukończonym poziomie (nie po wyjściu z podgry); wygląd i dotyk na … (całość: `docs/stan-prac.md`) |
| Muzyka adaptacyjna i motywy zwierzaków, loopy per świat | ◐ | `Audio_.musicParams` (czysta funkcja), `Audio_.adapt` wołane z `Game.update` przez `Game.musicInput`; `tests/music.test.js`. (całość: `docs/stan-prac.md`) |
| Tryb dotyku (tylko 1P), skalowanie pod telefon | ◐ | `js/screens/touch.js` (`TouchUI`), `Engine.virtualTap`, `tests/touch.test.js` (12 testów, w tym kontekst `hasTouch`). (całość: `docs/stan-prac.md`) |
| Refaktor 1: rejestr obiektów poziomu `THINGS` (`js/actors/things.js`) | ✔ | nowy typ obiektu = jeden wpis, `game.js` bez zmian |
| Refaktor 2: `ENEMY_DEFS.ai` zamiast podmiany prototypu | ✔ | `walker`, `chaser`, `hopper`, `flyer`; `rolldog` to zwykły wpis |
| Refaktor 3: rejestr stanów `STATES` (`js/screens/states.js`) | ✔ | pauza jako część `play` |
| Refaktor 4: pętla odporna na wyjątki, auto-pauza | ✔ | `Engine.stats`, błąd w konsoli raz na sekundę; pauza po `blur` i `visibilitychange` |
| Refaktor 5: skala ułamkowa, `Engine.virtualPress`/`virtualRelease` | ✔ | przyciski dotykowe są (`touch.js`), dotyk na telefonie niesprawdzony |
| Refaktor 6: `Engine.frame`, `Engine.rand`/`seed`, `Engine.step` | ✔ | testy na `g.step(n)` zamiast `wait` (automat, game over, bumerang, czas) |
| Refaktor 7: fanfara finału w klatkach zamiast `setTimeout` | ✔ | kolejka klatek w `Finale` |
| Refaktor 8: `Level` kopiuje pola przez `Object.assign` | ✔ | test w `structure.test.js` |
| Refaktor 9: podział `browser.test.js` na pliki | ✔ | `core`, `gameplay`, `screens`, `sw`; wspólne w `helper.js` |
| Refaktor 10: martwy kod i rozjazdy w dokumentach | ✔ | liczby testów, ścieżki, opis testu bossa, SPEC §14 |
| Kartki ze zdaniem zwierzaka między poziomami | ◐ | `js/screens/card.js`, stan `card`, 11 zdań w `Card.DATA`; treść robocza, do oceny |
| Testy na tablecie i telefonie, balans trudności | ○ | |
| Łamigłówki Robbo / Boulder Dash (poziomy 3–10) | ◐ | **Etapy 1–4 zrobione:** skrzynia, płyta, krata, pokój, R, detektor ślepego zaułka (3 s), dźwignia i most, beczki, kruche bloki, głaz, ziemia, lód … (całość: `docs/stan-prac.md`) |
| Poziomy 3–6 (Dżungla, Plaża ×2, Miasto: Dachy), tła plaży i „Gwiaździstej nocy”, wróg `rolldog` | ✔ | `js/levels/level_03_…06_*.js`, `tests/levels_3_6.test.js` (graf osiągalności, zrzuty). Wygląd i trudność niesprawdzone ręcznie |
| Poziomy 6, 8, 10 (miasto nocą, jaskinia, wieża) | ✔ | `js/levels/level_06_city.js`, `level_08_cave.js`, `level_10_tower.js`, testy `tests/level_07.test.js`, `level_08.test.js`, `level_10.test.js` (graf osiągalności). (całość: `docs/stan-prac.md`) |
| Poziom 9 (jaskinia z wodą, kubizm) | ✔ | `js/levels/level_09_cubist.js`, `js/backgrounds/bg_cubist.js`, `tests/level_09.test.js`. (całość: `docs/stan-prac.md`) |
| Podgra: wyścig rowerowy z góry (poziom 5) | ◐ | opis w SPEC „Podgry i dodatki”, plik `js/screens/race.js` |
| Podgra: ortografia, papuga dyktuje (poziom 2) | ◐ | `js/screens/spelling.js`, dane `js/words_pl.js` |
| Podgra: angielskie słówka, neonowe litery (poziom 7) | ◐ | `js/actors/neon.js`, `js/words_en.js` |
| Podgra: tabliczka mnożenia do 100, bramy i banan (poziom 8) | ◐ | `js/actors/math.js` |
| Podgra: tort na ułamki (poziom 10), programowanie małpy (2), który kontynent (9), ciągi i wzory (4) | ◐ | SPEC „Podgra 7–10”, pliki `js/screens/fractions.js`, `coder.js`, `atlas.js`, `js/actors/patterns.js` |
| Podgra: kokosowa inwazja (styl Space Invaders) na automacie arkadowym (poziom 1) | ◐ | `js/screens/invaders.js`, SPEC „Podgra 5” |
| Podgra: strzelnica w wesołym miasteczku, widok FPS (poziom 6) | ◐ | `js/screens/range.js`, dane `range_data.js`, obiekt `rangebooth`; wygląd i dźwięk niesprawdzone ręcznie |
| Nagrody za podgry (5 prezentów, raz na zapis; wejście tylko po ↓ / S) i wielki wysyp prezentów w finale | ◐ | strzelnica zapisuje `lv[id].mini.range`; wysyp w finale gotowy (złote trójki z podgier), wszystkie 10 podgier istnieje; Esc po 8 s (`Game.SKIP_T`) … (całość: `docs/stan-prac.md`) |
| Oprawa kubistyczna Picassa (poziom 9), tło Van Gogha (poziom 7) | ✔ | poz. 7 (`city-1`) ma `bg: 'starry'` (`js/backgrounds/bg_starry.js`: wiry, gwiazdy-rozbłyski, cyprysy, wieś), poz. 9 (`cave-2`) ma `bg: 'cubist'` … (całość: `docs/stan-prac.md`) |

## Do zrobienia

Tylko pozycje niezrobione lub częściowe. Kolejność sugerowana, pierwsze ma zawsze pierwszeństwo. Pełna lista z pozycjami zrobionymi: [docs/historia.md](docs/historia.md) („Zadania zrobione i pełna lista”).

| # | Zadanie | Stan |
| --- | --- | --- |
| 1 | **Wnioski z testów użytkownika** | Zapytaj, co zgłosił, i napraw, zanim ruszysz nowe rzeczy. Jego uwagi są najcenniejszym źródłem prawdy. Sprawdzić zwłaszcza: wykonalność poziomów 1–2, uczciwość bossa, czucie huśtawki, brzmienie muzyki i „Sto lat” |
| 4 | Zapadające się platformy | Reszta rozstawienia elementów zrobiona; w kodzie nie ma typu zapadającej się platformy (z oryginału). Do dopisania |
| 7 | Muzyka adaptacyjna | Zrobiona w kodzie; zostaje ocena na słuch i dostrojenie (`WORLDS`, `MOTIFS`, `BATTLE_K` w `js/core/audio.js`) |
| 8 | Tryb dotyku | Zrobiony (`js/screens/touch.js`); zostaje test na prawdziwym telefonie |
| 10 | Podgry | Wszystkie 10 istnieje (pliki w `js/screens/` i `js/actors/`), każda ◐ do oceny testera; opisy w `docs/podgry.md`. Kubizm (9) to tylko oprawa, nie podgra. Strzelnica stoi na poziomie 6 (`rangebooth`), choć dawny wpis mówił o 7 |
| 11 | Łamigłówki | Etapy 1–4 zrobione (`js/puzzle/`, zob. wiersz w „Stan prac”); opisy w `docs/lamiglowki.md`. Braki: podpowiedzi po 2 i 4 resetach, zapis `lv[id].puz`, blokada kamery w pokoju, skrzynia na ruchomej platformie, wrogowie ignorujący skrzynie. Uwaga na `tetherPlayers` w 2P |
| 12 | Doszlifowanie | Grafika postaci względem screenshotów oryginału, balans, ostateczna liczba prezentów (plan 3 × 11 = 33, dziś poziomy 1–2 mają po 5), testy na laptopie i tablecie |

## Czego NIE sprawdzono

Nikt, łącznie z autorem kodu, **nie przeszedł ręcznie** poziomów 1–2 ani walki z bossem; wygląd i trudność poziomów 3–10, łamigłówek, mini bossów i podgier też nie są potwierdzone przez testera (zob. wiersze ◐ w „Stan prac”). Testy teleportują gracza i wymuszają stany. Nie wiadomo więc:

- czy skoki między kłodami i lianami są wykonalne i czy trudność jest sensowna,
- czy czucie huśtawki na ogonie i lianach jest dobre (to „serce gry” wg specu),
- czy walka z bossem jest uczciwa (prezenty da się unikać, nietykalność po śmiechu),
- jak brzmi muzyka i „Sto lat” (testy nie słuchają dźwięku),
- jak gra działa na telefonie i tablecie (dotyk jest, ale nikt go nie sprawdził na prawdziwym urządzeniu).

## Otwarte decyzje (do potwierdzenia przez użytkownika)

1. **Balans bossa:** zatwierdzone okna i tarcza są w kodzie, wskok tylko w oknie fazy 1. Boty symulacyjne (skrypt `sim_boss.cjs` poza repo, `BOSS_BEFORE=1` uruchamia je na starej klasie z `boss_before.js`) osiągnęły cele procentowe i czasowe, ze stratami niższymi niż plan; tabela porównawcza jest w SPEC. Bot nie zastępuje człowieka: potrzebne ręczne przejście i ocena czytelności. Pełny opis botów: [docs/historia.md](docs/historia.md).
2. **PvP w automacie:** 10 ciągnięć na gracza, wygrywa więcej małp. Alternatywa: runda na czas (np. 20 s). Użytkownik nie odpowiedział, więc zostało 10 ciągnięć.
3. **Tekst intro sceny 4:** „Curly i Prosty ruszają w pościg. Odzyskajcie wszystkie świeczki!” (roboczy).
4. **Liczba prezentów:** ustalić po zbudowaniu wszystkich poziomów.

## Architektura: co trzeba wiedzieć

- **Rejestry zamiast łańcuchów `if`:** nowy typ obiektu poziomu = wpis w `THINGS` (`js/actors/things.js`: `box`, `init`, `onTouch`, `draw`); nowy stan gry (podgra) = wpis w `STATES` (`js/screens/states.js`); nowy wróg = wpis w `ENEMY_DEFS` z polem `ai` (zachowanie w `ENEMY_AI` w `enemies.js`) i parametrami (np. `speed`), a wariant jak `rolldog` to `Object.assign({}, ENEMY_DEFS.dachshund, { speed })`.
- **Losowość i czas w logice:** używaj `Engine.rand()` (ziarno: `Engine.seed(n)`), nie `Math.random`; licznik klatek to `Engine.frame`, a testy przesuwają logikę przez `Engine.step(n)` (helper `g.step(n)`) zamiast czekać zegarem. Opóźnienia dźwięku liczy się w klatkach, nie `setTimeout`.
- **Wyjątki w pętli** są łapane i liczone w `Engine.stats.errors`; testy sprawdzają, że w konsoli nie ma błędów.
- **Skrypty** ładują się w kolejności z `js/files.js` i korzystają z globali. Nowe pliki najlepiej pisać jako rejestry (`Backgrounds.x = …`) albo IIFE, bez nowych globali.
- **Poziomy mają stałe `id`** (`LEVEL_ORDER` w `js/levels/level.js`). Poziom rejestruje się przez `defineLevel({ id, … })`, a `finalizeLevels()` buduje `LEVELS` w kolejności z `LEVEL_ORDER`. Zapis trzyma postęp w `lv[id]` (wersja zapisu `v: 2`, stare `l0`, `l1`, `l2` migrują do `jungle-1`, `jungle-2`, `boss`). Nowy poziom: dopisz `id` do `LEVEL_ORDER`.
- **Poziomy:** `defineLevel({ id, name, tileset, w, h, boss?, bg?, build(L) })`. Pomocniki: `L.ground`, `L.log`, `L.plat`, `L.cliff`, `L.waterfall`, `L.spikes`, `L.water_`, `L.add(typ, kafelX, kafelY, dodatki)`. Znaki kafli: `#` skała, `G` trawa, `B` klocek, `=` platforma jednokierunkowa, `L` kłoda (też jednokierunkowa), `W` wodospad, `^` kolce, `~` woda. `L.add` bierze kafle, a `new Enemy(typ, x, y)` piksele. `Level` kopiuje pola definicji przez `Object.assign` (poza `build`, `things`, `grid`), więc nowe pola nie giną po cichu.
- **Stany `Game.state`** (rejestr `STATES`): `title`, `intro`, `play` (z pauzą `Game.paused`), `slots`, `done`, `gameover`, `finale`. Spacja na ekranie `done` startuje następny poziom, a po ostatnim wraca do menu.
- **Gracz** (`js/actors/entities.js`): graplin działa na `hook` i `vine` (liany), oba przyciskiem specjalnym w powietrzu. Hitbox 10 × 20, sprite 20 × 24 z przesunięciem `-5, -3`.
- **Ruchome platformy:** `MovingPlatform` w `js/gfx/world.js`, gracz niesiony przez `Game.ridePlatforms` (używa `p.prevFeet`).
- **Boss** nie jest `Enemy`. `Game.boss` powstaje, gdy `level.boss`. `boss.update(game)` i `boss.interact(game)` są wołane w `Game.updatePlay` po `checkCombat`.
- **Audio:** obiekt `Audio_` (nie `Audio`, bo koliduje z wbudowanym). `Audio_.play(nazwa)`, `Audio_.note(midi, czas, akord)`, `Audio_.music(on)` wołane co klatkę. Dźwięki z opóźnieniem (fanfara) idą przez kolejkę klatek w `Finale`.
- Kafle `W` i `L` rysuje `drawTiles`, nie obraz z tilesetu.
- **Motywy trasy:** liana, kłoda, kafel `=`, ruchoma platforma i wodospad rysują się według `TILESETS[tileset].theme` (`vine`, `log`, `plat`, `mplat`, `fall`) z mapy `Themes` w `js/gfx/themes.js`. Nowy świat = nowe wpisy w `Themes` i pole `theme`; `if (tileset === …)` w rysowaniu nie dopisujemy. Pojedynczą platformę można przebrać opcją `skin` w `L.add('mplat', …)`. Referencyjne skróty kadrów dżungli są w `tests/theme_kit.js`.

## Jak dodać kolejnego mini bossa

1. Plik `js/actors/miniboss_<id>.js` z wpisem `MINIBOSSES.<id> = { name, hp, w, h, init, begin, update, draw, head }` w IIFE (nazwy globalne muszą być unikalne, pilnuje tego `structure.test.js`). Dopisz plik w `js/files.js` po `miniboss.js`. Kontrakt opisuje komentarz na górze `miniboss.js`. W skrócie: `init(b)` ustawia `b.x/b.y/b.dir`, `begin(b)` wybiera pierwszy stan (`b.go('idle')`), `update(b, game)` kończy się `b.body(game)`, okno podatności to `b.window = klatki`, zapowiedź `b.warn(napis, klatki)`, `head(b)` to punkt, w którym siada kapelusz, a `draw(b, ctx)` rysuje ciało w kodzie (nakładki robi `MiniBoss`). Losowość tylko przez `Engine.rand`, czas w klatkach.
2. W poziomie: ostatni odcinek ok. 24 kafli płaskiej ziemi, checkpoint przed areną, `L.add('arena', x, y, { boss: '<id>' })` (x, y to kolumna i wiersz kafla stojącego tuż nad ziemią, zob. układ areny w `miniboss.js`) i świeczka w kolumnie `x + 21`. Świeczka jest sama zamykana, gdy poziom ma `arena`. Za areną potrzebna jest ściana (`L.wall`).
3. Test: dołóż do `tests/miniboss.test.js` przypadki dla nowego bossa (wejście zamyka bramę, banan poza oknem odbija się, w oknie zdejmuje 1, po pokonaniu świeczka kończy poziom). `ANALYZE` w `tests/level_kit.js` nie dochodzi do świeczki przez arenę (brama i kopuła), więc poziom z areną sprawdzaj od ostatniego checkpointu przed nią, jak test jungle-1.
4. Symulacja trudności: `node tools/bossbot.js <id> --runs=30` (bot bez uników `none` i rozsądny `sensible`; dla nowej reguły trafienia dopisz ją w `targets()` w `tools/bossbot_lib.js`). Stan na dziś: `none` wygrywa tylko z Żabim Królem (12/30) i Nietoperzem (20/30), `sensible` wygrywa 24–30/30 wszędzie poza Kocurem (8/30, bot nie radzi sobie z kominem i oknem z kopiami; to ograniczenie bota, nie dowód trudności). Cel: bez uników traci co najmniej 2 kawałki tortu lub przegrywa, rozsądny traci 0–1.
5. Zaktualizuj SPEC (lista mini bossów, §18), tabelę „Stan prac” i README.

## Pułapki, na które już wpadliśmy

- **Zrzuty ekranu:** po zrobieniu zrzutu skopiuj go pod nową nazwę i czytaj w osobnym kroku. Odczyt równolegle z `cp` zawodzi. Tymczasowe skrypty trzymaj poza repo.
- **Testy z teleportacją:** w 2P działa „gumka” (`tetherPlayers`), więc przenieś **obu** graczy, inaczej partner cię ściągnie. Test automatów używa pozycji z poziomu 3 (`jungle-1`) (kafle 59–61, wiersz 10), więc zmiana układu poziomu 3 go psuje. Wejścia do podgier włączają się same za pierwszym razem, ale tylko na ziemi i w środku wejścia (`wantsIn`, `autoEntry`, `t.seen`), więc w testach ustaw `p.onGround` albo odczekaj kilka klatek na lądowanie. Testy wejścia ↓ / S ustawiają `thing.seen = true`, a testy Esc ustawiają `Game.miniT = Game.SKIP_T`.
- **Nazwa cache w teście** trzeba zmieniać razem z `sw.js`.
- **Zrzuty ekranu:** skrypt kończy się, a zrzut czyta się osobnym krokiem po jego zakończeniu (nie w tym samym poleceniu ani równolegle).
- **macOS:** `sed -i ''` (z pustym argumentem), bez niego `sed` zgłasza błąd.
- **Testy bossów:** kamera ustawiana ręcznie: `Camera.x = m.lo - 100; Camera.y = m.gy - 176`, gracze od `m.lo + 60`. W walce z Kongiem gracz startuje po lewej (x = 130).
- **`invuln = 1e9`** w teście powoduje migotanie postaci na zrzutach; do zrzutów lepiej użyć innego sposobu.
- **Nie wypychaj przy czerwonych testach.**
- **Zmiany tylko w dokumentacji** nie wymagają podbicia nazwy cache.

## Historia (commity na `master`)

`git log --oneline` (najstarsze commity wypisane w [docs/historia.md](docs/historia.md)).

## Styl pracy z użytkownikiem

- Odpowiadaj po polsku, zwięźle, bez żargonu. Mów wprost, czego nie sprawdziłeś (użytkownik to docenia).
- Po większych zmianach: `npm run check`, `npm test`, obejrzyj zrzuty, zaktualizuj SPEC §18, README i tabelę „Stan prac”, commit, push na `master` („wypchnij do testów”).
- Komentarzy w kodzie jest mało, trzymaj ten styl.
- **Nowe komentarze w kodzie piszemy po angielsku** (zamiast po polsku). Tam, gdzie to konieczne (np. specyficzne pojęcie z gry albo reguła, którą łatwo przekręcić), można dodać polskie tłumaczenie. Teksty widoczne w grze (napisy, dymki, podpowiedzi, komunikaty) zostają po polsku. Istniejących polskich komentarzy nie przepisujemy hurtem; zmieniamy je tylko przy okazji edycji danego fragmentu.
