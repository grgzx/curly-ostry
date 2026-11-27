# Proces developmentu

Krótka instrukcja, jak pracujemy nad grą. Opis gry i sterowanie są w [README.md](README.md), a plan produkcji w [SPEC.md](SPEC.md).

## Zasady

- **Spec jest planem.** Zmiana zakresu lub mechaniki najpierw trafia do `SPEC.md`, potem do kodu. Decyzje zapadają w sekcji „Decyzje".
- **Zero zależności w grze.** Czysty HTML, JS i Canvas, bez builda. Narzędzia testowe (`playwright-core`) są tylko w `devDependencies` i nie trafiają do gry.
- **Grafika w kodzie.** Sprite'y i kafle to pixel-mapy w `js/sprites.js`, bez plików PNG. Wzorujemy się na Curly Monkey 1 (patrz §2 w specu).
- **Ekran 384×216**, kafel 16×16, 60 FPS, skalowanie całkowitymi krotnościami.
- **Poziomy to dane.** Definicje w `js/level.js`, bez ruszania silnika.
- **Nic nie obcinamy.** Realizujemy pełny zakres ze speca (w tym dotyk i muzykę adaptacyjną), poziomów jest 11. Podział na „wieczory” w §15 jest już tylko historyczny.

## Układ projektu

| Plik | Zawartość |
| --- | --- |
| `index.html` | strona, kolejność ładowania skryptów, rejestracja service workera |
| `js/engine.js` | pętla, wejście z klawiatury, kolizje z kaflami |
| `js/save.js` | zapis postępu: `localStorage` plus kopia w ciasteczku |
| `js/sprites.js` | pixel-mapy, palety, kafle i tilesety |
| `js/level.js` | format poziomów i ich definicje |
| `js/render.js` | kamera, tło, kafle, HUD, tło wieży (boss), elementy ekranu tytułowego |
| `js/world.js` | świat dżungli: ruchome platformy, liany, wodospady, kłody, warstwy tła |
| `js/audio.js` | efekty dźwiękowe, pętla muzyczna chiptune (sekwencer), `note()` dla finału |
| `js/entities.js` | gracze (ruch, graplin, liany, dash) i bumerang |
| `js/enemies.js` | wrogowie i ich pociski |
| `js/intro.js` | intro: 4 sceny z tekstem, pokazywane raz (flaga `introSeen` w zapisie); eksportuje `ostrySprite()` |
| `js/slots.js` | automaty „jednoręki bandyta” (stan `slots`), PvP na małpy |
| `js/boss.js` | boss Ostry (`Boss`) i jego prezenty (`BossGift`) |
| `js/finale.js` | finał: „Sto lat”, dmuchanie świeczek, fajerwerki, napisy (stan `finale`) |
| `js/game.js` | stany gry, walka, zbieranie, przejścia między poziomami, ekran tytułowy |
| `sw.js` | cache dla trybu offline |
| `tests/` | testy w przeglądarce |

## Codzienny cykl pracy

1. Uruchom grę lokalnie: `npm run serve`, potem `http://127.0.0.1:8000/`.
2. Zmień kod, odśwież stronę (Cmd/Ctrl + Shift + R).
3. Sprawdź składnię: `npm run check`.
4. Uruchom testy: `npm test`. Wymagają Google Chrome w standardowej lokalizacji, a inną ścieżkę podaje `CHROME_PATH`.
5. Obejrzyj zrzuty z `tests/out/` (nie trafiają do gita) i **sam zagraj** przynajmniej jeden poziom. Testy łapią błędy i regresje, ale nie powiedzą, czy gra się dobrze czuje. Dotyczy to zwłaszcza huśtawki na ogonie.
6. Commit i push na `master`. GitHub Pages wdraża się sam po około minucie.
7. Po wdrożeniu otwórz https://grgzx.github.io/curly-ostry/ i sprawdź, czy działa.

## Testowanie w przeglądarce

`npm test` uruchamia prawdziwego Chrome'a przez `playwright-core`. Pomocnik w `tests/helper.js` startuje serwer statyczny, otwiera grę, zbiera błędy z konsoli (w tym 404) i daje dostęp do stanu gry przez `Game` oraz `Save`.

Obecne testy (`tests/browser.test.js`) sprawdzają:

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
- rejestrację service workera i zawartość cache (nazwa cache jest wpisana w teście, więc przy podbiciu `CACHE` zmień ją też w `tests/browser.test.js`).

Każdy test kończy się asercją, że w konsoli nie było żadnych błędów.

**Co dopisywać przy nowych funkcjach:**

- nowy poziom: test, że się ładuje, da się go przejść do świeczki i nie ma błędów,
- nowy wróg: test, że pojawia się, szkodzi i da się go pokonać w opisany sposób,
- nowa mechanika: test sterowania klawiszami z README.

Testy nie zastąpią grania. Zrzuty ekranu służą do oceny wyglądu, ale porównujemy je ręcznie ze screenshotami oryginału.

## Publikacja i cache offline

- Strona stoi na GitHub Pages z gałęzi `master`, katalog główny.
- Service worker (`sw.js`) ma **ręczną listę plików**. Po dodaniu nowego pliku JS dopisz go do `FILES` i podbij nazwę `CACHE` (np. `curly-ostry-v8`, a to samo w teście service workera). Inaczej gra offline może używać starej wersji.
- Klucz zapisu to `curly-ostry-save`. Zmiana jego formatu wymaga migracji albo zmiany klucza, bo gracze mają zapisy w przeglądarkach.

## Zapis postępu

Dane trafiają do `localStorage`, a kopia do ciasteczka `curly-ostry-save` (ważnego rok, ścieżka katalogu gry). Odczyt idzie najpierw z `localStorage`, potem z ciasteczka. Reset (klawisz R na ekranie tytułowym) kasuje oba miejsca, ale zostawia ustawienie wyciszenia.

## Commity

Krótkie, opisowe komunikaty po polsku, jedna sprawa na commit. Przed commitem przejdź cały cykl powyżej, a przy zmianie plików gry sprawdź też listę w `sw.js`.

## Plan i stan prac

Aktualny stan, otwarte decyzje, pułapki i lista kolejnych kroków są w [HANDOFF.md](HANDOFF.md). Plan produkcji i status zmian po testach są w [SPEC.md](SPEC.md) (§18).
