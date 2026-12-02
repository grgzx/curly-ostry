# Zmiany po testach: zrobione (✔)

Część specyfikacji przeniesiona z `SPEC.md` §18 bez zmian treści. W `SPEC.md` zostały tylko wiersze ◐ (w toku) i otwarte pytania. Status: ✔ zrobione, ◐ w toku, ○ do zrobienia.

## Wiersze ✔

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
| ✔ | Podgry: wyścig rowerowy (5), ortografia (2), angielski (7), tabliczka (8), strzelnica (6), kokosowa inwazja (1), ułamki (10), programowanie (3), kontynenty (9), ciągi i wzory (4); w każdej Esc (po 8 s) wychodzi bez nagrody i kary, a małpy stają po prawej wejścia; wejście włącza się samo za pierwszym razem |
| ✔ | Intro przy każdej nowej grze; animacja Ostrego (cieszy się, jest zdeterminowany, biegnie) |
| ✔ | Czytelność: ciemny pas pod HUD, panele przegranej ułamków i pasków ciągów, szyldy miasta, kolce-gwiazdki, organy kolejkowe, celebracja strzelnicy |
| ✔ | Nowe tła plaży (wyspa z latarnią, żaglówka, fale, mewy) i jaskini (kryształy, kurz, mgła); poprawka `cave-2` kol. 30–33 |
| ✔ | Oprawa kubistyczna w stylu Picassa (poziom 9, `bg_cubist`) i tło „Gwiaździsta noc” Van Gogha (poziom 7, `bg_starry`); ruchome romby-platformy z opisu „Oprawa 5” nie są zrobione; wygląd do oceny testera |

## Sprzeczności rozstrzygnięte

Sprzeczności z wcześniejszymi wersjami speca rozstrzygnięte w v0.4: **game over i timer jednak są** (wcześniej „zero game over, brak timera”); **depnięcie wroga już nie zabija**; **Prosty ma banan**, więc jego „deptanie” przestało być unikatem; **poziomy mają być dłuższe niż 1–3 min**.
