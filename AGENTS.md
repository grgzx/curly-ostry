# AGENTS.md: start sesji (czytaj to, nie całą dokumentację)

Gra: **Curly Monkey: Akcja u Ostrego**, przeglądarkowa platformówka 2D (1–2 graczy, vanilla JS + Canvas, zero zależności i zero builda), prezent na 11. urodziny Ostrego. Repo: <https://github.com/grgzx/curly-ostry>, gra: <https://grgzx.github.io/curly-ostry/> (GitHub Pages wdraża się sam po pushu na `master`). Użytkownik to „Główny Tester” (Greg) i testuje wypchnięte wersje.

## Zasady twarde

- **Język:** wszystko po polsku (UI, dokumenty, commity, rozmowa), zwięźle, bez żargonu. Mów wprost, czego nie sprawdziłeś.
- **Zakres:** „nic nie obcinamy, jedziemy na maxa”. Wrogowie giną tylko od banana.
- **Do repo (kod, dokumenty, commity, materiały promo) nie wpisuj** informacji o narzędziu AI, nazwie modelu ani dostawcy. Jedyny wyjątek to napisy końcowe w grze.
- **Pliki `.md`:** bez gołych adresów URL (MD034), adres tylko w `<...>` albo jako link.
- **Komentarze w kodzie:** mało, tylko gdzie nieoczywiste (nowe komentarze po angielsku).
- **Podagenci i modele:** zasady na górze lokalnego pliku `MODELE.local.md` (w `.gitignore`; czytaj z `limit: 20` przed uruchomieniem podagenta).
- **Nie wypychaj przy czerwonych testach.** Nie rób `rm -rf node_modules`. Stary `stash@{0}` zostaw w spokoju.

## Mapa: gdzie to jest (czytaj tylko to, czego dotyczy zmiana)

| Zmieniasz | Kod | Dokumentacja (czytaj ten plik, nie cały spec) |
| --- | --- | --- |
| mechanika gracza, sterowanie, zdrowie | `js/actors/entities.js`, `js/game.js`, `js/core/engine.js` | `docs/spec.md` §7 |
| wrogowie | `js/actors/enemies.js`, `enemy_*.js` | `docs/spec.md` §8 |
| poziom (układ, wrogowie, obiekty) | `js/levels/level_NN_*.js`, `js/levels/level.js` | tabela poziomów niżej + `docs/spec.md` §9 |
| mini boss | `js/actors/miniboss.js` + `miniboss_<id>.js` | `docs/bossowie.md` |
| King Kong | `js/actors/boss.js` | `docs/bossowie.md` |
| Ostry w walkach | `js/actors/ostry.js` | `docs/bossowie.md` |
| podgra | `js/screens/*.js`, `js/actors/{neon,math,patterns}*.js` | `docs/podgry.md` |
| łamigłówki (skrzynie, płyty, klucze…) | `js/puzzle/*.js`, `js/gfx/puzzle_art.js` | `docs/lamiglowki.md` (trudność i obejścia: sekcja v0.6) |
| monety, portfel, sklep ze strojami | `js/core/wallet.js`, `js/screens/shop.js`, `js/gfx/skins.js`, `js/actors/things.js` (`coin`) | `docs/sklep.md` (podgląd strojów: `K` na tytule albo `?skiny`) |
| święta w grudniu (śnieg, Mikołaj, choinka, muzyka) | `js/gfx/xmas.js`, `js/core/audio.js` | `docs/swieta.md` |
| ekrany (tytuł, pauza, game over, intro, mapa-tort, kartki, finał, dotyk) | `js/screens/{title,intro,cakemap,card,finale,touch,states}.js` | `docs/spec.md` §11 |
| dźwięk i muzyka | `js/core/audio.js` | `docs/spec.md` §13 |
| tła, kafle, motywy | `js/backgrounds/`, `js/gfx/` | `docs/spec.md` §12 |
| nowy plik JS | dopisz w `js/files.js` (jedyna lista dla `index.html` i `sw.js`) | – |
| kartka reklamowa | `promo/` (`node promo/render.js`, `node promo/pdf.js`) | – |

