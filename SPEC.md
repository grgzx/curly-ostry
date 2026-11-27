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
- fabularny finałowy boss: **Ostry**,
- cała warstwa „urodzinowa".

## 3. Wizja w jednym zdaniu

Ostry porwał własny urodzinowy tort i uciekł na szczyt Wieży Torteśki — Curly i Prosty ścigają go przez 11 pixel-artowych światów, zbierając po drodze 11 świeczek, aż na szczycie staną twarzą w twarz z bossem: samym solenizantem.

## 4. Filary projektowe

1. **Urodzinowo przede wszystkim.** Gra jest prezentem — świętuje, nie frustruje. Miękkie respawny i gęste checkpointy; porażka (game over) jest, ale restart poziomu jest natychmiastowy.
2. **Motyw „11".** 11 poziomów = 11 świeczek. Wszystko, co da się policzyć, ma być 11.
3. **Jeden wieczór gry.** ~45 min total, można przerwać i wrócić (localStorage).
4. **Zabawa na imprezie.** Tryb 2-osobowy na jednej klawiaturze: Ostry + brat/kolega/wujek grają razem, reszta ogląda i podpowiada.
5. **Bootleg charm.** 8-bitowy pixel art, kręcone ogony i poczucie „gry z plug&play" — ale zrobione starannie i z sercem.

## 5. Fabuła

Ostry (11 lat) nachodzi wielka chciwość: tort z 11 świeczkami ma być **tylko jego**. Porywa tortownicę i ucieka na szczyt Wieży Torteśki, a świeczki sypią się mu po drodze po 11 światach.

