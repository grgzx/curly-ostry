# AGENTS.md: start sesji (czytaj to, nie całą dokumentację)

Gra: **Curly Monkey: Akcja u Ostrego**, przeglądarkowa platformówka 2D (1–2 graczy, vanilla JS + Canvas, zero zależności i zero builda), prezent na 11. urodziny Ostrego. Repo: <https://github.com/grgzx/curly-ostry>, gra: <https://grgzx.github.io/curly-ostry/> (GitHub Pages wdraża się sam po pushu na `master`). Użytkownik to „Główny Tester” (Greg) i testuje wypchnięte wersje.

## Zasady twarde

- **Język:** wszystko po polsku (UI, dokumenty, commity, rozmowa), zwięźle, bez żargonu. Mów wprost, czego nie sprawdziłeś.
- **Zakres:** „nic nie obcinamy, jedziemy na maxa”. Wrogowie giną tylko od banana.
- **Do repo (kod, dokumenty, commity, materiały promo) nie wpisuj** informacji o narzędziu AI, nazwie modelu ani dostawcy. Jedyny wyjątek to napisy końcowe w grze.
- **Pliki `.md`:** bez gołych adresów URL (MD034), adres tylko w `<...>` albo jako link.
- **Komentarze w kodzie:** mało, tylko gdzie nieoczywiste.
- **Podagenci i modele:** zasady w lokalnym pliku `MODELE.local.md` (jest w `.gitignore`; nie wchodzi na GitHuba). Przeczytaj go, zanim uruchomisz podagenta.
- **Nie wypychaj przy czerwonych testach.** Nie rób `rm -rf node_modules`. Stary `stash@{0}` zostaw w spokoju.

## Mapa: gdzie to jest (czytaj tylko to, czego dotyczy zmiana)

| Zmieniasz | Kod | Dokumentacja (czytaj ten plik, nie cały spec) |
| --- | --- | --- |
| mechanika gracza, sterowanie, zdrowie | `js/actors/entities.js`, `js/game.js`, `js/core/engine.js` | `SPEC.md` §7 |
| wrogowie | `js/actors/enemies.js`, `enemy_*.js` | `SPEC.md` §8 |
| poziom (układ, wrogowie, obiekty) | `js/levels/level_NN_*.js`, `js/levels/level.js` | `SPEC.md` §9 (tabela poziomów) |
| mini boss | `js/actors/miniboss.js` + `miniboss_<id>.js` | `docs/bossowie.md` |
| King Kong | `js/actors/boss.js` | `docs/bossowie.md` |
| Ostry w walkach | `js/actors/ostry.js` | `docs/bossowie.md` |
| podgra | `js/screens/*.js`, `js/actors/{neon,math,patterns}.js` | `docs/podgry.md` |
| łamigłówki (skrzynie, płyty, klucze…) | `js/puzzle/*.js` | `docs/lamiglowki.md` |
| ekrany (tytuł, intro, mapa-tort, kartki, finał, dotyk) | `js/screens/*.js` | `SPEC.md` §11 |
| dźwięk i muzyka | `js/core/audio.js` | `SPEC.md` §13 |
| tła, kafle, motywy | `js/backgrounds/`, `js/gfx/` | `SPEC.md` §12 |
| nowy plik JS | dopisz w `js/files.js` (jedyna lista dla `index.html` i `sw.js`) | – |
| kartka reklamowa | `promo/` (`node promo/render.js`, `node promo/pdf.js`) | – |

Statusy prac: `DEVELOPMENT.md` (tabela „Stan prac”, skrócona), pełne wpisy w `docs/stan-prac.md`. Zbiór pułapek i architektura: `DEVELOPMENT.md`.

## Polecenia (używaj tych, nie pisz własnych skryptów)