Statusy prac i lista zadań do zrobienia: `DEVELOPMENT.md` (szczegóły w `docs/stan-prac.md`).

## Mapa 11 poziomów (`Nr ↔ ID ↔ Pliki ↔ Boss ↔ Podgry ↔ Pokoje ↔ Testy`)

| Nr | ID (`LEVEL_ORDER`) | Plik poziomu | Mini boss (`miniboss_<id>.js`) | Podgry (wejście `↓`/`S`, 5 prezentów) | Pokoje łamigłówek (`id`) | Testy poziomu i pokoi |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `jungle-2` | `level_01_jungle.js` | `goryl` | `invaders` (`arcade`) | – | `gameplay`, `invaders`, `miniboss_goryl` |
| 2 | `jungle-3` | `level_02_jungle.js` | `papuga` | `spelling` (`dictation`), `coder` (`codeboard`) | – | `levels_3_6`, `spelling`, `coder`, `miniboss_papuga` |
| 3 | `jungle-1` | `level_03_jungle.js` | `jamnik` | `slots` (`slot1`/`slot2`, auto-wejście) | `schodek` | `gameplay`, `puzzle_room_03`, `miniboss` |
| 4 | `beach-1` | `level_04_beach.js` | `krab` | `patterns` (`pattern`) | `zrzut` | `levels_3_6`, `puzzle_room_04`, `patterns`, `miniboss_krab` |
| 5 | `beach-2` | `level_05_beach.js` | `zabi` | `race` (`bikeshop`) | `pietrowy` | `levels_3_6`, `puzzle_room_05`, `race`, `miniboss_zabi` |
| 6 | `city-2` | `level_06_city.js` | `klaun` | `range` (`rangebooth`) | `most` | `level_07`, `puzzle_room_06`, `range`, `funfair`, `miniboss_klaun` |
| 7 | `city-1` | `level_07_starry.js` | `kocur` | `neon` (`neonword`/`letter`) | `schodek2` | `levels_3_6`, `puzzle_room_07`, `neon`, `miniboss_kocur` |
| 8 | `cave-1` | `level_08_cave.js` | `nietoperz` | `math` (`mathgate`) | `zapalnik`, `wysadzanie`, `glaz` | `level_08`, `puzzle_room_08a`, `puzzle_room_08b`, `math`, `miniboss_nietoperz` |
| 9 | `cave-2` | `level_09_cubist.js` | `rekin` | `atlas` (`worldmap`) | `tratwa`, `slizg`, `magnes` | `level_09`, `puzzle_room_09`, `puzzle_room_09b`, `atlas`, `miniboss_rekin` |
| 10 | `tower-1` | `level_10_tower.js` | `cukiernik` | `fractions` (`cakebooth`) | `portal`, `dzialo`, `klucze`, `torcik` | `level_10`, `puzzle_room_10a`, `puzzle_room_10b`, `fractions`, `miniboss_cukiernik` |
| 11 | `boss` | `level_11_tower.js` | King Kong (`boss.js`) | – | – | `boss`, `finale`, `ostry` |

## Polecenia (używaj tych, nie pisz własnych skryptów)

| Polecenie | Co robi |
| --- | --- |
| `npm run check` | składnia wszystkich plików JS (sekundy) |
| `npm run t -- <fragment nazwy>` | wybrane pliki testowe + szczegóły asercji przy błędzie (`npm run t -- ostry puzzle`) |
| `npm run fast` | składnia, cache, `js/files.js`, `structure.test.js` + testy dopasowane do `git status` |
| `npm run bump` | podbija `CACHE` w `sw.js` i `GAME_VERSION` w `js/files.js` o +1 (numer na ekranie startowym) i dodaje wiersz wersji do `docs/historia-zmian.md` (opis uzupełniasz sam) |
| `npm run done` | składnia, zgodność cache, kompletność `js/files.js`, **pełne testy** (kilkanaście minut); `-- --bump` podbija cache, `-- --fast` tylko zmienione, `-- --skip-tests` pomija testy |
| `node tools/count.js [poziom]` | liczba wrogów i obiektów na poziomach z uruchomionej gry |
| `node tools/eval.js <poziom> "<kod z return>" [--step=N] [--two]` | sprawdza stan gry **liczbami** (zamiast zrzutu) |
| `node tools/shot.js <poziom> <nazwa> [--arena] [--tile=X] [--room=ID] [--two] [--eval=..]` | zrzut do `tests/out/v-<nazwa>.png` |
| `node tools/bossbot.js <boss\|all> [--runs=N] [--bot=none\|sensible]` | symulacje botów do bossów (11 bossów w kilkanaście sekund); nowy boss z własną regułą trafienia wymaga dopisania jej w `targets()` w `tools/bossbot_lib.js` |

