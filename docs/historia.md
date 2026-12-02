# Historia, zadania zrobione i dawny układ plików

Materiał przeniesiony z `DEVELOPMENT.md` bez zmian treści, żeby przewodnik sesji był krótki. Wpisy mogą być historyczne: aktualny stan jest w `DEVELOPMENT.md` (tabela „Stan prac”) i w `docs/stan-prac.md`.

## Zadania zrobione i pełna lista

Pełna tabela „Do zrobienia” (łącznie z przekreślonymi, zrobionymi pozycjami). Aktualne, niezrobione i częściowe pozycje są w `DEVELOPMENT.md`.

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

## Historia (commity na `master`)

Najstarsze commity (pełna lista: `git log --oneline`).

`d47a661` pierwsza wersja, `aa5a514` intro/game over/nowe małpy, `816fbaa` muzyka/pauza/fryzury/spec v0.4, `ff5c080` poziom 1 przebudowany, `e75fc82` automaty, `2202c2f` poziom 2 wielopiętrowy, boss, finał, ekran startowy, `2c267e9` dokumentacja zgodna z kodem.

## Dawny układ projektu (pełna tabela plików)

Tabela była nieaktualna i niepełna już w chwili przeniesienia (brak m.in. `js/puzzle/`, `actors/ostry.js`, `screens/*`); aktualna mapa katalogów jest w `DEVELOPMENT.md`.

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

## Otwarte decyzje: pełny tekst o balansie bossa

Punkt 1 z „Otwartych decyzji” w pierwotnym brzmieniu (w `DEVELOPMENT.md` jest skrót).

1. **Balans bossa:** zatwierdzone okna i tarcza są już w kodzie. Wskok tylko w oknie fazy 1. Skrypt poza repo: `sim_boss.cjs` w katalogu tymczasowym zadania, wyniki `sim_boss_after.txt`; `BOSS_BEFORE=1` uruchamia te same boty na poprzedniej klasie z `boss_before.js`. Bot bez uników pozostał niezmieniony; rozsądny dostał planowanie uniku na 60 klatek (co 6 klatek wybiera ruch/skok), rozbijanie zagrożeń i rzuty do bossa tylko w oknach. Nie zmienia zdrowia, nietykalności ani pozycji, nie używa losowości planera. To silniejszy bot, dlatego tabelę porównawczą w SPEC przeliczono także na starej klasie (30 ziaren). Cele procentowe i czas osiągnięte, średnie straty niższe niż plan. Bot nie zastępuje testu człowieka; potrzebne ręczne przejście i ocena czytelności.
