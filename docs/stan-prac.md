# Stan prac: pełne uwagi

Pełna wersja tabeli „Stan prac” z `DEVELOPMENT.md` (tam są skróty). Wyniki botów, liczby testów i szczegóły wykonania. Aktualizuj skrót w `DEVELOPMENT.md` i, jeśli trzeba, tu pełny wpis.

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
| Refaktor 10: martwy kod i rozjazdy w dokumentach | ✔ | liczby testów, ścieżki, opis testu bossa, `docs/spec.md` §14 |
| Kartki ze zdaniem zwierzaka między poziomami | ◐ | `js/screens/card.js`, stan `card`, 11 zdań w `Card.DATA`; treść robocza, do oceny |
| Testy na tablecie i telefonie, balans trudności | ○ | |
| Łamigłówki Robbo / Boulder Dash (poziomy 3–10) | ◐ | **Etapy 1–4 zrobione:** skrzynia, płyta, krata, pokój, R, detektor ślepego zaułka (3 s), dźwignia i most, beczki, kruche bloki, głaz, ziemia, lód, pływające skrzynie, magnes, teleporty, klucze, działo, orzechy. Pliki w `js/puzzle/` (`puzzle.js` rdzeń i moduły rozszerzeń przez `Puzzle.register`, `solver.js`, `lever`, `blast`, `boulder`, `ice`, `magnet`, `warp`, `key`, `cannon`, `nut`) i `js/gfx/puzzle_art.js`; testy `puzzle*.test.js`, `puzzle_room_*.test.js`. **Wszystkie pokoje są obowiązkowe** (nie ma opcjonalnych, brute-force skoków w testach każdego pokoju sprawdza brak obejścia). Braki: podpowiedzi po 2 i 4 resetach, zapis `lv[id].puz`, blokada kamery w pokoju, skrzynia na ruchomej platformie, wrogowie ignorują skrzynie |
| Poziomy 3–6 (Dżungla, Plaża ×2, Miasto: Dachy), tła plaży i „Gwiaździstej nocy”, wróg `rolldog` | ✔ | `js/levels/level_03_…06_*.js`, `tests/levels_3_6.test.js` (graf osiągalności, zrzuty). Wygląd i trudność niesprawdzone ręcznie |
| Poziomy 6, 8, 10 (miasto nocą, jaskinia, wieża) | ✔ | `js/levels/level_06_city.js`, `level_08_cave.js`, `level_10_tower.js`, testy `tests/level_07.test.js`, `level_08.test.js`, `level_10.test.js` (graf osiągalności). Wygląd widziany na zrzutach, trudność i przejście ręczne niesprawdzone; graf nie uwzględnia sufitów |
| Poziom 9 (jaskinia z wodą, kubizm) | ✔ | `js/levels/level_09_cubist.js`, `js/backgrounds/bg_cubist.js`, `tests/level_09.test.js`. Wygląd tła i czytelność platform na gęstym tle niesprawdzone na żywo |
| Podgra: wyścig rowerowy z góry (poziom 5) | ◐ | opis w `docs/podgry.md`, plik `js/screens/race.js` |
| Podgra: ortografia, papuga dyktuje (poziom 2) | ◐ | `js/screens/spelling.js`, dane `js/words_pl.js` |
| Podgra: angielskie słówka, neonowe litery (poziom 7) | ◐ | `js/actors/neon.js`, `js/words_en.js` |
| Podgra: tabliczka mnożenia do 100, bramy i banan (poziom 8) | ◐ | `js/actors/math.js` |
| Podgra: tort na ułamki (poziom 10), programowanie małpy (2), który kontynent (9), ciągi i wzory (4) | ◐ | `docs/podgry.md`, pliki `js/screens/fractions.js`, `coder.js`, `atlas.js`, `js/actors/patterns.js` |
| Podgra: kokosowa inwazja (styl Space Invaders) na automacie arkadowym (poziom 1) | ◐ | `js/screens/invaders.js`, `docs/podgry.md` |
| Podgra: strzelnica w wesołym miasteczku, widok FPS (poziom 6) | ◐ | `js/screens/range.js`, dane `range_data.js`, obiekt `rangebooth`; wygląd i dźwięk niesprawdzone ręcznie |
| Nagrody za podgry (5 prezentów, raz na zapis; wejście tylko po ↓ / S) i wielki wysyp prezentów w finale | ◐ | strzelnica zapisuje `lv[id].mini.range`; wysyp w finale gotowy (złote trójki z podgier), wszystkie 10 podgier istnieje; Esc po 8 s (`Game.SKIP_T`) wychodzi z nich bez nagrody i kary, a małpy stają po prawej wejścia (`Game.exitMini`) |
| Oprawa kubistyczna Picassa (poziom 9), tło Van Gogha (poziom 7) | ✔ | poz. 7 (`city-1`) ma `bg: 'starry'` (`js/backgrounds/bg_starry.js`: wiry, gwiazdy-rozbłyski, cyprysy, wieś), poz. 9 (`cave-2`) ma `bg: 'cubist'` (`js/backgrounds/bg_cubist.js`: rozbite płaszczyzny, gitary, twarz na ścianie). Obejrzane na zrzutach; ruchome romby-platformy z opisu w `docs/spec.md` nie są zrobione; wygląd do oceny testera |
