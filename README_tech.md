# Jak to działa

### Adres zwrotnicy to numer, pod którym dekoder odbiera polecenia po torze DCC. Panel działa tak:

**1. Numer z panelu → adres w protokole z21.** Funkcja `toFadr` ([apps/server/src/z21/protocol.ts:56-59](apps/server/src/z21/protocol.ts#L56-L59)) zamienia numer 1-based, jaki widzi użytkownik, na adres 0-based, którego oczekuje z21: `FAdr = n - 1`. Zwrotnica 1 idzie jako FAdr 0, zwrotnica 2 jako FAdr 1 itd. To konwencja protokołu LAN z21, a nie coś, co wynika z sieci.

**2. Adres → pakiet DCC.** `turnoutPacket` ([apps/server/src/z21/protocol.ts:68-88](apps/server/src/z21/protocol.ts#L68-L88)) buduje komendę `0x53` (przełączenie zwrotnicy) z trzema bajtami:
- `FAdr` w dwóch bajtach (MSB, LSB),
- `DB2 = 1 0 Q 0 A 0 0 P`:
  - **A** = 1 to załącz, 0 to wyłącz,
  - **P** = 0 to wyjście 1, 1 to wyjście 2 (u Ciebie: skręt/prosto, czyli `branch`),
  - **Q** = 0, czyli wykonaj od razu. Przy Q=1 z21 wysyła impuls tylko kilka razy i LS100 odcina go po własnym czasie (ok. 0,1 s), więc `PULSE_MS` nie działa. Stąd Q=0 i osobne wysłanie wyłączenia.

**3. Po stronie dekodera.** W standardzie NMRA pakiet dla dekodera zwrotnicowego niesie adres 11-bitowy: 9 bitów adresu dekodera i 2 bity wyboru pary wyjść w obrębie dekodera, a bit P wybiera wyjście w parze. Jeden dekoder ma więc cztery pary wyjść, czyli cztery kolejne adresy zwrotnic, a każdy z tych adresów steruje jedną zwrotnicą (dwa wyjścia). W tej instalacji:
- Jest jeden LS100, który steruje czterema zwrotnicami (przez cztery adaptery LA010 i cztery napędy Tillig). Każda zwrotnica jest podłączona do innej pary wyjść tego samego dekodera.
- LS100 zajmuje grupę czterech kolejnych adresów: 1–4, 5–8, 9–12 itd. Tutaj jest ustawiony na grupę 1–4, więc zwrotnica 1 w panelu to pierwsza para wyjść, zwrotnica 4 to czwarta.
- Numer zwrotnicy w panelu musi więc odpowiadać adresowi wyjścia LS100, do którego podłączony jest dany napęd. Zamiana kabli między wyjściami zamienia zwrotnice w panelu.
- Adresy w grupie nie mogą się powtarzać w innym dekoderze. Drugi dekoder zwrotnicowy musiałby dostać inną grupę (np. 5–8).

**Co to znaczy dla konfiguracji.** Zmiana listy `TURNOUTS` w [apps/server/src/config.ts:13](apps/server/src/config.ts#L13) (lista jest wpisana w kodzie, nie ma jej w `.env`) nie przeprogramowuje dekodera. Obecna lista `[1, 2, 3, 4]` wykorzystuje wszystkie wyjścia jednego LS100. Zwrotnica 5 wymaga drugiego dekodera ustawionego na grupę 5–8. Jeśli LS100 jest ustawiony na inną grupę (np. 9–12), trzeba go przeprogramować albo zmienić numery w `TURNOUTS` (np. na `[9, 10, 11, 12]`).

Sposób ustawiania grupy adresów zweryfikuj w instrukcji Lenz LS100 i specyfikacji z21 LAN, jeśli będziesz programować dekodery.

## Hook Git (Husky)

`npm install` konfiguruje hooki Git przez Husky (skrypt `prepare`). Hook `.husky/pre-commit` przed commitem uruchamia kolejno `check:staged`, `typecheck` i `test`. Błąd któregokolwiek kroku przerywa commit.

Hook `.husky/pre-push` odrzuca push do `main` (także usunięcie tej gałęzi): wypchnij osobną gałąź i otwórz pull request. To zabezpieczenie tylko lokalne: działa po `npm install` i można je pominąć przez `git push --no-verify`.

Ten sam hook wysyła pliki Git LFS, więc bez zainstalowanego `git-lfs` push się nie powiedzie.

## Git LFS

Plik `resources/tiles.psd` (źródło grafik kafli) jest przechowywany w [Git LFS](https://git-lfs.com). Przed sklonowaniem repo lub pobraniem zmian zainstaluj Git LFS i jednorazowo uruchom `git lfs install`. Jeśli zamiast grafiki masz mały plik tekstowy zaczynający się od `version https://git-lfs.github.com/spec/v1`, pobierz właściwy plik przez `git lfs pull`.

Do budowania i uruchamiania aplikacji ten plik nie jest potrzebny. Starsze wersje sprzed przejścia na LFS zostały w zwykłej historii Gita.
