# Curly Ostry — specyfikacja gry (v0.5)

> Kodowa nazwa projektu: **Curly Ostry** · Tytuł gry: **Curly Monkey: Akcja u Ostrego**
> Powód powstania: **11. urodziny Ostrego** 🎂
> Budżet produkcji: **~3 wieczory**
> Status: decyzje zapadły, speca traktujemy jako plan produkcji. v0.4 zebrała zmiany z testów po pierwszym wydaniu, v0.5 dopisuje stan po poziomach 1–2, automatach, bossie i finale (patrz §18). Stan faktyczny: gra ma 11 poziomów (poziomy 1–10 z mini bossem i łamigłówkami od poziomu 3, poziom 11 to King Kong), 10 podgier, mapę-tort, finał „Sto lat” i tryb dotyku; ◐ w §18 czeka na ocenę testerów. Bieżący stan prac i lista kroków: `DEVELOPMENT.md`. Gra jest hostowana na GitHub Pages.

## Indeks

| Czego szukasz | Gdzie |
| --- | --- |
| Wizja, fabuła, filary, pętla rozgrywki | §3–§6 |
| Mechaniki, zdrowie, zbieranie, sterowanie (klawiatura, dotyk) | §7 |
| Wrogowie | §8 |
| Poziomy (tabela, tilesety, rozmiary), automaty | §9 |
| Mini bossy 1–10 i King Kong (poziom 11) | [docs/bossowie.md](docs/bossowie.md) |
| Podgry i oprawy (wyścig, ortografia, angielski, tabliczka, strzelnica, inwazja, ułamki, kod, kontynenty, wzory, kubizm) | [docs/podgry.md](docs/podgry.md) |
| Łamigłówki w stylu Boulder Dash / Robbo | [docs/lamiglowki.md](docs/lamiglowki.md) |
| Mapa-tort, ekrany, intro, HUD, finał | §11 |
| Pixel art | §12 |
| Audio | §13 |
| Technologia, struktura kodu, zapis, testy | §14 |
| Statusy zmian po testach: w toku (◐) i otwarte pytania | §18 |
| Statusy zmian po testach: zrobione (✔) i sprzeczności rozstrzygnięte | [docs/zmiany-po-testach.md](docs/zmiany-po-testach.md) |
| Plan 3 wieczorów, zakres, decyzje z v0.3 (historyczne) | [docs/decyzje.md](docs/decyzje.md) |
| Pełna tabela „Stan prac”, lista zrobionych zadań, testy | [docs/stan-prac.md](docs/stan-prac.md), [docs/historia.md](docs/historia.md), [docs/testy.md](docs/testy.md) |

---

## 1. Metryka

| Pole | Wartość |
| --- | --- |
| Tytuł gry | **Curly Monkey: Akcja u Ostrego** |
| Okazja | 11. urodziny Ostrego (deadline: dzień imprezy) |
| Docelowy gracz | Ostry (11 lat) + goście na imprezie |
| Gatunek | Platformówka 2D, **2 graczy jednocześnie** |
| Platforma | Przeglądarka (laptop + tablet + telefon), działa offline |
| Język UI | Polski |
| Długość gry | ~30–45 minut (jedno posiedzenie na imprezie) |
| Technologia | Vanilla HTML/JS + Canvas, zero zależności, zero builda |
| Grafika | Pixel art 8-bit (nawiązanie do korzeni serii) |

## 2. Skąd przyszliśmy: seria Curly Monkey

**Oryginał** (Nice Code Software, konsole plug & play VT03, klon NES): gramy małpą, która skacze po platformach, zbiera przedmioty i **strzela do wrogów bumerangiem**. Curly Monkey 2 dodał portale między poziomami i gwiazdki do zebrania.

**Co przejmujemy (dziedzictwo serii):**
- Curly — małpa z kręconym ogonem,
- **bumerang** jako broń (u nas: **banan-bumerang**, rzucany przez obu graczy),
- „gwiazdki na poziom" (u nas: świece),
- klimat 8-bitowego bootlegu — stąd pixel art.

**Wzorzec wizualny i rozgrywkowy: Curly Monkey 1** (potwierdzone na zrzutach ekranu; wiki myli numery części, więc nie sugerujemy się podpisami). Z tej gry bierzemy:
- **kolorową, czytelną grafikę z wyraźnymi, grubymi kształtami** — mała czerwona małpa, skalne klify z trawą, wielkie drzewa, wodospady,
- **inną grafikę na różnych poziomach** — każdy świat ma własny wygląd (dżungla z wodospadem, fioletowe niebo z kwiatami i klockami-monetami itd.), co pasuje do naszych 5 tilesetów,
- **serca zbierane po drodze** jako leczenie/energia (u nas: serce = odzyskany kawałek tortu), plus wyświetlane w rogu ekranu,
- platformy z klocków do zebrania/stania w powietrzu i wrogów-zwierzaki (np. fioletowy szczur, niebieski ptak),
- **numerowane checkpointy** (tabliczka z cyfrą), kamienne mury i grzybowe wieże w tle fioletowego świata, pomarańczowy grunt o łuskowatym wzorze.

