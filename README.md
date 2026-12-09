# Curly Monkey: Akcja u Ostrego

Platformówka 2D w stylu 8-bit na **11. urodziny Ostrego**. Gramy małpami Curly i Prosty, które pomagają Ostremu odzyskać urodzinowy tort porwany przez King Konga. Można grać w jedną lub dwie osoby na jednej klawiaturze.

Gra jest w trakcie powstawania. Działa 11 poziomów (dżungla, plaża, miasto, jaskinie, wieża), 10 podgier (każda za 5 prezentów, wejście klawiszem `↓` / `S`), 15 pokoi łamigłówek i 10 mini bossów, na poziomach leżą **monety** (za nie w sklepie po poziomach kupisz stroje dla małp), w grudniu wpada **Święty Mikołaj**, a na końcu czeka **walka z King Kongiem i finał „Sto lat”**. Szczegóły i plany są w [docs/spec.md](docs/spec.md) i [DEVELOPMENT.md](DEVELOPMENT.md).

## Jak zagrać

Otwórz w przeglądarce (laptop, Chrome, Firefox lub Safari):

**<https://grgzx.github.io/curly-ostry/>**

Nic nie trzeba instalować. Po pierwszym wejściu gra działa też bez internetu, bo przeglądarka zapamiętuje jej pliki. Postęp zapisuje się w przeglądarce, więc wracaj na tym samym urządzeniu i w tej samej przeglądarce.

> Pierwsze uruchomienie po publikacji nowej wersji może potrwać chwilę. GitHub potrzebuje ok. minuty na wdrożenie, a odświeżenie strony (Cmd/Ctrl + Shift + R) wymusza pobranie świeżych plików.

### Uruchomienie lokalnie

```sh
git clone https://github.com/grgzx/curly-ostry.git
cd curly-ostry
npm run serve        # http://127.0.0.1:8000/
```

Wystarczy dowolny serwer statyczny, np. `python3 -m http.server`. Grę można też otworzyć dwuklikiem na `index.html`, ale wtedy nie działa tryb offline ani zapis w ciasteczku.

## Sterowanie

Na ekranie tytułowym wybierz tryb: **1** lub **Spacja** to jeden gracz, **2** to dwóch graczy.

| Akcja | Gracz 1 (Curly) | Gracz 2 (Prosty) |
| --- | --- | --- |
| Ruch | A / D | ← / → |
| Skok | W | ↑ |
| Kucanie / czołganie | S | ↓ |
| Rzut bananem (bumerang) | C | `.` (kropka) |
| Huśtawka na lianach (Curly) / huśtawka i dash (Prosty) | V (trzymaj = zwisaj) | `,` (przecinek) |
| Drwina (dla zabawy) | T | `/` |

W trybie jednego gracza grasz Curlym i dodatkowo możesz użyć strzałek zamiast A/D/W/S.

Pozostałe klawisze:

| Klawisz | Działanie |
| --- | --- |
| Esc | pauza (w pauzie: Esc wraca do gry, Q wychodzi do menu); w podgrze Esc wychodzi z niej bez nagrody i kary (dopiero po 8 sekundach) |
| M | wyciszenie dźwięku |
| R (ekran tytułowy) | zacznij grę od nowa, kasuje postęp po potwierdzeniu (T lub Enter, N lub Esc anuluje) |

### Jak się gra

