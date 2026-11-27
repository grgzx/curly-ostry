# Proces developmentu

Krótka instrukcja, jak pracujemy nad grą. Opis gry i sterowanie są w [README.md](README.md), a plan produkcji w [SPEC.md](SPEC.md).

## Zasady

- **Spec jest planem.** Zmiana zakresu lub mechaniki najpierw trafia do `SPEC.md`, potem do kodu. Decyzje zapadają w sekcji „Decyzje".
- **Zero zależności w grze.** Czysty HTML, JS i Canvas, bez builda. Narzędzia testowe (`playwright-core`) są tylko w `devDependencies` i nie trafiają do gry.
- **Grafika w kodzie.** Sprite'y i kafle to pixel-mapy w `js/sprites.js`, bez plików PNG. Wzorujemy się na Curly Monkey 1 (patrz §2 w specu).
- **Ekran 384×216**, kafel 16×16, 60 FPS, skalowanie całkowitymi krotnościami.
- **Poziomy to dane.** Definicje w `js/level.js`, bez ruszania silnika.
- **Zakres tnie się w ustalonej kolejności** (§15 w specu): prezenty, dotyk, muzyka, faza 2 bossa. Poziomów jest zawsze 11.

## Układ projektu

| Plik | Zawartość |
| --- | --- |
| `index.html` | strona, kolejność ładowania skryptów, rejestracja service workera |
| `js/engine.js` | pętla, wejście z klawiatury, kolizje z kaflami |
| `js/save.js` | zapis postępu: `localStorage` plus kopia w ciasteczku |
| `js/sprites.js` | pixel-mapy, palety, kafle i tilesety |
| `js/level.js` | format poziomów i ich definicje |
| `js/render.js` | kamera, tło, kafle, HUD |
| `js/audio.js` | efekty dźwiękowe WebAudio |
| `js/entities.js` | gracze (ruch, graplin, dash) i bumerang |
| `js/enemies.js` | wrogowie i ich pociski |
| `js/intro.js` | intro: 4 sceny z tekstem, pokazywane raz (flaga `introSeen` w zapisie) |
| `js/game.js` | stany gry, walka, zbieranie, ekran tytułowy |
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
- start gry, bieg, skok, bumerang (leci i wraca), pauzę,
- dwóch graczy na jednej klawiaturze,
- zapis postępu i reset po potwierdzeniu,
- intro: pokazuje się raz, da się je pominąć i obejrzeć do końca,
- rejestrację service workera i zawartość cache.

Każdy test kończy się asercją, że w konsoli nie było żadnych błędów.

**Co dopisywać przy nowych funkcjach:**

- nowy poziom: test, że się ładuje, da się go przejść do świeczki i nie ma błędów,
- nowy wróg: test, że pojawia się, szkodzi i da się go pokonać w opisany sposób,
- nowa mechanika: test sterowania klawiszami z README.

Testy nie zastąpią grania. Zrzuty ekranu służą do oceny wyglądu, ale porównujemy je ręcznie ze screenshotami oryginału.

## Publikacja i cache offline

- Strona stoi na GitHub Pages z gałęzi `master`, katalog główny.
- Service worker (`sw.js`) ma **ręczną listę plików**. Po dodaniu nowego pliku JS dopisz go do `FILES` i podbij nazwę `CACHE` (np. `curly-ostry-v2`). Inaczej gra offline może używać starej wersji.
- Klucz zapisu to `curly-ostry-save`. Zmiana jego formatu wymaga migracji albo zmiany klucza, bo gracze mają zapisy w przeglądarkach.

## Zapis postępu

Dane trafiają do `localStorage`, a kopia do ciasteczka `curly-ostry-save` (ważnego rok, ścieżka katalogu gry). Odczyt idzie najpierw z `localStorage`, potem z ciasteczka. Reset (klawisz R na ekranie tytułowym) kasuje oba miejsca, ale zostawia ustawienie wyciszenia.

## Commity

Krótkie, opisowe komunikaty po polsku, jedna sprawa na commit. Przed commitem przejdź cały cykl powyżej, a przy zmianie plików gry sprawdź też listę w `sw.js`.

## Plan

Trzy wieczory z §15 speca:

1. **Ruch i dżungla:** silnik, postacie, poziomy 1–3 (zrobiony poziom 1, silnik i postacie).
2. **Świat i zwierzaki:** wrogowie, poziomy 4–10, mapa-tort, HUD, zapis, muzyka i SFX.
3. **Boss i świętowanie:** boss Ostry, finał „Sto lat", intro, pixel art, balans i testy na laptopie oraz tablecie.

### Do zrobienia teraz

- dopasować grafikę do screenshotów oryginału (tło dżungli z pniami i liśćmi, niebieska kulka-wróg, monety, fioletowy świat z grzybowymi wieżami),
- poziomy 2–11,
- mapa-tort z przyciskiem „zacznij od nowa",
- testy na telefonie i tablecie.
