# Decyzje i plan historyczny

Część specyfikacji przeniesiona z `docs/spec.md` (dawne §15–17) bez zmian treści. Dokument jest **historyczny**: kolejność prac jest w `DEVELOPMENT.md`, a decyzje, które nadal obowiązują, mają odpowiedniki w `docs/spec.md` (§7, §8, §14). Niektóre zapisy z v0.3 są już nieaktualne (np. licznik śmiechu bossa „3 depnięcia”, graplin na Spacji, skala ekranu), bo późniejsze wersje je zmieniły: aktualne zasady są w `docs/spec.md` i `docs/bossowie.md`.

## Plan: 3 wieczory (historyczny — zakres jest już pełny, kolejność prac w `DEVELOPMENT.md`)

**Wieczór 1 — „Ruch i dżungla"**
Engine (pętla, fizyka z coyote time, tilemapa JSON, render), Curly + Prosty (bieg, skok, bumerang, graplin/dash), input 2 graczy na jednej klawiaturze, poziomy 1–3 w brudnej grafice (prostokąty). **Test dnia: czy huśtawka na ogonie „czuje się" dobrze — to serce gry.**

**Wieczór 2 — „Świat i zwierzaki"**
5 wrogów, poziomy 4–10 (5 tilesetów = palety), mapa-tort, HUD, zapis, muzyka + SFX, dotyk (jeśli czas). Pierwszy pixel-art tileset (dżungla) jako wzorzec.

**Wieczór 3 — „Boss i świętowanie"**
Boss King Kong (arena, 2 fazy, licznik sytości), finał „Sto lat" + zdmuchiwanie świeczek, intro (3–4 okienka, ~45 min), podmiana brudnej grafiki na pixel art, balans trudności, testy na laptopie i tablecie.

Nic nie obcinamy — realizujemy pełny zakres.

## Zakres

**MVP na dzień urodzin:** ruch P1/P2 (skok, banan-bumerang, graplin, dash), balon, 5 wrogów, 11 poziomów × 5 tilesetów, boss King Kong, mapa-tort, zapis, intro, finał „Sto lat", pixel art, muzyka chiptune, tryb dotyku (nice-to-have).

**v1.1 — po urodzinach (jeśli gra „złapie"):** kostiumy, sala fajerwerków, grywalny Ostry w trybie swobodnym, portale à la Curly Monkey 2, mini-gra imprezowa.

**Out of scope (świadomie nie):** internet, konta, dłuższe cutscenki, level editor, więcej niż 11 poziomów.

## Decyzje (stan na v0.3)

- zwierzaki = po prostu zwierzaki (bez imion),
- tytuł gry: **„Curly Monkey: Akcja u Ostrego"**,
- boss: **licznik śmiechu** — 3 depnięcia = 3 śmiechy = koniec walki,
- nazwa P2: **Prosty**,
- intro: **tak** — 3–4 okienka z stillami, pomiń spacja.

- ekran wewnętrzny **384×216** (16:9), skalowany całkowitą krotnością, gdy ta mieści się z zapasem (> 85% okna), a w przeciwnym razie ułamkowo do pełnego okna z zachowaniem proporcji (`image-rendering: pixelated`),
- grafika: sprite'y i kafle **rysowane w kodzie** (pixel-mapy znakowe + paleta), bez PNG,
- graplin: **auto-celowanie** na haczyki w zasięgu ~6 kafli, trzymaj Spację = zwisaj, puść = wylot z pędem,
- z oryginału dodajemy: kucanie/czołganie, drwinę, ruchome i zapadające się platformy.

## Pipeline assetów (dawny §12, założenie z planu 3 wieczorów)

- **Pipeline assetów** (kluczowe przy 3 wieczorach): sprite'y generujemy z promptami AI w stylu pixel-art i ręcznie poprawiamy detale; fallback: kafle rysowane proceduralnie w kodzie. Brudna grafika (prostokąty) w wieczorach 1–2 → podmiana na pixel art w wieczorze 3.

Stan faktyczny: grafika jest rysowana w kodzie (pixel-mapy znakowe plus paleta), bez PNG i bez katalogu `img/`.
