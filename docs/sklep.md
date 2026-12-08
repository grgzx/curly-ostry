# Monety i sklep ze strojami (v0.6)

Decyzje Głównego Testera. Indeks: [spec.md](spec.md). Rzeczy nierozstrzygnięte przez użytkownika są oznaczone jako **założenie** (do weryfikacji po wdrożeniu). Święta ([swieta.md](swieta.md)) dokładają monety zrzucane przez Mikołaja.

## Monety

- **Moneta** (w kodzie: `coin`) to nowa znajdźka, osobna od prezentów. Prezenty nadal liczą się do fajerwerków w finale i nie dają monet.
- **Na poziom 20–30 monet rozsianych na trasie** (część w trudniej dostępnych miejscach, np. nad kolcami albo w nagrodowych zakamarkach). Dotyczy poziomów 1–10; poziom 11 (King Kong) nie ma monet.
- **Monety z wrogów:** zwykły wróg trafiony bananem zostawia 1 monetę z szansą 1 do 3 (deterministycznie przez `Engine.rand`, żeby testy były powtarzalne). Mini bossy zostawiają 5 monet. Monety z wrogów nie zwiększają limitu 20–30 z trasy.
- **Bonus na koniec poziomu:** 5 monet za każdy kawałek tortu (HP) najsłabszego gracza w chwili ukończenia, **tylko jeśli nikt nie wrócił do checkpointu** (żaden `respawn`, także po upadku w przepaść ani po ślepym zaułku łamigłówki). Przy choć jednym powrocie bonus wynosi 0.
- **Moneta zebrana w poziomie liczy się dopiero po jego ukończeniu** (jak prezenty): śmierć i wyjście z poziomu gubią monety z tej próby. Po ponownym przejściu do portfela trafia tylko nadwyżka ponad dotychczasowy rekord monet poziomu (`lv[id].coinsBest`), więc powtarzanie poziomu nie pozwala „farmić”. Każdy wróg (wg miejsca w poziomie) losuje drop tylko raz na próbę: po powrocie do checkpointu wraca, ale drugi raz monety nie zostawia. **Założenie:** monety zebrane przed checkpointem i tak zostają w próbie (po respawnie nie znikają i nie pojawiają się znów).
- **HUD:** licznik monet (ikona + liczba zebranych w tym poziomie) obok licznika prezentów. Ekran końca poziomu pokazuje: „Monety: zebrane + bonus = razem” i saldo.
- **Dźwięk:** krótki „brzdęk” (SFX `coin`) przy podniesieniu, wyższy przy bonusie.
- 2P: monety zbiera każdy gracz, wszystkie idą do **jednej wspólnej puli**.

## Skiny (stroje)

- **4 pełne stroje** (poza klasycznym, który jest domyślny i darmowy): **Pirat** (100 monet), **Kowboj** (150), **Kosmonauta** (200), **Mikołaj** (250). Ceny w tablicy `Wallet.SKINS` (`js/core/wallet.js`); przy 20–30 monetach na poziom, monetach z wrogów i bonusie wychodzi 2–3 stroje na przejście całej gry.
- **Stroje są wspólne dla obu małp:** kupiony strój odblokowuje się dla Curly'ego i Prostego (jeden zakup, dwa wyglądy). Każda małpa ma **własny wybór** założonego stroju (`look.curly`, `look.prosty`), więc w 2P mogą nosić różne.
- Strój to wyłącznie wygląd: nie zmienia hitboxa, szybkości ani umiejętności (dash Prostego i hak Curly'ego działają jak zawsze). Wszystkie klatki animacji (`stand`, `run1..3`, `jump`, kierunki L i R) mają wariant dla każdego stroju. Rysunek w kodzie, bez plików graficznych, w stylu istniejących sprite'ów małp (`buildMonkey` w `js/gfx/sprites.js`).
- **Mikołaj** jest strojem „świątecznym” (czerwona czapka i płaszcz), ale można go kupić i nosić o każdej porze roku.
- Zapis: `coins` (saldo), `coinsEarned` (suma zarobiona), `skins` (lista kupionych id), `look` (`{ curly, prosty }`), `lv[id].coinsBest`. Klucze są dodatkowe, bez migracji; brak kluczy = klasyczne stroje i 0 monet.

## Ekran sklepu (stan `shop`)

- **Kiedy:** po ukończeniu każdego z poziomów 1–10, po ekranie końca poziomu i kartce, przed mapą-tortem (kolejność: koniec poziomu → kartka → **sklep** → mapa-tort). Po King Kongu (poziom 11) sklepu nie ma, od razu idzie finał.
- **Wygląd:** u góry saldo monet; w środku siatka 5 strojów (klasyczny + 4) jako podgląd postaci w pozie `stand`, pod każdym nazwa, cena albo „Kupione”/„Założony”. Po lewej podgląd Curly'ego, po prawej Prostego z aktualnie założonym strojem. Tło i muzyka jak ekrany pośrednie (wystarczy proste tło w kolorach mapy-tortu).
- **Sterowanie:** A/D lub ←/→ zmiana wybranego stroju; **Enter/Spacja** kupuje (gdy stać) albo zakłada na aktywną małpę; **Tab** przełącza, dla której małpy zakładamy strój (Curly ↔ Prosty); **Esc** albo wybór „Dalej” zamyka sklep. W 2P Tab/Enter działają dla obu. Dotyk: stuknięcie w strój wybiera, drugie stuknięcie kupuje albo zakłada; przycisk „Dalej” i „Curly/Prosty”.
- Gdy nie stać na strój, Enter odtwarza krótki dźwięk odmowy i wyświetla „Brakuje X monet”. **Sklep zawsze można pominąć** jednym klawiszem (Esc), nie jest przymusem.
- Sklep dostępny jest też z **mapy-tortu** (klawisz `K` lub przycisk „Sklep”), żeby można było wrócić do zakupów później. **Założenie.**
- Wyjście do mapy-tortu przez `CakeMap.open(game, levelIndex + 1)` (jak dotąd po kartce).
- Kod: `js/screens/shop.js` (stan `shop` w `js/screens/states.js`), rysowanie skinów w `js/gfx/skins.js`, logika portfela w `js/core/wallet.js`. Nowe pliki wpisujemy w `js/files.js`.
- **Przymierzalnia (tryb testowy):** na ekranie tytułowym klawisz `K` otwiera sklep z odblokowanymi wszystkimi strojami (bez monet, bez zapisu zakupów; w sklepie widać napis „TRYB TESTOWY”). To samo daje adres z `?skiny` (też na telefonie). Tryb trwa do odświeżenia strony i działa w grze, więc stroje można obejrzeć w poziomie. Założony strój zapisuje się w `look`, ale bez zakupu po wyjściu z trybu wraca klasyczny. Test: `tests/shop_tester.test.js`.
- Testy: `tests/shop.test.js` (zakup, brak środków, zapis, założenie per małpa, 2P, dotyk), `tests/coins.test.js` (zbieranie, drop z wrogów, bonus, brak farmienia, brak monet na bossie), test sprite'ów (każdy strój ma pełny komplet klatek, bez wyjątku przy rysowaniu).

- „Zacznij od nowa” (R na tytule/mapie) i „Nowa gra” kasują postęp w poziomach, ale zostawiają monety, kupione i założone stroje (tak jak wyciszenie).
