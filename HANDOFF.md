# Hand-off dla kolejnych sesji

Stan na koniec sesji, w której powstały poziomy 1–2, automaty, boss i finał. Czytaj to najpierw, potem [SPEC.md](SPEC.md) (§18 ma statusy) i [DEVELOPMENT.md](DEVELOPMENT.md) (proces).

## Projekt w skrócie

- **Co:** przeglądarkowa platformówka 2D (2 graczy, vanilla JS + Canvas, zero zależności i builda) „Curly Monkey: Akcja u Ostrego”. Prezent na **11. urodziny Ostrego**.
- **Ludzie:** użytkownik to „Główny Tester” (Greg). Testuje wypchnięte wersje na Pages i zgłasza uwagi. Wszystko po polsku: spec, UI, rozmowa.
- **Repo:** https://github.com/grgzx/curly-ostry, gałąź `master`. Gra: https://grgzx.github.io/curly-ostry/ (wdraża się sam po pushu, ok. minuty).
- **Zasada naczelna od użytkownika:** *„Nic nie będziemy obcinać, jedziemy na maxa”*. Pełny zakres, w tym tryb dotyku. Podział na „wieczory” w specu można ignorować.
- **Polecenia:** `npm run serve` (127.0.0.1:8000), `npm run check` (składnia), `npm test` (22 testy w prawdziwym Chrome przez `playwright-core`, wymaga Google Chrome, zrzuty w `tests/out/`).

## Co działa (zweryfikowane testami i zrzutami)

| Obszar | Stan |
| --- | --- |
| Ekran tytułowy | w stylu oryginału: złote „CURLY” wśród pni, kolorowe „Monkey” nad wodą |
| Intro | 4 sceny, raz na zapis (`introSeen`), Esc pomija. Tekst sceny 4 to mój roboczy, **niezatwierdzony** |
| Poziom 1 | 260 × 32 kafle, wielopiętrowy, kłody, liany, 2 ruchome platformy, wodospady, 31 jamników. Test: samym biegiem w prawo się nie przejdzie |
| Poziom 2 | 240 × 32, wielopiętrowy, 2 automaty na środkowym piętrze (1P: jeden) |
| Automaty | stan `slots`, 10 ciągnięć na gracza, PvP na małpy, 1P wymaga 8 małp |
| Boss Ostry | **tymczasowo `LEVELS[2]`**, `js/boss.js`: 3 śmiechy od banana lub wskoku, 2 fazy |
| Finał | `js/finale.js`: „Sto lat”, 11 świeczek, fajerwerki zależne od prezentów, napisy |
| Zapis | `localStorage` + ciasteczko `curly-ostry-save`, reset pod R |
| Muzyka | pętla chiptune 148 BPM tylko w grze (nie jest jeszcze adaptacyjna) |
| Offline | `sw.js`, cache `curly-ostry-v7` |

## Czego NIE sprawdzono (ważne!)

Nikt, łącznie z autorem kodu, **nie przeszedł ręcznie** poziomów 1–2 ani walki z bossem. Testy teleportują gracza i wymuszają stany. Nie wiadomo więc:

- czy skoki między kłodami i lianami są wykonalne i czy trudność jest sensowna,
- czy „czucie” huśtawki na ogonie i lianach jest dobre (to „serce gry” wg specu),
- czy walka z bossem jest uczciwa (prezenty da się unikać? nietykalność po śmiechu?),
- jak brzmi muzyka i „Sto lat” (testy nie słuchają dźwięku). Trzecia linia melodii („Jeszcze raz…”) została spisana z nut literowych z sieci i może być niedokładna,
- jak gra wygląda i działa na telefonie i tablecie (dotyku nie ma).

**Pierwsza rzecz po starcie sesji:** zapytaj użytkownika o wnioski z testów i napraw to, co zgłosi, zanim zaczniesz nowe poziomy. Jego uwagi są najcenniejszym źródłem prawdy.

## Otwarte decyzje (do potwierdzenia przez użytkownika)

