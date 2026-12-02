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
- **Ekran 384×216**, kafel 16×16, 60 FPS, skalowanie całkowite, a gdy się nie mieści z zapasem > 85% okna, ułamkowe do pełnego okna (`image-rendering: pixelated`).
- **Poziomy to dane.** Każdy poziom to osobny plik `js/levels/level_<numer>_<tło>.js`; klasa `Level` i rejestr są w `js/levels/level.js`.
- **Nic nie obcinamy.** Realizujemy pełny zakres ze speca (w tym dotyk i muzykę adaptacyjną), poziomów jest 11.
- **Wrogowie giną tylko od banana.** Nie dodawaj „skoku na głowę” zwykłym wrogom. Wyjątek to tylko boss.

## Układ projektu

Kod jest w podkatalogach `js/`: `core/` (silnik, zapis, dźwięk), `gfx/` (sprite'y, rysowanie, świat), `levels/` (poziomy), `backgrounds/` (tła), `actors/` (gracze, wrogowie, boss) i `screens/` (intro, automaty, finał). Nowy plik trafia do katalogu według roli i do `js/files.js`.

| Plik | Zawartość |
| --- | --- |
| `index.html` | strona, kolejność ładowania skryptów, rejestracja service workera |
| `js/core/engine.js` | pętla (odporna na wyjątki, auto-pauza), wejście z klawiatury i wirtualne, skala, `Engine.rand`/`seed`/`step`/`frame`, kolizje z kaflami |
| `js/core/save.js` | zapis postępu: `localStorage` plus kopia w ciasteczku |
| `js/gfx/sprites.js` | pixel-mapy, palety, kafle i tilesety |
| `js/levels/level.js` | klasa `Level`, rejestr (`LEVEL_ORDER`, `defineLevel`, `finalizeLevels`) |
| `js/levels/level_<nr>_<tło>.js` | jeden poziom na plik; numer = pozycja w `LEVEL_ORDER`, tło = `bg` poziomu (pilnuje tego `tests/structure.test.js`) |
| `js/backgrounds/bg_<świat>.js` | tła poziomów (`Backgrounds.<nazwa>`) |
| `js/actors/enemy_<nazwa>.js` | warianty wrogów (np. `enemy_rolldog.js`) |
| `js/files.js` | lista plików i kolejność ładowania, jedyne źródło dla `index.html` i `sw.js` |
| `js/gfx/render.js` | kamera, tło, kafle, HUD, tło wieży (boss), elementy ekranu tytułowego |
| `js/gfx/world.js` | ruchome platformy, liany, wodospady, kłody (hitboxy i zachowanie; wygląd bierze z `Themes`), warstwy tła dżungli |
| `js/gfx/themes.js` | motywy wyglądu trasy per świat (`Themes`: liany, kłody, kafel `=`, ruchome platformy, wodospady); wybór po polu `theme` w `TILESETS` |
| `js/core/audio.js` | efekty dźwiękowe, pętla muzyczna chiptune (sekwencer), `note()` dla finału |
| `js/actors/entities.js` | gracze (ruch, graplin, liany, dash) i bumerang |
| `js/actors/enemies.js` | wrogowie (`ENEMY_DEFS` z polem `ai`, `ENEMY_AI`) i ich pociski |
| `js/actors/things.js` | rejestr obiektów poziomu `THINGS` (zbieranie, rysowanie, init) |
| `js/screens/intro.js` | intro: 4 sceny z tekstem, przy każdej nowej grze (`Game.begin(…, replayIntro)`; „Kontynuuj” i ukryty start pomijają); eksportuje `ostrySprite()` i `ostryPose()` |
| `js/screens/slots.js` | automaty „jednoręki bandyta” (stan `slots`), PvP na małpy |
| `js/actors/boss.js` | boss Ostry (`Boss`) i jego prezenty (`BossGift`) |
| `js/actors/miniboss.js` | wspólna część mini bossów (`MiniBoss`, rejestr `MINIBOSSES`, brama, pasek zdrowia, kopuła nad świeczką) |
| `js/actors/miniboss_<id>.js` | jeden mini boss na plik (10 plików: jamnik, papuga, krab, rekin, klaun, kocur, żaby, nietoperz, cukiernik, goryl) |
| `js/screens/touch.js` | przyciski dotykowe P1 rysowane na canvasie (`TouchUI`), wielodotyk, dotyk jako Spacja |
| `js/screens/cakemap.js` | mapa-tort (stan `cakemap`): wybór poziomu, odblokowania, reset z potwierdzeniem, dotyk |
| `js/screens/card.js` | kartka ze zdaniem zwierzaka po poziomie (stan `card`, `Card.DATA`) |
| `js/screens/finale.js` | finał (stan `finale`), etapy `intro`, `sing`, `blow`, `gifts` (wysyp prezentów), `fire` (fajerwerki), `end` (plansza na dowolny klawisz z dziećmi i listą zespołu `TEAM`) |
| `js/screens/states.js` | rejestr stanów gry `STATES` (`update(game)`, `draw(game, ctx)`) |
| `js/game.js` | logika rozgrywki, walka, przejścia między poziomami, ekran tytułowy (stany są w `STATES`) |
| `sw.js` | cache dla trybu offline |
| `tests/` | `structure.test.js` (w Node, bez przeglądarki), testy w przeglądarce: `core.test.js` (start, zapis, pętla, skala, wejście wirtualne, `Engine`), `gameplay.test.js`, `boss.test.js` (fazy, ataki, arena, 2P), `miniboss.test.js` (mini bossy: brama, kopuła, okno podatności, porażka, 2P), `screens.test.js` (intro, finał, menu), `sw.test.js`, testy poziomów (`level_*.test.js`, `levels_3_6.test.js`, wspólne `level_kit.js`), `themes.test.js` (motywy trasy, wspólne `theme_kit.js`), `helper.js`, `serve.js`; zrzuty w `tests/out/`, poza gitem |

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

`npm test` uruchamia prawdziwego Chrome'a przez `playwright-core`. Pomocnik `tests/helper.js` startuje serwer statyczny, otwiera grę, zbiera błędy z konsoli (w tym 404) i daje dostęp do stanu gry przez `Game` oraz `Save`. Obecnie jest **139 testów** (podtesty łącznie) (w tym `structure.test.js` i testy poziomów), a w przeglądarce sprawdzają m.in.:

- ładowanie bez błędów, rozmiar canvasu i ekran tytułowy,
- start gry, bieg, skok, bumerang (leci i wraca), pauzę i wyjście z pauzy do menu,
- dwóch graczy na jednej klawiaturze,
- zapis postępu i reset po potwierdzeniu,
- intro: pokazuje się przy nowej grze (nie przy kontynuacji), da się je pominąć i obejrzeć do końca,
- game over, czas poziomu i historię wyników,
- muzykę (gra w rozgrywce, nie na tytule i nie w pauzie),
- poziom 1 (samo bieganie w prawo go nie przechodzi) i przejście 1 → 2,
- automaty: dwa w 2P z wynikiem PvP, jeden w 1P,
- bossa (poziom `id: 'boss'`, uruchamiany przez `Game.start(LEVELS.findIndex(l => l.boss), …)`): pięć trafień-karmień King Konga, trzy fazy, kolczasta korona, deszcz i wolne kolumny, fale, jamniki, celowanie 2P, leczenie, finał, dmuchanie świeczek, fajerwerki,
- rejestrację service workera i zawartość cache,
- odporność pętli na wyjątki, auto-pauzę, skalę okna, `Engine.virtualPress` i `Engine.seed`/`step`.

Każdy test kończy się asercją, że w konsoli nie było błędów.

**Co dopisywać przy nowych funkcjach:** dla poziomu test, że się ładuje, da się go przejść do świeczki i nie ma błędów. Dla wroga test, że szkodzi i da się go pokonać bananem. Dla mechaniki test sterowania klawiszami z README.

## Publikacja, cache offline i zapis

- Strona stoi na GitHub Pages z gałęzi `master`, katalog główny.
- **Lista plików jest w jednym miejscu: `js/files.js`** (`GAME_FILES`, kolejność = kolejność ładowania). Czytają ją `index.html` i `sw.js`. Przy nowym pliku JS dopisz go tylko tam. Nazwę cache (`CACHE` w `sw.js`, teraz `curly-ostry-v70`) podbij przy zmianie plików. Test czyta ją z `sw.js`, więc nie trzeba jej zmieniać w teście. `tests/structure.test.js` (bez przeglądarki) pilnuje zgodności listy z katalogiem `js/`, powtórzonych nazw globalnych, `id` poziomów i migracji zapisu.
- Zapis: `localStorage` plus kopia w ciasteczku `curly-ostry-save` (rok, ścieżka katalogu gry). Odczyt idzie najpierw z `localStorage`, potem z ciasteczka. Pola: `v` (2), `maxHp`, `lv[id]` (`done`, `gifts`, `best`, `history`), `mute`, `introSeen`. Reset („Nowa gra” na tytule, potwierdzenie T/Enter) kasuje oba miejsca, ale zostawia wyciszenie. Zmiana formatu wymaga migracji, bo gracze mają zapisy w przeglądarkach.

## Stan prac

Legenda: ✔ zrobione i sprawdzone testem lub zrzutem, ◐ zrobione, ale wymaga oceny testera, ○ nie zrobione.

| Obszar | Status | Uwagi |
| --- | --- | --- |
| Ukryty start od wybranego poziomu | ✔ | Na ekranie tytułowym: L, potem 1…9, 0 (poziom 10) lub - (poziom 11), potem 1 lub 2 graczy; Esc anuluje; `Game.hiddenStart`, `tests/hidden_start.test.js`; niewidoczny w menu i README |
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
| Mini bossy: szkielet i Wielki Jamnik (`jungle-1`) | ◐ | `js/actors/miniboss.js`, `miniboss_jamnik.js`, arena i checkpoint 7 w poziomie `jungle-1`, 8 testów. Bot bez uników przegrywa 30/30; rozsądny wygrywa 24/30 w 14,5–116 s (średnio 41 s). Wygląd, dźwięk i czucie niesprawdzone przez człowieka. Pozostałe 9 mini bossów ○ |
| Mini bossy v2: zróżnicowanie zasad trafienia | ◐ | papuga (przelot), krab (pancerz), żabi (szczyt skoku), klaun (balony), kocur (iluzje), nietoperz (ciemność i pisk), rekin (pływ), cukiernik (taśma z tortami); haki `banana/hint/overlay` w `miniboss.js`. Boty: bez uników przegrywa wszędzie; rozsądny wygrywa 25–30/30 (Żabi Król 25/30, Cukiernik po złagodzeniu 29/30). Wygląd, dźwięk i czucie niesprawdzone przez człowieka |
| Ostry pomaga w walkach z bossami | ✔ | `js/actors/ostry.js`: dymek z podpowiedzią, tort raz na fazę po utracie życia, dłuższa przerwa bossa (nie u żaby i nietoperza); 48 testów w `tests/ostry.test.js`, bez zmian w balansie bossów; wygląd i dźwięk niesprawdzone na żywo |
| Boss King Kong (dawniej Ostry; 5 trafień-karmień, 3 fazy) | ◐ | Tarcza-kapelusz, okna po atakach, 24 klatki śmiechu, 10 testów. Bot bez uników przegrywa 30/30; przewidujący wygrywa 30/30 w 62–76,5 s. Średnia strata 0,067 zamiast założonych 1–2: ten cel nieosiągnięty. Wygląd, dźwięk i czucie nieocenione |
| Finał „Sto lat”, świeczki, fajerwerki, napisy | ◐ | trzecia linia melodii mogła wyjść niedokładnie |
| Finał: wysyp prezentów, fajerwerki w 3 falach, plansza na dowolny klawisz, 8 dzieci, lista zespołu | ◐ | `tests/finale.test.js` (liczby, blokada klawisza, pętla listy); wygląd, rytm i dźwięk „plum” niesprawdzone okiem i uchem |
| Poziomy 3–10 (plaża, miasto, jaskinia, wieża) | ✔ | patrz wiersze poniżej i `js/levels/` |
| Tła i tilesety poza dżunglą | ✔ | `js/backgrounds/bg_*.js` |
| Motywy trasy per świat (liany, kłody, platformy, kafel `=`, wodospady) | ◐ | `js/gfx/themes.js`, `TILESETS[...].theme`, `skin: 'gondola'` w `mplat` (poziom 6); dżungla bez zmian (test skrótów kadrów). Wygląd widziany tylko przez zrzuty w `tests/out/theme-*`, ocena testera |
| Wrogowie żaba, jeż, papuga, Jack Russell na poziomach | ✔ | sprawdzone w uruchomionej grze (zliczone `Game.enemies`): jamnik na poz. 1–5, 8, 10; papuga i jeż od poz. 2; żaba od poz. 4; Jack Russell od poz. 6 (poz. 6, 7, 8, 10); poz. 10 ma wszystkie typy; `rolldog` na poz. 5. Poz. 3 to sami jamnicy (29) |
| Złoty kawałek tortu (`cake`), balony, zapadające się platformy | ◐ | `cake` stoi na poz. 2, 6, 7, 8, 9, 10, `balloon` na poz. 4, 6, 7, 8, 9 (zliczone w uruchomionej grze); zapadających się platform nadal brak (typu nie ma w `THINGS`) |
| Mapa-tort (wybór poziomu, świece, „zacznij od nowa”) | ◐ | `js/screens/cakemap.js`, stan `cakemap`, `tests/cakemap.test.js`; po tytule, intro i ukończonym poziomie (nie po wyjściu z podgry); wygląd i dotyk na telefonie niesprawdzone |
| Muzyka adaptacyjna i motywy zwierzaków, loopy per świat | ◐ | `Audio_.musicParams` (czysta funkcja), `Audio_.adapt` wołane z `Game.update` przez `Game.musicInput`; `tests/music.test.js`. Brzmienia nikt nie słyszał: proporcje motywów, ostrość jeża i tempo bossa do oceny na słuch. Organy kolejkowe z poziomu 6 bez własnej pętli |
| Tryb dotyku (tylko 1P), skalowanie pod telefon | ◐ | `js/screens/touch.js` (`TouchUI`), `Engine.virtualTap`, `tests/touch.test.js` (12 testów, w tym kontekst `hasTouch`). Przyciski pojawiają się po pierwszym dotyku; wygląd i czucie na telefonie niesprawdzone |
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
| Łamigłówki Robbo / Boulder Dash (poziomy 3–10) | ◐ | **Etapy 1–4 zrobione:** skrzynia, płyta, krata, pokój, R, detektor ślepego zaułka (3 s), dźwignia i most, beczki, kruche bloki, głaz, ziemia, lód, pływające skrzynie, magnes, teleporty, klucze, działo, orzechy. Pliki w `js/puzzle/` (`puzzle.js` rdzeń i moduły rozszerzeń przez `Puzzle.register`, `solver.js`, `lever`, `blast`, `boulder`, `ice`, `magnet`, `warp`, `key`, `cannon`, `nut`) i `js/gfx/puzzle_art.js`; testy `puzzle*.test.js`, `puzzle_room_*.test.js`. **Wszystkie pokoje są obowiązkowe** (nie ma opcjonalnych, brute-force skoków w testach każdego pokoju sprawdza brak obejścia). Braki: podpowiedzi po 2 i 4 resetach, zapis `lv[id].puz`, blokada kamery w pokoju, skrzynia na ruchomej platformie, wrogowie ignorują skrzynie |
| Poziomy 3–6 (Dżungla, Plaża ×2, Miasto: Dachy), tła plaży i „Gwiaździstej nocy”, wróg `rolldog` | ✔ | `js/levels/level_03_…06_*.js`, `tests/levels_3_6.test.js` (graf osiągalności, zrzuty). Wygląd i trudność niesprawdzone ręcznie |
| Poziomy 6, 8, 10 (miasto nocą, jaskinia, wieża) | ✔ | `js/levels/level_06_city.js`, `level_08_cave.js`, `level_10_tower.js`, testy `tests/level_07.test.js`, `level_08.test.js`, `level_10.test.js` (graf osiągalności). Wygląd widziany na zrzutach, trudność i przejście ręczne niesprawdzone; graf nie uwzględnia sufitów |
| Poziom 9 (jaskinia z wodą, kubizm) | ✔ | `js/levels/level_09_cubist.js`, `js/backgrounds/bg_cubist.js`, `tests/level_09.test.js`. Wygląd tła i czytelność platform na gęstym tle niesprawdzone na żywo |
| Podgra: wyścig rowerowy z góry (poziom 5) | ◐ | opis w SPEC „Podgry i dodatki”, plik `js/screens/race.js` |
| Podgra: ortografia, papuga dyktuje (poziom 2) | ◐ | `js/screens/spelling.js`, dane `js/words_pl.js` |
| Podgra: angielskie słówka, neonowe litery (poziom 7) | ◐ | `js/actors/neon.js`, `js/words_en.js` |
| Podgra: tabliczka mnożenia do 100, bramy i banan (poziom 8) | ◐ | `js/actors/math.js` |
| Podgra: tort na ułamki (poziom 10), programowanie małpy (3), który kontynent (9), ciągi i wzory (4) | ◐ | SPEC „Podgra 7–10”, pliki `js/screens/fractions.js`, `coder.js`, `atlas.js`, `js/actors/patterns.js` |
| Podgra: kokosowa inwazja (styl Space Invaders) na automacie arkadowym (poziom 1) | ◐ | `js/screens/invaders.js`, SPEC „Podgra 5” |
| Podgra: strzelnica w wesołym miasteczku, widok FPS (poziom 6) | ◐ | `js/screens/range.js`, dane `range_data.js`, obiekt `rangebooth`; wygląd i dźwięk niesprawdzone ręcznie |
| Nagrody za podgry (5 prezentów, raz na zapis; wejście tylko po ↓ / S) i wielki wysyp prezentów w finale | ◐ | strzelnica zapisuje `lv[id].mini.range`; wysyp w finale gotowy (złote trójki z podgier), wszystkie 10 podgier istnieje; Esc po 8 s (`Game.SKIP_T`) wychodzi z nich bez nagrody i kary, a małpy stają po prawej wejścia (`Game.exitMini`) |
| Oprawa kubistyczna Picassa (poziom 9), tło Van Gogha (poziom 7) | ✔ | poz. 7 (`city-1`) ma `bg: 'starry'` (`js/backgrounds/bg_starry.js`: wiry, gwiazdy-rozbłyski, cyprysy, wieś), poz. 9 (`cave-2`) ma `bg: 'cubist'` (`js/backgrounds/bg_cubist.js`: rozbite płaszczyzny, gitary, twarz na ścianie). Obejrzane na zrzutach; ruchome romby-platformy z opisu w SPEC nie są zrobione; wygląd do oceny testera |

## Do zrobienia

Kolejność sugerowana. Pierwsze zadanie ma zawsze pierwszeństwo.

| # | Zadanie | Szczegóły |
| --- | --- | --- |
| 1 | **Wnioski z testów użytkownika** | Zapytaj, co zgłosił, i napraw, zanim ruszysz nowe poziomy. Jego uwagi są najcenniejszym źródłem prawdy. Sprawdzić zwłaszcza: wykonalność poziomów 1–2, uczciwość bossa, czucie huśtawki, brzmienie muzyki i „Sto lat” |
| 2 | ~~**Poziomy 3–10**~~ zrobione | Zgodnie z tabelą w §9 specu: dżungla 3, plaża 4–5, miasto 6–7, jaskinia 8–9, wieża 10. Każdy 3–5 min, wielopiętrowy (`h: 32` lub więcej). Wzorzec: `LEVELS[0]` i `LEVELS[1]` w `js/levels/level.js`. Do każdego test (ładuje się, da się dojść do świeczki) |
| 3 | ~~**Tła i tilesety**~~ zrobione | Pełne tło ma dziś tylko dżungla. Dla plaży, miasta, jaskini i wieży trzeba osobnych warstw tła w stylu `buildBackground('jungle')` oraz palet w `TILESETS` |
| 4 | ~~**Rozstawić elementy**~~ zrobione poza zapadającymi się platformami | Złoty kawałek tortu na poziomach 3 i 7, balony, wrogowie (żaba od 4, papuga i jeż od 3, Jack Russell od 6). Dopisać zapadające się platformy (z oryginału) |
| 5 | ~~Przestawić bossa na koniec~~ | Zrobione: boss to poziom 11 (`id: 'boss'`). Nowe poziomy wstawiaj przed nim. `Game.beatBoss` korzysta z `level.boss`, nie z indeksu, a testy szukają go przez `LEVELS.findIndex(l => l.boss)` |
| 6 | ~~**Mapa-tort**~~ zrobione | Tort z 11 świeczkami, zaliczony poziom = świecąca świeca, wybór poziomu, „zacznij od nowa”. Dziś `Game.begin` od razu startuje poziom 0 |
| 7 | **Muzyka adaptacyjna** (zrobione w kodzie, zostaje ocena na słuch i dostrojenie: `WORLDS`, `MOTIFS`, `BATTLE_K` w `js/core/audio.js`) | Tempo i gęstość zależne od odległości do wrogów, motyw każdego zwierzaka. Sekwencer w `js/core/audio.js` (`playStep`, `tick`, `music`, dane `LEAD`, `ROOTS`, `ARP`). Loopy per tileset |
| 8 | ~~**Tryb dotyku**~~ zrobione, zostaje test na telefonie | Narysować wirtualne przyciski (tylko 1P) i podpiąć je pod `Engine.virtualPress`/`virtualRelease`. Skalowanie do okna jest zrobione, ale nie sprawdzone na telefonie |
| 9 | ~~**Kartki między poziomami**~~ zrobione | 1 zdanie od zwierzaka z danego poziomu (żartobliwe, bez imion) |
| 10 | **Podgry** | Dziesięć podgier opisanych w SPEC (sekcja „Podgry i dodatki”): wyścig rowerowy (poz. 5), ortografia (2), angielski (7), tabliczka mnożenia (8), strzelnica w wesołym miasteczku (7). Kubizm (9) jest tylko oprawą (tłem), nie podgrą. Wygrana podgry = 3 prezenty (raz na zapis), a finał wysypuje wszystkie prezenty i odpala fajerwerki. Najpierw poziomy, potem podgry. Każda podgra to osobny plik i stan gry, jak `js/screens/slots.js`, z testem i wpisem w `index.html`, `sw.js` i cache |
| 11 | **Łamigłówki** | Skrzynie, płyty naciskowe, dźwignie (banan), kruche bloki, beczki, głazy, lód, teleporty, magnesy. Opisane w SPEC („Łamigłówki w stylu Boulder Dash / Robbo”). Najpierw `Crate` i płyta z drzwiami (poziomy 3–5), restart pokoju (R), test rozwiązalności, potem reszta na poziomach 6–10. Uwaga na `tetherPlayers` w 2P |
| 12 | **Doszlifowanie** | Grafika postaci względem screenshotów oryginału, balans, ostateczna liczba prezentów (plan 3 × 11 = 33, dziś poziomy 1–2 mają po 5), testy na laptopie i tablecie |

## Czego NIE sprawdzono

Nikt, łącznie z autorem kodu, **nie przeszedł ręcznie** poziomów 1–2 ani walki z bossem. Testy teleportują gracza i wymuszają stany. Nie wiadomo więc:

- czy skoki między kłodami i lianami są wykonalne i czy trudność jest sensowna,
- czy czucie huśtawki na ogonie i lianach jest dobre (to „serce gry” wg specu),
- czy walka z bossem jest uczciwa (prezenty da się unikać, nietykalność po śmiechu),
- jak brzmi muzyka i „Sto lat” (testy nie słuchają dźwięku),
- jak gra działa na telefonie i tablecie (dotyk jest, ale nikt go nie sprawdził na prawdziwym urządzeniu).

## Otwarte decyzje (do potwierdzenia przez użytkownika)

1. **Balans bossa:** zatwierdzone okna i tarcza są już w kodzie. Wskok tylko w oknie fazy 1. Skrypt poza repo: `sim_boss.cjs` w katalogu tymczasowym zadania, wyniki `sim_boss_after.txt`; `BOSS_BEFORE=1` uruchamia te same boty na poprzedniej klasie z `boss_before.js`. Bot bez uników pozostał niezmieniony; rozsądny dostał planowanie uniku na 60 klatek (co 6 klatek wybiera ruch/skok), rozbijanie zagrożeń i rzuty do bossa tylko w oknach. Nie zmienia zdrowia, nietykalności ani pozycji, nie używa losowości planera. To silniejszy bot, dlatego tabelę porównawczą w SPEC przeliczono także na starej klasie (30 ziaren). Cele procentowe i czas osiągnięte, średnie straty niższe niż plan. Bot nie zastępuje testu człowieka; potrzebne ręczne przejście i ocena czytelności.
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
4. Symulacja trudności: skrypt poza repo wzorowany na `sim_boss.cjs` (bot bez uników i rozsądny, 30 ziaren). Cel: bez uników traci co najmniej 2 kawałki tortu lub przegrywa, rozsądny traci 0–1.
5. Zaktualizuj SPEC (lista mini bossów, §18), tabelę „Stan prac” i README.

## Pułapki, na które już wpadliśmy

- **Zrzuty ekranu:** po zrobieniu zrzutu skopiuj go pod nową nazwę i czytaj w osobnym kroku. Odczyt równolegle z `cp` zawodzi. Tymczasowe skrypty trzymaj poza repo.
- **Testy z teleportacją:** w 2P działa „gumka” (`tetherPlayers`), więc przenieś **obu** graczy, inaczej partner cię ściągnie. Test automatów używa pozycji z poziomu 3 (`jungle-1`) (kafle 59–61, wiersz 10), więc zmiana układu poziomu 3 go psuje. Wejścia do podgier włączają się same za pierwszym razem, ale tylko na ziemi i w środku wejścia (`wantsIn`, `autoEntry`, `t.seen`), więc w testach ustaw `p.onGround` albo odczekaj kilka klatek na lądowanie. Testy wejścia ↓ / S ustawiają `thing.seen = true`, a testy Esc ustawiają `Game.miniT = Game.SKIP_T`.
- **Nazwa cache w teście** trzeba zmieniać razem z `sw.js`.

## Historia (commity na `master`)

`d47a661` pierwsza wersja, `aa5a514` intro/game over/nowe małpy, `816fbaa` muzyka/pauza/fryzury/spec v0.4, `ff5c080` poziom 1 przebudowany, `e75fc82` automaty, `2202c2f` poziom 2 wielopiętrowy, boss, finał, ekran startowy, `2c267e9` dokumentacja zgodna z kodem.

## Styl pracy z użytkownikiem

- Odpowiadaj po polsku, zwięźle, bez żargonu. Mów wprost, czego nie sprawdziłeś (użytkownik to docenia).
- Po większych zmianach: `npm run check`, `npm test`, obejrzyj zrzuty, zaktualizuj SPEC §18, README i tabelę „Stan prac”, commit, push na `master` („wypchnij do testów”).
- Komentarzy w kodzie jest mało, trzymaj ten styl.
- **Nowe komentarze w kodzie piszemy po angielsku** (zamiast po polsku). Tam, gdzie to konieczne (np. specyficzne pojęcie z gry albo reguła, którą łatwo przekręcić), można dodać polskie tłumaczenie. Teksty widoczne w grze (napisy, dymki, podpowiedzi, komunikaty) zostają po polsku. Istniejących polskich komentarzy nie przepisujemy hurtem; zmieniamy je tylko przy okazji edycji danego fragmentu.
