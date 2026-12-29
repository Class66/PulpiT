# PulpiT

![Pulpit Image](/images/pulpit.jpg)

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT) [![GitHub release](https://img.shields.io/github/v/release/Class66/PulpiT)](https://GitHub.com/Class66/PulpiT/releases/)

<a href="https://github.com/Class66/PulpiT/blob/main/README.md"><code>English version **HERE**</code></a><br>

PulpiT to pulpit nastawczy makiety kolejowej w przeglądarce. Rysujesz pulpit swojej stacji, a potem przestawiasz nim
zwrotnice, podajesz sygnały na semaforach i zamykasz przebiegi, tak jak na prawdziwej nastawni.

Zobacz na filmach, jak to działa (projektant i pulpit):

[![PulpiT Designer - creating locked shunting route](/images/designer.png)](https://www.youtube.com/watch?v=HVeBNKbdSB8)
[![PulpiT Desk - locking routes](/images/desk.png)](https://www.youtube.com/watch?v=ylIK0TLurSw)

## Menu

- [Co jest potrzebne](#co-jest-potrzebne)
- [Instalacja](#instalacja)
- [Pierwsze uruchomienie](#pierwsze-uruchomienie)
- [Twój własny pulpit](#twój-własny-pulpit)
- [Podłączenie makiety](#podłączenie-makiety)
- [Obsługa pulpitu](#obsługa-pulpitu)
- [Gdy coś nie działa](#gdy-coś-nie-działa)
- [Dla zaawansowanych](#dla-zaawansowanych)
- [Licencja](#licencja)

## Co jest potrzebne

Żeby wypróbować program, wystarczy komputer z systemem Windows, Mac lub Linux. Do sterowania makietą potrzebujesz też:

- centrali Roco z21 podłączonej do routera; komputer musi być w tej samej sieci (nie w sieci Wi-Fi dla gości),
- dekodera zwrotnic Lenz LS100 (obsługuje cztery zwrotnice),
- napędów Tillig 86112, do każdego adapter Lenz LA010,
- programu [SemafoR](https://github.com/Class66/SemafoR), jeśli chcesz sterować semaforami.

## Instalacja

1. Zainstaluj NodeJS ze strony https://nodejs.org/ (wersja oznaczona `LTS`, co najmniej 24.12).
2. Na stronie [Releases](https://github.com/Class66/PulpiT/releases) kliknij najnowszą wersję i pobierz plik
   **Source code (zip)**.
3. Rozpakuj go do wybranego folderu.
4. Otwórz ten folder, kliknij pasek adresu u góry okna, wpisz `cmd` i naciśnij Enter. Otworzy się okno konsoli.
5. Wpisz w nim kolejno dwa polecenia i poczekaj kilka minut:

   ```
   npm install
   npm run build
   ```

> Instalujesz nową wersję? Skopiuj do niej ze starej plik `apps\server\.env` i folder `apps\server\data`. Są w nich Twoje
> ustawienia i pulpit. Potem jeszcze raz uruchom `npm install` i `npm run build`.

## Pierwsze uruchomienie

W programie jest gotowy przykładowy pulpit. Wypróbuj go **przy wyłączonej centrali z21**, bo jest ustawiony pod makietę
autora.

1. W oknie konsoli wpisz:

   ```
   npm start
   ```

2. Otwórz w przeglądarce adres http://localhost:3000. Zobaczysz pulpit.

   Z innego komputera lub tabletu w tej samej sieci użyj adresu `http://<adres IP tego komputera>:3000`. Jeśli Windows
   zapyta o zaporę, zezwól tylko na sieci prywatne. Makietą może wtedy sterować każdy w tej sieci. Steruj makietą z jednego
   otwartego pulpitu naraz: dwa pulpity nie widzą nawzajem zamkniętych przebiegów.

3. Naciśnij zielony przycisk `A`. Po chwili semafor pokaże zielone światło, a tor przebiegu zaświeci się na biało.
4. Naciśnij `A` jeszcze raz, poczekaj na czerwone światło i naciśnij `Za`. Przebieg się rozwiąże.

Okno konsoli musi być otwarte przez cały czas pracy. Żeby zakończyć, naciśnij w nim **Ctrl+C**.

## Twój własny pulpit

Pulpit rysujesz w projektancie, z kostek.

1. Przy działającym `npm start` otwórz w przeglądarce adres http://localhost:3000/designer/.

2. Kliknij **New desk** i podaj rozmiar pulpitu (do 75 × 25 kostek). Później powiększysz go przyciskami **+** na jego
   brzegach, a kolumnę lub wiersz usuniesz, klikając nagłówek.

   Jeśli masz już gotowy plik układu, kliknij zamiast tego **Load from file** (później: **Options → Load desk**).
   Wczytają się kostki i nagrane przebiegi. Na początek możesz otworzyć przykładowy `apps\server\data\desk-layout.json`.
3. Przeciągaj kostki z panelu po prawej na pulpit. Żeby usunąć kostkę, przeciągnij ją poza pulpit.
4. Kliknij kostkę z semaforem, zwrotnicą lub przyciskiem i wpisz jej nazwę w polu **Symbol**. Przykład dla semafora `A` i
   tarczy manewrowej `Tm1`:

   | Kostka                           | Symbol       |
   | -------------------------------- | ------------ |
   | semafor i zielony przycisk obok  | `A`          |
   | biały przycisk (jazda manewrowa) | `Am`         |
   | przycisk sygnału zastępczego     | `SzA`        |
   | powtarzacz                       | `SpA`        |
   | tarcza manewrowa                 | `Tm1`        |
   | przycisk rozwiązania przebiegu   | `Za`, `Ztm1` |
   | zwrotnica                        | np. `1`      |

5. Nagraj przebiegi. Bez nich semafory nie przyjmą sygnału jazdy.
   1. Kliknij **Add route** (przebieg pociągowy) albo **Add shunting route** (manewrowy).
   2. Klikaj po kolei kostki toru, zaczynając od semafora, przy którym przebieg się zaczyna. Zwrotnicę ustaw czarnym
      przyciskiem, zanim klikniesz jej kostkę.
   3. Kliknij **Stop recording**, wpisz nazwę i kliknij **Save**.
6. Wybierz **Options → Save desk**. Jeśli czegoś brakuje, program pokaże listę błędów.
7. Skopiuj zapisany plik `desk-layout.json` do folderu `apps\server\data` (zastąp przykładowy) i odśwież stronę pulpitu.

> Semafor można ustawić tylko na torze poziomym lub pionowym, nie na skośnym.

## Podłączenie makiety

**Centrala z21**

1. W folderze `apps\server` skopiuj plik `.env.example` i nazwij kopię `.env`.
2. Otwórz `.env` w Notatniku i w wierszu `Z21_IP=` wpisz adres swojej centrali. Znajdziesz go w aplikacji Z21 lub w
   ustawieniach routera.
3. Zapisz plik i uruchom program ponownie. Rób tak po każdej zmianie w `.env`.

**Zwrotnice.** W plikach `turnout.json` i `turnout-routes.json` w folderze `apps\server\data` wpisz, która zwrotnica na
pulpicie to która na makiecie. [Zobacz, jak to zrobić](README_tech.md#zwrotnice-z-pulpitu).

**Semafory.** W pliku `.env` w wierszu `SEMAFOR_IP=` wpisz adres komputera z programem SemafoR, a w pliku
`apps\server\data\semafor.json` nazwy semaforów i ich sygnały. [Zobacz, jak to zrobić](README_tech.md#semafory-semafor).

> **Ważne:** te trzy pliki w folderze `data` opisują makietę autora. Zmień je, zanim włączysz centralę.

## Obsługa pulpitu

Najpierw włącz centralę z21 i program SemafoR, potem uruchom PulpiT.

1. **Na początku** naciśnij **Set default turnouts** i odczekaj ok. 5 sekund. Program nie widzi, jak naprawdę leżą
   zwrotnice, więc ustawia wszystkie od nowa. Na zwrotnicach nie może wtedy stać pociąg.
2. **Zwrotnicę** przestawia czarny przycisk.
3. **Sygnał** podaje przycisk semafora: zielony - jazda, biały - manewry, `Sz` - sygnał zastępczy. Drugie naciśnięcie
   ustawia „stój”.
4. **Przebieg** zamyka się sam po 1 s, gdy jego zwrotnice i sygnały są ustawione, i świeci na biało. Jego zwrotnic nie
   można wtedy przestawić.
5. **Przebieg z kilkoma semaforami** ustawiaj od końca: najpierw ostatni semafor, na końcu pierwszy.
6. **Żeby rozwiązać przebieg**, ustaw jego semafory na „stój” i naciśnij przycisk rozwiązania (np. `Za`).

Gdy program odrzuci naciśnięcie, nic się nie zmienia, a powód widać na górnym pasku.

## Gdy coś nie działa

| Problem                                       | Co zrobić                                                                                             |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Po wpisaniu `npm` pojawia się błąd            | Zainstaluj NodeJS i otwórz konsolę na nowo.                                                           |
| Strona pokazuje `Cannot GET /`                | Uruchom `npm run build`, potem jeszcze raz `npm start`.                                               |
| Pasek pokazuje `No route for signal A`        | Ustaw zwrotnice, rozwiąż przebieg, który przeszkadza, albo nagraj brakujący w projektancie.           |
| Pasek pokazuje `No connection to the server…` | Sprawdź, czy działa `npm start`. Przebieg zamknięty w tym czasie rozwiąż i podaj ponownie.            |
| Żadna zwrotnica nie reaguje                   | Sprawdź, czy z21 jest włączona, w tej samej sieci co komputer i czy jej adres w `.env` jest właściwy. |
| Jedna zwrotnica nie reaguje                   | Sprawdź `turnout.json` i błędy wypisane po otwarciu pulpitu.                                          |
| Zwrotnica przestawia się w złą stronę         | Zamień dwa przewody jej napędu na dekoderze.                                                          |
| Makieta nie zgadza się z pulpitem             | Naciśnij **Set default turnouts**.                                                                    |
| Napęd tylko drgnie albo nie dochodzi do końca | Zwiększ `PULSE_MS` w `.env` (np. z `1000` na `1500`). To czas zasilania napędu w milisekundach.       |
| Napęd się grzeje                              | Zmniejsz `PULSE_MS` w `.env`.                                                                         |
| Semafory nie zmieniają sygnałów               | Uruchom SemafoR przed PulpiT. Sprawdź `SEMAFOR_IP` w `.env`, `semafor.json` i zaporę.                 |
| z21 Start zgłasza blokadę sterowania LAN      | Odblokuj ją programem Z21 Maintenance według instrukcji Roco.                                         |

## Dla zaawansowanych

Wszystkie ustawienia, budowę projektu, tworzenie nowych kostek i komunikację z z21 opisuje
[README_tech.md](README_tech.md).

## Licencja

Copyright (c) Marcin Gierczak

Programu możesz używać bezpłatnie na zasadach licencji MIT: https://github.com/Class66/PulpiT/blob/main/LICENSE
