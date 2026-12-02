# Curly Ostry — specyfikacja gry (v0.5)

> Kodowa nazwa projektu: **Curly Ostry** · Tytuł gry: **Curly Monkey: Akcja u Ostrego**
> Powód powstania: **11. urodziny Ostrego** 🎂
> Budżet produkcji: **~3 wieczory**
> Status: decyzje zapadły, speca traktujemy jako plan produkcji. v0.4 zebrała zmiany z testów po pierwszym wydaniu, v0.5 dopisuje stan po poziomach 1–2, automatach, bossie i finale (patrz §18). Bieżący stan prac i lista kroków: `DEVELOPMENT.md`. Gra jest hostowana na GitHub Pages.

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

### Zdrowie i porażki
- **Kawałki tortu (zdrowie):** na starcie **3**, maksimum **5**. Wrogowie, kolce i przepaści zabierają kawałek. Gdy jeden gracz straci wszystkie, a drugi żyje, ten drugi go ratuje (odrodzenie przy partnerze).
- **Złoty kawałek tortu** (w kodzie: `cake`) — ukryty na poziomach 3 i 7 (+1 do maksimum dla obu graczy; zapisuje się dopiero po ukończeniu poziomu, więc wyjście do menu przed końcem go cofa). Daje 5 kawałków od poziomu 7. *Mechanika w kodzie jest, ale na żadnym poziomie jeszcze go nie ma — do rozstawienia przy poziomach 3–10.*
- **Game over** — gdy wszyscy gracze stracą kawałki tortu. Ekran pokazuje czas; Spacja zaczyna poziom od nowa, Esc wraca do menu.
- **Czas poziomu** — licznik na górze ekranu (m:ss.cc). Rekord i 5 ostatnich wyników każdego poziomu są w zapisie i widać je na ekranie po zaliczeniu poziomu.
- W trybie 2P: gracz, który „zginął", odradza się przy partnerze po 2 s. Kamera trzyma obu; jak ktoś zostaje daleko w tyle — gumka do partnera.

### Zbieranie
- **Kawałki tortu na trasie** (w kodzie: `heart`) — podniesienie odnawia 1 kawałek (do aktualnego maksimum, 3–5). Wyglądają jak kawałek tortu, nie jak serce.
- **Banany to broń** (pocisk-bumerang), **nie znajdźki** — nie ma ich na trasie ani w liczniku.
- **Świece (11)** — cel fabularny, po jednej na koniec poziomu.
- **Prezenty** — ukryte; im więcej zebranych w całej grze, tym mocniejsze fajerwerki w finale (suma z zapisu). Plan to 3 × 11 = 33 ukrytych prezentów na poziomach plus **15 prezentów za podgry** (3 podgry po 5, patrz „Nagrody za podgry”; dziś jest 10 podgier po 5, czyli 50), razem około 83. Obecnie poziomy 1 i 2 mają po 5, więc docelową liczbę ustalimy po zrobieniu wszystkich poziomów.

### Power-up (jeden, żeby nie rozdmuchiwać zakresu)
- **Balon** — trzymanie skoku = podwójny skok na baloniku; balon pęka z komicznym „POP!". *Kod i sprite są, ale balonów nie ma jeszcze na żadnym poziomie.*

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
| 2 | Dżungla: Skrzeczy i Kolce | dżungla | papuga, jeż, **podgra: ortografia** |
| 3 | Dżungla: Prosta Ścieżka | dżungla | ruch, skok, banan, jamnik, liany, kłody, wodospady, ruchome platformy (najdłuższa i najtrudniejsza dżungla, 29 jamników, automaty „jednoręki bandyta”) |
| 4 | Plaża: Bananowa Zatoka | plaża | żaba |
| 5 | Plaża: Fala za Falą | plaża | żaba + jamnik na przewrotkach, **podgra: wyścig rowerowy** |
| 6 | Miasto: Neonowy Deszcz | miasto nocą | Jack Russell + papugi, **wesołe miasteczko ze strzelnicą (podgra: kaczki w widoku FPS)**, **podgra: angielskie słówka** |
| 7 | Miasto: Dachy | miasto nocą | Jack Russell, ruchome platformy, tło „Gwiaździsta noc” |
| 8 | Jaskinia: Echo Kolców | jaskinia | jeż na max, ciemniejsza paleta, **podgra: tabliczka mnożenia** |
| 9 | Jaskinia: Niska Woda | jaskinia | żaby, kolce, ślizg, **oprawa kubistyczna (styl Picassa)** |
| 10 | Wieża: Schody Torciakowe | wieża tortu | wszyscy wrogowie, wspinaczka pionowa |
| 11 | Wieża: Szczyt | wieża tortu | **BOSS: KING KONG** |

Każdy poziom: **3–5 min** (dłuższe niż w v0.3), checkpointy numerowane co kilkadziesiąt kafli, trudność narastająca (1–3 lekko, 4–7 średnio, 8–10 wymagająco, 11 emocjonująco). Po uwagach testerów („za krótki, za łatwy”) poziom 1 ma 260 kafli szerokości i **32 wiersze wysokości** (kilka pięter, wspinaczka po kłodach i lianach); poziom 2 ma 240 × 32. Poziomy mogą mieć własną wysokość (`h`).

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

### Mini bossy na końcu poziomów 1–10 (w toku: zrobiony szkielet i Wielki Jamnik)

Na końcu **każdego z poziomów 1–10** czeka **mini boss**: strażnik świeczki. Poziom 11 zostaje walką z King Kongiem. Mini bossy uczą wzorców walki stopniowo, a Kong jest ich ukoronowaniem.

**Zasady wspólne:**
- **Świeczka jest zamknięta pod szklaną kopułą** (czytelna rysunkiem: kopuła z błyskiem i kłódką), dopóki mini boss nie zostanie pokonany. Dotknięcie kopuły nic nie daje, a poziom nie kończy się bez walki. Po pokonaniu bossa kopuła pęka (dźwięk, konfetti) i świeczka jest do wzięcia.
- **Arena:** ostatni odcinek poziomu (jeden ekran, ok. 24 kafli) przed świeczką. Wejście w strefę areny uruchamia walkę: **za graczami zamyka się brama** (nie da się uciec i nie da się utknąć na zewnątrz), kamera zatrzymuje się na arenie, pojawia się pasek zdrowia bossa i jego nazwa. Przed areną stoi **checkpoint**, więc po porażce wraca się do wejścia na arenę, a boss zaczyna od pełnego zdrowia.
- **Pokonują go tylko banany** (zasada gry), poza wyjątkami opisanymi w jego wzorcu. **Wskok na głowę nie liczy się** (boss się nie śmieje, tylko odbija i boli jak dotyk, chyba że opis mówi inaczej). Boss traci 1 „życie” po trafieniu bananem w **oknie podatności** po własnym ataku (ta sama zasada co u Ostrego: poza oknem banan odbija się z „dzyń”), a po każdym trafieniu zmienia wzorzec (fazy).
- **Tempo:** boss ma **3 życia w poziomach 1–3, 4 w 4–6, 5 w 7–8, 6 w 9–10**, a walka trwa od ok. 30 s (poz. 1) do ok. 90 s (poz. 10) dla sprawnego gracza. Każdy atak ma **zapowiedź** (ok. 0,5 s: błysk, postawa, „!”) i da się go uniknąć. Kara to kawałek tortu jak przy dotyku wroga, bez zabijania jednym trafieniem.
- **Serca:** na arenie pojawia się 1 serce po drugim trafieniu bossa (w losowej kolumnie).
- **2P:** boss celuje w bliższego gracza, zdrowie graczy jest osobne, wystarczy, że banan któregokolwiek gracza trafi w oknie. Gdy jeden gracz zginie, drugi walczy dalej (zwykłe zasady odradzania).
- **Pokonany:** boss się przewraca, konfetti, napis „Pokonany!”, brama się otwiera, kopuła pęka. W czasie „czas poziomu” liczy się też walka.
- **Technika:** `js/actors/miniboss.js` (klasa `MiniBoss`, rejestr `MINIBOSSES[id] = { name, hp, w, h, init, begin, update, draw, head, pause?, harmless? }`; wspólna część: brama z kafli `B`, kamera zablokowana na arenie, pasek zdrowia, okno podatności, tarcza-kapelusz, kopuła nad świeczką, serce, 2P). Każdy boss ma osobny plik `js/actors/miniboss_<id>.js` z wpisem i rysunkiem w kodzie. Poziom dodaje `L.add('arena', x, y, { boss: 'id' })` (strefa wejścia to kolumna `x`, układ areny jest opisany na górze `miniboss.js`), a świeczka w tym poziomie jest zamknięta (`Level.candleLocked`). Walka toczy się w stanie `play`, a `Game.miniboss` jest aktualizowany obok `Game.boss`. Testy: `tests/miniboss.test.js` (wspólne zachowanie na `jungle-1` i trasa przez arenę).

**Lista (propozycja nazw, do akceptacji):**

| Poziom | Mini boss | Zasada trafienia i umiejętność (każdy boss gra inaczej) |
| --- | --- | --- |
| 1 (`jungle-2`) | Goryl Kaskader ✔ | klasyka: wisi na lianach i rzuca kokosy, skacze na gracza i potyka się (okno), w fazie 3 fale uderzeniowe; banan w oknie |
| 2 (`jungle-3`) | Wielka Papuga ✔ | lotnik: na ziemi chroni ją tarcza z piór; banan rani ją tylko ze skoku, gdy leci nisko nad areną (zapowiedziany przelot); pióra zostają na ziemi jako kolczaste kupki |
| 3 (`jungle-1`) | Wielki Jamnik ✔ | klasyka: szarża od ściany do ściany, okno po uderzeniu w ścianę, w fazie 3 jamnik-pomocnik |
| 4 (`beach-1`) | Krab Gigant ✔ | pancerz od frontu: banan odbija się od skorupy, rani tylko od tyłu; krab obraca się do gracza z opóźnieniem, a gdy utknie kleszczami, nie może się odwrócić |
| 5 (`beach-2`) | Żabi Król ✔ | skoki: banan rani go tylko w szczycie skoku (kapelusz zielenieje); po lądowaniu dwie fale po ziemi (przeskok), język i żabki |
| 6 (`city-2`) | Klaun z Wesołego Miasteczka ✔ | balony-tarcze: 2–3 kolorowe balony; banan pęka je po jednym (balon za plecami jest zasłonięty), po ostatnim klaun pada (okno); balony odrastają; żonglerka i jazda na piłce zostają jako ataki |
| 7 (`city-1`) | Kocur Dachowy ✔ | iluzje: obok prawdziwego kota siedzą dwie półprzezroczyste kopie; banan w kopię ją rozwiewa, rani tylko prawdziwy (poznasz go po cieniu pod łapami) |
| 8 (`cave-1`) | Nietoperz Król ✔ | ciemna arena (światło tylko wokół graczy i bananów); po każdym ataku nietoperz piszczy i rozświetla się, banan rani go tylko w tym świetle; echo i rój małych nietoperzy |
| 9 (`cave-2`) | Rekin z Płaszczyzn ✔ | pływ: w przypływie rekin siedzi pod wodą, robi wyskoki i łuki wody, a banan odbija się od wody; po ataku odpływ, rekin leży na płyciźnie i wtedy można go trafić |
| 10 (`tower-1`) | Cukiernik ✔ | linia produkcyjna: nad areną jedzie taśma z tortami; cukiernik jest nietykalny, dopóki jakiś wisi, więc trzeba je zbić bananem z wyskoku (w fazie 3 po numerach); potem się przypala i ma okno; ataki: ciastka, wałek, cukierki, pułapki, tort-bomba |

**Zróżnicowanie bossów (decyzja Głównego Testera po v58):** Goryl i Jamnik zostają klasyczni (unikaj, okno, banan), a pozostałych osiem ma własną zasadę trafienia, widoczną w podpowiedzi pod paskiem zdrowia (`def.hint`). Szkielet daje haki `banana()`, `hint()` i `overlay()`.

