# Curly Ostry — specyfikacja gry (v0.3)

> Kodowa nazwa projektu: **Curly Ostry** · Tytuł gry: **Curly Monkey: Akcja u Ostrego**
> Powód powstania: **11. urodziny Ostrego** 🎂
> Budżet produkcji: **~3 wieczory**
> Status: decyzje zapadły, speca traktujemy jako plan produkcji.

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
- **bumerang** jako broń,
- banany i „gwiazdki na poziom" (u nas: świece),
- klimat 8-bitowego bootlegu — stąd pixel art.

**Wzorzec wizualny i rozgrywkowy: Curly Monkey 1** (potwierdzone na zrzutach ekranu; wiki myli numery części, więc nie sugerujemy się podpisami). Z tej gry bierzemy:
- **kolorową, czytelną grafikę z wyraźnymi, grubymi kształtami** — mała czerwona małpa, skalne klify z trawą, wielkie drzewa, wodospady,
- **inną grafikę na różnych poziomach** — każdy świat ma własny wygląd (dżungla z wodospadem, fioletowe niebo z kwiatami i klockami-monetami itd.), co pasuje do naszych 5 tilesetów,
- **serca zbierane po drodze** jako leczenie/energia (u nas: serce = odzyskany kawałek tortu), plus wyświetlane w rogu ekranu,
- platformy z klocków do zebrania/stania w powietrzu i wrogów-zwierzaki (np. fioletowy szczur, niebieski ptak),
- **numerowane checkpointy** (tabliczka z cyfrą), kamienne mury i grzybowe wieże w tle fioletowego świata, pomarańczowy grunt o łuskowatym wzorze.

Nie przejmujemy: bardzo długich etapów (nasze trwają 1–3 minuty), drwiny blokującej sterowanie i śmierci od jednego trafienia.

**Co zmieniamy świadomie:**
- ko-op 2-osobowy (oryginał był single-only — to nowość serii),
- zero karania: oryginał miał życia i pasek energii; my świętujemy — miękkie respawny, brak game over,
- fabularny finałowy boss: **Ostry**,
- cała warstwa „urodzinowa".

## 3. Wizja w jednym zdaniu

Ostry porwał własny urodzinowy tort i uciekł na szczyt Wieży Torteśki — Curly i Prosty ścigają go przez 11 pixel-artowych światów, zbierając po drodze 11 świeczek, aż na szczycie staną twarzą w twarz z bossem: samym solenizantem.

## 4. Filary projektowe

1. **Urodzinowo przede wszystkim.** Gra jest prezentem — świętuje, nie frustruje. Miękkie respawny, zero game over, check pointy gęste.
2. **Motyw „11".** 11 poziomów = 11 świeczek. Wszystko, co da się policzyć, ma być 11.
3. **Jeden wieczór gry.** ~45 min total, można przerwać i wrócić (localStorage).
4. **Zabawa na imprezie.** Tryb 2-osobowy na jednej klawiaturze: Ostry + brat/kolega/wujek grają razem, reszta ogląda i podpowiada.
5. **Bootleg charm.** 8-bitowy pixel art, kręcone ogony i poczucie „gry z plug&play" — ale zrobione starannie i z sercem.

## 5. Fabuła

Ostry (11 lat) nachodzi wielka chciwość: tort z 11 świeczkami ma być **tylko jego**. Porywa tortownicę i ucieka na szczyt Wieży Torteśki, a świeczki sypią się mu po drodze po 11 światach.