1. **Wskok na głowę bossa** jest wyjątkiem od „skok nie zabija wrogów”. Obecnie boss rozśmiesza się od banana **albo** skoku. Zatwierdzić albo zostawić tylko banan.
2. **PvP w automacie:** 10 ciągnięć na gracza, wygrywa więcej małp. Alternatywa: runda na czas (np. 20 s). Użytkownik nie odpowiedział, więc zostało 10 ciągnięć.
3. **Tekst intro sceny 4:** „Curly i Prosty ruszają w pościg. Odzyskajcie wszystkie świeczki!” (roboczy).
4. **Liczba prezentów:** plan 3 × 11 = 33, a poziomy 1–2 mają po 5. Ustalić po zbudowaniu wszystkich poziomów.

## Lista kolejnych kroków (w kolejności sugerowanej)

1. **Wnioski z testów** użytkownika (patrz wyżej).
2. **Poziomy 3–10** w docelowych światach z §9 specu (dżungla 3, plaża 4–5, miasto 6–7, jaskinia 8–9, wieża 10). Każdy 3–5 min, wielopiętrowy (`h: 32` lub więcej), nowe elementy zgodnie z tabelą w §9. Wzorzec: `LEVELS[0]` i `LEVELS[1]` w `js/level.js`. **Wymagane nowe:**
   - tilesety i tła dla plaży, miasta, jaskini, wieży. Dziś pełne tło ma tylko dżungla (`buildBackground('jungle')` w `js/world.js`, reszta zwraca `null` i dostaje proste tło z `drawBackground`),
   - nowe typy wrogów są gotowe (`frog`, `hedgehog`, `parrot`, `jrt`), ale poza `dachshund` nie ma ich w żadnym poziomie,
   - rozstawić `cake` (złoty kawałek, poziomy 3 i 6), `balloon`, zapadające się platformy (z oryginału, jeszcze nie ma kodu).
3. **Przestawić bossa na koniec:** `LEVELS[2]` (Wieża: Szczyt) ma być poziomem 11. Wstawiając nowe poziomy, wstawiaj je **przed** nim i sprawdź, że `Game.beatBoss` nadal się odpala (korzysta z `level.boss`, nie z indeksu) oraz że test bossa używa właściwego indeksu (`Game.start(2, …)` w `tests/browser.test.js`).
4. **Mapa-tort:** wielki tort z 11 świeczkami, zaliczony poziom = świecąca świeca, wybór poziomu, przycisk „zacznij od nowa” (obecnie R na tytule). Menu ma prowadzić przez mapę zamiast od razu do poziomu 1 (dziś `Game.begin` → `start(0)`).
5. **Muzyka adaptacyjna:** tempo i gęstość zależne od odległości do wrogów, motyw każdego zwierzaka (jamnik ciężki i powolny, żaba skoczna, papuga trele, jeż kanciasty). Sekwencer jest w `js/audio.js` (`playStep`, `tick`, `music`), dane to `LEAD`, `ROOTS`, `ARP`. Do tego loopy per tileset (dżungla, miasto/jaskinia, wieża).
6. **Tryb dotyku** (tylko 1P): wirtualne przyciski. Skalowanie canvasu pod telefon w portrecie. Dziś nie ma żadnej obsługi dotyku.
7. **Kartki między poziomami** (1 zdanie od zwierzaka z danego poziomu).
8. **Doszlifowanie:** grafika bossa i innych postaci względem screenshotów oryginału, balans trudności, testy na laptopie i tablecie, dopisać testy do każdego nowego poziomu (ładuje się, da się go przejść do świeczki, bez błędów).

## Architektura: co trzeba wiedzieć

