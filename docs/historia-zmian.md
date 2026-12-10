# Historia zmian

Numer wersji to `CACHE` w `sw.js` (`curly-ostry-vNN`), a od v75 także `GAME_VERSION` w `js/files.js`, widoczny w prawym dolnym rogu ekranu startowego. Podbija go `npm run bump`, raz na istotną zmianę w `js/` lub `index.html`.

Tabela powstała z historii gita: każdy wiersz to pierwszy commit z danym numerem, a opis to temat tego commita. Numery mają luki (np. v2, v13, v17), bo część podbić weszła razem z innymi zmianami i nie ma własnego commita. Nowe wiersze dopisuj przy każdym `npm run bump`.

| Wersja | Data | Commit | Co się zmieniło |
| --- | --- | --- | --- |
| v90 | 2026-12-10 | (ten commit) | Pauza w dotyku: okrągły przycisk dźwięku w tym samym miejscu co w grze (zamiast prostokątnego „Dźwięk”) |
| v89 | 2026-12-10 | `dd04887` | R w łamigłówce odsyła też przed pokój (bez utraty premii); odświeżanie na telefonie nie przełącza pionu i poziomu, a tryb dotyku przetrwa przeładowanie; service worker omija cache HTTP, więc nowa wersja dociera od razu; tytuł na telefonie bez opisów klawiszy |
| v88 | 2026-12-09 | `c8398da` | Dźwięk na telefonie: odblokowanie audio przy pierwszym puszczeniu palca i po powrocie do karty; okrągły przycisk dźwięku pod pauzą (napis MUTE był pod przyciskami banana i huśtawki) |
| v87 | 2026-12-09 | `750f0ad` | Dotyk: własny gest pociągnięcia w dół na tytule odświeża grę (zamiast gestu przeglądarki), plik historii przemianowany na historia-zmian.md |
| v86 | 2026-12-09 | `10c2b72` | Tytuł w dotyku: przycisk „Odśwież grę” i odświeżanie pociągnięciem w dół (tylko na tytule) |
| v85 | 2026-12-09 | `688a5d6` | Telefon: instalacja na ekranie głównym (manifest, ikony), pełny ekran po pierwszym dotknięciu |
| v84 | 2026-12-09 | `7ad316d` | Pomiar wybranego trybu gry (normalny/trudny) i urządzenia (dotyk/klawiatura) |
| v83 | 2026-12-09 | `2fecba9` | Dotyk: czytelny ekran startowy, widoczne i rozłączne przyciski trybu oraz 1P/2P |
| v82 | 2026-12-09 | `b0cea15` | Dotyk: skok też wychyleniem joysticka w górę |
| v81 | 2026-12-09 | `b53ecac` | Dotyk: joystick zamiast strzałek, większe okrągłe przyciski przy krawędziach okna, pełny ekran |
| v80 | 2026-12-09 | `7a0d536` | Okrągłe monety, tryb trudny (bez checkpointu po game over), klawisz H na tytule |
| v79 | 2026-12-08 | `3240b0f` | Reset zapisu bez pustego wpisu, status v0.6 w README i DEVELOPMENT |
| v78 | 2026-12-08 | `f1b4ee4` | Poprawki po review: monety Mikołaja do portfela, brak farmienia z wrogów, reset zachowuje stroje, poziom 8 i arena klauna, szybszy sklep |
| v77 | 2026-12-08 | `7594f3e` | Podbicie wersji: sklep, monety, święta, trudniejsze łamigłówki |
| v75 | 2026-12-03 | `a131e7d` | Numer wersji w rogu ekranu startowego, bump podbija go razem z cache; bez dash w opisie klawiszy |
| v72 | 2026-12-02 | `a2188ff` | Podział dużych plików: rysowanie atlasu i invaders oraz ekran tytułowy w osobnych plikach |
| v71 | 2026-12-02 | `99793e5` | Łamigłówki: podpowiedź o klawiszu R po długim pobycie przy pokoju, przycisk R na dotyku; cache v71 |
| v70 | 2026-12-02 | `2a2edd2` | Teleporty: detektor ślepego zaułka widzi portale (solver przenosi skrzynię i małpę), krata sięga sufitu pokoju, test; cache v70 |
| v69 | 2026-12-02 | `e4d8e50` | Poziom 10: korytarz pod areną nie budzi Cukiernika (wyzwalacz sprawdza też wiersz areny), kamera nie przeskakuje; cache v69 |
| v68 | 2026-12-02 | `9e97e04` | Wszystkie łamigłówki obowiązkowe (bez obejść, brute-force w testach), pokoje Klucze i Pokój Torcika w poz. 10, pliki w js/puzzle/; podgry tylko na żądanie (↓/S), nagroda 5 prezentów; cache v68 |
| v67 | 2026-12-02 | `3722769` | Łamigłówki, etapy 2-3 (do testów ręcznych): dźwignia i most, beczki i kruche bloki, głaz i ziemia, lód i pływające skrzynie, magnes, teleporty, klucze, działo, orzechy; pokoje w poziomach 6-10 (bez kluczy i Pokoju Torcika); cache v67 |
| v66 | 2026-12-02 | `96f6016` | Łamigłówki, etap 1: skrzynie, płyty, kraty, R, wykrywanie ślepego zaułka, solver; pokoje w poziomach 3–5; tabliczka: szerszy rozstaw bąbli; karta jamnika; cache v66 |
| v64 | 2026-12-02 | `db3eade` | Ostry: wyraźniejsze dymki z ikoną i okno „TERAZ!”; SPEC: łamigłówki w stylu Robbo (15 pokoi, wykrywanie ślepego zaułka); cache v64 |
| v63 | 2026-12-02 | `f860263` | Podgry: samoczynne wejście tylko na ziemi, skok z rozbiegu je omija; dokumentacja, cache v63 |
| v62 | 2026-11-29 | `241f273` | Ostry stoi po lewej (nie zasłania go boss), dymek mieści się na ekranie; dokumentacja, cache v62 |
| v61 | 2026-11-29 | `4f2d1d7` | Jack Russell większy (20×14 zamiast 16×11, hitbox 18×14), cache v61 |
| v60 | 2026-11-29 | `d2c65b0` | Jack Russell przerysowany: biały pysk, uszy, cztery łapy, zadarty ogon (przestaje wyglądać jak szczur), cache v60 |
| v59 | 2026-11-29 | `bbbe742` | Cukiernik łagodniejszy, dokumenty bossów, cache v59 |
| v58 | 2026-11-29 | `eb1391c` | Automaty na poziom 3, wejście do podgier samo, Esc po 8 s, klaun jeździ w obie strony, zwierzaki stoją na podłodze |
| v57 | 2026-11-29 | `6375ea5` | Scalenie: tryb dotyku; wybór graczy nie zasłania napisu; dokumenty; cache v57 |
| v55 | 2026-11-28 | `5607101` | Dokumenty: muzyka adaptacyjna; cache v55 |
| v54 | 2026-11-28 | `a471cf6` | Intro: Ostry tylko lekko zły i zdeterminowany, bez „Biedny”; cache v54 |
| v53 | 2026-11-28 | `731c693` | Intro przy każdej nowej grze; dokumenty: statusy podgier, ścieżki, progi; cache v53 |
| v52 | 2026-11-28 | `9080607` | Cache v52 |
| v51 | 2026-11-28 | `3e52c66` | Esc wychodzi z podgry, małpy stają po prawej wejścia; animacja Ostrego w intro; cache v51 |
| v50 | 2026-11-28 | `82267bf` | Ukryty start: pomija intro, działa z klawiatury numerycznej; cache v50 |
| v49 | 2026-11-28 | `6631bdc` | Fabuła: tort porywa King Kong, Curly i Prosty pomagają Ostremu; nowy boss, intro i teksty |
| v48 | 2026-11-28 | `607962f` | Cache v48: tabliczka, angielski, kontynenty wg nowych zasad podgier |
| v47 | 2026-11-28 | `c2a2fe8` | Cache v47: strzelnica, wyścig, ortografia wg nowych zasad; skróty motywów pod headless shell |
| v46 | 2026-11-28 | `8272c19` | Cache v46: ułamki i Space Invaders |
| v45 | 2026-11-28 | `9851b8d` | Cache v45: ciągi i wzory; .gitignore łapie też dowiązanie node_modules |
| v44 | 2026-11-28 | `d623e59` | Cache v44: programowanie małpy |
| v43 | 2026-11-28 | `6f1f0dd` | Ukryty start od wybranego poziomu (L, numer poziomu, liczba graczy), kontynenty i Kocur, cache v43 |
| v42 | 2026-11-28 | `3d0dceb` | Angielskie słówka: czytelniejsze litery i komunikaty, cache v42 |
| v41 | 2026-11-28 | `02b9d1a` | Cache v41: Cukiernik |
| v40 | 2026-11-28 | `7282ba0` | Cache v40: wyścig rowerowy |
| v39 | 2026-11-28 | `fc38bf9` | Neony w tle miasta: prawdziwe napisy zamiast kresek, cache v39 |
| v38 | 2026-11-28 | `7f14511` | Cache v38: Krab Gigant |
| v37 | 2026-11-28 | `1a81da3` | Dyktando: czytelniejsze napisy, cache v37 (Asteroids, ortografia, Nietoperz) |
| v36 | 2026-11-28 | `00e0e0e` | Cache v36: Żabi Król, Goryl, tabliczka mnożenia |
| v35 | 2026-11-28 | `c8f7141` | Cache v35 po scaleniu trzech mini bossów |
| v34 | 2026-11-28 | `c3381bc` | HUD: napis o poziomie i świeczkach w prawym rogu, cache v34 |
| v32 | 2026-11-28 | `cbf8386` | Huśtawka nie wchodzi w ziemię, HUD z numerem poziomu i świeczkami, jamniki ruszają łapami, niższe liany w jaskini, cache v32 |
| v31 | 2026-11-28 | `face9d4` | Nowa kolejność poziomów od najłatwiejszego: pliki, testy, dokumentacja, cache v31 |
| v30 | 2026-11-28 | `5b0556d` | Cache v30 po scaleniu finału i nowym jamniku |
| v29 | 2026-11-28 | `14b5f3c` | Cache v29 po scaleniu bossa |
| v28 | 2026-11-28 | `f910dbe` | Cache v28 po scaleniu motywów |
| v27 | 2026-11-28 | `4a5b0ff` | Scalenie strzelnicy, cache v27 |
| v26 | 2026-11-28 | `f4e1da3` | Nowe klawisze (P1: C/V, P2: ./,/drwina na /), spec strzelnicy, nagrody za podgry i wysyp prezentów w finale, cache v26 |
| v25 | 2026-11-28 | `5919056` | Złoty tort nie zapisuje się przed końcem poziomu, retry zachowuje zdrowie, tło tytułu zeruje Camera.y |
| v23 | 2026-11-28 | `e4e0322` | Poziom 10: ostatni stopień schodów nie wchodzi pod półkę szczytu |
| v22 | 2026-11-28 | `8ded499` | Poziom 9 scalony; woda jaskiń w ciemnych błękitach; cache v22 |
| v20 | 2026-11-28 | `2002d79` | Poziomy 7, 8, 10 scalone; nazwa Wieża: Schody Torciakowe; cache v20; dokumentacja |
| v19 | 2026-11-28 | `d016718` | Ekran startowy: mniejsze logo Curly Monkey, większy napis Akcja u Ostrego |
| v18 | 2026-11-28 | `0a591ea` | Menu startowe Kontynuuj/Nowa gra, większe kolce, gęstsza korona liści, powrót do checkpointu po game over, 10% na trzy małpy w automacie |
| v16 | 2026-11-28 | `a2904c0` | Zmiana nazwy: Wieża Torciakowa, cache v16 |
| v15 | 2026-11-28 | `5468352` | Szkielety poziomów 7-10, wspólny zestaw testu poziomów (tests/level_kit.js), tło bg_cubist, cache v15 |
| v14 | 2026-11-27 | `7e8abfa` | Struktura: podkatalogi js/ (core, gfx, levels, backgrounds, actors, screens), jeden poziom na plik level_<nr>_<tło>.js, enemy_rolldog.js, test nazw |
| v12 | 2026-11-27 | `b4e48a5` | Architektura: jedna lista plików (js/files.js), stałe id poziomów, wersja zapisu z migracją, test struktury |
| v11 | 2026-11-27 | `6fb9dc4` | Finał: akompaniament do Sto lat (bas, akordy, perkusja, fanfary), linki w md bez gołych URL |
| v10 | 2026-11-27 | `a92e7ea` | Nowe klawisze: huśtawka P1 na `, P2 banan na . i huśtawka na /, drwina P2 na , |
| v9 | 2026-11-27 | `2c4e641` | Poziomy w osobnych plikach, rejestr teł per świat, boss jako ostatni poziom |
| v8 | 2026-11-27 | `6e0d1de` | Korona dżungli: spiczaste, pochylone liście zamiast poziomych owali; liście na lianach zwisają wzdłuż liany |
| v7 | 2026-11-27 | `b1dd2e6` | Poziom 2 wielopiętrowy, boss Ostry, finał Sto lat, nowy ekran startowy |
| v6 | 2026-11-27 | `fef1814` | Automaty z małpami na poziomie 2 (2P: PvP, 1P: jeden automat), spec i README |
| v5 | 2026-11-27 | `9217b81` | Poziom 1 przebudowany: 32 wiersze, kilka pięter, liany, kłody, ruchome platformy, wodospady; nowe tło dżungli; przejście do poziomu 2 |
| v4 | 2026-11-27 | `ab5b744` | Muzyka chiptune, wyjście z pauzy do menu, nowe teksty intro i mapa światów, fryzury małp, poziom 2, spec v0.4 |
| v3 | 2026-11-27 | `ab67edf` | Intro, game over, czas poziomu, nowe sterowanie, nowe małpy z ogonami |
| v1 | 2026-11-27 | `d434ef7` | Curly Monkey: Akcja u Ostrego - pierwsza wersja gry |