Nie przejmujemy: drwiny blokującej sterowanie i śmierci od jednego trafienia. Etapy mają być **dłuższe niż w pierwszej wersji** (patrz §9), ale wciąż krótsze niż w oryginale.

**Co zmieniamy świadomie:**
- ko-op 2-osobowy (oryginał był single-only — to nowość serii),
- łagodne karanie: kawałki tortu zamiast paska energii, miękkie respawny na checkpointach, ale **jest game over**, gdy wszyscy gracze stracą wszystkie kawałki (patrz §7),
- fabularny finałowy boss: **King Kong**,
- cała warstwa „urodzinowa".

## 3. Wizja w jednym zdaniu

King Kong porwał urodzinowy tort Ostrego i uciekł na szczyt Wieży Torciakowej — Curly i Prosty pomagają Ostremu odzyskać tort: ścigają Konga przez 11 pixel-artowych światów, zbierając po drodze 11 świeczek, aż na szczycie staną twarzą w twarz z bossem.

## 4. Filary projektowe

1. **Urodzinowo przede wszystkim.** Gra jest prezentem — świętuje, nie frustruje. Miękkie respawny i gęste checkpointy; porażka (game over) jest, ale restart poziomu jest natychmiastowy.
2. **Motyw „11".** 11 poziomów = 11 świeczek. Wszystko, co da się policzyć, ma być 11.
3. **Jeden wieczór gry.** ~45 min total, można przerwać i wrócić (localStorage).
4. **Zabawa na imprezie.** Tryb 2-osobowy na jednej klawiaturze: Ostry + brat/kolega/wujek grają razem, reszta ogląda i podpowiada.
5. **Bootleg charm.** 8-bitowy pixel art, kręcone ogony i poczucie „gry z plug&play" — ale zrobione starannie i z sercem.

## 5. Fabuła

W dzień 11. urodzin Ostrego do domu wpada **King Kong**, porywa urodzinowy tort z 11 świeczkami i ucieka na szczyt Wieży Torciakowej, a świeczki sypią się mu po drodze po 11 światach. Ostry zostaje z pustym stołem, więc **Curly i Prosty pomagają Ostremu odzyskać tort**.