- **Obie małpy** rzucają bananem-bumerangiem, który wraca (C dla P1, `.` dla P2). Tylko banan pokonuje wrogów.
- **Curly** ma ogon do huśtania. W powietrzu trzymaj **V** blisko haczyka, a ogon się zaczepi i pozwoli się huśtać. Puść klawisz albo skocz, żeby wylecieć z pędem.
- **Prosty** robi krótki dash (`,`), a w powietrzu blisko liany `,` łapie się jej.
- Skakanie po wrogach ich **nie** pokonuje, a dotyk boli. Trzeba trafić bananem.
- Zbieraj **kawałki tortu** (leczą) i ukryte **prezenty**. Na górze ekranu leci czas poziomu, a po wygranej zobaczysz rekord i ostatnie wyniki. Na końcu poziomu czeka **świeczka**. Poziomy są wielopiętrowe, więc trzeba się wspinać po kłodach, lianach i ruchomych platformach. Na liany (podwieszone gałęzie) łapie się w powietrzu, trzymając przycisk huśtawki: **V** (Curly, ogonem) albo **`,`** (Prosty, rękami). Puść albo skocz, żeby się wyrwać.
- **Automaty na poziomie 3:** wystarczy obok nich przejść. W trybie dla dwóch graczy są dwa automaty i wyścig, kto wyciągnie więcej małp w 10 ciągnięciach (C / `.`). Zwycięzca dostaje pełny tort.
- **Walka z King Kongiem** (poziom 11): trzeba go nakarmić bananami, pięć trafień i trzy fazy. **Poczekaj na gwiazdki i zielony kapelusz — wtedy rzuć bananem!** Okazje pojawiają się po mega-skoku lub rzucie; poza nimi tarcza odbija banana. Wskok działa tylko w oknie pierwszej fazy, później kolce odbijają i zabierają tort. Unikaj zapowiadanych prezentów, przeskakuj fale, rozbijaj paczki i odpędzaj jamniki bananem. Po drugim i czwartym śmiechu spada leczenie. Finał pozostaje ten sam: „Sto lat”, dmuchanie 11 świeczek (W / ↑ / Spacja, pomaga każdy gracz) i fajerwerki zależne od prezentów. Pomiar sprawnego bota: około minuty; trudność dla człowieka wymaga oceny podczas gry.
- **Ostry pomaga w walkach z bossami**: stoi z boku areny, podpowiada, jak trafić bossa, i raz na fazę rzuca kawałek tortu, gdy komuś brakuje zdrowia.
- **Wielki Jamnik** (koniec poziomu „Prosta Ścieżka”): świeczka jest pod szklaną kopułą, a po wbiegnięciu na arenę zamyka się brama. Uciekaj przed szarżą (zapowiada ją „!”), a gdy jamnik ogłuszony uderzy w ścianę, rzuć banan. Wskok na jamnika boli.
- **Telefon i tablet (poziomo):** po pierwszym dotknięciu ekranu pojawia się duży joystick w lewym dolnym rogu okna (w lewo i w prawo biegasz, w górę skaczesz, w dół kucasz) oraz okrągłe przyciski w prawym dolnym rogu: skok, banan, huśtawka i mała drwina, a w prawym górnym rogu pauza. Przyciski leżą przy krawędziach okna, więc na szerokich ekranach nie zasłaniają gry. Można prowadzić joystick i skakać jednocześnie. Pierwsze dotknięcie ekranu włącza pełny ekran (Android i iPad; na iPhonie Safari tego nie umożliwia). Jeśli z niego wyjdziesz, gra nie wymusza go ponownie; na tytule i w pauzie jest przycisk pełnego ekranu w lewym górnym rogu. Na tytule jest przycisk „Odśwież grę” (wczytuje świeże pliki, zapis zostaje), a pociągnięcie palcem w dół odświeża stronę tylko na tytule; w trakcie gry gesty przeglądarki są zablokowane. **Instalacja:** w przeglądarce wybierz „Dodaj do ekranu głównego” (iPhone: Udostępnij, potem „Do ekranu początkowego”). Zainstalowana gra startuje bez paska przeglądarki, poziomo, i działa offline. Dotknięcie ekranu w innym miejscu działa jak Spacja (intro, wyniki, „Spróbuj jeszcze raz!”). Na tytule pierwszy dotyk pokazuje przyciski: tryb (normalny/trudny), „Kontynuuj grę”/„Nowa gra”, potem „Jeden gracz”/„Dwóch graczy”; przyciski ekranowe ma tylko gracz 1.
- **Mapa-tort:** po wyborze 1 lub 2 graczy widzisz tort z 11 świeczkami. Świeczki ukończonych poziomów świecą. Wybierasz poziom strzałkami lub A/D, wchodzisz Spacją albo Enterem (na dotyku: dotknij świeczki dwa razy). Nad tortem są rekord i liczba prezentów, a R pozwala zacząć grę od nowa. Po każdym ukończonym poziomie zwierzak z tego poziomu pokazuje kartkę z żartem, a potem wracasz do tortu.
- **Muzyka** dopasowuje się do sytuacji: im bliżej wrogów, tym szybsza i gęstsza, każde zwierzę ma swój motyw, a każdy świat gra w innym tempie.
- **Intro** pokazuje się przy każdej nowej grze (Esc je pomija); „Kontynuuj” od razu wraca do gry.
- Masz **3 kawałki tortu** zdrowia, a po drodze można zdobyć kolejne, do **5**. Gdy stracą je wszyscy gracze, jest GAME OVER i poziom zaczyna się od nowa.
- W trybie dwóch graczy ten, kto odpadnie, odradza się przy partnerze.

## Rozwój

Gra to czysty HTML, JS i Canvas, bez zależności i bez budowania. Szczegóły projektu są w [docs/spec.md](docs/spec.md).

```sh
npm install      # tylko narzędzia do testów
npm run check    # sprawdza składnię plików JS
npm test         # testy w prawdziwej przeglądarce (wymaga Google Chrome), ok. 610 testów w 68 plikach
```

Testy uruchamiają Chrome'a przez `playwright-core` i zapisują zrzuty ekranu do `tests/out/`. Ścieżkę do innej przeglądarki podaje zmienna `CHROME_PATH`.

Publikacja: każdy push na `master` wdraża się na GitHub Pages automatycznie. Po dodaniu nowego pliku JS dopisz go do `js/files.js` (z tej listy korzysta też `sw.js`) i podbij nazwę cache (`npm run bump`), żeby gra działała offline w najnowszej wersji. Więcej o naszym procesie pracy jest w [DEVELOPMENT.md](DEVELOPMENT.md) i [AGENTS.md](AGENTS.md).