| Polecenie | Co robi |
| --- | --- |
| `npm run check` | składnia wszystkich plików JS (sekundy) |
| `npm run t -- <fragment nazwy>` | tylko pasujące pliki testowe, jedno zdanie wyniku (`npm run t -- ostry puzzle`) |
| `npm run done` | składnia, zgodność cache, kompletność `js/files.js`, **pełne testy** (kilkanaście minut), wynik w kilku liniach; `-- --skip-tests` pomija testy |
| `node tools/count.js [poziom]` | liczba wrogów i obiektów na poziomach z uruchomionej gry |
| `node tools/eval.js <poziom> "<kod z return>" [--step=N] [--two]` | sprawdza stan gry **liczbami** (zamiast zrzutu) |
| `node tools/shot.js <poziom> <nazwa> [--arena] [--tile=X] [--two] [--eval=..]` | zrzut do `tests/out/v-<nazwa>.png` |
| `node tools/bossbot.js <boss\|all> [--runs=N] [--bot=none\|sensible]` | symulacje botów do bossów (11 bossów w kilkanaście sekund); nowy boss z własną regułą trafienia wymaga dopisania jej w `targets()` w `tools/bossbot_lib.js` |

Poziom to id (`jungle-1`, `city-2`, `boss`…) albo numer 1–11.

## Jak pracować oszczędnie

1. **Nie czytaj całego `SPEC.md` ani `DEVELOPMENT.md`.** Użyj mapy wyżej, a resztę znajdź przez `grep -n`.
2. **Najpierw liczby, potem obraz.** Stan gry sprawdzaj `tools/eval.js` i `tools/count.js`. Zrzut (`tools/shot.js`) rób tylko dla zmian wizualnych, najwyżej dwa na zmianę. Zrzut czytaj **osobnym krokiem po zakończeniu skryptu** (w tym samym kroku plik jeszcze nie istnieje).
3. **Testy:** w trakcie pracy `npm run t -- <nazwa>`, pełny bieg (`npm run done`) raz przed commitem. Pełny log trafia do pliku w katalogu tymczasowym systemu, nie do rozmowy.
4. **Podagenci** dostają krótki brief: cel, lista plików, kryterium zakończenia, limit raportu (15 linii). Zasady twarde wskazujesz odesłaniem do tego pliku i do `MODELE.local.md`, nie kopiujesz. Zakaz otwierania obrazów, osobny worktree i gałąź, bez push i merge.

## Po zmianie w grze (lista kontrolna)

1. `npm run check`, potem `npm run done` (musi być zielone).
2. Dokumentacja: `SPEC.md` §18 (tylko wiersze ○ i ◐, ✔ w `docs/zmiany-po-testach.md`), `README.md` (opis dla gracza), skrócony wiersz w tabeli „Stan prac” w `DEVELOPMENT.md`.
3. **Cache offline:** podbij `CACHE` w `sw.js` oraz nazwę w `DEVELOPMENT.md` (`npm run done` pilnuje zgodności). Zmiany tylko w dokumentacji, `promo/` i `tools/` cache nie ruszają.
4. Commit po polsku, krótki, jedna sprawa na commit. Push na `master` dopiero przy zielonych testach.

## Pułapki (skrót; pełne w `DEVELOPMENT.md`)

- `sed -i ''` na macOS; narzędzie powłoki to `shell`.
- W 2P testy muszą przenosić **obu** graczy (działa „gumka” `tetherPlayers`).
- Testy bossów: `Camera.x = m.lo - 100; Camera.y = m.gy - 176`, gracze od `m.lo + 60`; w walce z King Kongiem gracz startuje po lewej (x=130).
- `invuln = 1e9` powoduje migotanie postaci na zrzutach; dawaj `hp = 9` i `invuln = 0`.
- `npm test` pod obciążeniem ma chwiejne testy (dotyk, finał, atlas, pętla core); uruchamiaj z `--test-concurrency=2` (robią to `npm run t` i `npm run done`).
- Brak `pdfinfo` i `pdftoppm`; podgląd PDF przez `qlmanage -t`.