- **Ekran** 384 × 216, kafel 16 × 16, 60 FPS, skala całkowitymi krotnościami. Brak PNG, grafika w kodzie (pixel-mapy w `js/sprites.js`, reszta w `js/world.js`, `js/render.js`, `js/boss.js`).
- **Skrypty** ładują się w kolejności z `index.html` i korzystają z globali. Nowy plik: dopisz do `index.html` (przed `game.js`), do `FILES` w `sw.js`, **podbij `CACHE`** (teraz `v7`) i tę samą nazwę w teście service workera (`tests/browser.test.js`). Zapomnienie o tym daje stare pliki offline albo błąd 404.
- **Poziomy to dane:** `LEVELS.push({ name, tileset, w, h, boss?, build(L) })`. `L.ground`, `L.log`, `L.plat`, `L.waterfall`, `L.spikes`, `L.water_`, `L.add(typ, kafelX, kafelY, dodatki)`. Znaki kafli: `#` skała, `G` trawa, `B` klocek, `=` platforma jednokierunkowa, `L` kłoda, `W` wodospad, `^` kolce, `~` woda. `L.add` bierze kafle, `new Enemy(typ, x, y)` bierze piksele.
- **Stany `Game.state`:** `title`, `intro`, `play`, `slots`, `done`, `gameover`, `finale`. Wejście do kolejnego poziomu to Spacja na ekranie `done` (`start(levelIndex + 1)`). Ostatni poziom wraca do menu.
- **Gracz** (`js/entities.js`): graplin działa na `hook` i `vine` (liany). Curly łapie ogonem, Prosty rękami, oba przyciskiem specjalnym w powietrzu. Hitbox 10 × 20, sprite 20 × 24 z przesunięciem `-5, -3`.
- **Ruchome platformy:** `MovingPlatform` w `js/world.js`. Gracz niesiony przez `Game.ridePlatforms` (używa `p.prevFeet`).
- **Boss** nie jest `Enemy`. `Game.boss` powstaje, gdy `level.boss`. Aktualizują go `boss.update(game)` i `boss.interact(game)` w `Game.update` po `checkCombat`.
- **Audio:** obiekt `Audio_` (nie `Audio`, bo koliduje z wbudowanym). `Audio_.play(nazwa)`, `Audio_.note(midi, czas, akord)`, `Audio_.music(on)` wołane co klatkę z `Game.update`.
- **Zapis** (`js/save.js`): `Save.read()`, `Save.update(fn)`. Pola `maxHp`, `l<N>` (`done`, `gifts`, `best`, `history`, N od 0), `mute`, `introSeen`. Zmiana formatu wymaga migracji.

## Pułapki, na które już wpadliśmy

- **Zrzuty ekranu:** po zrobieniu zrzutu skopiuj go pod nową nazwę i czytaj w osobnym kroku. Odczyt równolegle z `cp` zawodzi. Tymczasowe skrypty trzymaj poza repo (`/private/var/folders/.../T/opencode/`).
- **Testy z teleportacją:** w 2P gra ma „gumkę” (`tetherPlayers`), więc przenieś **obu** graczy, inaczej partner cię ściągnie. Test automatów używa pozycji z poziomu 2 (kafle 85–87, wiersz 12). Zmiana układu poziomu 2 psuje test.
- **`Level` musi kopiować flagi z definicji** (np. `this.boss = !!def.boss`). Zapomnienie dało już cichy błąd (boss się nie pojawiał).
- **Kafle z `L.add` w pikselach** a wrogowie w pikselach: `Enemy(type, x, y)` przyjmuje `t.x`, `t.y` z `things`, więc przy ręcznym tworzeniu pamiętaj o `TS`.
- **Nazwa cache w teście** (`curly-ostry-v7`) trzeba zmieniać razem z `sw.js`.
- **Wrogowie giną tylko od banana.** Nie dodawaj „skoku na głowę” zwykłym wrogom. Wyjątek to tylko boss.
- Kafel `W` (wodospad) i `L` (kłoda) rysuje `drawTiles`, nie obraz z tilesetu. `L` jest też jednokierunkowy w `Level.oneWay`.

## Historia (commity na `master`)

`d47a661` pierwsza wersja, `aa5a514` intro/game over/nowe małpy, `816fbaa` muzyka/pauza/fryzury/spec v0.4, `ff5c080` poziom 1 przebudowany, `e75fc82` automaty, `2202c2f` poziom 2 wielopiętrowy, boss, finał, ekran startowy. Kolejny commit: aktualizacja dokumentacji i ten hand-off.

## Styl pracy z użytkownikiem

- Odpowiadaj po polsku, zwięźle, bez żargonu. Mów wprost, czego nie sprawdziłeś (użytkownik to docenia i sam to powtarza w poleceniach).
- Po większych zmianach: `npm run check`, `npm test`, obejrzyj zrzuty, zaktualizuj SPEC §18 i README, commit, push na `master` („wypchnij do testów”).
- Zmiany zakresu lub mechaniki najpierw do `SPEC.md`, potem do kodu. Komentarzy w kodzie jest mało, trzymaj ten styl.
