# Bossowie: mini bossy (poziomy 1–10) i King Kong (poziom 11)

Część specyfikacji przeniesiona z `docs/spec.md` bez zmian treści (indeks: `docs/spec.md` §9–10).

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
- **Wielkie paczki z podgier:** prezenty z podgier (5 za każdą, pokazywane jako złota trójka wielkich paczek) są większe i złote, z kokardką w kolorze podgry, i spadają z własną fanfarą.
- **Limit:** fizyka liczy najwyżej 120 paczek naraz; nadmiar „zasypuje” stos jako nieruchome paczki bez fizyki, więc liczba paczek na scenie zawsze równa się sumie prezentów.
- **Fajerwerki w trzech falach:** (1) salwa sześciu rakiet przy zdmuchnięciu ostatniej świeczki, (2) **seria do rytmu wysypu**: każda złota trójka odpala rakietę w kolorze podgry, a co ósma zwykła paczka cichą rakietę, (3) **finał z wielkim bukietem**: 12–20 rakiet naraz (liczba rośnie z liczbą prezentów), kaskada złotych „wierzb”, dwa serca i napis „11” ułożony z iskier. Przy komplecie (≥ 40 prezentów) dochodzi **złoty deszcz** i rozbłysk ekranu.
- **Czas:** wysyp ok. 8–12 s (przy małej liczbie prezentów krócej), fajerwerki ok. 10 s (600 klatek), potem plansza końcowa; fajerwerki lecą dalej w tle. Esc przyspiesza wysyp (nie wychodzi z finału).
- **Technika:** wszystko w `js/screens/finale.js`, w klatkach, losowość przez `Engine.rand`, bez `setTimeout`; cząstki fajerwerków mają limit 1600.

**Plansza końcowa (zrobiona, etap `end`):** pojawia się po fajerwerkach i **nie znika sama**. Gracz zamyka ją **dowolnym klawiszem** (klawiatura i `Engine.virtualPress`; `Engine.anyKeyHit()`), z wyjątkiem Esc. Przez pierwszą sekundę (60 klatek) po pojawieniu się napisu „Naciśnij dowolny klawisz” klawisze są ignorowane, a liczy się tylko świeże naciśnięcie, więc klawisz wciśnięty w trakcie fajerwerków jej nie zamknie. Na planszy:
- **8 dzieci** świętuje urodziny Ostrego: wchodzą z bocznych krawędzi i stają w rzędzie przed tortem i stosem prezentów. Jeden rysunek bazowy (10 × 18 px, powiększony 2×) z wariantami skóry, fryzury (krótka, jeż, długie), koloru koszulki i spodni; 4 mają kapelusze urodzinowe w różnych kolorach (warianty z `Engine.rand`). Wszystkie podskakują do rytmu, troje macha, jedno klaszcze, jedno sypie konfetti.
- **Przewijana lista zespołu** jak napisy filmowe, w pasie z półprzezroczystym ciemnym tłem po prawej stronie (nad Ostrym), płynnie w górę, w pętli (po przejściu całej listy przerwa ok. 2 s i od nowa). Dane są w tablicy `TEAM` na górze `finale.js`: „Zespół”, potem pary nagłówek/nazwisko: Główny tester / Mati, Junior tester / Gabi, Główny developer / Agent GenAI, Developerzy pomocniczy / Subagenci, na końcu „Dziękujemy za grę!”.
- Nagłówek, podziękowanie dla Matiego i liczba prezentów są na ciemnym pasie u góry, żeby były czytelne na tle fajerwerków.

*Do sprawdzenia przez słuch:* trzecia linia melodii („Jeszcze raz…”) jest zapisana z nut literowych znalezionych w sieci i mogła wyjść niedokładnie.
