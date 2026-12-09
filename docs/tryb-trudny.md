# Tryb trudny

Decyzja Głównego Testera: obecna gra zostaje jako **tryb normalny**, a obok niej jest **tryb trudny**. Indeks: [spec.md](spec.md).

- **Różnica:** w trybie trudnym po game over poziom zaczyna się od początku. Checkpointy nadal działają przy upadku z `hp` większym od zera i przy śmierci jednego gracza w 2P, ale po game over (wszyscy gracze martwi) nie ma powrotu do checkpointu.
- **Skutek po game over:** poziom ładuje się od zera, czyli licznik prezentów i monet z próby, pokonani wrogowie i stan łamigłówek wracają do stanu wyjściowego (tak jak w normalnym trybie bez checkpointu).
- **Przełącznik:** klawisz `H` na ekranie tytułowym (na dotyku: widoczny przycisk „Tryb” nad menu). Wybór zapisuje się w zapisie (`hard`) i działa od następnego startu poziomu. Napis „Tryb (H): …” widać na tytule, a ekran game over w trybie trudnym podpowiada „poziom od początku”.
- **Reset zapisu:** „Zacznij od nowa” i „Nowa gra” zostawiają wybrany tryb (tak jak wyciszenie, monety i stroje).
- **Założenie:** nagrody (monety, bonus za żywotność, stroje) są takie same jak w normalnym trybie. Po game over poziom startuje od zera z licznikiem respawnów równym 0, więc bonus za żywotność można jeszcze zdobyć w nowym podejściu.
- Kod: `js/game.js` (`hard`, `retryStart`), `js/screens/title.js` (`toggleHard`, napisy), `js/screens/touch.js` (przycisk). Test: `tests/hard_mode.test.js`.
