# Development: proces, stan prac i hand-off

Jedyny dokument dla osoby (lub sesji), która przejmuje projekt. **Zacznij od sekcji „Stan prac” i „Do zrobienia”.**

## Spis dokumentacji

- [README.md](README.md): opis gry, sterowanie, uruchamianie.
- [docs/spec.md](docs/spec.md): plan produkcji i decyzje (statusy zmian po testach: [docs/zmiany-po-testach.md](docs/zmiany-po-testach.md)).
- [docs/bossowie.md](docs/bossowie.md), [docs/podgry.md](docs/podgry.md), [docs/lamiglowki.md](docs/lamiglowki.md): pełne opisy mini bossów, podgier i łamigłówek (wydzielone ze specu).
- [docs/stan-prac.md](docs/stan-prac.md): pełna tabela „Stan prac” (wyniki botów, liczby testów); tu są tylko skróty.
- [docs/testy.md](docs/testy.md): co sprawdzają testy; [docs/historia.md](docs/historia.md): zrobione zadania, stare commity, dawny układ plików.
- [docs/historia-wersji.md](docs/historia-wersji.md): numery wersji gry (`CACHE`, `GAME_VERSION`) z datą, commitem i opisem; dopisuj wiersz przy `npm run bump`.
- [AGENTS.md](AGENTS.md): instrukcje dla sesji pracujących nad repo.

## Projekt w skrócie

- **Co:** przeglądarkowa platformówka 2D (1–2 graczy, vanilla JS + Canvas, zero zależności i builda) „Curly Monkey: Akcja u Ostrego”. Prezent na **11. urodziny Ostrego**.
- **Ludzie:** użytkownik to „Główny Tester” (Greg). Testuje wypchnięte wersje na Pages i zgłasza uwagi. Wszystko po polsku: spec, UI, rozmowa.
- **Repo:** <https://github.com/grgzx/curly-ostry>, gałąź `master`. Gra: <https://grgzx.github.io/curly-ostry/> (wdraża się sam po pushu, ok. minuty).
- **Zasada naczelna od użytkownika:** *„Nic nie będziemy obcinać, jedziemy na maxa”*. Pełny zakres, w tym tryb dotyku. Podział na „wieczory” w specu jest tylko historyczny.

## Zasady

- **Spec jest planem.** Zmiana zakresu lub mechaniki najpierw trafia do `docs/spec.md`, potem do kodu. Decyzje zapadają w sekcji „Decyzje”.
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
| `js/game.js`, `js/screens/title.js`, `js/files.js` | logika rozgrywki, walka, przejścia; ekran tytułowy, pauza, game over i ekran końca poziomu (`title.js`); lista plików i kolejność ładowania |
| `js/words_pl.js`, `words_en.js`, `geo_data.js` | dane podgier (ortografia, angielski, kontynenty) |
| `sw.js`, `index.html` | cache offline; strona i rejestracja service workera |
| `tests/` | testy (`*.test.js`), `helper.js`, `serve.js`, wspólne `level_kit.js`, `theme_kit.js`; zrzuty w `tests/out/`, poza gitem |
| `tools/` | `shot.js`, `eval.js`, `count.js`, `t.js`, `done.js` (narzędzia sesji, zob. `npm run t`, `npm run done`) |

## Codzienny cykl pracy i lista kontrolna

Aktualna lista kontrolna i polecenia sesji (`npm run fast`, `npm run bump`, `npm run done`, narzędzia w `tools/`) są w [AGENTS.md](AGENTS.md) („Polecenia”, „Jak pracować oszczędnie”, „Po zmianie w grze”). Nie powielamy ich tutaj.

**Commity:** krótkie, opisowe komunikaty po polsku, jedna sprawa na commit.

## Testowanie w przeglądarce

Jest 68 plików `tests/*.test.js` (`ls tests/*.test.js | wc -l`); `structure.test.js` działa w Node, reszta w prawdziwym Chrome przez `playwright-core`. Pomocnik `tests/helper.js` startuje serwer statyczny, otwiera grę, zbiera błędy z konsoli (w tym 404) i daje dostęp do `Game` oraz `Save`: `g.shot(nazwa)` robi zrzut do `tests/out/`, `g.step(n)` przesuwa logikę o `n` klatek (`Engine.step`) zamiast czekać zegarem. Każdy test kończy się asercją, że w konsoli nie było błędów.

- Chrome: standardowa ścieżka na macOS albo headless shell z cache Playwrighta, inną podaje `CHROME_PATH`.
- Wybrane testy: `npm run t -- <fragment nazwy pliku>` (np. `npm run t -- ostry puzzle`), równolegle po 2 (`--test-concurrency=2`).
- Po zmianie w grze: `npm run done` (składnia, zgodność nazwy cache z tym plikiem, `js/files.js`, pełne testy; wypisuje kilka linii). Samo `npm test` trwa kilkanaście minut.
- Co pokrywają testy i co dopisywać przy nowych funkcjach: [docs/testy.md](docs/testy.md).

