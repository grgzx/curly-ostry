# Testy: co sprawdzają

Lista pokrycia przeniesiona z `DEVELOPMENT.md`. Liczba testów jest nieaktualna w oryginale („139”), więc podano liczbę plików testowych: `ls tests/*.test.js | wc -l` (68 w chwili przeniesienia). Jak je uruchamiać: sekcja „Testowanie w przeglądarce” w `DEVELOPMENT.md`.

W przeglądarce testy sprawdzają m.in. (lista z czasów pierwszych plików testowych; nowsze pliki `tests/*.test.js` pokrywają poziomy, mini bossy, łamigłówki, podgry, dotyk, muzykę itd.):

- ładowanie bez błędów, rozmiar canvasu i ekran tytułowy,
- start gry, bieg, skok, bumerang (leci i wraca), pauzę i wyjście z pauzy do menu,
- dwóch graczy na jednej klawiaturze,
- zapis postępu i reset po potwierdzeniu,
- intro: pokazuje się przy nowej grze (nie przy kontynuacji), da się je pominąć i obejrzeć do końca,
- game over, czas poziomu i historię wyników,
- muzykę (gra w rozgrywce, nie na tytule i nie w pauzie),
- poziom 1 (samo bieganie w prawo go nie przechodzi) i przejście 1 → 2,
- automaty: dwa w 2P z wynikiem PvP, jeden w 1P,
- bossa (poziom `id: 'boss'`, uruchamiany przez `Game.start(LEVELS.findIndex(l => l.boss), …)`): pięć trafień-karmień King Konga, trzy fazy, kolczasta korona, deszcz i wolne kolumny, fale, jamniki, celowanie 2P, leczenie, finał, dmuchanie świeczek, fajerwerki,
- rejestrację service workera i zawartość cache,
- odporność pętli na wyjątki, auto-pauzę, skalę okna, `Engine.virtualPress` i `Engine.seed`/`step`.

Każdy test kończy się asercją, że w konsoli nie było błędów.

**Co dopisywać przy nowych funkcjach:** dla poziomu test, że się ładuje, da się go przejść do świeczki i nie ma błędów. Dla wroga test, że szkodzi i da się go pokonać bananem. Dla mechaniki test sterowania klawiszami z README.