Curly (a z nim Prosty) rusza w pościg: zbiera świece i prezenty, odpędza bananami zwierzaki, które Kong „zwerbował" do pilnowania tortu. Na szczycie czeka boss fight — nie brutalny, tylko zabawny: Kong jest głodny, więc trzeba go **nakarmić bananami**. Gdy się naje, siada i oddaje tort, tort wraca na stół, wszyscy śpiewają „Sto lat", a Ostry zdmuchuje 11 świeczek (gracze mu „pomagają" zdmuchiwać — interakcja w finale).

> Ostry jest bohaterem i solenizantem po stronie graczy; zły jest tylko King Kong.

## 6. Pętla rozgrywki

1. Wybór poziomu z mapy-tortu (każda świeczka = poziom).
2. Biegniesz przez krótki poziom (1–3 min): skok, rzut bananem, huśtawka na ogonie i lianach, zbieranie prezentów. Na górze ekranu leci czas poziomu.
3. Koniec poziomu = odzyskana świeczka (zapala się na mapie-torcie). Ekran wyniku pokazuje czas, rekord i 5 ostatnich wyników.
4. Bonus: ukryte prezenty (100% = fajerwerki w finale).
5. Po 11 poziomach: boss King Kong + wielka scena urodzinowa.

## 7. Gracze i mechaniki

### Dwa charaktery

| | **P1: Curly** | **P2: Prosty** |
| --- | --- | --- |
| Wygląd | małpa, kręcony ogon, **ciemna grzywka z falą** | małpa, **prosty** ogon, **krótka, żołnierska fryzura (jeżyk)** |
| Bieg i skok | ✔ | ✔ |
| Atak | **banan-bumerang** (leci, wraca, można złapać) — **ma go też Prosty** | **banan-bumerang** |
| Unikat | **ogon-graplin**: zaczepia o punkty i huśta się nad przepaściami | **dash**: krótki zryw w powietrzu |
| Rola | „technika" | „kozak" |

Różnica P1/P2 sprawia, że dwaj gracze nie konkurują o to samo miejsce — Curly robi drogę huśtawką, Prosty improwizuje daszem. Strzelać mogą obaj, więc Prosty nie jest bezbronny.

### Ruch (wspólny)
- Bieg i skok z coyote time i regulacją wysokości skoku (puść przycisk = krótszy skok).
- **Skok na wroga go nie pokonuje.** Dotyk wroga (także z góry) zabiera kawałek tortu. Wrogów pokonuje wyłącznie banan; trafiony znika w konfetti.
- Małpy stoją stopami na gruncie (sprite 20×24 px, hitbox 20 px wysokości, przesunięcie sprite'a skorygowane po zgłoszeniu, że „latają").
- Upadek w przepaść **zawsze kosztuje kawałek tortu**, także ostatni (wcześniej przy 1 kawałku upadek nic nie kosztował — błąd).
- **Graplin:** auto-celowanie na haczyki w zasięgu ok. 6 kafli (96 px, `GRAPPLE_RANGE`); trzymaj klawisz huśtawki = zwisaj, puść = wylot z pędem. Z oryginału dodatkowo: kucanie/czołganie, drwina, ruchome platformy (zapadające się: patrz §18).

### Zdrowie i porażki
- **Kawałki tortu (zdrowie):** na starcie **3**, maksimum **5**. Wrogowie, kolce i przepaści zabierają kawałek. Gdy jeden gracz straci wszystkie, a drugi żyje, ten drugi go ratuje (odrodzenie przy partnerze).
- **Złoty kawałek tortu** (w kodzie: `cake`) — ukryty na poziomach (+1 do maksimum dla obu graczy; zapisuje się dopiero po ukończeniu poziomu, więc wyjście do menu przed końcem go cofa). Daje 5 kawałków od poziomu 7. *W grze stoi na poziomach 2, 6, 7, 8, 9 i 10 (sprawdzone w uruchomionej grze).*
- **Game over** — gdy wszyscy gracze stracą kawałki tortu. Ekran pokazuje czas; Spacja zaczyna poziom od nowa, Esc wraca do menu.
- **Czas poziomu** — licznik na górze ekranu (m:ss.cc). Rekord i 5 ostatnich wyników każdego poziomu są w zapisie i widać je na ekranie po zaliczeniu poziomu.
- W trybie 2P: gracz, który „zginął", odradza się przy partnerze po 2 s. Kamera trzyma obu; jak ktoś zostaje daleko w tyle — gumka do partnera.

### Zbieranie
- **Kawałki tortu na trasie** (w kodzie: `heart`) — podniesienie odnawia 1 kawałek (do aktualnego maksimum, 3–5). Wyglądają jak kawałek tortu, nie jak serce.
- **Banany to broń** (pocisk-bumerang), **nie znajdźki** — nie ma ich na trasie ani w liczniku.
- **Świece (11)** — cel fabularny, po jednej na koniec poziomu.
- **Prezenty** — ukryte; im więcej zebranych w całej grze, tym mocniejsze fajerwerki w finale (suma z zapisu). Pierwotny plan to 3 × 11 = 33 ukryte prezenty plus 15 za podgry. Dziś (zliczone w uruchomionej grze) poziomy 1–10 mają po kolei 5, 5, 5, 5, 6, 8, 6, 9, 9 i 10 prezentów, czyli 68, a 10 podgier po 5 daje 50 (patrz [docs/podgry.md](docs/podgry.md), „Nagrody za podgry”), razem 118. Docelową liczbę nadal ustalimy przy doszlifowaniu.

### Power-up (jeden, żeby nie rozdmuchiwać zakresu)
- **Balon** — trzymanie skoku = podwójny skok na baloniku; balon pęka z komicznym „POP!". *Balony stoją na poziomach 4, 6 (dwa), 7, 8 i 9 (sprawdzone w uruchomionej grze); brakuje osobnego „POP” w dźwięku.*

### Sterowanie

**Klawiatura (tryb 2-osobowy na jednej klawiaturze):**

| Akcja | P1 Curly | P2 Prosty |
| --- | --- | --- |
| Ruch | A / D | ← / → |
| Skok | W | ↑ |
| Kucanie / czołganie | S | ↓ |
| Rzut bananem (bumerang), obaj gracze | C | `.` (kropka) |
| Huśtawka na lianach i ogonie (Curly) / huśtawka i Dash (Prosty) | V (trzymaj = zwisaj) | `,` (przecinek) |
| Drwina (easter egg, nie blokuje sterowania) | T | `/` |
| Pauza | Esc | Esc |
| W pauzie | Q = wyjście do menu (postęp poziomu przepada), M = dźwięk | |

Strzał miał lewy i prawy Shift (prośba testerów), graplin przeszedł na Spację, a w v0.5 na prośbę testera: huśtawka P1 na `` ` ``, banan P2 na `.`, huśtawka i dash P2 na `/`, a drwina P2 przeniesiona na `,`. Później, na kolejną prośbę testera: banan P1 na `C`, huśtawka P1 na `V`, huśtawka i dash P2 na `,`, a drwina P2 wróciła na `/`. Spacja, Enter i prawy Shift służą już tylko do menu.

**Tryb 1-osobowy:** gra się Curlym tymi samymi klawiszami co P1; dodatkowo strzałki działają jak A/D/W/S.
**Dotyk (tablet/telefon):** na urządzeniach dotykowych (wykrycie po pierwszym dotknięciu ekranu, nie po szerokości okna) rysowane na canvasie półprzezroczyste przyciski P1 (~28 px): ← → z lewej, skok, banan, huśtawka i kucanie z prawej, mała drwina i pauza (w podgrze „X” = wyjście jak Esc). Przyciski wciskają klawisze P1 przez `Engine.virtualPress`/`virtualRelease`; każdy palec jest śledzony osobno, więc kierunek i skok działają jednocześnie. Dotknięcie poza przyciskami to Spacja (tytuł, intro, plansza wyniku, game over, finał), a w podgrze na ekranie „Spróbuj jeszcze raz” klawisz banana. Na ekranie wyboru liczby graczy lewa połowa ekranu to 1 gracz, prawa to 2 graczy; **w 2P przyciski ma tylko P1**. Moduł: `js/screens/touch.js` (`TouchUI`), `Engine.virtualTap`.

## 8. Wrogowie („Ochota Obronna Tortu")

Zwierzaki „zwerbowane" przez King Konga. Nikt nie ginie — pokonany zwierzak znika w konfetti i wraca do domu. **Wszystkie pokonuje wyłącznie banan**; skok na zwierzaka go nie zabija, a dotyk boli. Nie ma już podziału na „deptalnych” i „niedeptalnych”.

| Wróg | Zachowanie | Jak go pokonać |
| --- | --- | --- |
| **Jamnik** | powolny patrol; długi, więc trudno go przeskoczyć | banan |
| **Niebieski Jack Russell** | szybki, skacze nieprzewidywalnie, goni gracza | banan |
| **Papuga** | lata sinusoidą, zrzuca **niebieskie kulki** (ukłon w stronę oryginału!) | banan |
| **Żaba** | skacze łukami w stronę gracza, przesiaduje na platformach | banan |
| **Jeż** | kolczasty; wolny, ale blokuje przejście | banan / omijanie |

Rozkład trudności: jamnik od poziomu 1 (łatwy start), papuga i jeż od 2, żaba od 4, Jack Russell od 6 (tempo). Ponieważ banan jest jedynym sposobem, poziomy mają więcej wrogów i dają mniej miejsca na bezkarne omijanie niż w v0.3.

## 9. Poziomy — 11, w 5 tilesetach (paleta-swap = tanio i klimatycznie)

| # | Nazwa robocza | Tileset | Wprowadza |
| --- | --- | --- | --- |
| 1 | Dżungla: Ogonowe Huśtawki | dżungla | huśtanie na lianach i ogonie, dash (P2), jamnik, automat arkadowy (kokosowa inwazja) |
| 2 | Dżungla: Skrzeczy i Kolce | dżungla | papuga, jeż, **podgry: ortografia, programowanie małpy** |
| 3 | Dżungla: Prosta Ścieżka | dżungla | ruch, skok, banan, jamnik, liany, kłody, wodospady, ruchome platformy (najdłuższa i najtrudniejsza dżungla, 29 jamników, automaty „jednoręki bandyta”) |
| 4 | Plaża: Bananowa Zatoka | plaża | żaba, **podgra: ciągi i wzory** |
| 5 | Plaża: Fala za Falą | plaża | żaba + jamnik na przewrotkach, **podgra: wyścig rowerowy** |
| 6 | Miasto: Neonowy Deszcz | miasto nocą | Jack Russell + papugi, **wesołe miasteczko ze strzelnicą (podgra: kaczki w widoku FPS)** |
| 7 | Miasto: Dachy | miasto nocą | Jack Russell, ruchome platformy, tło „Gwiaździsta noc”, **podgra: angielskie słówka** |
| 8 | Jaskinia: Echo Kolców | jaskinia | jeż na max, ciemniejsza paleta, **podgra: tabliczka mnożenia** |
| 9 | Jaskinia: Niska Woda | jaskinia | żaby, kolce, ślizg, **oprawa kubistyczna (styl Picassa)**, **podgra: który kontynent** |
| 10 | Wieża: Schody Torciakowe | wieża tortu | wszyscy wrogowie, wspinaczka pionowa, **podgra: tort na ułamki** |
| 11 | Wieża: Szczyt | wieża tortu | **BOSS: KING KONG** |

Każdy poziom: **3–5 min** (dłuższe niż w v0.3), checkpointy numerowane co kilkadziesiąt kafli, trudność narastająca (1–3 lekko, 4–7 średnio, 8–10 wymagająco, 11 emocjonująco). Po uwagach testerów („za krótki, za łatwy”) poziomy są szerokie i wielopiętrowe: poziomy 1–9 mają 265–300 kafli szerokości i **32 wiersze wysokości** (kilka pięter, wspinaczka po kłodach i lianach; poziom 1: 272 × 32, poziom 2: 276 × 32), poziom 10 to pionowa wieża 76 × 120, poziom 11 (arena bossa) ma 24 kafle szerokości. Poziomy mogą mieć własną wysokość (`h`).

### Dawny poziom 1 (dziś 3) — wzbogacenie grafiki i elementów (zrobione)
- **Drzewa z liśćmi:** pnie w dwóch kolorach z sękami i gałęziami, korona z dużych, wielowarstwowych liści, ciemne wzgórza; wszystko rysowane w kodzie (`js/gfx/world.js`, warstwy tła z paralaksą).
- **Liany podwieszone** — haczyki, za które łapią się Curly (ogonem) i Prosty (rękami); wyglądają jak zwisające liany z liśćmi i bujają się.
- **Kłody drzew** — poziome pnie jako platformy i przeszkody.
- **Ruchome platformy** — drewniane belki jeżdżące poziomo lub pionowo, gracz jedzie razem z nimi.
- **Wodospady** — animowane kafle wody spadające z klifów.

### Poziom 3 (jungle-1) — easter egg: automaty „jednoręki bandyta” (zrobione)
Na głównej drodze poziomu 3 (kafle 59 i 64, wiersz 10, tuż za pierwszym odcinkiem) stoją **automaty z małpami**, które trudno ominąć: wystarczy obok nich przejść, a gra sama przechodzi na ekran automatów (da się je ominąć skokiem z rozbiegu: w locie nic się nie włącza). Wcześniej stały na poziomie 1, obok automatu arkadowego, i zostały przeniesione, żeby poziom 1 nie miał dwóch wejść do podgier obok siebie:
- **Tryb 2P:** dwa automaty (czerwony dla Curly'ego, niebieski dla Prostego). Wystarczy, że **którykolwiek** gracz obok nich przejdzie, a gra przechodzi na ekran automatów dla **obu** graczy naraz — to **PvP: kto wyciągnie więcej małp**.
- **Tryb 1P:** jeden automat. Do nagrody trzeba wyciągnąć co najmniej 8 małp.
- **Zasady rundy:** każdy gracz ma **10 ciągnięć** (C lub V dla P1, `.` lub `,` dla P2). Trzy bębny, symbole: małpa (30%), banan, tort, prezent, świeca. Każda małpa na bębnie = +1 do wyniku (max 3 za ciągnięcie, „JACKPOT!"). Wyciągnięte małpy układają się na dole automatu.
- **Wynik:** wygrywa więcej małp; remis = obaj wygrywają. Zwycięzca dostaje pełny tort (wszystkie kawałki), a przy co najmniej 8 małpach także **prezent** (+1 do licznika). Esc kończy rundę wcześniej. Spacja wraca do gry.
- Automaty można zagrać **raz na podejście do poziomu**; po grze są przyciemnione.

### Mini bossy na końcu poziomów 1–10

Pełny opis (zasady wspólne, tabela bossów, zróżnicowanie zasad trafienia, Ostry w walkach): [docs/bossowie.md](docs/bossowie.md).

### Podgry i dodatki

Dziesięć podgier i oprawy (wyścig, ortografia, angielski, tabliczka, strzelnica, inwazja, ułamki, kod, kontynenty, wzory, kubizm): [docs/podgry.md](docs/podgry.md).

### Łamigłówki w stylu Boulder Dash / Robbo

Słownik elementów, zasady, ślepy zaułek, pokoje poziomów 3–10: [docs/lamiglowki.md](docs/lamiglowki.md).

## 10. Boss: King Kong (poziom 11)

Opis walki (fazy, ataki, okna, prezenty, finał): [docs/bossowie.md](docs/bossowie.md), sekcja „Boss: King Kong”.

## 11. Mapa-tort i ekrany

1. **Ekran tytułowy** (zrobiony w stylu oryginału) — złote „CURLY” wśród pni, kolorowe „Monkey” nad animowaną wodą, małpy po bokach, menu „Kontynuuj grę” / „Nowa gra” (W S lub strzałki, Enter; „Nowa gra” przy istniejącym postępie pyta o skasowanie, potwierdzenie T/Enter), potem 1 lub 2 graczy (skróty 1 i 2), podpowiedź sterowania i podsumowanie postępu. „Zacznij od nowa” jest też na mapie-torcie (R).
2. **Intro** (przy każdej nowej grze, czyli „Nowa gra” albo pierwszym starcie bez postępu; „Kontynuuj” i ukryty start je pomijają; Spacja/Enter dalej, Esc pomija; tekst pojawia się po literce) — 4 sceny:
   1. „Dzień urodzin Ostrego! Na gości czeka już tort z 11 świeczkami.” (Ostry w czapce stoi między małpami przy torcie)
   2. „Nagle wpada King Kong, porywa tort i ucieka! Ostry nie da za wygraną: tort wróci na stół!” (Kong wbiega z prawej i zabiera tort)
   3. „Kong wspina się na szczyt Wieży Torciakowej, a świeczki rozsypały się po 11 światach.” — scena to **strategiczna mapa wszechświata**: 11 numerowanych planet połączonych trasą ucieczki, King Kong z tortem wędruje po trasie, a na każdy świat spada **dokładnie jedna świeczka** (razem 11, nie więcej).
   4. „Curly i Prosty pomogą Ostremu! Odzyskajcie tort i wszystkie świeczki!” (Ostry, Prosty i Curly biegną za Kongiem, który niesie tort; tekst roboczy, do zatwierdzenia).
3. **Mapa-tort** (zrobiona, wygląd niesprawdzony na żywo) — wielki tort z 11 świeczkami, pokazuje się po ekranie tytułowym, po intro i po każdym ukończonym poziomie. Świeczka zaliczonego poziomu świeci, następna migocze, reszta jest ciemna. Wybór lewo/prawo (A/D, ←/→), Spacja/Enter/C/`.` wchodzi; dotyk: raz wybiera, drugi raz wchodzi. Odblokowane są poziomy ukończone i następny, boss po ukończeniu 1–10. Nad tortem: nazwa, rekord, prezenty, znacznik podgry. Przycisk R „zacznij od nowa” z potwierdzeniem (T/Enter). Esc wraca na tytuł. Po wyjściu z podgry mapa się nie otwiera. Technika: stan `cakemap`, `js/screens/cakemap.js`.
4. **HUD** — kawałki tortu (3–5) po bokach, czas poziomu na środku, licznik prezentów; MUTE, gdy dźwięk wyłączony. Bez licznika bananów.
   - **Pauza (Esc)** pokazuje: Esc = wróć, Q = wyjdź do menu, M = dźwięk.
   - **Ekran końca poziomu:** czas, rekord („NOWY REKORD!”), prezenty i 5 ostatnich wyników.
5. **Kartka między poziomami** (po poziomach 1–10, przed mapą-tortem) — ilustracja zwierzaka z poziomu i jedno żartobliwe zdanie bez imion; zwierzaki to „rekruci” King Konga, ale sympatyczni. Zamyka się dowolnym klawiszem lub dotykiem po 1 s, Esc pomija. Stan `card`, `js/screens/card.js`, dane `Card.DATA` (11 zdań).
6. **Finał** — opis w [docs/bossowie.md](docs/bossowie.md), sekcja „Boss: King Kong”, kod `js/screens/finale.js`.
7. **Extras** (za 100%) — sala fajerwerków + kostiumy dla Curly. *Jeszcze niezrobione (w kodzie nie ma ekranu extras), patrz „v1.1” w [docs/decyzje.md](docs/decyzje.md).*

## 12. Pixel art — kierunek

- **Rozdzielczość ducha:** sprite'y **20×24** (Curly, Prosty; wcześniej 16×24 — poszerzone, żeby zmieścić ogon i włosy), 16×16 (żaba, papuga, jeż), 20×14 (JRT), 32×16 (jamnik), 32×48 (Ostry i King Kong). Kafle 16×16. Ekran wewnętrzny **384×216** (16:9), skalowany całkowitą krotnością, gdy ta mieści się z zapasem (> 85% okna), a w przeciwnym razie ułamkowo do pełnego okna z zachowaniem proporcji, z `image-rendering: pixelated`.
- **Paleta:** ~16 kolorów globalnych + wariacja per tileset (dżungla zielenie, plaża piaski, miasto neony, jaskinia fiolety, wieża róże tortowe).
- Styl: grube kontury, czytelne sylwetki, animacje z **odgórnym priorytetem na ogon** (idle = ogon się kręci, huśtawka = ogon napięty). Ogon jest znakiem firmowym Curly — ma być czytelny w ruchu.
- **Wygląd małp (po uwagach testerów, że były „niemałpowe”):** uszy, pyszczek z jasną maską, jasny brzuch, **ogon zakręcony do góry widoczny na każdej klatce**, ciemny kontur. Curly ma czerwone futro i ciemnobrązową grzywkę z falą, Prosty pomarańczowe futro i krótką, prostą, żołnierską fryzurę (ciemnobrązowy jeżyk z płaskim czubkiem).
- Lista animacji MVP: idle, bieg (4 klatki), skok, huśtawka (2), rzut bananem (2), trafienie wroga bananem (konfetti), śmiech bossa (3), śpiewanie (finał).
- **Pipeline assetów:** sprite'y i kafle są **rysowane w kodzie** (pixel-mapy znakowe plus paleta), bez PNG. Pierwotny plan (sprite'y z promptów AI, brudna grafika podmieniana w wieczorze 3) jest w [docs/decyzje.md](docs/decyzje.md).

## 13. Audio

- **Muzyka w stylu gier z lat 80.** (zrobione): pętla chiptune 148 BPM — lead na prostokącie, bas na trójkącie, arpeggio, stopa, werbel i hi-hat, sekwencer na zegarze WebAudio. Gra tylko w trakcie rozgrywki; cichnie na tytule, intro i pauzie, respektuje M/mute.
- **Muzyka adaptacyjna** (zrobione, brzmienie niesprawdzone na słuch): im bliżej najbliższego żywego wroga (poniżej 200 px, najgęściej przy 80 px), tym szybciej (płynnie, najwyżej o 25%) i gęściej gra muzyka. Przy walce z King Kongiem i mini bossem tempo jest stałe, bojowe. Każdy typ wroga w promieniu 150 px dodaje własny motyw (najwyżej dwa naraz): jamnik — niskie długie nuty, żaba — staccato w górę, papuga — wysokie trele, jeż — kanciaste nieregularne nuty, Jack Russell — szybkie powtórki. Loopy mają osobne tempo i tonację dla dżungli (148 BPM), plaży (132), miasta (156), jaskini (120) i wieży (140). W podgrach muzyka milczy, a przy wyciszeniu (M) nic się nie dzieje.
- Chiptune WebAudio, melodie wpisane w kod (zero plików):
  - osobny loop dla każdego tilesetu: dżungla (poziomy 1–3), plaża (4–5), miasto (6–7), jaskinia (8–9), wieża (10–11); tempa i tonacje w akapicie o muzyce adaptacyjnej,
  - **„Sto lat"** w finale (utwór tradycyjny = zero praw autorskich).
- SFX (w kodzie): skok, rzut i złapanie bumerangu, trafienie, hurt, serce, graplin, dash, checkpoint, świeczka, prezent, ciągnięcie i zatrzymanie bębna, śmiech bossa, wystrzał fajerwerku, dmuchnięcie. Brakuje osobnego „pop” balona.
- Przycisk mute w rogu — na imprezie bywa głośno.

## 14. Technologia

- Vanilla JS + Canvas 2D; struktura faktyczna: `index.html`, `js/files.js` (lista plików i kolejność ładowania), `js/core/` (`engine.js`: pętla odporna na wyjątki, wejście z klawiatury i wirtualne, `Engine.rand`/`step`/`frame`, skala, fizyka; `save.js`; `audio.js`), `js/gfx/` (`sprites.js`, `render.js`, `world.js`), `js/levels/` (`level.js` i pliki poziomów), `js/backgrounds/` (tła), `js/actors/` (`entities.js` gracze i banan, `things.js` rejestr obiektów poziomu `THINGS`, `enemies.js` wrogowie z polem `ai`, `enemy_rolldog.js`, `boss.js`), `js/puzzle/` (łamigłówki), `js/screens/` (`intro.js`, `cakemap.js`, `card.js`, `touch.js`, `slots.js` automaty, pliki podgier, `finale.js`, `states.js` rejestr stanów `STATES`), `js/actors/miniboss*.js` i `ostry.js` (mini bossy i Ostry w walkach), dane w `js/geo_data.js`, `js/words_pl.js`, `js/words_en.js`, `js/game.js` (logika gry; stany w `STATES`: title, intro, cakemap, card, play, slots, podgry — coder, range, race, invaders, atlas, fractions, dictation, pattern — oraz done, gameover, finale), `sw.js`. Brak `data/` i `img/` — poziomy i grafika są w kodzie.
- Poziomy jako **dane budowane w kodzie**: `build(L)` rysuje siatkę znakowych kafli generatorami `L.ground`, `L.plat`, `L.log`, `L.cliff`, `L.waterfall`, `L.spikes`, `L.water_` i `L.set` (`#` skała, `G` trawa, `B` klocek, `=` platforma jednokierunkowa, `L` kłoda (też jednokierunkowa), `W` wodospad, `^` kolce, `~` woda) plus obiekty (`L.add(...)`: `vine`, `mplat`, `slot1`/`slot2`, `checkpoint`, `heart`, `gift`, `candle`, wrogowie). Nowy typ obiektu to jeden wpis w `THINGS` (`js/actors/things.js`), nowy stan gry to wpis w `STATES`. Poziom ma własną wysokość `h` (domyślnie 14 wierszy, poziomy 1–9 mają 32, poziom 10 ma 120) i opcjonalną flagę `boss`.
- Zapis postępu: `localStorage` + ciasteczko `curly-ostry-save` (kopia zapasowa). Pola: `v` (wersja zapisu, 2), `maxHp`, `lv[id]` (done, prezenty, `best`, `history`; `id` poziomu z `LEVEL_ORDER`; stare `l0`, `l1`, `l2` migrują), `mute`, `introSeen`. Reset zapisu: pozycja „Nowa gra” na tytule (potwierdzenie T/Enter).
- **Offline:** service worker `sw.js`, który bierze listę plików z `js/files.js`; przy zmianie w kodzie lub dodaniu pliku JS dopisać go tylko tam i podbić `CACHE` (`npm run bump`).
- **Testy:** prawdziwy Chrome przez `playwright-core` (`npm test`, katalog `tests/`, podział tematyczny: `core`, `gameplay`, `screens`, `sw`, poziomy i `structure`; zrzuty w `tests/out/`, poza gitem). Opis procesu w `DEVELOPMENT.md`.
- **Hosting:** GitHub Pages, repo `grgzx/curly-ostry`, gałąź `master`.
- 60 FPS na laptopie z 2015; skalowanie do pełnego okna (telefon w poziomie), wirtualne wejście `Engine.virtualPress`/`virtualRelease`/`virtualTap` obsługuje przyciski dotykowe z `js/screens/touch.js`.
- Działa offline (jeden folder, można rzucić na pendrive).

## 15. Plan: 3 wieczory (historyczny)

Plan produkcji na trzy wieczory (ruch i dżungla, świat i zwierzaki, boss i świętowanie) jest wykonany, zakres jest pełny, a kolejność dalszych prac jest w `DEVELOPMENT.md`. Treść planu: [docs/decyzje.md](docs/decyzje.md).

## 16. Zakres

MVP na dzień urodzin jest zrobione (ruch P1/P2, banan-bumerang, graplin, dash, balon, 5 wrogów, 11 poziomów × 5 tilesetów, boss, mapa-tort, zapis, intro, finał, pixel art, muzyka, dotyk). **v1.1 (po urodzinach)** i **poza zakresem** (internet, konta, dłuższe cutscenki, level editor, więcej niż 11 poziomów): pełna lista w [docs/decyzje.md](docs/decyzje.md).

## 17. Decyzje (stan na v0.3)

Zapadły: zwierzaki bez imion, tytuł „Curly Monkey: Akcja u Ostrego”, nazwa P2 „Prosty”, intro tak. Decyzje techniczne (ekran 384×216, grafika w kodzie, auto-celowanie graplinu) są w §7, §12 i §14; pełna lista, także z zapisami nieaktualnymi od v0.3 (boss „3 depnięcia”, graplin na Spacji): [docs/decyzje.md](docs/decyzje.md).

## 18. Zmiany po testach (v0.4)

Zebrane wymagania zgłoszone przez testerów i wprowadzone po wydaniu pierwszej wersji. Status: ✔ zrobione, ◐ w toku, ○ do zrobienia. Zrobione (✔) i „Sprzeczności rozstrzygnięte” w v0.4: `docs/zmiany-po-testach.md`. Poniżej tylko to, co jeszcze czeka na ocenę lub dokończenie.

| Status | Zmiana |
| --- | --- |
| ◐ | Boss King Kong (dawniej Ostry): 5 śmiechów, 3 fazy, tarcza i okna podatności 70/50/36 klatek, śmiech 24 klatki, nakładany deszcz i fala; 10 testów bossa. Pełne `npm test`: 75/75, `npm run check` poprawne. Ocena wyglądu, dźwięku i trudności przez człowieka nadal potrzebna |
| ◐ | Ponowny pomiar bossa tym samym rozszerzonym skryptem (30 ziaren, 3 kawałki): przed zmianą bez uników 30/30 wygranych, strata 0, 12,3 s; przewidujący 30/30, strata 0, 12–18,4 s. Po zmianie bez uników 0/30, strata średnio 3,37 (z uwzględnieniem leczenia), porażka po 29,2–59,6 s; przewidujący 30/30, strata średnio 0,067, zwycięstwo po 62–76,5 s. Cele ≥70% porażek i ≥90% zwycięstw oraz czas 60–120 s osiągnięte; cel średnich strat 1–2 NIEOSIĄGNIĘTY (bot traci mniej). Bot nie zastępuje człowieka |
| ◐ | Motywy trasy per świat: plaża (liny, driftwood, deski, tratwy), miasto (kable, dźwigary, kratownica, windy i gondole), jaskinia (korzenie, stemple, kamienna półka, płyty), wieża (wstążki, rolady, wafel, talerzyki); dżungla bez zmian (`js/gfx/themes.js`) |
| ◐ | Muzyka adaptacyjna: tempo, gęstość i motywy zwierzaków zależne od wrogów w pobliżu, loopy per świat (`js/core/audio.js`, `tests/music.test.js`); brzmienie niesprawdzone na słuch |
| ◐ | Mapa-tort (wybór poziomu, świece, „zacznij od nowa”, dotyk) i kartki ze zdaniem zwierzaka po poziomach 1–10; wygląd widziany tylko na zrzutach, dotyk na telefonie niesprawdzony |
| ◐ | Tryb dotyku: przyciski ekranowe P1, wielodotyk, dotyk jako Spacja na ekranach i wybór 1/2 graczy (`js/screens/touch.js`, `tests/touch.test.js`); wygląd, czucie i działanie na prawdziwym telefonie niesprawdzone; w 2P przyciski ma tylko P1 |
| ◐ | Złoty kawałek tortu (poz. 2, 6–10) i balony (poz. 4, 6–9) rozstawione na poziomach; zapadające się platformy nadal do zrobienia |
| ◐ | Łamigłówki w stylu Robbo / Boulder Dash: **etapy 1–4 zrobione** (15 obowiązkowych pokoi na poziomach 3–10: skrzynie, płyty, kraty, R + podpowiedź po 40 s, wykrywanie ślepego zaułka, dźwignie, beczki, kruche bloki, głazy, ziemia, lód, woda, magnes, teleporty, klucze, działo, orzechy); ocena trudności przez człowieka nadal potrzebna |

Otwarte pytania (do testerów): czy poziomy 1–2 są wykonalne i uczciwie trudne, czy walka z bossem jest sprawiedliwa (prezenty da się unikać), czy huśtawka na ogonie i lianach dobrze czuje się w dłoni, czy wskok na głowę bossa zostaje jako druga opcja obok banana, czy melodia „Sto lat” brzmi dobrze, czy przydział podgier do poziomów (3 ortografia, 5 rowery, 7 angielski, 8 matematyka, 9 kubizm) jest dobry i czy podgry mają dawać prezent, czy kawałek tortu, czy łamigłówki mają być na trasie głównej, czy tylko opcjonalne (propozycja: proste na trasie, trudniejsze opcjonalne), oraz czy przycisk „zacznij pokój od nowa” (R) wystarczy jako zabezpieczenie przed zablokowaniem skrzyni. Szczegóły i kolejność prac: `DEVELOPMENT.md`.