## Publikacja, cache offline i zapis

- Strona stoi na GitHub Pages z gałęzi `master`, katalog główny.
- **Lista plików jest w jednym miejscu: `js/files.js`** (`GAME_FILES`, kolejność = kolejność ładowania). Czytają ją `index.html` i `sw.js`. Przy nowym pliku JS dopisz go tylko tam. Nazwę cache (`CACHE` w `sw.js`) podbij przy zmianie plików w `js/` lub `index.html` poleceniem `npm run bump` (`tools/done.js` sprawdza przez `git status`, czy `sw.js` został podbity przy zmianie w kodzie gry). Test czyta nazwę z `sw.js`, więc nie trzeba jej zmieniać ani w teście, ani w dokumentacji. `tests/structure.test.js` (bez przeglądarki) pilnuje zgodności listy z katalogiem `js/`, powtórzonych nazw globalnych, `id` poziomów i migracji zapisu.
- Zapis: `localStorage` plus kopia w ciasteczku `curly-ostry-save` (rok, ścieżka katalogu gry). Odczyt idzie najpierw z `localStorage`, potem z ciasteczka. Pola: `v` (2), `maxHp`, `lv[id]` (`done`, `gifts`, `best`, `history`, `mini`), `mute`, `introSeen`. Reset („Nowa gra” na tytule, potwierdzenie T/Enter) kasuje oba miejsca, ale zostawia wyciszenie. Zmiana formatu wymaga migracji, bo gracze mają zapisy w przeglądarkach.

## Stan prac (tylko w toku `◐` i do zrobienia `○`)

Pełna tabela wszystkich pozycji (w tym 45 pozycji ukończonych `✔`): [docs/stan-prac.md](docs/stan-prac.md).

| Obszar | Status | Uwagi |
| --- | --- | --- |
| Graplin i liany (Curly ogonem, Prosty rękami), dash Prostego | ◐ | „czucie” huśtawki niezweryfikowane ręcznie |
| Intro, 4 sceny, mapa 11 światów | ◐ | tekst sceny 4 roboczy, niezatwierdzony |
| Muzyka chiptune i adaptacyjna (`js/core/audio.js`) | ◐ | loopy per świat i motywy zwierzaków w kodzie; brzmienia nie oceniono na słuch |
| Poziomy 1–10 (układ, skoki, motywy trasy `js/gfx/themes.js`) | ◐ | pokryte testami osiągalności; czucie i trudność wymagają ręcznego przejścia |
| Mini bossy 1–10 (`js/actors/miniboss*.js`) i King Kong (`boss.js`) | ◐ | pokryte testami i symulacjami `tools/bossbot.js`; wymagają oceny człowieka |
| Finał: „Sto lat”, świeczki, wysyp prezentów, fajerwerki, 8 dzieci, napisy | ◐ | `tests/finale.test.js`; wygląd, rytm i melodia niesprawdzone okiem i uchem |
| Złoty kawałek tortu (`cake`), balony, zapadające się platformy | ◐ | `cake` (poz. 2, 6–10) i `balloon` (poz. 4, 6–9) stoją; zapadających się platform brak |
| Mapa-tort (`cakemap.js`) i kartki między poziomami (`card.js`) | ◐ | testy w `cakemap.test.js`; wygląd, dotyk i teksty kartek do oceny |
| Tryb dotyku (`js/screens/touch.js`, tylko 1P) | ◐ | 12 testów w `tests/touch.test.js`; niesprawdzone na prawdziwym telefonie |
| Łamigłówki Robbo / Boulder Dash (15 pokoi na poz. 3–10, `js/puzzle/`) | ◐ | etapy 1–4 + podpowiedź o R zrobione; zostaje zapis `lv[id].puz`, blokada kamery w pokoju, skrzynia na ruchomej platformie |
| Monety, sklep ze strojami, święta w grudniu, trudniejsze łamigłówki (v0.6) | ◐ | kod i testy gotowe ([sklep](docs/sklep.md), [święta](docs/swieta.md)); wygląd strojów i Mikołaja, dźwięk, osiągalność monet i trudność pokoi niesprawdzone ręcznie |
| Podgry (10 podgier, po 5 prezentów, wejście `↓` / `S`) | ◐ | wszystkie 10 działa i ma testy; do oceny trudności i wyglądu przez testera |
| Testy na tablecie i telefonie, balans trudności | ○ | |

## Do zrobienia

Tylko pozycje niezrobione lub częściowe. Kolejność sugerowana, pierwsze ma zawsze pierwszeństwo. Pełna lista z pozycjami zrobionymi: [docs/historia.md](docs/historia.md) („Zadania zrobione i pełna lista”).