**Ostry pomaga w walkach (decyzja Głównego Testera po v59):** w każdej walce z bossem (10 mini bossów i King Kong) na lewym brzegu areny, przy wejściu, stoi Ostry (`js/actors/ostry.js`, `OstryHelper`). Nie ma ciała w grze: bez kolizji, nie można go zranić, nie liczy się do pomocników bossa i **nigdy nie zdejmuje bossowi życia** (wygrywają gracze). Pomaga na trzy sposoby: (1) dymek z podpowiedzią zgodną z zasadą bossa (na starcie 5 s, przy zmianie fazy 4,3 s, co ok. 9 s i po utracie życia przez gracza). Dymek jest wyraźny: kremowe tło z ciemnym tekstem bez cienia, kolorowa ramka i plakietka z ikoną (banan przy podpowiedziach o bananie, wykrzyknik przy pozostałych, tort przy leczeniu), „wyskakuje” na starcie i gaśnie pod koniec. **Gdy otwiera się okno trafienia, Ostry woła „TERAZ! Rzuć banan!”** (zielona migająca ramka, wskazuje ręką, raz na 3,3 s), co zastępuje zwykłą podpowiedź w chwili, gdy liczy się reakcja; (2) raz na fazę, po utracie życia, rzuca łukiem kawałek tortu temu graczowi, któremu brakuje najwięcej zdrowia (w 2P pomaga obu po równo; tort ląduje w miejscu bez ścian i kolców); (3) raz na fazę woła „Hej, ty!” i przerwa bossa przed następnym atakiem jest o 1 s dłuższa (nie u Żabiego Króla i Nietoperza, których rytm wiąże się z oknem trafienia). Po pokonaniu bossa Ostry się cieszy. Po śmierci graczy walka startuje od nowa z nowym Ostrym. Symulacje botów: bot bez uników nigdzie nie wygrywa, rozsądny wygrywa jak dotąd.

| Boss | Podpowiedź Ostrego |
| --- | --- |
| Jamnik | Banan, gdy uderzy w ścianę! |
| Papuga | Banan ze skoku, gdy leci nisko! |
| Krab | Zajdź go od tyłu! |
| Rekin | Banan, gdy woda opada! |
| Klaun | Celuj w balony! |
| Żabi Król | Banan w szczycie skoku! |
| Goryl | Banan, gdy się potknie! |
| Nietoperz | Banan, gdy świeci! |
| Cukiernik | Zbij torty bananem! |
| Kocur | Banan w prawdziwego kota! |
| King Kong | Banan, gdy Kong odpoczywa! |


### Podgry i dodatki (propozycje, do zrobienia)

Nowy pomysł z rozmów po v0.5: poziomy dostają krótkie **podgry** (1–3 min), które przerywają platformówkę, zmieniają widok albo zasady i wracają do normalnego poziomu. Podgry są **opcjonalne dla postępu** (poziom da się skończyć bez wygrywania, ale po wejściu trzeba podgrę dograć do końca), a nagrodą jest **5 prezentów dla Ostrego** (patrz „Nagrody za podgry”). Przydział do poziomów to propozycja (do potwierdzenia, patrz „Otwarte pytania”). Każda podgra to osobny stan gry i osobny plik JS (jak `js/screens/slots.js`), wchodzi się do niej tak jak do automatów: podejść do obiektu i nacisnąć ↓ / S (w 2P wystarczy, że zrobi to jeden gracz, podgra obejmuje obu).