Curly (a z nim Prosty) rusza w pościg: zbiera świece i prezenty, odpędza bananami zwierzaki, które Ostry „rekrutował" do obrony tortu. Na szczycie czeka boss fight — nie brutalny, ale rozśmieszający. Po przegranej Ostry siada i śmieje się do łez, tort wraca na stół, wszyscy śpiewają „Sto lat", a Ostry zdmuchuje 11 świeczek (gracze mu „pomagają" zdmuchiwać — interakcja w finale).

> Solenizant jest finałowym bossem we własnej grze. To jego przywilej urodzinowy.

## 6. Pętla rozgrywki

1. Wybór poziomu z mapy-tortu (każda świeczka = poziom).
2. Biegniesz przez krótki poziom (1–3 min): skok, rzut bananem, huśtawka na ogonie i lianach, zbieranie prezentów. Na górze ekranu leci czas poziomu.
3. Koniec poziomu = odzyskana świeczka (zapala się na mapie-torcie). Ekran wyniku pokazuje czas, rekord i 5 ostatnich wyników.
4. Bonus: ukryte prezenty (100% = fajerwerki w finale).
5. Po 11 poziomach: boss Ostry + wielka scena urodzinowa.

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
- **Złoty kawałek tortu** (w kodzie: `cake`) — ukryty na poziomach 3 i 6 (+1 do maksimum dla obu graczy, na stałe, zapisywane). Daje 5 kawałków od poziomu 7. *Mechanika w kodzie jest, ale na żadnym poziomie jeszcze go nie ma — do rozstawienia przy poziomach 3–10.*
- **Game over** — gdy wszyscy gracze stracą kawałki tortu. Ekran pokazuje czas; Spacja zaczyna poziom od nowa, Esc wraca do menu.
- **Czas poziomu** — licznik na górze ekranu (m:ss.cc). Rekord i 5 ostatnich wyników każdego poziomu są w zapisie i widać je na ekranie po zaliczeniu poziomu.
- W trybie 2P: gracz, który „zginął", odradza się przy partnerze po 2 s. Kamera trzyma obu; jak ktoś zostaje daleko w tyle — gumka do partnera.

### Zbieranie
- **Kawałki tortu na trasie** (w kodzie: `heart`) — podniesienie odnawia 1 kawałek (do aktualnego maksimum, 3–5). Wyglądają jak kawałek tortu, nie jak serce.
- **Banany to broń** (pocisk-bumerang), **nie znajdźki** — nie ma ich na trasie ani w liczniku.
- **Świece (11)** — cel fabularny, po jednej na koniec poziomu.
- **Prezenty** — ukryte; im więcej zebranych w całej grze, tym mocniejsze fajerwerki w finale (suma z zapisu). Plan to 3 × 11 = 33, a obecnie poziomy 1 i 2 mają po 5, więc docelową liczbę ustalimy po zrobieniu wszystkich poziomów.

### Power-up (jeden, żeby nie rozdmuchiwać zakresu)
- **Balon** — trzymanie skoku = podwójny skok na baloniku; balon pęka z komicznym „POP!". *Kod i sprite są, ale balonów nie ma jeszcze na żadnym poziomie.*

### Sterowanie

**Klawiatura (tryb 2-osobowy na jednej klawiaturze):**

| Akcja | P1 Curly | P2 Prosty |
| --- | --- | --- |
| Ruch | A / D | ← / → |
| Skok | W | ↑ |
| Kucanie / czołganie | S | ↓ |
| Rzut bananem (bumerang), obaj gracze | lewy Shift | prawy Shift |
| Graplin (Curly) / Dash (Prosty) | Spacja (trzymaj = zwisaj) | Enter |
| Drwina (easter egg, nie blokuje sterowania) | T | / |
| Pauza | Esc | Esc |
| W pauzie | Q = wyjście do menu (postęp poziomu przepada), M = dźwięk | |

Lewy i prawy Shift zostały przypisane do strzału na prośbę testerów; graplin przeszedł na Spację, a drwina P2 na `/`.

**Tryb 1-osobowy:** gra się Curlym tymi samymi klawiszami co P1; dodatkowo strzałki działają jak A/D/W/S.
**Dotyk (tablet/telefon):** wirtualne przyciski, **tylko tryb 1-osobowy**.

## 8. Wrogowie („Ochota Obronna Tortu")

Zwierzaki „zwerbowane" przez Ostrego. Nikt nie ginie — pokonany zwierzak znika w konfetti i wraca do domu. **Wszystkie pokonuje wyłącznie banan**; skok na zwierzaka go nie zabija, a dotyk boli. Nie ma już podziału na „deptalnych” i „niedeptalnych”.

| Wróg | Zachowanie | Jak go pokonać |
| --- | --- | --- |
| **Jamnik** | powolny patrol; długi, więc trudno go przeskoczyć | banan |
| **Niebieski Jack Russell** | szybki, skacze nieprzewidywalnie, goni gracza | banan |
| **Papuga** | lata sinusoidą, zrzuca **niebieskie kulki** (ukłon w stronę oryginału!) | banan |
| **Żaba** | skacze łukami w stronę gracza, przesiaduje na platformach | banan |
| **Jeż** | kolczasty; wolny, ale blokuje przejście | banan / omijanie |

Rozkład trudności: jamnik od poziomu 1 (łatwy start), papuga i jeż od 3, żaba od 4, Jack Russell od 6 (tempo). Ponieważ banan jest jedynym sposobem, poziomy mają więcej wrogów i dają mniej miejsca na bezkarne omijanie niż w v0.3.

## 9. Poziomy — 11, w 5 tilesetach (paleta-swap = tanio i klimatycznie)

| # | Nazwa robocza | Tileset | Wprowadza |
| --- | --- | --- | --- |
| 1 | Dżungla: Prosta Ścieżka | dżungla | ruch, skok, banan, jamnik, liany, kłody, wodospady, ruchome platformy |
| 2 | Dżungla: Ogonowe Huśtawki | dżungla | huśtanie na lianach i ogonie, dash (P2), **automaty „jednoręki bandyta” (easter egg)** |
| 3 | Dżungla: Skrzeczy i Kolce | dżungla | papuga, jeż |
| 4 | Plaża: Bananowa Zatoka | plaża | żaba |
| 5 | Plaża: Fala za Falą | plaża | żaba + jamnik na przewrotkach |
| 6 | Miasto: Dachy | miasto nocą | Jack Russell, ruchome platformy |
| 7 | Miasto: Neonowy Deszcz | miasto nocą | Jack Russell + papugi |
| 8 | Jaskinia: Echo Kolców | jaskinia | jeż na max, ciemniejsza paleta |
| 9 | Jaskinia: Niska Woda | jaskinia | żaby, kolce, ślizg |
| 10 | Wieża: Schody Torteśki | wieża tortu | wszyscy wrogowie, wspinaczka pionowa |
| 11 | Wieża: Szczyt | wieża tortu | **BOSS: OSTRO** |

Każdy poziom: **3–5 min** (dłuższe niż w v0.3), checkpointy numerowane co kilkadziesiąt kafli, trudność narastająca (1–3 lekko, 4–7 średnio, 8–10 wymagająco, 11 emocjonująco). Po uwagach testerów („za krótki, za łatwy”) poziom 1 ma 260 kafli szerokości i **32 wiersze wysokości** (kilka pięter, wspinaczka po kłodach i lianach); poziom 2 ma 240 × 32. Poziomy mogą mieć własną wysokość (`h`).

### Poziom 1 — wzbogacenie grafiki i elementów (zrobione)
- **Drzewa z liśćmi:** pnie w dwóch kolorach z sękami i gałęziami, korona z dużych, wielowarstwowych liści, ciemne wzgórza; wszystko rysowane w kodzie (`js/world.js`, warstwy tła z paralaksą).
- **Liany podwieszone** — haczyki, za które łapią się Curly (ogonem) i Prosty (rękami); wyglądają jak zwisające liany z liśćmi i bujają się.
- **Kłody drzew** — poziome pnie jako platformy i przeszkody.
- **Ruchome platformy** — drewniane belki jeżdżące poziomo lub pionowo, gracz jedzie razem z nimi.
- **Wodospady** — animowane kafle wody spadające z klifów.

### Poziom 2 — easter egg: automaty „jednoręki bandyta” (zrobione)
Na platformie na środkowym piętrze poziomu 2 (kafle 84 i 89, wiersz 12) stoją **automaty z małpami**:
- **Tryb 2P:** dwa automaty (czerwony dla Curly'ego, niebieski dla Prostego). Wystarczy, że **którykolwiek** gracz podejdzie i wciśnie ↓ / S, a gra przechodzi na ekran automatów dla **obu** graczy naraz — to **PvP: kto wyciągnie więcej małp**.
- **Tryb 1P:** jeden automat. Do nagrody trzeba wyciągnąć co najmniej 8 małp.
- **Zasady rundy:** każdy gracz ma **10 ciągnięć** (lewy Shift lub Spacja dla P1, prawy Shift lub Enter dla P2). Trzy bębny, symbole: małpa (30%), banan, tort, prezent, świeca. Każda małpa na bębnie = +1 do wyniku (max 3 za ciągnięcie, „JACKPOT!"). Wyciągnięte małpy układają się na dole automatu.
- **Wynik:** wygrywa więcej małp; remis = obaj wygrywają. Zwycięzca dostaje pełny tort (wszystkie kawałki), a przy co najmniej 8 małpach także **prezent** (+1 do licznika). Esc kończy rundę wcześniej. Spacja wraca do gry.
- Automaty można zagrać **raz na podejście do poziomu**; po grze są przyciemnione.

## 10. Boss: Ostry (poziom 11; tymczasowo poziom 3 w kodzie)

**Wygląd:** chłopak, **krótkie, bardzo jasne blond włosy**, na głowie klasyczna urodzinowa czapka (stożek z pomponem). Sprite większy od graczy (32×48) — ma „wagę" bossa.

**Arena:** szczyt Wieży Torteśki — jeden ekran (24 kafle), dach tortu z trzema platformami, za nim niebo z gwiazdami, księżyc i zamek ze świecami. W kodzie jest to `LEVELS[2]` z flagą `boss: true`; po dojściu poziomów 3–10 trzeba go przesunąć na koniec listy.

**Zasada walki („licznik śmiechu"):** Ostry nie ma paska życia. Wskok na głowę = Ostry parska śmiechem (1 z 3). Trzecie depnięcie = śmieje się do łez, siada i poddaje tort. Nie „pokonujemy" solenizanta — **rozśmieszamy go**.

> **Zrobione:** boss rozśmiesza się od **banana albo wskoku na głowę** (wyjątek od zasady, że skok nie zabija zwykłych wrogów). Po każdym śmiechu chwila nietykalności. Do potwierdzenia przez testerów.

- **Faza 1:** Ostry rzuca zapakowanymi prezentami, które odbijają się po arenie. Skacze, rzuca, skacze… Po każdym śmiechu ma ok. 1,5 s nietykalności.
- **Faza 2** (po 2 śmiechach): przyspiesza, dokłada **niebieskie kulki** (jak wrogowie z Curly Monkey) i robi „mega-skoki” na gracza z drżeniem ekranu.
- Dotyk Ostrego i jego prezentów zabiera kawałek tortu. Stan walki: `Boss` w `js/boss.js` (stany `walk`, `throw`, `mega`, `laugh`, `done`).

W trybie 2P obaj gracze mogą „doliczać śmiechy" — boss jest projektowany pod dwie osoby.

**Finał (zrobiony, `js/finale.js`):** tort stoi na scenie, wchodzą Curly, Prosty, jamnik, Jack Russell, żaba, jeż i papuga. Gra „Sto lat” chiptune'em (melodia G E G E G A G F E F / F D F D F G F E D E / jeszcze raz… / Niech żyje nam!), sylaby podświetlają się na dole. Potem 11 świeczek do zdmuchnięcia — każdy gracz może „pomóc” klawiszem skoku (albo Spacja / Enter); po 5 s bezczynności gasną same. Fajerwerki są tym gęstsze, im więcej prezentów w całym zapisie. Napis: **„Wszystkiego najlepszego, Ostry!”** + „Specjalne podziękowania dla szefa produkcji: Ostrego”. Esc przewija śpiew. Spacja wraca do menu.

*Do sprawdzenia przez słuch:* trzecia linia melodii („Jeszcze raz…”) jest zapisana z nut literowych znalezionych w sieci i mogła wyjść niedokładnie.

## 11. Mapa-tort i ekrany

1. **Ekran tytułowy** (zrobiony w stylu oryginału) — złote „CURLY” wśród pni, kolorowe „Monkey” nad animowaną wodą, małpy po bokach, wybór 1 lub 2 graczy, podpowiedź sterowania, reset zapisu pod R (potwierdzenie T/Enter). Docelowo przycisk „zacznij od nowa” przeniesie się na mapę-tort.
2. **Intro** (raz na zapis, Spacja/Enter dalej, Esc pomija; tekst pojawia się po literce) — 4 sceny:
   1. „Dzień urodzin Ostrego! Na gości czeka już tort z 11 świeczkami.”
   2. „Ale Ostry nagle zrobił się głodny i nie jest sobą! Tort będzie TYLKO JEGO!”
   3. „Ucieka na szczyt Wieży Torteśki, a świeczki rozsypały się po 11 światach.” — scena to **strategiczna mapa wszechświata**: 11 numerowanych planet połączonych trasą ucieczki, Ostry z tortem wędruje po trasie, a na każdy świat spada **dokładnie jedna świeczka** (razem 11, nie więcej).
   4. „Curly i Prosty ruszają w pościg. Odzyskajcie wszystkie świeczki!” (tekst roboczy, do zatwierdzenia).
3. **Mapa-tort** *(do zrobienia)* — wielki tort z 11 świeczkami; zaliczony poziom = świecąca świeca. Hover/tap: nazwa poziomu, rekord czasu, prezenty.
4. **HUD** — kawałki tortu (3–5) po bokach, czas poziomu na środku, licznik prezentów; MUTE, gdy dźwięk wyłączony. Bez licznika bananów.
   - **Pauza (Esc)** pokazuje: Esc = wróć, Q = wyjdź do menu, M = dźwięk.
   - **Ekran końca poziomu:** czas, rekord („NOWY REKORD!”), prezenty i 5 ostatnich wyników.
5. **Kartka między poziomami** — 1 zdanie od zwierzaka z tego poziomu (żartobliwe, bez imion).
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
- **Muzyka adaptacyjna** (do zrobienia): ma się dopasowywać do sytuacji — im bliżej zwierzaków, tym szybsza i gęstsza, a każdy zwierzak ma własny motyw (jamnik — ciężki, powolny, żaba — „skoczny”, papuga — wysokie trele, jeż — kanciasty itd.).
- Chiptune WebAudio, melodie wpisane w kod (zero plików):
  - loop „dżungla" (poziomy 1–5), loop „miasto/jaskinia" (6–9), loop „wieża" (10–11),
  - **„Sto lat"** w finale (utwór tradycyjny = zero praw autorskich).
- SFX (w kodzie): skok, rzut i złapanie bumerangu, trafienie, hurt, serce, graplin, dash, checkpoint, świeczka, prezent, ciągnięcie i zatrzymanie bębna, śmiech bossa, wystrzał fajerwerku, dmuchnięcie. Brakuje osobnego „pop” balona.
- Przycisk mute w rogu — na imprezie bywa głośno.

## 14. Technologia

- Vanilla JS + Canvas 2D; struktura faktyczna: `index.html`, `js/engine.js` (pętla, input, fizyka), `js/save.js`, `js/sprites.js`, `js/level.js`, `js/world.js` (ruchome platformy, liany, wodospady, tła dżungli), `js/render.js` (kamera, HUD, kafle, tło wieży, ekran tytułowy), `js/audio.js`, `js/entities.js` (gracze, banan), `js/enemies.js`, `js/intro.js`, `js/slots.js` (automaty), `js/boss.js`, `js/finale.js`, `js/game.js` (stany: title, intro, play, slots, done, gameover, finale), `sw.js`. Brak `data/` i `img/` — poziomy i grafika są w kodzie.
- Poziomy jako **tablice znaków w kodzie** (`#` skała, `G` trawa, `B` klocek, `=` platforma jednokierunkowa, `L` kłoda (też jednokierunkowa), `W` wodospad, `^` kolce, `~` woda) plus obiekty (`L.add(...)`: `vine`, `mplat`, `slot1`/`slot2`, `checkpoint`, `heart`, `gift`, `candle`, wrogowie). Poziom ma własną wysokość `h` (domyślnie 14 wierszy, poziomy 1–2 mają 32) i opcjonalną flagę `boss`.
- Zapis postępu: `localStorage` + ciasteczko `curly-ostry-save` (kopia zapasowa). Pola: `maxHp`, `l<N>` (done, prezenty, `best`, `history`; `N` to indeks poziomu od 0), `mute`, `introSeen`. Reset zapisu: R na tytule (potwierdzenie T/Enter).
- **Offline:** service worker `sw.js` z ręczną listą plików; przy dodaniu pliku JS dopisać go do `FILES` i podbić `CACHE`.
- **Testy:** prawdziwy Chrome przez `playwright-core` (`npm test`, katalog `tests/`; zrzuty w `tests/out/`, poza gitem). Opis procesu w `DEVELOPMENT.md`.
- **Hosting:** GitHub Pages, repo `grgzx/curly-ostry`, gałąź `master`.
- 60 FPS na laptopie z 2015; skalowanie pod telefon (portrait OK).
- Działa offline (jeden folder, można rzucić na pendrive).

## 15. Plan: 3 wieczory (historyczny — zakres jest już pełny, kolejność prac w `DEVELOPMENT.md`)

**Wieczór 1 — „Ruch i dżungla"**
Engine (pętla, fizyka z coyote time, tilemapa JSON, render), Curly + Prosty (bieg, skok, bumerang, graplin/dash), input 2 graczy na jednej klawiaturze, poziomy 1–3 w brudnej grafice (prostokąty). **Test dnia: czy huśtawka na ogonie „czuje się" dobrze — to serce gry.**

**Wieczór 2 — „Świat i zwierzaki"**
5 wrogów, poziomy 4–10 (5 tilesetów = palety), mapa-tort, HUD, zapis, muzyka + SFX, dotyk (jeśli czas). Pierwszy pixel-art tileset (dżungla) jako wzorzec.

**Wieczór 3 — „Boss i świętowanie"**
Boss Ostry (arena, 2 fazy, licznik śmiechu), finał „Sto lat" + zdmuchiwanie świeczek, intro (3–4 okienka, ~45 min), podmiana brudnej grafiki na pixel art, balans trudności, testy na laptopie i tablecie.

Nic nie obcinamy — realizujemy pełny zakres.

## 16. Zakres

**MVP na dzień urodzin:** ruch P1/P2 (skok, banan-bumerang, graplin, dash), balon, 5 wrogów, 11 poziomów × 5 tilesetów, boss Ostry, mapa-tort, zapis, intro, finał „Sto lat", pixel art, muzyka chiptune, tryb dotyku (nice-to-have).

**v1.1 — po urodzinach (jeśli gra „złapie"):** kostiumy, sala fajerwerków, grywalny Ostry w trybie swobodnym, portale à la Curly Monkey 2, mini-gra imprezowa.

**Out of scope (świadomie nie):** internet, konta, dłuższe cutscenki, level editor, więcej niż 11 poziomów.

## 17. Decyzje (stan na v0.3)

- zwierzaki = po prostu zwierzaki (bez imion),
- tytuł gry: **„Curly Monkey: Akcja u Ostrego"**,
- boss: **licznik śmiechu** — 3 depnięcia = 3 śmiechy = koniec walki,
- nazwa P2: **Prosty**,
- intro: **tak** — 3–4 okienka z stillami, pomiń spacja.

- ekran wewnętrzny **384×216** (16:9), skalowany całkowitymi krotnościami,
- grafika: sprite'y i kafle **rysowane w kodzie** (pixel-mapy znakowe + paleta), bez PNG,
- graplin: **auto-celowanie** na haczyki w zasięgu ~6 kafli, trzymaj Spację = zwisaj, puść = wylot z pędem,
- z oryginału dodajemy: kucanie/czołganie, drwinę, ruchome i zapadające się platformy.

## 18. Zmiany po testach (v0.4)

Zebrane wymagania zgłoszone przez testerów i wprowadzone po wydaniu pierwszej wersji. Status: ✔ zrobione, ◐ w toku, ○ do zrobienia.

| Status | Zmiana |
| --- | --- |
| ✔ | Banany to pocisk (bumerang), nie znajdźki; usunięte z trasy i z HUD |
| ✔ | Strzał: P1 lewy Shift, P2 prawy Shift; strzela też Prosty |
| ✔ | Graplin przeniesiony na Spację, drwina P2 na `/` |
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
| ✔ | Boss Ostry (testowo jako poziom 3, `js/boss.js`): trzy śmiechy od banana lub wskoku, 2 fazy, prezenty i niebieskie kulki |
| ✔ | Finał „Sto lat” (`js/finale.js`): śpiewany chiptune, dmuchanie 11 świeczek, fajerwerki zależne od prezentów, napisy |
| ✔ | Ekran startowy w stylu oryginału: złoty „CURLY” wśród pni, kolorowe „Monkey” nad wodą |
| ○ | Poziomy 3–10 w docelowych światach (plaża, miasto, jaskinia, wieża), dłuższe i wielopiętrowe; boss przesunąć na koniec jako poziom 11 |
| ✔ | Automaty „jednoręki bandyta” na poziomie 2: 2 w trybie 2P, PvP na małpy (10 ciągnięć), 1 w trybie 1P |
| ○ | Muzyka adaptacyjna: tempo i motywy zależne od wrogów w pobliżu |
| ○ | Mapa-tort (wybór poziomu, świece, „zacznij od nowa”) |
| ○ | Tryb dotyku (wirtualne przyciski, tylko 1P) |
| ○ | Złoty kawałek tortu, balony i zapadające się platformy rozstawione na poziomach (mechanika `cake`/`balloon` w kodzie jest) |
| ○ | Kartki ze zdaniem zwierzaka między poziomami |

Sprzeczności z wcześniejszymi wersjami speca rozstrzygnięte w v0.4: **game over i timer jednak są** (wcześniej „zero game over, brak timera”); **depnięcie wroga już nie zabija**; **Prosty ma banan**, więc jego „deptanie” przestało być unikatem; **poziomy mają być dłuższe niż 1–3 min**.

Otwarte pytania (do testerów): czy poziomy 1–2 są wykonalne i uczciwie trudne, czy walka z bossem jest sprawiedliwa (prezenty da się unikać), czy huśtawka na ogonie i lianach dobrze czuje się w dłoni, czy wskok na głowę bossa zostaje jako druga opcja obok banana, czy melodia „Sto lat” brzmi dobrze. Szczegóły i kolejność prac: `DEVELOPMENT.md`.