| # | Zadanie | Stan |
| --- | --- | --- |
| 1 | **Wnioski z testów użytkownika** | Zapytaj, co zgłosił, i napraw, zanim ruszysz nowe rzeczy. Jego uwagi są najcenniejszym źródłem prawdy. Sprawdzić zwłaszcza: wykonalność poziomów 1–2, uczciwość bossa, czucie huśtawki, brzmienie muzyki i „Sto lat” |
| 4 | Zapadające się platformy | Reszta rozstawienia elementów zrobiona; w kodzie nie ma typu zapadającej się platformy (z oryginału). Do dopisania |
| 7 | Muzyka adaptacyjna | Zrobiona w kodzie; zostaje ocena na słuch i dostrojenie (`WORLDS`, `MOTIFS`, `BATTLE_K` w `js/core/audio.js`) |
| 8 | Tryb dotyku | Zrobiony (`js/screens/touch.js`); zostaje test na prawdziwym telefonie |
| 10 | Podgry | Wszystkie 10 istnieje (pliki w `js/screens/` i `js/actors/`), każda ◐ do oceny testera; opisy w `docs/podgry.md` |
| 11 | Łamigłówki | Etapy 1–4 i podpowiedź o R zrobione (`js/puzzle/`); opisy w `docs/lamiglowki.md`. Braki: podpowiedzi po 2 i 4 resetach, zapis `lv[id].puz`, blokada kamery w pokoju, skrzynia na ruchomej platformie, wrogowie ignorujący skrzynie. Uwaga na `tetherPlayers` w 2P |
| 12 | Doszlifowanie | Grafika postaci względem screenshotów oryginału, balans, ostateczna liczba prezentów, testy na laptopie i tablecie |

## Czego NIE sprawdzono

Nikt, łącznie z autorem kodu, **nie przeszedł ręcznie** poziomów 1–2 ani walki z bossem; wygląd i trudność poziomów 3–10, łamigłówek, mini bossów i podgier też nie są potwierdzone przez testera (zob. wiersze ◐ w „Stan prac”). Testy teleportują gracza i wymuszają stany. Nie wiadomo więc:

- czy skoki między kłodami i lianami są wykonalne i czy trudność jest sensowna,
- czy czucie huśtawki na ogonie i lianach jest dobre (to „serce gry” wg specu),
- czy walka z bossem jest uczciwa (prezenty da się unikać, nietykalność po śmiechu),
- jak brzmi muzyka i „Sto lat” (testy nie słuchają dźwięku),
- jak gra działa na telefonie i tablecie (dotyk jest, ale nikt go nie sprawdził na prawdziwym urządzeniu).

## Otwarte decyzje (do potwierdzenia przez użytkownika)

1. **Balans bossa:** zatwierdzone okna i tarcza są w kodzie, wskok tylko w oknie fazy 1. Boty symulacyjne (skrypt `sim_boss.cjs` poza repo, `BOSS_BEFORE=1` uruchamia je na starej klasie z `boss_before.js`) osiągnęły cele procentowe i czasowe, ze stratami niższymi niż plan; tabela porównawcza jest w `docs/zmiany-po-testach.md`. Bot nie zastępuje człowieka: potrzebne ręczne przejście i ocena czytelności. Pełny opis botów: [docs/historia.md](docs/historia.md).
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
5. Zaktualizuj `docs/bossowie.md` (lista mini bossów), tabelę „Stan prac” i README.

## Pułapki, na które już wpadliśmy

- **Zrzuty ekranu:** po zrobieniu zrzutu skopiuj go pod nową nazwę i czytaj w osobnym kroku. Odczyt równolegle z `cp` zawodzi. Tymczasowe skrypty trzymaj poza repo.
- **Testy z teleportacją:** w 2P działa „gumka” (`tetherPlayers`), więc przenieś **obu** graczy, inaczej partner cię ściągnie. Test automatów używa pozycji z poziomu 3 (`jungle-1`) (kafle 59–61, wiersz 10), więc zmiana układu poziomu 3 go psuje. Wejścia do podgier wymagają wciśnięcia `↓` / `S` (`wantsIn`, `autoEntry`), a samoczynnie na ziemi włączają się tylko automaty z poziomu 3 (`slotEntry`), więc w testach automatów ustaw `p.onGround` albo odczekaj kilka klatek na lądowanie. Testy Esc z podgry ustawiają `Game.miniT = Game.SKIP_T`.
- **Podbicie cache offline:** użyj `npm run bump` (zmienia `CACHE` w `sw.js`); test `sw.test.js` sam czyta wartość z `sw.js`.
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
- Po zmianach w grze postępuj według sekcji „Po zmianie w grze (lista kontrolna)” w [AGENTS.md](AGENTS.md) (`npm run bump`, `npm run fast` / `npm run done`).
- Komentarzy w kodzie jest mało, trzymaj ten styl.
- **Nowe komentarze w kodzie piszemy po angielsku** (zamiast po polsku). Tam, gdzie to konieczne (np. specyficzne pojęcie z gry albo reguła, którą łatwo przekręcić), można dodać polskie tłumaczenie. Teksty widoczne w grze (napisy, dymki, podpowiedzi, komunikaty) zostają po polsku. Istniejących polskich komentarzy nie przepisujemy hurtem; zmieniamy je tylko przy okazji edycji danego fragmentu.