**Zasady podgier (obowiązują wszystkie, decyzja Głównego Testera):**
- **Podgra to przerywnik: krótka (ok. 1 minuta, najwyżej 1,5), łatwa i przyjemna.** Progi wygranej i trudność są łagodne, tak by 11-latek wygrywał przy drugiej–trzeciej próbie, a często za pierwszym razem.
- **Wejście do podgry:** pierwszy raz wystarczy dojść do wejścia (podgra włącza się sama, ale tylko gdy gracz **stoi na ziemi** w środku wejścia; **skokiem z rozbiegu da się ją ominąć**, bo w locie ani na rąbku wejścia nic się nie włącza), kolejne wejścia po naciśnięciu ↓ / S (działa też w locie). Funkcja `autoEntry` w `js/actors/things.js`.
- **Z podgry można wyjść ręcznie klawiszem Esc, ale dopiero po 8 sekundach** od jej początku (`Game.SKIP_T`, `Game.canSkip()`; od tej chwili na dole ekranu pojawia się „Esc - pomiń podgrę”). Wyjście jest bez nagrody i bez kary w tortach, także na „Gotowi?” i po przegranej; nie ma przycisku „Pomiń”. W neonach i bramach tabliczki Esc po 8 sekundach przerywa próbę, bez nagrody i bez kary. Każda podgra i tak **kończy się sama** (czas, liczba zadań albo limit prób na zadanie, po którym pokazuje się rozwiązanie i gra idzie dalej), więc nikt nie utknie. **Po wyjściu z podgry (Esc albo koniec) obie małpy stają po prawej stronie wejścia**, na twardym gruncie, żeby nie musiały jej obchodzić (`Game.exitMini`).
- **Intro:** Ostry cieszy się z tortu (skacze, nuty), po porwaniu jest tylko lekko zły i zdeterminowany (zmarszczone brwi, zaciśnięte pięści, bez czerwieni i bez „#!?”), chce odzyskać tort, a w scenie pościgu biegnie z małpami animowanym biegiem (`Intro.ostryPose`).
- **Przegrana nie blokuje drogi:** to po prostu brak 5 prezentów. Można iść dalej, a potem wrócić i wejść jeszcze raz (prezenty tylko za pierwszą wygraną). Podgry nie są bramą do dalszej części poziomu.
- Po przegranej plansza końcowa pokazuje „Spróbuj jeszcze raz!” i od razu ją powtarza albo wraca do poziomu (decyzja gracza klawiszem banana).

Wspólne zasady:
- Pytania i słowa są w danych (tablica w osobnym pliku), po polsku, dla 11-latka. Po złej odpowiedzi **nie ma kary w tortach**: błąd kosztuje tylko czas albo powtórkę. Po dwóch błędach z rzędu gra podpowiada (na przykład wyświetla regułę).
- Pasek postępu i licznik poprawnych odpowiedzi na górze ekranu. Wynik zapisuje się w `Save` jak czas poziomu (`lv[id].quiz`).
- 2P: gracze współpracują, a wynik jest wspólny (poza wyścigiem, który jest z natury rywalizacją).

**Nagrody za podgry (nowe zasady):**
- **Wygrana w każdej podgrze daje 5 prezentów „dla Ostrego”.** Podgry z nagrodą: wyścig rowerowy (5), ortografia (2), angielski (7), tabliczka mnożenia (8), strzelnica (6), kokosowa inwazja w stylu Space Invaders (1), tort na ułamki (10), programowanie małpy (3), który kontynent (9) i ciągi i wzory (4). Razem **50 prezentów**. Wolne poziomy zostały w ten sposób zapełnione, więc każdy poziom 1–10 ma po jednej podgrze. Kubizm (9) to sama oprawa wizualna i nagrody nie ma, a automaty z poziomu 2 zostają osobnym easter eggiem (1 prezent przy co najmniej 8 małpach).
- **Co to znaczy „wygrać”:** wyścig: pierwsze miejsce (w 1P przed botem); ortografia: co najmniej 4 z 5 dyktand; angielski: złożone co najmniej 2 z 3 słów; tabliczka: wszystkie 5 bram otwartych bez więcej niż 3 pomyłek; ułamki: 4 z 5; programowanie: 3 plansze; kontynenty: 4 z 6; wzory: 4 z 5; inwazja: 240 punktów albo wszystkie wrogowie; strzelnica: patrz niżej. Próg jest łagodny, bo to prezent urodzinowy.
- **Raz na zapis.** Trzy prezenty padają tylko za pierwszą wygraną danej podgry. Powtórki służą poprawie rekordu (`lv[id].mini[nazwa] = { won, best }`), ale nie dają nowych prezentów, więc nie da się ich nabijać.
- **Prezenty z podgier wchodzą do tej samej sumy co prezenty z poziomów** (suma z zapisu, w finale: `Σ lv[*].gifts + Σ lv[*].mini[*].won × 5`). Nie znikają po Game over, bo zapisują się od razu po wygranej, nie dopiero po końcu poziomu.
- **Wejście do podgry:** **żadna podgra nie włącza się sama** (decyzja Głównego Testera: podgry bywają irytujące, kto chce, ten wchodzi). Małpa staje w strefie wejścia (budka, wypożyczalnia, tablica) i naciska **↓ / S**; nad wejściem widać podpowiedź. Samoczynnie włączają się tylko automaty z poziomu 2 (easter egg). Po krótkiej planszy „Gotowi?” wchodzi nowy widok. W 2P wystarczy, że wbiegnie jeden gracz, podgra obejmuje obu, a na czas podgry reszta poziomu stoi (wrogowie nie atakują). W podgrze nie ma Esc ani „Pomiń”: kończy się sama. Podgry będące elementem poziomu (ortografia, angielski, tabliczka) nie przełączają widoku, a nagrodę wypłacają po wypełnieniu progu.

#### Podgra 1 — wyścig rowerowy (poziom 5, plaża)
Małpy docierają do **wypożyczalni rowerów** na promenadzie. Po wciśnięciu ↓ / S widok zmienia się na **widok z góry**, jak w Micro Machines z lat 90.: jeden ekran z całym torem (pętla wokół wydm i palm), małpy na rowerach.
- **Zawodnicy:** 2P: Curly kontra Prosty. 1P: Curly kontra Prosty sterowany przez grę (wzorzec trudności: „gumka”, bot nie ucieka zbyt daleko i nie zostaje zbyt w tyle). Opcjonalnie jamnik na deskorolce jako trzeci bot.
- **Sterowanie** (jak w grze): lewo/prawo skręcają, skok = gaz, kucanie = hamulec, klawisz banana zostawia na torze **skórkę od banana**, na której przeciwnik się obraca. Skręt jest obrotem o dowolny kąt, rower ma bezwładność.
- **Tor:** 3 okrążenia, ok. 60–90 s. Piasek poza torem zwalnia, kałuże i parasole są przeszkodami, rampa daje skok z małym przyspieszeniem, na mecie szachownica.
- **Koniec:** kto pierwszy minie metę trzeci raz, **skacze z radości** (animacja skoku, konfetti, dźwięk), po 2–3 s widok wraca do platformówki i poziom toczy się dalej. Przegrany macha ogonem. Nagroda: zwycięzca dostaje **5 prezentów** za pierwszą wygraną (w 1P tylko po pokonaniu bota; w 2P prezenty dostaje wspólna pula, bo prezenty są dla Ostrego, a nie dla gracza). Esc przerywa wyścig bez nagrody.
- **Technika:** `js/screens/race.js`, stan gry `race`, własny render z góry (tor w kodzie, kafle 16 × 16, ten sam ekran 384 × 216).

#### Podgra 2 — tabliczka mnożenia do 100 (poziom 8, jaskinia „Echo Kolców”)
Pomysł: **bramy z działaniem i odpowiedzi do ustrzelenia bananem**, czyli to, co w tej grze najlepiej działa (banan-bumerang).
- W jaskini są **kamienne bramy** z działaniem na tablicy, np. `7 × 8 = ?`. Obok bramy unosi się **kilka świecących liczb** (np. 54, 56, 63) w bąblach. Trzeba **trafić bananem w poprawną liczbę**. Brama się otwiera. Trafienie złej liczby: bąbel pęka z „echo” i brama się nie otwiera, pojawia się następny zestaw (po kilku błędach brama podpowiada: pokazuje wynik tabliczki w formie np. 7 + 7 + … ).
- **Poziom trudności rośnie z postępem poziomu:** pierwsze bramy ×2, ×5, ×10, potem ×3, ×4, ×6, na końcu ×7, ×8, ×9 i działania do 10 × 10 = 100 (cała tabliczka). Odpowiedzi błędne są wiarygodne (np. wynik sąsiedniego mnożenia: 7 × 8 = 54 zamiast 56, odwrócone cyfry).
- **Bramy blokują drogę** w głąb jaskini (ok. 6–8 bram na poziom). Poziom da się ominąć bramą alternatywną (trudniejszy skok z kolcami), więc matematyka nie jest przymusem, ale tańszą drogą.
- **Rozstaw bąbli:** liczby są rozłożone szeroko, co 48 px (kula banana ma 24 px szerokości, więc przerwa między bąblami jednego gracza to 24 px) i wznoszą się łukiem, tak żeby dało się trafić w jedną bez zahaczenia o sąsiednią. Układ zajmuje ok. 130 px na lewo od bramy; działanie na tablicy i bąble pokazują się, gdy gracz jest bliżej niż 160 px.
- W 2P każdy gracz ma swoje bąble (kolor bananów): poprawna odpowiedź jednego otwiera bramę dla obu. Bąble drugiego gracza leżą pośrodku przerw między bąblami pierwszego i są o 14 px niżej.
- **Technika:** nowy typ obiektu poziomu `mathgate` z `a`, `b` (czynniki), tworzony w `js/actors/math.js` jako wpis w `THINGS`, reuse bumerangu z `entities.js`. Bez nowego stanu gry, bo to element poziomu. Generator zadań i dystraktorów jest w danych i testowany osobno.

#### Podgra 3 — ortografia po polsku (poziom 2, dżungla z papugą)
Pomysł: **papuga dyktuje słowo, a małpy wybierają literę wchodząc w odpowiednie drzwi** (papuga jest ptakiem, który powtarza, więc pasuje do tematu).
- Na poziomie pojawia się kilka **dyktand**: papuga siedzi na gałęzi i woła słowo z brakującą pisownią, np. `g_ra` (u / ó), `_ycie` (rz / ż), `_ata` (ch / h). Przed małpami są **dwie liany z literami** (lub dwie platformy z napisami „ó” i „u”). Trzeba **złapać właściwą lianę / wskoczyć na właściwą platformę**.
- **Zła odpowiedź:** platforma zapada się (to jest też sposób wprowadzenia zapadających się platform z oryginału), małpa spada piętro niżej bez utraty kawałka tortu (pod spodem jest siatka), papuga pokazuje zasadę, np. „góra — góry, więc **ó**”. **Dobra odpowiedź:** papuga podskakuje, dźwięk „fisz”, słowo świeci.
- Słowa dobrane do wieku (ó/u, rz/ż, ch/h, ą/om-on, ę/em-en, „nie” z czasownikami), ok. 60–80 słów w danych, po 6–8 na poziom, losowane bez powtórek w obrębie podejścia.
- **Technika:** nowe obiekty poziomu `dictation` (słowo, poprawna litera, opcje) w `js/spelling.js`, zapadające się platformy w silniku (`js/gfx/world.js`). Dane słów w osobnym pliku `js/words_pl.js`.

#### Podgra 4 — angielskie słówka (poziom 7, miasto „Dachy” nocą; przeniesione z poziomu 6, który ma strzelnicę)
Pomysł: **neonowe szyldy i zbieranie liter**, pasujące do miasta nocą.
- W mieście są **sklepiki z neonem**: pojawia się obrazek (pixel-art ikona: pies, tort, banan, kapelusz, rower, deszcz) i polski opis, np. „pies”. Na platformach poziomu **rozrzucone są neonowe litery**. Gracze mają **zebrać litery w kolejności** słowa angielskiego (`D`, `O`, `G`), a szyld zapala się litera po literze. Zła litera mruga na czerwono i wraca na miejsce.
- Po złożeniu słowa szyld czyta je dźwiękiem (krótki syntetyczny odgłos plus napis fonetyczny, bez mowy, bo gra nie ma plików audio) i daje serce (kawałek tortu). Za wygraną całej podgry (co najmniej 4 z 5 słów) dostajecie **5 prezentów**.
- Słówka tematyczne: zwierzęta, jedzenie, kolory, czasowniki z gry (jump, run, throw), ok. 40 słów w danych, poziom A1–A2. W 2P można zbierać różne litery jednocześnie.
- **Technika:** obiekty poziomu `neonword` i `letter` w `js/words_en.js` (dane) i `js/actors/neon.js` (logika i render). Ikony słów w `js/gfx/sprites.js`.

#### Podgra 5 — kokosowa inwazja na automacie (poziom 1, dżungla „Ogonowe Huśtawki”; zamiast pierwotnego Asteroids)
Na poziomie 1 stoi **automat arkadowy** z grą w stylu Space Invaders (stan gry `invaders`, `js/screens/invaders.js`). Wejście: podejść i nacisnąć ↓ / S.
- **Gra:** statek w kształcie małpy w kosmosie, ekran zawija się na krawędziach. Lewo/prawo obracają, skok (W / ↑) daje ciąg, banan (C / `.`) strzela bananami. **Asteroidy to kokosy**: duże pękają na średnie, średnie na małe. Trafienie w statek odbiera jedno z 3 żyć (krótka nietykalność po odrodzeniu), po utracie ostatniego koniec gry. Raz na poziom leci spodek z ufo, który strzela do gracza.
- **Czas i wygrana:** 60 s. Wygrana to **co najmniej 1500 punktów** (duży kokos 20, średni 50, mały 100, ufo 200). Za pierwszą wygraną **5 prezentów** jak w innych podgrach (`Game.awardMini('asteroids', punkty, wygrana)`), rekord zapisuje się w `lv[id].mini.asteroids.best`.
- **2P:** dwa statki (Curly i Prosty) współpracują na wspólny wynik, każdy ma własne 3 życia.
- **Grafika:** wektorowo w kodzie, jak na automacie arkadowym (świecące linie, scanlines), bez plików obrazów. Esc wraca do poziomu bez nagrody i bez kary.

#### Podgra 7 — tort na ułamki (poziom 10, wieża tortu)
W komnacie przed szczytem stoi **okrągły tort pocięty na równe kawałki** (od 2 do 12). Pytanie na tablicy: „zaznacz 3/8”, „która część jest większa: 1/3 czy 1/4?”, później „1/4 + 2/4”, „połowa z 3/6” i procenty („25% tortu”). Odpowiedź to **trafienie bananem w kawałki** (zaznaczone świecą). Zła odpowiedź: kawałki znikają i pojawia się nowy tort, po dwóch błędach podpowiedź rysuje, ile to jest. 8 pytań, wygrana przy co najmniej 6 poprawnych. Technika: stan `fractions`, `js/screens/fractions.js`, dane w kodzie; wejście: budka z tortem w komnacie.

#### Podgra 8 — programowanie małpy (poziom 3, dżungla „Skrzeczy i Kolce”)
Widok z góry na **siatkę z gąszczem** (mały labirynt z kamieniami i bananami). Gracz układa **program ze strzałek** (↑ krok, ← obrót w lewo, → obrót w prawo, skok przez kamień), potem uruchamia, a małpa wykonuje go **krok po kroku**. Cel: dojść do banana. Poziomy: najpierw 4–6 poleceń, potem **pętla „powtórz N razy”**, a na końcu **warunek** („jeśli kamień, to skocz”). 6 plansz, wygrana przy co najmniej 5. Bez kary za błąd: małpa wraca na start, a program zostaje do poprawy. Technika: stan `coder`, `js/screens/coder.js`, interpreter jako osobna funkcja z testami (czysta logika).

#### Podgra 9 — który kontynent (poziom 9, jaskinia „Niska Woda”)
Na ścianie jaskini wisi **mapa świata** (kontynenty jako płaskie kolorowe płaszczyzny w stylu kubizmu). Pytanie: „gdzie żyje kangur?”, „na którym kontynencie leży Egipt?”, później **stolice** („Stolica Francji?”: Paryż, Rzym, Madryt). Odpowiedź to **trafienie bananem w kontynent lub bąbel z nazwą**. 10 pytań, wygrana przy co najmniej 8. Zwierzęta i flagi to ikony z kodu. Technika: stan `atlas`, `js/screens/atlas.js`, dane w `js/geo_data.js`.

#### Podgra 10 — ciągi i wzory (poziom 4, plaża „Bananowa Zatoka”)
Na plaży stoją **tablice z ciągiem**: „2, 4, 8, ?”, „A, C, E, ?”, kształty (koło, kwadrat, koło, kwadrat, ?) i proste szyfry (A=1, B=2). Dwie–trzy **platformy z odpowiedziami**, a poprawną wybiera się **wskoczeniem**. Zła odpowiedź: platforma opada (bez kary w tortach), po dwóch błędach podpowiedź pokazuje regułę (np. „razy 2”). 8 zadań z rosnącą trudnością, wygrana przy co najmniej 6. Technika: obiekt poziomu `pattern` w `js/actors/patterns.js` (jak ortografia), generator zadań z ziarnem, test poprawności reguł.

#### Podgra 6 — strzelnica w wesołym miasteczku (poziom 6, miasto „Neonowy Deszcz”)
Pomysł: w środku poziomu 6 (po przejściu głównych dachów, przed ostatnim odcinkiem) jest **wesołe miasteczko**, a w nim **strzelnica**, w której widok zmienia się na **pierwszoosobowy (FPS)**: patrzysz oczami małpy przez ladę na rząd **metalowych kaczek**, tak jak w jarmarcznych strzelnicach.

**Wesołe miasteczko (oprawa poziomu, odcinek ok. 40 kafli):**
- Na tle: **diabelski młyn** z wolno obracającymi się gondolami i żarówkami, **karuzela z konikami** (animacja obrotu, paralaksa), tor **kolejki górskiej** w oddali, girlandy lampionów, balony, baloniki na sznurkach, **kasa biletowa**, **budka z watą cukrową**. Wszystko w neonowej palecie poziomu 7 (różowy, turkus, żółć), z odbiciami w kałużach.
- Na trasie: kilka **ruchomych platform w kształcie gondoli** (użycie istniejących `mplat`, z motywem „gondola”, nie z dżunglowym drewnem), **kolce w postaci rozsypanych ostrych gwiazdek** (istniejące kolce, inny rysunek) i dwóch przeciwników z poziomu. Dźwięk: organy kolejkowe (krótka pętla chiptune w tle, tylko w tym odcinku).
- **Strefa wejścia:** budka z neonowym napisem **STRZELNICA** i kaczką na dachu. Małpa, która stanie w drzwiach budki i naciśnie **↓ / S**, uruchamia podgrę. Budkę da się odwiedzić wielokrotnie, ale 5 prezentów jest tylko za pierwszą wygraną.

**Podgra (widok FPS):**
- **Widok:** ekran 384 × 216, pseudo-3D rysowane w kodzie (bez Three.js): pasiasty namiot, **trzy rzędy kaczek** na szynach w różnych głębokościach (skala 1,0 / 0,7 / 0,5, im dalej, tym mniejsze i szybsze), lada z przodu, na dole **łapy małpy z bananem-bumerangiem** (animacja odrzutu). Rząd przedni jedzie w prawo, środkowy w lewo, tylny szybko w prawo, na końcu szyny kaczki zawracają.
- **Cele:** metalowe kaczki z **odblaskiem i dźwiękiem „dzyń”** po trafieniu (kaczka się przewraca, potem podnosi). Kaczka srebrna = **1 pkt**, **złota** (mała, szybka, rzadka) = **3 pkt**, **kaczka z kapeluszem urodzinowym** (nie strzelać do niej, to „ochrona Ostrego”) = **−2 pkt** i cofnięcie się o jeden banan w magazynku. Między kaczkami czasem przelatuje **balon z amunicją** (trafiony daje 2 banany więcej).
- **Sterowanie:** celownik porusza się klawiszami ruchu (P1: A/D/W/S, P2: strzałki), strzał to klawisz banana (P1: C, P2: `.`). Opcjonalnie w 1P także **mysz** (celowanie) i lewy przycisk (strzał). Banan leci po łuku (krótki lot, **opóźnienie 0,25 s**), więc trzeba **celować z wyprzedzeniem** na ruchomą kaczkę. Celownik ma lekki rozrzut przy szybkim ruchu.
- **Runda:** **45 sekund** i **15 bananów** w magazynku (przeładowanie 0,6 s po 5). 2P: każdy gracz ma własny celownik (kolor bananów), a wynik jest wspólny (współpraca). Pasek wyniku i czasu u góry, licznik bananów po bokach.
- **Wygrana:** **co najmniej 14 punktów w 1P** i **co najmniej 20 w 2P** (dwóch graczy ma więcej celowników, ale i więcej pomyłek). Wygrana to **5 prezentów** (za pierwszym razem), nowy rekord wynik jest zapisywany. Przy przegranej widać tabliczkę „Spróbuj jeszcze raz!” z przyciskiem Spacja, bez kary w tortach, bez limitu podejść.
- **Radość:** po wygranej małpa **skacze z radości**, kaczki wszystkie naraz „dzwonią” i tańczą, spada konfetti, a **pluszowy miś (nagroda)** ląduje na ladzie. Po 2–3 s widok wraca do wesołego miasteczka, a na ekranie widać pięć prezentów lecących do licznika.
- **Technika:** stan `range` w `js/screens/range.js` (wpis w `STATES`), dane kaczek i tabelę punktów w `js/screens/range_data.js`, obiekt poziomu `rangebooth` jako wpis w `THINGS` (`onTouch` przełącza stan, `draw` rysuje budkę). Oprawa wesołego miasteczka (`ferris`, `carousel`, `coaster`, `cottoncandy` jako dekoracje paralaksy) w `js/backgrounds/bg_funfair.js`, ułożona w poziomie przez `L.add`. Generator rozmieszczenia kaczek bierze `Engine.rand` (z ziarnem), więc test jest deterministyczny. **Test:** z ziarnem 1 strzały w znane punkty trafiają w znane kaczki, wygrana daje 5 prezentów raz, drugie wejście nie daje kolejnych.

#### Oprawa 5 — kubizm w stylu Picassa (poziom 9, jaskinia „Niska Woda”)
Jaskinia staje się **galerią malowideł**: poziom 9 dostaje oprawę wizualną w duchu kubizmu (Picasso, lata 1907–1920). Nie zmienia to mechaniki, ale zmienia wygląd.
- **Tło:** rozbite, geometryczne płaszczyzny w ochrze, szarościach, beżach i błękitach (okres błękitny i różowy), twarz „z profilu i en face naraz” jako ogromne malowidło na ścianie jaskini, gitary, arlekin, kubistyczny kot i butelki w paralaksie.
- **Kafle:** kanciaste, nachodzące na siebie trójkąty i romby zamiast łusek, wyraźne czarne kontury.
- **Wrogowie i małpy w tej scenerii** mogą mieć animację „rozkładu”: krótkie, kanciaste zniekształcenia przy ruchu (opcjonalnie, na końcu).
- **Mały element mechaniczny:** „ruchome kawałki płaszczyzn” — platformy w kształcie rombów, które przełączają się między dwiema pozycjami co kilka sekund (z użyciem istniejących `mplat`), przypominające rozsuwanie się obrazu.
- **Technika:** `Backgrounds.cubist` w `js/backgrounds/bg_cubist.js`, paleta `TILESETS.cave` albo nowy zestaw kafli.

Poziom 7 ma tło w stylu „Gwiaździstej nocy” Van Gogha (wieś i przedmieście nocą), więc w grze są dwie „galerie”: Van Gogh w mieście, Picasso w jaskini.

### Łamigłówki w stylu Boulder Dash / Robbo (etap 1 zrobiony, reszta do zrobienia)

Pomysł: od środka gry zręcznościówka miesza się z **logiką**. Poziomy dostają **pokoje-łamigłówki**: miejsca, gdzie trzeba chwilę pomyśleć, zanim się skoczy. Gra dalej jest platformówką czasu rzeczywistego (bez ruchów turowych), a łamigłówki są osadzone w układzie kafli, więc silnik kafli nie zmienia się zasadniczo. Wzór to Robbo (skrzynie, klucze, drzwi, teleporty, magnesy) i Boulder Dash (kamienie spadające, kopanie ziemi).

**Zasady projektowe (żeby nie zepsuć zabawy):**
- **Ślepy zaułek sam się naprawia.** Jeśli jakikolwiek ruch (skrzynia w kącie, zużyty klucz, beczka wysadzona za wcześnie, głaz na złym miejscu) sprawi, że pokój **nie da się już rozwiązać**, gra to wykrywa, pokazuje komunikat **„To był ślepy zaułek! Zaczynamy od nowa”**, **po 3 sekundach** przenosi gracza (w 2P obu) do ostatniego checkpointu i przywraca pokój do stanu początkowego. Bez kary w tortach, bez utraty czasu poza tymi 3 sekundami (patrz „Wykrywanie ślepego zaułka” niżej). Dodatkowo klawisz **R** (z krótkim przytrzymaniem, żeby nie kliknąć przypadkiem) zaczyna pokój od nowa na żądanie, bez czekania, i też zeruje tylko elementy tego pokoju. Rozstawienie skrzyń projektujemy tak, żeby ślepy zaułek zdarzał się rzadko, a test automatyczny sprawdza rozwiązalność każdego pokoju i działanie detektora.
- **Wymagana logika jest prosta na trasie głównej**, np. jedna skrzynia pod murem. **Decyzja Głównego Testera: żadna łamigłówka nie jest opcjonalna.** Każdy pokój leży na trasie głównej i jego obejście (skok, most nad nim, inna droga) jest niemożliwe: żeby iść dalej, trzeba zrobić to, czego wymaga pokój. Trudniejsze pokoje stoją w późniejszych poziomach, a prezent w pokoju jest zwykłym prezentem poziomu.
- **Banan jest narzędziem**, nie tylko bronią: trafia w przełączniki i rozbija kruche bloki. To pasuje do „serca” gry, a nie dokłada nowego przycisku.
- **Każdy pokój da się rozwiązać jedną małpą.** Skrzynia zastępuje drugiego gracza na płycie. W 2P druga małpa tylko skraca drogę (stoi na płycie zamiast skrzyni), więc nie ma pokoi tylko dla dwóch graczy ani dla jednego.
- **Pokój to stanowisko na trasie, nie osobny ekran:** odcinek poziomu szerokości najwyżej 24 kafli (ekran to 24 × 13,5 kafla), w którym kamera stoi w miejscu, żeby cała zagadka była widoczna (jak przy arenie minibossa, `lockCamera`). Wejście i wyjście są w poziomie ścieżki, bez ładowania.
- Wszystko to dane poziomu (`L.add(typ, …)` i znaki kafli), logika w osobnym pliku `js/puzzle/puzzle.js`.

**Elementy (słownik):**

| Element | Zachowanie | Znak / typ |
| --- | --- | --- |
| **Skrzynia** (`crate`) | pchana w poziomie przez gracza (pcha się biegiem w skrzynię, prędkość połowiczna), spada pod wpływem grawitacji, **nie da się jej ciągnąć**. Można na niej stać i z niej skakać, co pozwala dostać się wyżej. Skrzynię można ułożyć na skrzyni tylko zrzutem z półki (spada i się układa), pchnąć stos się nie da. Ciężka skrzynia (`heavy`, dwie małpy) zostaje poza pierwszą wersją, bo każdy pokój ma się dać rozwiązać jedną małpą. **Skrzynia, która wpadnie w kolce, wodę lub dziurę, wraca na swoje miejsce z obłoczkiem dymu** (to zdejmuje większość ślepych zaułków) | obiekt |
| **Płyta naciskowa** (`plate`) | aktywna, gdy stoi na niej gracz albo skrzynia. Otwiera przypisane drzwi (kolor) | obiekt |
| **Drzwi / krata** (`gate`) | zamknięte, dopóki płyta, dźwignia lub klucz tego koloru ich nie otworzą | obiekt / kafel `D` |
| **Dźwignia / przełącznik** (`lever`) | przełącza się **trafieniem bananem** albo dotknięciem, zmienia stan drzwi, mostów lub platform | obiekt |
| **Klucz i zamek** (`key`, `lock`) | klucz leci za małpą i otwiera zamek kolorem. W 2P klucz niesie ten, kto go podniósł | obiekt |
| **Kruchy blok** (`crack`) | pęka od banana (nie od ciosu małpy), robi przejście. Można wysadzić też beczką | kafel `C` |
| **Beczka z prochem / bomba** (`barrel`) | pchana jak skrzynia, wybucha od banana i niszczy kruche bloki w promieniu 2 kafli (też rani małpę, jeśli stoi blisko) | obiekt |
| **Spadający głaz** (`boulder`) | styl Boulder Dash: spada, gdy pod nim znika kafel, miażdży wrogów (nie małpy: małpa dostaje tylko obrażenie), blokuje przejście, gdy leży | obiekt |
| **Kopalna ziemia** (`dirt`) | kafel, który znika, gdy się w niego **wejdzie z boku albo od góry** (jak kopanie w Boulder Dash; samo „od góry” nie wystarcza, bo głaz leży na ziemi i nie da się jej dotknąć z góry). Pozwala wydrążyć tunel i spuścić głaz | kafel `d` |
| **Teleport** (`warp`) | parami, przerzuca gracza i skrzynię, kolorami (wzór: Robbo) | obiekt |
| **Magnes** (`magnet`) | przyciąga skrzynie z żelaza w linii prostej. Można go włączyć dźwignią, używany w jaskini i w wieży | obiekt |
| **Lód i ślizg** | kafle, na których skrzynia i małpa się ślizgają do zderzenia z ścianą (zagadki z pchnięciem) | kafel `i` |
| **Zapadająca się platforma** | rozpada się po sekundzie po wejściu. Używa jej też podgra ortografii | obiekt |
| **Działo z kremem** (`cannon`) | wzór: działka laserowe z Robbo. Co ok. 2 s strzela poziomą wstęgą kremu (zapowiedź: lufa błyska). Trafienie zabiera kawałek tortu, wstęgę zatrzymuje skrzynia, beczka i ściana | obiekt |
| **Orzech** (`nut`) | wzór: śruby z Robbo. Kilka orzechów w pokoju, a wyjście (drzwi) otwiera się, gdy zebrane są wszystkie | obiekt |
| **Pływanie skrzyń** | skrzynia wepchnięta do wody pływa po powierzchni jak platforma. **Banan trafiony w pływającą skrzynię popycha ją o kafel** (tylko w wodzie, na lądzie banan skrzyń nie rusza) | zasada |

**Co bierzemy z Robbo, a czego nie.** Robbo to gra z Atari 8-bit (1989, Janusz Pelc): robot zbiera śruby na ekranach pełnych skrzyń, bomb, magnesów, teleportów, kluczy i działek, a potem odlatuje kapsułą. Bierzemy to, co daje „aha!”: pchanie skrzyń, klucze i drzwi, teleporty, magnesy, bomby z reakcją łańcuchową, działka (jako cień do zasłonięcia), zbieranie wszystkich „śrub” przed wyjściem (u nas orzechy). **Nie bierzemy:** ruchów turowych (u nas czas rzeczywisty i skok), ograniczonej amunicji, wrogów-oczu i nietoperzy ani ślepych uliczek bez wyjścia.

**Wzorce i wskazówki projektowe (liczby oparte na fizyce gry):** skok dosięga ok. 2,7 kafla w górę i ok. 3,5 kafla w dal (`JUMP_V` −4,7, `GRAV` 0,25, `RUN` 1,5). Mur 3-kafelkowy jest więc za wysoki na skok, ale z jedną skrzynią (1 + 2,7) już się da; mur 4-kafelkowy wymaga dwóch skrzyń (stosu). Pchanie skrzyni idzie z połową prędkości biegu (ok. 0,35 s na kafel). **Ruch** w opisach poniżej to jedno ciągłe pchnięcie (dowolna liczba kafli), nie jeden kafel.

**Legenda szkiców** (widok z boku, jeden znak = kafel; szkice są poglądowe, dokładne wymiary wyjdą z poziomu i z testu rozwiązalności): `#` ściana, `.` pusto, `@` start małpy, `B` skrzynia, `P` płyta, `D` brama, `>` wyjście, `C` kruchy blok, `o` beczka, `O` głaz, `d` ziemia, `i` lód, `T` teleport, `^` kolce, `~` woda, `G` prezent, `K` klucz, `Z` zamek.

#### Poziom 3 (Dżungla: Prosta Ścieżka, `jungle-1`) — wprowadzenie: jedna skrzynia

**Pokój 1 „Schodek” (trasa główna, 1 ruch).** Mur 3 kafle, jedna skrzynia. Przepchnij ją pod mur, wejdź na nią i skocz.
```
.......................
............##.........
............##.........
.@....B.....##....>....
#######################
```

#### Poziom 4 (Plaża: Bananowa Zatoka) — skrzynia i płyta

**Pokój 2 „Zrzut na płytę” (trasa główna, 1 ruch).** Skrzynia stoi na półce; zepchnięta z krawędzi spada na płytę i trzyma bramę otwartą. Uczy, że skrzynia ma grawitację i że płyta „trzyma”, dopóki coś na niej leży.
```
.......................
.@.B........D..........
######......D..........
######P.....D...>......
#######################
```

#### Poziom 5 (Plaża: Fala za Falą) — pierwszy pokój opcjonalny

**Pokój 3 „Piętrowy mur” (opcjonalny, prezent, 3 ruchy).** Mur 4 kafle, dwie skrzynie. Pierwszą przepchnij pod mur, druga leży na półce nad nią: zepchnij ją z półki tak, żeby spadła na pierwszą (stos), wejdź po stosie i skocz. Półkę trzeba postawić tak, aby sama nie dawała dostępu do szczytu muru (inaczej stos jest zbędny; sprawdza to test).

#### Poziom 6 (Miasto: Neonowy Deszcz) — banan jako narzędzie

**Pokój 4 „Most z bumerangu” (trasa główna, 1 rzut).** Za przepaścią szerokości 6 kafli wisi dźwignia. Rzuć banan z krawędzi: bumerang trafia w dźwignię i wysuwa most, a potem wraca do ręki. Uczy, że banan to narzędzie.

#### Poziom 7 (Miasto: Dachy)

**Pokój 5 „Płyta pod schodkiem” (opcjonalny, prezent, 2 ruchy).** Półka 3 kafle wysoka stoi samotnie, na niej druga skrzynia. Obie płyty są ukryte w układzie: płyta A leży tuż pod prawą ścianą półki, płyta B pod jej lewą krawędzią, a brama otwiera się, gdy obie są wciśnięte. Pierwszą skrzynię pchasz na płytę A: ona jest jednocześnie schodkiem. Wchodzisz po niej na półkę i zrzucasz drugą skrzynię z lewej krawędzi na płytę B. Brama się otwiera. „Aha!”: schodek i płyta to jedna skrzynia.

#### Poziom 8 (Jaskinia: Echo Kolców) — kruche bloki, beczki, głazy

**Pokój 6 „Wysadzanie” (trasa główna, 2 ruchy + rzut).** Przejście zamyka mur z kruchych bloków (3 kafle wysokości, 2 grubości). Beczkę dopchnij do muru, cofnij się co najmniej 3 kafle (wybuch rani w promieniu 2, wsparte kolcami za plecami, żeby nie dało się stać blisko) i trafij ją bananem.
```
.......................
...........CC..........
...........CC..........
.@....o....CC.......>..
#######################
```

**Pokój 7 „Zapalnik” (opcjonalny, prezent, 3 ruchy + rzut).** Cztery beczki stoją co 3 kafle, a wybuch sięga na 2 i podpala sąsiada. Dosuń dwie środkowe o kafel, żeby ogień przeszedł po łańcuchu aż do muru na końcu, i podpal pierwszą z bezpiecznej półki. Wersja z ironią: jedna z beczek stoi na kruchym bloku, który ma spaść do kolców przed czasem, więc kolejność dosuwania ma znaczenie.

**Pokój 8 „Głaz na płytę” (trasa główna, 2 ruchy).** Boulder Dash: głaz leży na ziemi nad szybem, na dnie szybu jest płyta zamykająca bramę. Wejdź z boku do ziemi pod głazem (kopiesz), a głaz spada na płytę i ją przygniata. Głaz zostaje na stałe, więc brama pozostaje otwarta. *Wariant ze zrzutem na wroga (jamnik w wąskim korytarzu) wymaga decyzji, patrz „Do rozstrzygnięcia”.*

#### Poziom 9 (Jaskinia: Niska Woda) — lód, woda, magnes; kubizm przestawia „płaszczyzny”

**Pokój 9 „Ślizg do płyty” (trasa główna, 2 ruchy).** Korytarz z lodem: skrzynia pchnięta jedzie aż do ściany. Płyta leży 2 kafle przed ścianą, więc jedna skrzynia ją mija. Najpierw wepchnij w kąt pierwszą skrzynię (ogranicznik), druga zatrzyma się na niej, czyli dokładnie na płycie. Wzór: Sokoban na lodzie.

**Pokój 10 „Tratwa” (opcjonalny, prezent, 3 ruchy + 2 rzuty).** Woda 7 kafli szerokości (skok ma 3,5), na drugim brzegu leży prezent. Wepchnij skrzynię do wody, popchnij ją bananem o kilka kafli, wejdź na nią, wepchnij drugą i tak zrób drugi „kamień”. Skrzynie pływają tylko na wodzie i nie toną (patrz słownik); wepchnięta za daleko znika w kącie i wraca na miejsce.

**Pokój 11 „Magnes” (opcjonalny, 1 dźwignia + 1 ruch).** Żelazna skrzynia leży za kolcami, magnes wisi nad płytą po drugiej stronie. Dźwignia (banan) włącza magnes, skrzynia leci po linii prostej nad kolcami na płytę. Gdy na drodze stoi kruchy blok, trzeba go wysadzić (zagadka z beczką jako dodatek).

#### Poziom 10 (Wieża: Schody Torciakowe) — łączenie technik

**Pokój 12 „Teleporty” (trasa główna, 2 ruchy).** Dwie pary teleportów (niebieska i czerwona). Skrzynia wepchnięta w niebieski wylatuje po drugiej stronie muru, na płytę. Małpa też się teleportuje, więc robi się z tego szybka droga: po wciśnięciu płyty wchodzisz w czerwony i wychodzisz za bramą. Uwaga: teleport nie przenosi dwóch skrzyń naraz.

**Pokój 13 „Klucze w kolejności” (opcjonalny, złoty kawałek tortu, 3 ruchy).** Trzy klucze (żółty, czerwony, żółty), trzy zamki. Żółty klucz otwiera pierwsze drzwi, za nimi czerwony, który otwiera drugie drzwi, za nimi drugi żółty i wyjście. Trzecie, „wabikowe” drzwi żółte stoją na widoku i otwierają pustą wnękę: jeśli zużyjesz tam pierwszy klucz, pokój staje się ślepym zaułkiem i po 3 sekundach zaczyna się od nowa (patrz „Wykrywanie ślepego zaułka”). Klucz jest jednorazowy. Ten pokój pokazuje, że „błąd” to normalna część zagadki, a nie kara.

**Pokój 14 „Działo z kremem” (opcjonalny, prezent, 1 ruch).** Korytarz 12 kafli, na końcu działo strzela co 2 s wstęgą kremu. Skrzynia jest tarczą: pchaj ją przed sobą (ona zasłania małpę) aż do dźwigni, której nie widać zza krawędzi. Trafienie boli (kawałek tortu), więc ruch musi być szybki i równy. Wzór: lasery z Robbo.

**Pokój 15 „Pokój Torcika” (opcjonalny, złoty kawałek tortu + prezent, 6 ruchów).** Finałowa zagadka pokoju: trzy orzechy (po jednym za płytę, dźwignię i teleport), brama wyjściowa otwiera się, gdy zbierzesz wszystkie. Łączy skrzynię-schodek, płytę, dźwignię i teleport; nie wprowadza nowych elementów. To „pokój Robbo” w czystej formie.

**Podsumowanie rozłożenia (łamigłówki zaczynają się od poziomu 3):** poziom 3: 1 pokój (trasa), 4: 1 (trasa), 5: 1 (opcjonalny), 6: 1 (trasa), 7: 1 (opcjonalny), 8: 3 (2 + 1), 9: 3 (1 + 2), 10: 4 (1 + 3), razem **15 pokoi**, wszystkie na trasie głównej (nie ma pokoi opcjonalnych; oznaczenia „opcjonalny” w opisach poniżej są nieaktualne). Poziomy 1–2 i 11 (boss) bez łamigłówek. **Stopniowanie:** poziomy 3–5 używają wyłącznie skrzyni, płyty i kraty (gracz uczy się pchać, spadać i stawiać skrzynię na płycie), 6–7 dokładają dźwignię na banan, 8 kruche bloki, beczki, głaz i ziemię, 9 lód, wodę i magnes, 10 teleporty, klucze i działo. Pierwsza skrzynia pojawia się więc już w trzecim poziomie, na trasie głównej, w pokoju, który da się przejść w kilka sekund, żeby nikt nie utknął na początku.

**Podpowiedź o klawiszu R.** Gdy gracz spędzi ok. 40 s (2400 klatek) w pokoju albo do 5 kafli przed nim, a pokój nie jest rozwiązany i gracz jeszcze nie użył R, na 7 s pojawia się plansza „Zacięło się? Przytrzymaj klawisz R: pokój od nowa” (na dotyku: „przycisk R”). Podpowiedź wraca co minutę pobytu. Na dotyku w nierozwiązanym pokoju widać przycisk **R** (lewy bok ekranu).

**Nagrody i zapis.** Pokoje nie dają osobnej nagrody (nie ma już pokoi opcjonalnych); prezent stojący w pokoju to zwykły prezent poziomu. Zapis: `lv[id].puz[pokój] = { done, resets }`, a prezenty liczą się do tej samej sumy co z poziomów i podgier. Pokoje na trasie głównej nagrody nie dają.

**Wykrywanie ślepego zaułka (automatyczny reset).**
- **Definicja:** stan pokoju (pozycje skrzyń, beczek, głazów, stan płyt, drzwi, kluczy i dźwigni, plus pole, na którym stoi małpa), z którego **żadna sekwencja ruchów nie prowadzi do wyjścia lub nagrody**. Chodzi też o uwięzioną małpę (np. wykopała się do dołu bez drogi powrotnej) i o skrzynię zasłaniającą jedyne przejście.
- **Jak:** każdy pokój ma w danych **graf stanów** liczony przez solver z testu rozwiązalności (`js/puzzle/puzzle.js`, ten sam kod w grze i w teście). Po każdej **zmianie**, która się „ustabilizowała” (skrzynia przestała spadać, beczka wybuchła, klucz użyty, głaz spadł, ziemia wykopana), gra sprawdza stan jednym przeszukaniem w głąb; nie liczy co klatkę. Solver używa tego samego modelu ruchu co `tests/level_kit.js` (skok ok. 2,7 kafla w górę i 3,5 w dal), więc „da się dojść” znaczy to samo w grze i w teście.
- **Ostrożność:** detektor odpala **tylko wtedy, gdy ma pewność** (przeszukanie przeszło całą przestrzeń stanów i nie znalazło rozwiązania). Przy przekroczeniu limitu stanów (np. 200 tys.) gra uznaje stan za „możliwy do rozwiązania” i zostawia R. Test pilnuje, że żaden poprawny stan nie jest uznany za ślepy zaułek, a każdy ślepy jest wykryty.
- **Kiedy tylko w pokoju:** sprawdzenie działa, gdy co najmniej jedna małpa jest w strefie pokoju (24 kafle). Jeśli gracze wyjdą z pokoju, stan zostaje; po powrocie (lub po „Spacji” po game over) pokój jest zerowany, jeśli był w ślepym zaułku, a nierozwiązany pokój wraca do stanu początkowego (reguła powyżej).
- **Komunikat i odliczanie:** w chwili wykrycia u góry ekranu pojawia się napis **„To był ślepy zaułek! Za chwilę zaczynamy od nowa”** (kolor i ramka jak plansze podgier, bez czerwieni i bez dźwięku obrażeń). Przez **3 sekundy (180 klatek)** gra toczy się dalej, żeby gracz zobaczył, co poszło nie tak (skrzynię w kącie, zamknięte drzwi). Po 3 sekundach: **przejście do ostatniego checkpointu** jak po respawnie (`Game.respawn`), krótki efekt dymu u źródła i u celu, pokój wraca do stanu początkowego. W 2P przenoszeni są **obaj** gracze (gumka `tetherPlayers` wciąga drugiego i tak).
- **Anulowanie:** odliczanie przerywa się, jeśli gracz sam wciśnie R albo wyjdzie z pokoju przed upływem 3 sekund. Pauza zatrzymuje licznik. Śmierć gracza w trakcie odliczania działa jak zwykły respawn (pokój i tak wraca do stanu początkowego), więc nie ma podwójnego przeniesienia.
- **Bez kary:** brak utraty tortu, brak wpisu „porażka” w zapisie, czas poziomu nie jest cofany, prezenty i orzechy zebrane poza pokojem zostają. Licznik prób pokoju (`lv[id].puz[pokój].resets`) rośnie, ale służy tylko statystyce i ewentualnej podpowiedzi.
- **Podpowiedź po 2 resetach:** po drugim resecie tego samego pokoju w jednej sesji gra pokazuje krótką podpowiedź („Spróbuj najpierw przepchnąć skrzynię pod mur”) pod komunikatem; po czwartym dodatkowo zaznacza miejsce, gdzie ma stanąć skrzynia (jak w podgrach „po dwóch błędach gra podpowiada”).
- **Test:** `tests/puzzle.test.js` przechodzi wszystkie osiągalne stany każdego pokoju (przeszukanie wszerz po pchnięciach) i sprawdza trzy rzeczy: (1) rozwiązanie istnieje ze stanu początkowego, (2) stan ślepy wywołuje komunikat, a po 180 klatkach gracz jest na checkpoincie z pokojem w stanie początkowym i bez utraty tortu, (3) stan rozwiązywalny nigdy nie wywołuje komunikatu.

**Etapy wdrożenia (propozycja).**
1. `Crate` i płyta z bramą, pokoje 1–2, przycisk R, solver w teście i **detektor ślepego zaułka z odliczaniem 3 s** (musi być od pierwszego etapu, bo bez niego pokój z jedną skrzynią może zablokować grę). Dzięki temu poziomy 3, 4 i 5 mają swoje pokoje (1, 2 i opcjonalny 3).
2. Dźwignia na banan i most (pokój 4), kruche bloki i beczki (6–7), głaz i ziemia (8).
3. Lód (9), woda i pływające skrzynie (10), magnes (11).
4. Teleporty, klucze, działo (12–14) i pokój finałowy (15).

**Do rozstrzygnięcia (decyzje Głównego Testera):**
- **Głaz a „wrogowie giną tylko od banana”:** zasada projektu zabrania skoku na głowę. Proponuję, żeby głaz **nie zabijał** (pokój 8 działa na płytę), a wersja ze zrzutem na jamnika została ewentualnie jako opcjonalny dodatek. Wcześniejszy zapis „miażdży wrogów” należy wtedy uznać za przestarzały.
- **Ziemia z boku:** kopanie wyłącznie od góry nie działa dla głazu leżącego na ziemi, więc zmieniam na „z boku lub od góry” (patrz słownik).
- **Skala:** 15 pokoi to dużo pracy przy jednym solverze. Pierwsza wersja może zawierać 7 pokoi na trasie i 3 opcjonalne (3, 7, 13), a reszta dojdzie, jeśli się spodoba.
- **Komunikat i czas:** 3 sekundy odliczania to decyzja Głównego Testera. Do potwierdzenia: czy napis ma mieć licznik („3… 2… 1…”), czy sam napis, oraz czy po resecie gra ma zachować rozwiązane już elementy w pokoju (propozycja: nie, pokój wraca do początku).
- **Czy prezenty z pokoi mają zwiększać sumę w finale** (więcej fajerwerków), czy zastępować istniejące ukryte prezenty poziomu. Propozycja: zwiększają.

**Pułapki techniczne (do uwzględnienia przy implementacji):**
- **Fizyka skrzyń** to osobny byt (`Crate`) z hitboxem na siatce kafli, ruszany po jednym kaflu, żeby nie psuć kolizji graczy (`moveBody` jest dla jednego ciała). Skrzynia na ruchomej platformie jedzie razem z nią, ale tylko w wersji pierwszej, bez łańcuchów skrzyń.
- **Restart pokoju:** `Level` trzyma kopię początkowych pozycji elementów łamigłówki (`Puzzle.reset(room)`). Po rozwiązaniu pokój zostaje rozwiązany na stałe (otwarty most, brama, zabrany prezent). Nierozwiązany pokój wraca do stanu początkowego przy każdym powrocie do checkpointu (śmierć, ślepy zaułek, R); stanu zagadki **nie zapisujemy** w checkpoincie, bo gracz po śmierci i tak startuje przed wejściem.
- **Test rozwiązalności:** prosty solver w teście (przeszukiwanie stanów na siatce) dla pokoi z skrzyniami. Nie rozwiązuje całej gry, tylko sprawdza, że istnieje sekwencja pchnięć prowadząca do wyjścia.
- **Gumka 2P** (`tetherPlayers`): łamigłówki z płytami wymagają, żeby gracze mogli się rozdzielić na kilka ekranów. Trzeba zwiększyć dozwoloną odległość w pokojach z płytą albo wyłączyć gumkę w tych pokojach.
- **Trudność dla wieku 11:** zagadki mają dawać „aha!”, a nie wymagać planowania na kilkanaście ruchów. Maksymalnie 3–4 ruchy do rozwiązania (pokój finałowy do 6).
- **Skrzynia w wąskim przejściu:** jeśli skrzyni nie da się obejść i zasłania drogę, to jest ślepy zaułek jak każdy inny (detektor odpala reset). Skrzynia, która wpadnie w kolce, wodę lub dziurę, wraca na swoje miejsce (patrz słownik), więc to nie jest zaułek.
- **Kamera i checkpoint:** na stanowisku kamera jest zablokowana (`lockCamera`), a **checkpoint stoi tuż przed wejściem do każdego pokoju** (test: najbliższy checkpoint na lewo od pokoju jest nie dalej niż 12 kafli i nie za nim). Dzięki temu przeniesienie z ślepego zaułka kończy się u wejścia, a nie kilka ekranów wcześniej.
- **Pokoje a zasady podgier:** pokój nie ma limitu czasu ani Esc po 8 s, bo nie jest podgrą: można go zostawić (wyjść na trasę) w dowolnej chwili, a nagroda jest tylko za rozwiązanie.

## 10. Boss: King Kong (poziom 11)

**Wygląd:** wielki ciemnobrązowy goryl (**King Kong**) z jasną twarzą i klatką piersiową, rysowany w kodzie (`Intro.kongSprite()` w `js/screens/intro.js`, 32×48). Sprite większy od graczy — ma „wagę" bossa. Od fazy 2 na głowie ma kolczastą koronę (dawny „kapelusz" z opisu poniżej). Ostry nie jest już bossem: pojawia się w intro i finale po stronie graczy (`Intro.ostrySprite()`).