Curly (a z nim Prosty) rusza w pościg: zbiera świece, banany, omija zwierzaki, które Ostry „rekrutował" do obrony tortu. Na szczycie czeka boss fight — nie brutalny, ale rozśmieszający. Po przegranej Ostry siada i śmieje się do łez, tort wraca na stół, wszyscy śpiewają „Sto lat", a Ostry zdmuchuje 11 świeczek (gracze mu „pomagają" zdmuchiwać — interakcja w finale).

> Solenizant jest finałowym bossem we własnej grze. To jego przywilej urodzinowy.

## 6. Pętla rozgrywki

1. Wybór poziomu z mapy-tortu (każda świeczka = poziom).
2. Biegniesz przez krótki poziom (1–3 min): skok, bumerang, huśtawka na ogonie, zbieranie bananów.
3. Koniec poziomu = odzyskana świeczka (zapala się na mapie-torcie).
4. Bonus: ukryte prezenty (100% = fajerwerki w finale).
5. Po 11 poziomach: boss Ostry + wielka scena urodzinowa.

## 7. Gracze i mechaniki

### Dwa charaktery

| | **P1: Curly** | **P2: Prosty** |
| --- | --- | --- |
| Wygląd | małpa, kręcony ogon | małpa, **prosty** ogon (i grzywa do tego) |
| Bieg i skok | ✔ | ✔ |
| Atak | **bumerang** (dziedzictwo serii; leci, wraca, można złapać) | deptanie wrogów |
| Unikat | **ogon-graplin**: zaczepia o punkty i huśta się nad przepaściami | **dash**: krótki zryw w powietrzu |
| Rola | „technika" | „kozak" |

Różnica P1/P2 sprawia, że dwaj gracze nie konkurują o to samo miejsce — Curly robi drogę huśtawką, Prosty improwizuje daszem.

### Ruch (wspólny)
- Bieg i skok z coyote time i regulacją wysokości skoku (puść przycisk = krótszy skok).
- Depnięcie wroga = odbicie w górę, wrogowie znikają w konfetti.

### Zdrowie i porażki
- **Kawałki tortu (zdrowie):** na starcie **3**, maksimum **5**. Wrogowie/kolce zabierają kawałek; 0 = miękki respawn na checkpoincie, banany zostają.
- **Złoty kawałek tortu** — ukryty na poziomach 3 i 6 (+1 do maksimum dla obu graczy, na stałe, zapisywane). Daje 5 kawałków od poziomu 7.
- Brak game over, brak timera (poza areną bossa — patrz §10).
- W trybie 2P: gracz, który „zginął", odradza się przy partnerze po 2 s. Kamera trzyma obu; jak ktoś zostaje daleko w tyle — gumka do partnera.

### Zbieranie
- **Serca** — leżą na trasie; podniesienie odnawia 1 kawałek tortu (do aktualnego maksimum, 3–5).
- **Banany to broń** (bumerang), nie znajdźki. Wrogów pokonuje tylko banan, skok na wroga nie działa.
- **Czas poziomu** — licznik na HUD, rekord i 5 ostatnich wyników w zapisie.
- **Game over** — gdy wszyscy gracze stracą kawałki tortu; Spacja zaczyna poziom od nowa.
- **Świece (11)** — cel fabularny, po jednej na koniec poziomu.
- **Prezenty (3 × 11 = 33)** — ukryte; 100% odblokowuje fajerwerki w finale.

### Power-up (jeden, żeby nie rozdmuchiwać zakresu)
- **Balon** — trzymanie skoku = podwójny skok na baloniku; balon pęka z komicznym „POP!".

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

**Tryb 1-osobowy:** gra się Curlym tymi samymi klawiszami co P1; dodatkowo strzałki działają jak A/D/W/S.
**Dotyk (tablet/telefon):** wirtualne przyciski, **tylko tryb 1-osobowy**.

## 8. Wrogowie („Ochota Obronna Tortu")

Zwierzaki „zwerbowane" przez Ostrego. Nikt nie ginie — pokonany zwierzak znika w konfetti i wraca do domu.

| Wróg | Zachowanie | Jak go pokonać |
| --- | --- | --- |
| **Jamnik** | powolny patrol; długi, więc trudno go przeskoczyć | depnięcie / bumerang |
| **Niebieski Jack Russell** | szybki, skacze nieprzewidywalnie, goni gracza | depnięcie / bumerang |
| **Papuga** | lata sinusoidą, zrzuca **niebieskie kulki** (ukłon w stronę oryginału!) | bumerang |
| **Żaba** | skacze łukami w stronę gracza, przesiaduje na platformach | depnięcie |
| **Jeż** | kolczasty — **nie do deptania**; wolny, ale blokuje przejście | bumerang / omijanie |

Rozkład trudności: jamnik od poziomu 1 (łatwy start), papuga i jeż od 3 (wymagają bumerangu), żaba od 4, Jack Russell od 6 (tempo).

## 9. Poziomy — 11, w 5 tilesetach (paleta-swap = tanio i klimatycznie)

| # | Nazwa robocza | Tileset | Wprowadza |
| --- | --- | --- | --- |
| 1 | Dżungla: Prosta Ścieżka | dżungla | ruch, skok, bumerang, jamnik |
| 2 | Dżungla: Ogonowe Huśtawki | dżungla | graplin (P1) i dash (P2) |
| 3 | Dżungla: Skrzeczy i Kolce | dżungla | papuga, jeż |
| 4 | Plaża: Bananowa Zatoka | plaża | żaba |
| 5 | Plaża: Fala za Falą | plaża | żaba + jamnik na przewrotkach |
| 6 | Miasto: Dachy | miasto nocą | Jack Russell, ruchome platformy |
| 7 | Miasto: Neonowy Deszcz | miasto nocą | Jack Russell + papugi |
| 8 | Jaskinia: Echo Kolców | jaskinia | jeż na max, ciemniejsza paleta |
| 9 | Jaskinia: Niska Woda | jaskinia | żaby, kolce, ślizg |
| 10 | Wieża: Schody Torteśki | wieża tortu | wszyscy wrogowie, wspinaczka pionowa |
| 11 | Wieża: Szczyt | wieża tortu | **BOSS: OSTRO** |

Każdy poziom: 1–3 min, checkpoint w połowie, kręta trudność (1–3 lekko, 4–7 średnio, 8–10 wymagająco, 11 emocjonująco).

## 10. Boss: Ostry (poziom 11)

**Wygląd:** chłopak, **krótkie, bardzo jasne blond włosy**, na głowie klasyczna urodzinowa czapka (stożek z pomponem). Sprite większy od graczy (32×48) — ma „wagę" bossa.

**Arena:** szczyt Wieży Torteśki — płaski dach tortu, za nim niebo z gwiazdami.

**Zasada walki („licznik śmiechu"):** Ostry nie ma paska życia. Wskok na głowę = Ostry parska śmiechem (1 z 3). Trzecie depnięcie = śmieje się do łez, siada i poddaje tort. Nie „pokonujemy" solenizanta — **rozśmieszamy go**.

- **Faza 1:** Ostry rzuca zapakowanymi prezentami, które odbijają się po arenie. Skacze dwa kroki, rzuca, skacze…
- **Faza 2** (po 2 śmiechach): przyspiesza, dokłada **niebieskie kulki** (jak wrogowie z Curly Monkey), krótkie „mega-skoki" przez arenę.

W trybie 2P obaj gracze mogą „doliczać śmiechy" — boss jest projektowany pod dwie osoby.

**Finał (po wygranej):** tort wraca na stół, wszystkie postaci z gry wchodzą na scenę, „Sto lat" (chiptune, śpiewane), Ostry dmucha w świece — każdy gracz może „pomóc" przyciśnięciem klawisza skoku. Fajerwerki (mocniejsze, jeśli zebrane prezenty), napis: **„Wszystkiego najlepszego, Ostry!"** + „Specjalne podziękowania dla szefa produkcji: Ostrego".

## 11. Mapa-tort i ekrany

1. **Ekran tytułowy** — logo „Curly Monkey: Akcja u Ostrego", Curly macha ogonem, przycisk „Graj".
2. **Intro** (za pierwszym „Graj", da się pominąć spacją) — 3–4 okienka z pixel-artowymi stillami: Ostry porwa tort i ucieka na Wieżę Torteśkę, świeczki sypią się po światach, Curly i Prosty ruszają w pościg.
3. **Mapa-tort** — wielki tort z 11 świeczkami; zaliczony poziom = świecąca świeca. Hover/tap: nazwa poziomu, banany, prezenty.
4. **HUD** — banany, kawałki tortu (3–5), mini-ikona power-upu. Nic więcej.
5. **Kartka między poziomami** — 1 zdanie od zwierzaka z tego poziomu (żartobliwe, bez imion).
6. **Finał** — jak w §10.
7. **Extras** (za 100%) — sala fajerwerków + kostiumy dla Curly.

## 12. Pixel art — kierunek

- **Rozdzielczość ducha:** sprite'y 16×24 (Curly, Prosty), 16×16 (żaba, JRT, papuga, jeż), 32×16 (jamnik), 32×48 (boss Ostry). Kafle 16×16. Canvas skaluje ×3 z włączonym `image-rendering: pixelated`.
- **Paleta:** ~16 kolorów globalnych + wariacja per tileset (dżungla zielenie, plaża piaski, miasto neony, jaskinia fiolety, wieża róże tortowe).
- Styl: grube kontury, czytelne sylwetki, animacje z **odgórnym priorytetem na ogon** (idle = ogon się kręci, huśtawka = ogon napięty). Ogon jest znakiem firmowym Curly — ma być czytelny w ruchu.
- Lista animacji MVP: idle, bieg (4 klatki), skok, huśtawka (2), rzut bumerangiem (2), depnięcie wroga (konfetti), śmiech bossa (3), śpiewanie (finał).
- **Pipeline assetów** (kluczowe przy 3 wieczorach): sprite'y generujemy z promptami AI w stylu pixel-art i ręcznie poprawiamy detale; fallback: kafle rysowane proceduralnie w kodzie. Brudna grafika (prostokąty) w wieczorach 1–2 → podmiana na pixel art w wieczorze 3.

## 13. Audio

- Chiptune WebAudio, melodie wpisane w kod (zero plików):
  - loop „dżungla" (poziomy 1–5), loop „miasto/jaskinia" (6–9), loop „wieża" (10–11),
  - **„Sto lat"** w finale (utwór tradycyjny = zero praw autorskich).
- SFX: skok, lot bumerangu + powrót, „pop" balona, depnięcie („plum" + konfetti), zapalenie świeczki („fisz"), śmiech bossa.
- Przycisk mute w rogu — na imprezie bywa głośno.

## 14. Technologia

- Vanilla JS + Canvas 2D; struktura: `index.html`, `js/engine.js` (pętla, input, fizyka), `js/level.js` (tilemapy JSON), `js/render.js` (sprite'y, kamera), `js/audio.js`, `js/game.js` (stany: mapa-tort, poziom, boss, finał), `data/levels/*.json`, `img/sprites/`.
- Poziomy jako **JSON-owe tablice kafli** — projektowanie i balans bez ruszania kodu.
- Zapis postępu: localStorage; jeden przycisk „zacznij od nowa".
- 60 FPS na laptopie z 2015; skalowanie pod telefon (portrait OK).
- Działa offline (jeden folder, można rzucić na pendrive).

## 15. Plan: 3 wieczory

**Wieczór 1 — „Ruch i dżungla"**
Engine (pętla, fizyka z coyote time, tilemapa JSON, render), Curly + Prosty (bieg, skok, bumerang, graplin/dash), input 2 graczy na jednej klawiaturze, poziomy 1–3 w brudnej grafice (prostokąty). **Test dnia: czy huśtawka na ogonie „czuje się" dobrze — to serce gry.**

**Wieczór 2 — „Świat i zwierzaki"**
5 wrogów, poziomy 4–10 (5 tilesetów = palety), mapa-tort, HUD, zapis, muzyka + SFX, dotyk (jeśli czas). Pierwszy pixel-art tileset (dżungla) jako wzorzec.

**Wieczór 3 — „Boss i świętowanie"**
Boss Ostry (arena, 2 fazy, licznik śmiechu), finał „Sto lat" + zdmuchiwanie świeczek, intro (3–4 okienka, ~45 min), podmiana brudnej grafiki na pixel art, balans trudności, testy na laptopie i tablecie.

**Kolejność nożyczek** (jeśli wieczór się sypie, tniemy w tej kolejności):
1. prezenty-ukryte → out (świece i banany zostają),
2. tryb dotyku → out (zostaje klawiatura),
3. muzyka → jeden loop + SFX,
4. faza 2 bossa → boss jednofazowy.
Poziomy 11 zostają zawsze — to tanie JSON-y, a motyw „11" jest sercem gry.

## 16. Zakres

**MVP na dzień urodzin:** ruch P1/P2 (skok, bumerang, graplin, dash), balon, 5 wrogów, 11 poziomów × 5 tilesetów, boss Ostry, mapa-tort, zapis, intro, finał „Sto lat", pixel art, muzyka chiptune, tryb dotyku (nice-to-have).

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

Brak otwartych pytań — spec jest kompletny. Kolejne rozstrzygnięcia robimy przy prototypie („czy huśtawka na ogonie dobrze czuje się w dłoni").