Poziom to id (`jungle-1`, `city-2`, `boss`…) albo numer 1–11.

## Jak pracować oszczędnie

1. **Nie czytaj całego `docs/spec.md` ani `DEVELOPMENT.md`.** Użyj tabel wyżej, a resztę znajdź przez `grep -n`.
2. **Najpierw liczby, potem obraz.** Stan gry sprawdzaj `tools/eval.js` i `tools/count.js`. Zrzut (`tools/shot.js`) rób tylko dla zmian wizualnych, najwyżej dwa na zmianę. Zrzut czytaj **osobnym krokiem po zakończeniu skryptu** (w tym samym kroku plik jeszcze nie istnieje).
3. **Testy:** w trakcie pracy `npm run t -- <nazwa>` lub `npm run fast`, pełny bieg (`npm run done`) przed pushem.
4. **Podagenci** dostają krótki brief: cel, lista plików, kryterium zakończenia, limit raportu (15 linii). Zasady twarde wskazujesz odesłaniem do tego pliku i do `MODELE.local.md`, nie kopiujesz. Zakaz otwierania obrazów, osobny worktree i gałąź, bez push i merge.

## Po zmianie w grze (lista kontrolna)

1. Jeśli zmieniłeś kod w `js/` lub `index.html`: `npm run bump` (podbija `CACHE` w `sw.js` i numer wersji `GAME_VERSION` w `js/files.js`, widoczny w prawym dolnym rogu ekranu startowego) **i uzupełnij wiersz tej wersji w `docs/historia-zmian.md`**: bump dodaje go sam z napisem `DOPISZ OPIS`, a `npm run done` zgłasza błąd, dopóki opisu nie ma. Po commicie zmień `(ten commit)` na skrót w osobnym commicie „Historia zmian: vNN”. Podbijaj raz na istotną zmianę, nie przy zmianach samej dokumentacji.
2. `npm run fast` (lub `npm run done` przed pushem).
3. Dokumentację aktualizuj **tylko wtedy, gdy zmienia się zachowanie dla gracza lub stan zadania**: opis dla gracza w `README.md`, statusy niezrobionych/częściowych zadań w `DEVELOPMENT.md`. Nie duplikuj wpisów w kilku plikach `.md`.
4. Commit po polsku, krótki, jedna sprawa na commit. Push na `master` dopiero przy zielonych testach.

## Pułapki (skrót; pełne w `DEVELOPMENT.md`)

- `sed -i ''` na macOS; narzędzie powłoki to `shell`.
- W 2P testy muszą przenosić **obu** graczy (działa „gumka” `tetherPlayers`).
- Testy bossów: `Camera.x = m.lo - 100; Camera.y = m.gy - 176`, gracze od `m.lo + 60`; w walce z King Kongiem gracz startuje po lewej (x=130).
- `invuln = 1e9` powoduje migotanie postaci na zrzutach; dawaj `hp = 9` i `invuln = 0`.
- `npm test` pod obciążeniem ma chwiejne testy (dotyk, finał, atlas, pętla core); uruchamiaj z `--test-concurrency=2` (robią to `npm run t`, `npm run fast` i `npm run done`).
- Brak `pdfinfo` i `pdftoppm`; podgląd PDF przez `qlmanage -t`.
