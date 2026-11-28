# Curly Monkey: Akcja u Ostrego

Platformówka 2D w stylu 8-bit na **11. urodziny Ostrego**. Gramy małpami Curly i Prosty, które ścigają Ostrego, bo ten porwał urodzinowy tort. Można grać w jedną lub dwie osoby na jednej klawiaturze.

Gra jest w trakcie powstawania. Działa 11 poziomów (dżungla, plaża, miasto, jaskinie, wieża), a na końcu **walka z Ostrym i finał „Sto lat”**. W mieście można też wejść do budki **STRZELNICA**: trafiaj metalowe kaczki przez 45 sekund, aby zdobyć 3 prezenty. Mapa-tort, muzyka adaptacyjna, przyciski dotykowe i pozostałe podgry są w planach (patrz [SPEC.md](SPEC.md) i [DEVELOPMENT.md](DEVELOPMENT.md)).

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
| Esc | pauza (w pauzie: Esc wraca do gry, Q wychodzi do menu) |
| M | wyciszenie dźwięku |
| R (ekran tytułowy) | zacznij grę od nowa, kasuje postęp po potwierdzeniu (T lub Enter, N lub Esc anuluje) |

### Jak się gra

- **Obie małpy** rzucają bananem-bumerangiem, który wraca (C dla P1, `.` dla P2). Tylko banan pokonuje wrogów.
- **Curly** ma ogon do huśtania. W powietrzu trzymaj **V** blisko haczyka, a ogon się zaczepi i pozwoli się huśtać. Puść klawisz albo skocz, żeby wylecieć z pędem.
- **Prosty** robi krótki dash (`,`), a w powietrzu blisko liany `,` łapie się jej.
- Skakanie po wrogach ich **nie** pokonuje, a dotyk boli. Trzeba trafić bananem.
- Zbieraj **kawałki tortu** (leczą) i ukryte **prezenty**. Na górze ekranu leci czas poziomu, a po wygranej zobaczysz rekord i ostatnie wyniki. Na końcu poziomu czeka **świeczka**. Poziomy są wielopiętrowe, więc trzeba się wspinać po kłodach, lianach i ruchomych platformach. Na liany (podwieszone gałęzie) łapie się w powietrzu, trzymając przycisk huśtawki: **`** (Curly, ogonem) albo **/** (Prosty, rękami). Puść albo skocz, żeby się wyrwać.
- **Automaty na poziomie 2:** podejdź i wciśnij **↓ / S**. W trybie dla dwóch graczy są dwa automaty i wyścig, kto wyciągnie więcej małp w 10 ciągnięciach (C / `.`). Zwycięzca dostaje pełny tort.
- **Walka z Ostrym** (poziom 3): Ostry rzuca prezentami, a od drugiego śmiechu także niebieskimi kulkami i robi mega-skoki. Rozśmieszasz go **bananem** albo **skokiem na głowę**. Trzy śmiechy kończą walkę i zaczyna się finał: „Sto lat”, dmuchanie 11 świeczek (W / ↑ / Spacja, może pomagać każdy gracz), **wielki wysyp wszystkich zebranych prezentów** (złote paczki to nagrody z podgier; Esc przyspiesza) i fajerwerki, tym gęstsze, im więcej prezentów. Na końcu dzieci świętują z Ostrym, a lista zespołu przewija się na planszy, która czeka na dowolny klawisz.
- Masz **3 kawałki tortu** zdrowia, a po drodze można zdobyć kolejne, do **5**. Gdy stracą je wszyscy gracze, jest GAME OVER i poziom zaczyna się od nowa.
- W trybie dwóch graczy ten, kto odpadnie, odradza się przy partnerze.

## Rozwój

Gra to czysty HTML, JS i Canvas, bez zależności i bez budowania. Szczegóły projektu są w [SPEC.md](SPEC.md).

```sh
npm install      # tylko narzędzia do testów
npm run check    # sprawdza składnię plików JS
npm test         # testy w prawdziwej przeglądarce (wymaga Google Chrome), 64 testy
```

Testy uruchamiają Chrome'a przez `playwright-core` i zapisują zrzuty ekranu do `tests/out/`. Ścieżkę do innej przeglądarki podaje zmienna `CHROME_PATH`.

Publikacja: każdy push na `master` wdraża się na GitHub Pages automatycznie. Po dodaniu nowego pliku JS dopisz go do `js/files.js` (z tej listy korzysta też `sw.js`) i podbij nazwę cache (`CACHE`), żeby gra działała offline w najnowszej wersji. Więcej o naszym procesie pracy jest w [DEVELOPMENT.md](DEVELOPMENT.md).