**Arena:** szczyt Wieży Torciakowej — jeden ekran (24 × 14 kafli), trzy krótkie platformy i jedna wysoka (wiersz 4), za nim niebo z gwiazdami, księżyc i zamek ze świecami. Jedno leczenie na starcie; po drugim i czwartym śmiechu spada po jednym kawałku tortu w losowej kolumnie. Zdrowie początkowe pochodzi z zapisu (3–5), w 2P jest osobne, ataki wybierają bliższego żywego gracza. To ostatni poziom (`id: 'boss'`, `js/levels/level_11_tower.js`) z flagą `boss: true`; start: `Game.start(LEVELS.findIndex(l => l.boss), …)`.

**Zasada walki („licznik sytości", w kodzie nadal `laughs`):** Kong nie ma paska życia. Każde celne trafienie bananem go karmi, a piąte kończy walkę: najedzony Kong siada i oddaje tort. Nie „pokonujemy" go — **karmimy go** (napis HUD „Nakarm Konga bananem!", okrzyki „MNIAM!" / „UGA UGA!", bez łez po ostatnim trafieniu). Faza 1 obejmuje śmiechy 0–1, faza 2: 2–3, faza 3 („szał”): 4. Po trafieniu tylko 24 klatki śmiechu i 20 klatek nietykalności, następnie od razu nowy atak.

**Tarcza-kapelusz i okna:** banan rozśmiesza tylko po mega-lądowaniu lub rzucie, gdy nad głową świecą gwiazdki i kapelusz zmienia kolor. Poza oknem tarcza odbija banana z „dzyń” i iskrami, bez ogłuszenia. Okno fazy 1 trwa 70 klatek, fazy 2: 50 po skoku / 40 po rzucie, fazy 3: 36 / 30. Pierwsze okno pojawia się po pierwszym ataku; później po co najmniej 5/6/7 atakach w fazach 1/2/3 (najbliższy rzut lub mega-skok). Zamknięty kapelusz oznacza fałszywą okazję, nie otwarte okno. Po jednym trafieniu okno zamyka się aż do następnego cyklu. Wskok w fazie 1 również wymaga okna. Przerwy między atakami: 60/45/30 klatek; w fazie 3 deszcz nakłada się na mega-skok.

**Uczciwość uniku:** cel wachlarza zapisuje się na początku zapowiedzi; nie śledzi ostatniego ruchu gracza przy samym rzucie. Mega-skok zostawia margines przy obu ścianach, żeby nie blokować gracza w rogu. Paczki znikają przy zetknięciu z podłogą (lub po 90 klatkach); nie gromadzą się bez końca. Zrezygnowano z niebieskiej kulki nakładanej na prezent w fazie 2. Śmiech nie usuwa aktywnych zagrożeń — nie da się nim stale przerywać walki. Poza atakami Ostry stoi zamiast nieczytelnie doskakiwać pod gracza.

W fazie 1 rozśmiesza banan lub wskok na głowę (nauka). W fazach 2–3 kapelusz ma kolce: wskok odbija i kosztuje kawałek tortu, rozśmiesza wyłącznie banan.

- **Faza 1:** rzuty prezentów i mega-skoki; **faza 2:** dodatkowo niskie fale po lądowaniu i deszcz 5–8 paczek (znaczniki 40 klatek, wolne miejsce przy każdym graczu); **faza 3:** wachlarz trzech naprowadzanych prezentów, szybszy mega-skok, przywołanie 1–2 jamników na rolkach (maksymalnie dwa żywe) i przerwy około 35 klatek.
- Ataki wybierane ważoną losowością, bez dwóch identycznych z rzędu. Zapowiedź trwa co najmniej 30 klatek. Fale przeskakuje się, paczki można rozbić bananem, jamniki odpędza banan.
- Dotyk Konga i rzucanych przez niego paczek zabiera kawałek tortu. Stan walki: `Boss` w `js/actors/boss.js` (stany `walk`, `throw`, `mega`, `rain`, `summon`, `laugh`, `done`).

W trybie 2P obaj gracze mogą „doliczać śmiechy" — boss jest projektowany pod dwie osoby.

**Finał (zrobiony, `js/screens/finale.js`):** tort stoi na scenie, napis „King Kong oddaje tort!", wchodzą Curly, Prosty, jamnik, Jack Russell, żaba, jeż i papuga. Gra „Sto lat” chiptune'em (melodia G E G E G A G F E F / F D F D F G F E D E / jeszcze raz… / Niech żyje nam!), sylaby podświetlają się na dole. Potem 11 świeczek do zdmuchnięcia — każdy gracz może „pomóc” klawiszem skoku (albo Spacja / Enter); po 5 s bezczynności gasną same. Fajerwerki są tym gęstsze, im więcej prezentów w całym zapisie. Napis na planszy końcowej: **„Wszystkiego najlepszego, Ostry!”**, pod nim „Specjalne podziękowania dla szefa produkcji: Matiego” i liczba prezentów (w tym z podgier). Esc przewija śpiew i wysyp. Plansza końcowa czeka na **dowolny klawisz** (opis niżej).

**Wielki wysyp prezentów (zrobiony, etap `gifts` po `blow`):** po zdmuchnięciu świeczek **wszystkie zebrane prezenty (z poziomów i z podgier, do ok. 48) wysypują się na scenę** dla Ostrego.
- **Wysyp:** z góry ekranu spada **strumień kolorowych paczek** (liczba paczek = suma prezentów w zapisie, każda ma losowy kolor papieru i kokardki, rozmiar i obrót), odbijają się od podłogi, ścian i od siebie (prosta fizyka własna: grawitacja, odbicia, tarcie, bez bibliotek) i układają się w stos wokół tortu i Ostrego. Przy każdej paczce krótki dźwięk „plum” w tonacji melodii „Sto lat” (kolejne paczki wznoszą się po skali jak arpeggio).
- **Wielkie paczki z podgier:** prezenty z podgier (3 za każdą) są większe i złote, z kokardką w kolorze podgry, i spadają jako **trójka** z własną fanfarą.
- **Limit:** fizyka liczy najwyżej 120 paczek naraz; nadmiar „zasypuje” stos jako nieruchome paczki bez fizyki, więc liczba paczek na scenie zawsze równa się sumie prezentów.
- **Fajerwerki w trzech falach:** (1) salwa sześciu rakiet przy zdmuchnięciu ostatniej świeczki, (2) **seria do rytmu wysypu**: każda złota trójka odpala rakietę w kolorze podgry, a co ósma zwykła paczka cichą rakietę, (3) **finał z wielkim bukietem**: 12–20 rakiet naraz (liczba rośnie z liczbą prezentów), kaskada złotych „wierzb”, dwa serca i napis „11” ułożony z iskier. Przy komplecie (≥ 40 prezentów) dochodzi **złoty deszcz** i rozbłysk ekranu.
- **Czas:** wysyp ok. 8–12 s (przy małej liczbie prezentów krócej), fajerwerki ok. 10 s (600 klatek), potem plansza końcowa; fajerwerki lecą dalej w tle. Esc przyspiesza wysyp (nie wychodzi z finału).
- **Technika:** wszystko w `js/screens/finale.js`, w klatkach, losowość przez `Engine.rand`, bez `setTimeout`; cząstki fajerwerków mają limit 1600.

**Plansza końcowa (zrobiona, etap `end`):** pojawia się po fajerwerkach i **nie znika sama**. Gracz zamyka ją **dowolnym klawiszem** (klawiatura i `Engine.virtualPress`; `Engine.anyKeyHit()`), z wyjątkiem Esc. Przez pierwszą sekundę (60 klatek) po pojawieniu się napisu „Naciśnij dowolny klawisz” klawisze są ignorowane, a liczy się tylko świeże naciśnięcie, więc klawisz wciśnięty w trakcie fajerwerków jej nie zamknie. Na planszy:
- **8 dzieci** świętuje urodziny Ostrego: wchodzą z bocznych krawędzi i stają w rzędzie przed tortem i stosem prezentów. Jeden rysunek bazowy (10 × 18 px, powiększony 2×) z wariantami skóry, fryzury (krótka, jeż, długie), koloru koszulki i spodni; 4 mają kapelusze urodzinowe w różnych kolorach (warianty z `Engine.rand`). Wszystkie podskakują do rytmu, troje macha, jedno klaszcze, jedno sypie konfetti.
- **Przewijana lista zespołu** jak napisy filmowe, w pasie z półprzezroczystym ciemnym tłem po prawej stronie (nad Ostrym), płynnie w górę, w pętli (po przejściu całej listy przerwa ok. 2 s i od nowa). Dane są w tablicy `TEAM` na górze `finale.js`: „Zespół”, potem pary nagłówek/nazwisko: Główny tester / Mati, Junior tester / Gabi, Główny developer / Agent GenAI, Developerzy pomocniczy / Subagenci, na końcu „Dziękujemy za grę!”.
- Nagłówek, podziękowanie dla Matiego i liczba prezentów są na ciemnym pasie u góry, żeby były czytelne na tle fajerwerków.

*Do sprawdzenia przez słuch:* trzecia linia melodii („Jeszcze raz…”) jest zapisana z nut literowych znalezionych w sieci i mogła wyjść niedokładnie.

## 11. Mapa-tort i ekrany

1. **Ekran tytułowy** (zrobiony w stylu oryginału) — złote „CURLY” wśród pni, kolorowe „Monkey” nad animowaną wodą, małpy po bokach, wybór 1 lub 2 graczy, podpowiedź sterowania, reset zapisu pod R (potwierdzenie T/Enter). Docelowo przycisk „zacznij od nowa” przeniesie się na mapę-tort.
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
6. **Finał** — jak w §10.
7. **Extras** (za 100%) — sala fajerwerków + kostiumy dla Curly.

## 12. Pixel art — kierunek

- **Rozdzielczość ducha:** sprite'y **20×24** (Curly, Prosty; wcześniej 16×24 — poszerzone, żeby zmieścić ogon i włosy), 16×16 (żaba, JRT, papuga, jeż), 32×16 (jamnik), 32×48 (boss Ostry). Kafle 16×16. Canvas skaluje ×3 z włączonym `image-rendering: pixelated`.
- **Paleta:** ~16 kolorów globalnych + wariacja per tileset (dżungla zielenie, plaża piaski, miasto neony, jaskinia fiolety, wieża róże tortowe).
- Styl: grube kontury, czytelne sylwetki, animacje z **odgórnym priorytetem na ogon** (idle = ogon się kręci, huśtawka = ogon napięty). Ogon jest znakiem firmowym Curly — ma być czytelny w ruchu.
- **Wygląd małp (po uwagach testerów, że były „niemałpowe”):** uszy, pyszczek z jasną maską, jasny brzuch, **ogon zakręcony do góry widoczny na każdej klatce**, ciemny kontur. Curly ma czerwone futro i ciemnobrązową grzywkę z falą, Prosty pomarańczowe futro i krótką, prostą, żołnierską fryzurę (ciemnobrązowy jeżyk z płaskim czubkiem).
- Lista animacji MVP: idle, bieg (4 klatki), skok, huśtawka (2), rzut bananem (2), trafienie wroga bananem (konfetti), śmiech bossa (3), śpiewanie (finał).
- **Pipeline assetów** (kluczowe przy 3 wieczorach): sprite'y generujemy z promptami AI w stylu pixel-art i ręcznie poprawiamy detale; fallback: kafle rysowane proceduralnie w kodzie. Brudna grafika (prostokąty) w wieczorach 1–2 → podmiana na pixel art w wieczorze 3.

## 13. Audio

- **Muzyka w stylu gier z lat 80.** (zrobione): pętla chiptune 148 BPM — lead na prostokącie, bas na trójkącie, arpeggio, stopa, werbel i hi-hat, sekwencer na zegarze WebAudio. Gra tylko w trakcie rozgrywki; cichnie na tytule, intro i pauzie, respektuje M/mute.
- **Muzyka adaptacyjna** (zrobione, brzmienie niesprawdzone na słuch): im bliżej najbliższego żywego wroga (poniżej 200 px, najgęściej przy 80 px), tym szybciej (płynnie, najwyżej o 25%) i gęściej gra muzyka. Przy walce z King Kongiem i mini bossem tempo jest stałe, bojowe. Każdy typ wroga w promieniu 150 px dodaje własny motyw (najwyżej dwa naraz): jamnik — niskie długie nuty, żaba — staccato w górę, papuga — wysokie trele, jeż — kanciaste nieregularne nuty, Jack Russell — szybkie powtórki. Loopy mają osobne tempo i tonację dla dżungli (148 BPM), plaży (132), miasta (156), jaskini (120) i wieży (140). W podgrach muzyka milczy, a przy wyciszeniu (M) nic się nie dzieje.
- Chiptune WebAudio, melodie wpisane w kod (zero plików):
  - loop „dżungla" (poziomy 1–5), loop „miasto/jaskinia" (6–9), loop „wieża" (10–11),
  - **„Sto lat"** w finale (utwór tradycyjny = zero praw autorskich).
- SFX (w kodzie): skok, rzut i złapanie bumerangu, trafienie, hurt, serce, graplin, dash, checkpoint, świeczka, prezent, ciągnięcie i zatrzymanie bębna, śmiech bossa, wystrzał fajerwerku, dmuchnięcie. Brakuje osobnego „pop” balona.
- Przycisk mute w rogu — na imprezie bywa głośno.

## 14. Technologia

- Vanilla JS + Canvas 2D; struktura faktyczna: `index.html`, `js/files.js` (lista plików i kolejność ładowania), `js/core/` (`engine.js`: pętla odporna na wyjątki, wejście z klawiatury i wirtualne, `Engine.rand`/`step`/`frame`, skala, fizyka; `save.js`; `audio.js`), `js/gfx/` (`sprites.js`, `render.js`, `world.js`), `js/levels/` (`level.js` i pliki poziomów), `js/backgrounds/` (tła), `js/actors/` (`entities.js` gracze i banan, `things.js` rejestr obiektów poziomu `THINGS`, `enemies.js` wrogowie z polem `ai`, `enemy_rolldog.js`, `boss.js`), `js/screens/` (`intro.js`, `slots.js` automaty, `finale.js`, `states.js` rejestr stanów `STATES`), `js/game.js` (logika gry; stany: title, intro, play, slots, done, gameover, finale), `sw.js`. Brak `data/` i `img/` — poziomy i grafika są w kodzie.
- Poziomy jako **dane budowane w kodzie**: `build(L)` rysuje siatkę znakowych kafli generatorami `L.ground`, `L.plat`, `L.log`, `L.cliff`, `L.waterfall`, `L.spikes`, `L.water_` i `L.set` (`#` skała, `G` trawa, `B` klocek, `=` platforma jednokierunkowa, `L` kłoda (też jednokierunkowa), `W` wodospad, `^` kolce, `~` woda) plus obiekty (`L.add(...)`: `vine`, `mplat`, `slot1`/`slot2`, `checkpoint`, `heart`, `gift`, `candle`, wrogowie). Nowy typ obiektu to jeden wpis w `THINGS` (`js/actors/things.js`), nowy stan gry to wpis w `STATES`. Poziom ma własną wysokość `h` (domyślnie 14 wierszy, poziomy 1–2 mają 32) i opcjonalną flagę `boss`.
- Zapis postępu: `localStorage` + ciasteczko `curly-ostry-save` (kopia zapasowa). Pola: `v` (wersja zapisu, 2), `maxHp`, `lv[id]` (done, prezenty, `best`, `history`; `id` poziomu z `LEVEL_ORDER`; stare `l0`, `l1`, `l2` migrują), `mute`, `introSeen`. Reset zapisu: pozycja „Nowa gra” na tytule (potwierdzenie T/Enter).
- **Offline:** service worker `sw.js`, który bierze listę plików z `js/files.js`; przy dodaniu pliku JS dopisać go tylko tam i podbić `CACHE`.
- **Testy:** prawdziwy Chrome przez `playwright-core` (`npm test`, katalog `tests/`, podział tematyczny: `core`, `gameplay`, `screens`, `sw`, poziomy i `structure`; zrzuty w `tests/out/`, poza gitem). Opis procesu w `DEVELOPMENT.md`.
- **Hosting:** GitHub Pages, repo `grgzx/curly-ostry`, gałąź `master`.
- 60 FPS na laptopie z 2015; skalowanie do pełnego okna (telefon w poziomie), wirtualne wejście `Engine.virtualPress`/`virtualRelease`/`virtualTap` obsługuje przyciski dotykowe z `js/screens/touch.js`.
- Działa offline (jeden folder, można rzucić na pendrive).

## 15. Plan: 3 wieczory (historyczny — zakres jest już pełny, kolejność prac w `DEVELOPMENT.md`)

**Wieczór 1 — „Ruch i dżungla"**
Engine (pętla, fizyka z coyote time, tilemapa JSON, render), Curly + Prosty (bieg, skok, bumerang, graplin/dash), input 2 graczy na jednej klawiaturze, poziomy 1–3 w brudnej grafice (prostokąty). **Test dnia: czy huśtawka na ogonie „czuje się" dobrze — to serce gry.**

**Wieczór 2 — „Świat i zwierzaki"**
5 wrogów, poziomy 4–10 (5 tilesetów = palety), mapa-tort, HUD, zapis, muzyka + SFX, dotyk (jeśli czas). Pierwszy pixel-art tileset (dżungla) jako wzorzec.

**Wieczór 3 — „Boss i świętowanie"**
Boss King Kong (arena, 2 fazy, licznik sytości), finał „Sto lat" + zdmuchiwanie świeczek, intro (3–4 okienka, ~45 min), podmiana brudnej grafiki na pixel art, balans trudności, testy na laptopie i tablecie.

Nic nie obcinamy — realizujemy pełny zakres.

## 16. Zakres

**MVP na dzień urodzin:** ruch P1/P2 (skok, banan-bumerang, graplin, dash), balon, 5 wrogów, 11 poziomów × 5 tilesetów, boss King Kong, mapa-tort, zapis, intro, finał „Sto lat", pixel art, muzyka chiptune, tryb dotyku (nice-to-have).

**v1.1 — po urodzinach (jeśli gra „złapie"):** kostiumy, sala fajerwerków, grywalny Ostry w trybie swobodnym, portale à la Curly Monkey 2, mini-gra imprezowa.

**Out of scope (świadomie nie):** internet, konta, dłuższe cutscenki, level editor, więcej niż 11 poziomów.

## 17. Decyzje (stan na v0.3)

- zwierzaki = po prostu zwierzaki (bez imion),
- tytuł gry: **„Curly Monkey: Akcja u Ostrego"**,
- boss: **licznik śmiechu** — 3 depnięcia = 3 śmiechy = koniec walki,
- nazwa P2: **Prosty**,
- intro: **tak** — 3–4 okienka z stillami, pomiń spacja.

- ekran wewnętrzny **384×216** (16:9), skalowany całkowitą krotnością, gdy ta mieści się z zapasem (> 85% okna), a w przeciwnym razie ułamkowo do pełnego okna z zachowaniem proporcji (`image-rendering: pixelated`),
- grafika: sprite'y i kafle **rysowane w kodzie** (pixel-mapy znakowe + paleta), bez PNG,
- graplin: **auto-celowanie** na haczyki w zasięgu ~6 kafli, trzymaj Spację = zwisaj, puść = wylot z pędem,
- z oryginału dodajemy: kucanie/czołganie, drwinę, ruchome i zapadające się platformy.

## 18. Zmiany po testach (v0.4)

Zebrane wymagania zgłoszone przez testerów i wprowadzone po wydaniu pierwszej wersji. Status: ✔ zrobione, ◐ w toku, ○ do zrobienia.

| Status | Zmiana |
| --- | --- |
| ✔ | Banany to pocisk (bumerang), nie znajdźki; usunięte z trasy i z HUD |
| ✔ | Strzał: P1 lewy Shift, P2 prawy Shift; strzela też Prosty |
| ✔ | Strzelnica w wesołym miasteczku: budka `rangebooth`, widok FPS, trzy rzędy metalowych kaczek, balon z amunicją i wspólny wynik dla 2P |
| ✔ | Nagroda za wygraną strzelnicy: 5 prezentów raz na zapis, wynik podgry zapisany w `lv[id].mini.range` |
| ✔ | Mini boss: szkielet (`js/actors/miniboss.js`: brama, kopuła nad świeczką, pasek zdrowia, okno podatności, serce po 2. trafieniu, 2P) i Wielki Jamnik na poziomie `jungle-1`; 8 testów w `tests/miniboss.test.js`, pozostałe 9 mini bossów ○ |
| ✔ | Finał: spektakularny wysyp wszystkich prezentów (fizyka paczek, złote trójki z podgier, dźwięk „plum”) i fajerwerki w trzech falach |
| ✔ | Plansza końcowa czeka na dowolny klawisz (blokada ok. 1 s, Esc nie zamyka), `Engine.anyKeyHit()`; 8 dzieci i przewijana lista zespołu |
| ✔ | Klawisze: P1 banan `C`, huśtawka `V`; P2 banan `.`, huśtawka `,`, drwina `/` |
| ✔ | Graplin przeniesiony na Spację, drwina P2 na `/` (później: huśtawka P1 na `` ` ``, banan P2 na `.`, huśtawka P2 na `/`, drwina P2 na `,`) |
| ✔ | Wrogowie giną tylko od banana; skok na wroga nie zabija (dotyk boli) |
| ✔ | Przerysowane małpy: uszy, pyszczek, brzuch, widoczny ogon zakręcony do góry |
| ✔ | Fryzury: Curly — ciemna grzywka z falą, Prosty — żołnierski jeżyk |
| ✔ | Małpy i część wrogów stoją na ziemi (korekta przesunięcia sprite'ów względem hitboxa) |
| ✔ | Kawałki tortu zamiast serc (HUD i pickupy) |
| ✔ | GAME OVER po stracie wszystkich kawałków przez wszystkich graczy |
| ✔ | Upadek w przepaść kosztuje kawałek także przy ostatnim (naprawiony błąd) |
| ✔ | Licznik czasu poziomu, rekord i historia 5 wyników |
| ✔ | Muzyka chiptune w stylu lat 80., tylko w trakcie gry |
| ✔ | Pauza: wyjście do menu (Q) |
| ✔ | Intro: nowe teksty scen 1–3, scena 3 jako mapa 11 światów z dokładnie 11 świeczkami |
| ✔ | Poziom 1 przebudowany: tło dżungli z pniami i liśćmi, liany (haczyki dla obu małp), kłody, ruchome platformy, wodospady |
| ✔ | Poziom 1 ma 260 × 32 kafle i **kilka pięter** — samo bieganie w prawo nie wystarcza (test automatyczny) |
| ✔ | Po zaliczeniu poziomu 1 Spacja prowadzi do poziomu 2 |
| ✔ | Poziom 2 przebudowany: 240 × 32 kafle, kilka pięter, automaty na górnym piętrze |
| ◐ | Boss King Kong (dawniej Ostry): 5 śmiechów, 3 fazy, tarcza i okna podatności 70/50/36 klatek, śmiech 24 klatki, nakładany deszcz i fala; 10 testów bossa. Pełne `npm test`: 75/75, `npm run check` poprawne. Ocena wyglądu, dźwięku i trudności przez człowieka nadal potrzebna |
| ◐ | Ponowny pomiar bossa tym samym rozszerzonym skryptem (30 ziaren, 3 kawałki): przed zmianą bez uników 30/30 wygranych, strata 0, 12,3 s; przewidujący 30/30, strata 0, 12–18,4 s. Po zmianie bez uników 0/30, strata średnio 3,37 (z uwzględnieniem leczenia), porażka po 29,2–59,6 s; przewidujący 30/30, strata średnio 0,067, zwycięstwo po 62–76,5 s. Cele ≥70% porażek i ≥90% zwycięstw oraz czas 60–120 s osiągnięte; cel średnich strat 1–2 NIEOSIĄGNIĘTY (bot traci mniej). Bot nie zastępuje człowieka |
| ✔ | Finał „Sto lat” (`js/screens/finale.js`): śpiewany chiptune, dmuchanie 11 świeczek, fajerwerki zależne od prezentów, napisy |
| ✔ | Ekran startowy w stylu oryginału: złoty „CURLY” wśród pni, kolorowe „Monkey” nad wodą |
| ✔ | Boss przesunięty na koniec listy (poziom 11, `js/levels/level_11_tower.js`); poziomy mają stałe `id`, zapis jest wersjonowany (`v: 2`) |
| ✔ | Poziomy 3–6: Dżungla (papugi, jeże), Plaża ×2 (żaby, szybkie jamniki `rolldog`), Miasto: Dachy z tłem „Gwiaździsta noc” (`js/levels/level_03_jungle.js` … `level_06_starry.js`, `js/backgrounds/bg_beach.js`, `bg_starry.js`) |
| ✔ | Ekran startowy: menu „Kontynuuj grę” / „Nowa gra” (W S lub strzałki, Enter; potem jeden/dwóch graczy), skróty 1 i 2; Kontynuuj wznawia od pierwszego niezaliczonego poziomu, Nowa gra pyta o skasowanie postępu |
| ✔ | Po game over Spacja wraca do ostatniego checkpointu (prezenty i czas zachowane); bez checkpointu poziom startuje od początku |
| ✔ | Automat: trzy małpy wypadają w 10% ciągnięć, pierwszy gracz z trójką skacze z radości |
| ✔ | Korona liści w dżungli gęstsza i przesuwa się razem z pniami |
| ✔ | Kolce większe i widoczne (białe z czerwoną podstawą, 16 × 9 px) |
| ✔ | Poziomy 7 (Miasto: Neonowy Deszcz), 8 (Jaskinia: Echo Kolców) i 10 (Wieża: Schody Torciakowe, pionowa 48 × 120) z własnymi tłami (`bg_city`, `bg_cave`, `bg_tower`) |
| ✔ | Poziom 9 (Jaskinia: Niska Woda, tło kubistyczne `bg_cubist`), woda jaskiń w ciemnych błękitach |
| ✔ | HUD: numer poziomu i liczba zebranych świeczek (np. „Poziom 3/11 Świeczki 2/11”); jamniki ruszają łapami (dwie klatki chodu); huśtawka nie wprowadza ciała w ziemię; liny jaskini 8 obniżone, test zasięgu każdej liany |
| ✔ | Automaty „jednoręki bandyta” na poziomie 3: 2 w trybie 2P, PvP na małpy (10 ciągnięć), 1 w trybie 1P |
| ✔ | Refaktor architektury 1: rejestr obiektów poziomu `THINGS` (`js/actors/things.js`); nowy typ obiektu to jeden wpis, bez zmian w `game.js` |
| ✔ | Refaktor 2: zachowanie wroga z pola `ai` w `ENEMY_DEFS` (`walker`, `chaser`, `hopper`, `flyer`); `rolldog` to zwykły wpis, bez podmiany prototypu |
| ✔ | Refaktor 3: rejestr stanów gry `STATES` (`js/screens/states.js`); pauza jest częścią stanu `play` |
| ✔ | Refaktor 4: pętla odporna na wyjątki (błąd logowany raz na sekundę, licznik `Engine.stats`), auto-pauza po utracie fokusu lub widoczności karty, klawisze zwalniane |
| ✔ | Refaktor 5: skala ułamkowa do pełnego okna (całkowita, gdy mieści się z zapasem > 85%), `Engine.virtualPress`/`virtualRelease`; przyciski dotykowe dodane później (`js/screens/touch.js`) |
| ✔ | Refaktor 6: `Engine.frame`, `Engine.rand`/`seed` (zamiast `Math.random` w logice) i `Engine.step(n)` w testach |
| ✔ | Refaktor 7: fanfara finału liczona w klatkach, bez `setTimeout` |
| ✔ | Refaktor 8: `Level` kopiuje pola definicji przez `Object.assign` (poza `build`, `things`, `grid`); test struktury |
| ✔ | Refaktor 9: `tests/browser.test.js` podzielony na `core`, `gameplay`, `screens`, `sw` |
| ✔ | Refaktor 10: usunięty martwy kod, poprawione rozjazdy w dokumentach |
| ◐ | Motywy trasy per świat: plaża (liny, driftwood, deski, tratwy), miasto (kable, dźwigary, kratownica, windy i gondole), jaskinia (korzenie, stemple, kamienna półka, płyty), wieża (wstążki, rolady, wafel, talerzyki); dżungla bez zmian (`js/gfx/themes.js`) |
| ◐ | Muzyka adaptacyjna: tempo, gęstość i motywy zwierzaków zależne od wrogów w pobliżu, loopy per świat (`js/core/audio.js`, `tests/music.test.js`); brzmienie niesprawdzone na słuch |
| ◐ | Mapa-tort (wybór poziomu, świece, „zacznij od nowa”, dotyk) i kartki ze zdaniem zwierzaka po poziomach 1–10; wygląd widziany tylko na zrzutach, dotyk na telefonie niesprawdzony |
| ◐ | Tryb dotyku: przyciski ekranowe P1, wielodotyk, dotyk jako Spacja na ekranach i wybór 1/2 graczy (`js/screens/touch.js`, `tests/touch.test.js`); wygląd, czucie i działanie na prawdziwym telefonie niesprawdzone; w 2P przyciski ma tylko P1 |
| ◐ | Złoty kawałek tortu (poz. 2, 6–10) i balony (poz. 4, 6–9) rozstawione na poziomach; zapadające się platformy nadal do zrobienia |
| ◐ | Łamigłówki w stylu Robbo / Boulder Dash: **etap 1 zrobiony** (skrzynie, płyty, kraty, klawisz R, wykrywanie ślepego zaułka; pokoje 1–3 w poziomach 3–5). Zostają dźwignie, beczki, głazy, lód, woda, magnes, teleporty, klucze, działo (poziomy 6–10) |
| ✔ | Podgry: wyścig rowerowy (5), ortografia (2), angielski (7), tabliczka (8), strzelnica (6), kokosowa inwazja (1), ułamki (10), programowanie (3), kontynenty (9), ciągi i wzory (4); w każdej Esc (po 8 s) wychodzi bez nagrody i kary, a małpy stają po prawej wejścia; wejście włącza się samo za pierwszym razem |
| ✔ | Intro przy każdej nowej grze; animacja Ostrego (cieszy się, jest zdeterminowany, biegnie) |
| ✔ | Czytelność: ciemny pas pod HUD, panele przegranej ułamków i pasków ciągów, szyldy miasta, kolce-gwiazdki, organy kolejkowe, celebracja strzelnicy |
| ✔ | Nowe tła plaży (wyspa z latarnią, żaglówka, fale, mewy) i jaskini (kryształy, kurz, mgła); poprawka `cave-2` kol. 30–33 |
| ✔ | Oprawa kubistyczna w stylu Picassa (poziom 9, `bg_cubist`) i tło „Gwiaździsta noc” Van Gogha (poziom 7, `bg_starry`); ruchome romby-platformy z opisu „Oprawa 5” nie są zrobione; wygląd do oceny testera |

Sprzeczności z wcześniejszymi wersjami speca rozstrzygnięte w v0.4: **game over i timer jednak są** (wcześniej „zero game over, brak timera”); **depnięcie wroga już nie zabija**; **Prosty ma banan**, więc jego „deptanie” przestało być unikatem; **poziomy mają być dłuższe niż 1–3 min**.

Otwarte pytania (do testerów): czy poziomy 1–2 są wykonalne i uczciwie trudne, czy walka z bossem jest sprawiedliwa (prezenty da się unikać), czy huśtawka na ogonie i lianach dobrze czuje się w dłoni, czy wskok na głowę bossa zostaje jako druga opcja obok banana, czy melodia „Sto lat” brzmi dobrze, czy przydział podgier do poziomów (3 ortografia, 5 rowery, 7 angielski, 8 matematyka, 9 kubizm) jest dobry i czy podgry mają dawać prezent, czy kawałek tortu, czy łamigłówki mają być na trasie głównej, czy tylko opcjonalne (propozycja: proste na trasie, trudniejsze opcjonalne), oraz czy przycisk „zacznij pokój od nowa” (R) wystarczy jako zabezpieczenie przed zablokowaniem skrzyni. Szczegóły i kolejność prac: `DEVELOPMENT.md`.
