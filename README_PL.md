# PulpiT

![Pulpit Image](/images/pulpit.jpg)

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT) [![GitHub release](https://img.shields.io/github/v/release/Class66/PulpiT)](https://GitHub.com/Class66/PulpiT/releases/)

<a href="https://github.com/Class66/PulpiT/blob/main/README.md"><code>English version **HERE**</code></a><br>

Jest to aplikacja do sterowania zwrotnicami oraz podawaniem sygnałów na semafory w zależności od ustalonego przebiegu. Syganły na semaforach obsługiwane są przez zewnętrzną aplikację SemafoR.<br>

Po zadaniu wybranego przebiegu i jego zatwierdzeniu, program wysyła odpowiednie sygnały do sterownika Lenz, który ustawia wybrane zwrotnice w zadane przełożenie a następnie po ich przełożeniu wysyła odpowiedni sygnał do aplikacji SemafoR żądaniem wyświetlenia odpowiednich wskazań na semaforach.

**Uwaga**: Aby wskazania na semaforach zostały poprawnie ustawione, aplikacja SemafoR musi być wcześniej uruchomiona. Wystarczy uruchomić jej serwer - bez konieczności uruchamiania aplikacji web służącej do samego ustawiania sygnałów semaforów (UI).

## Wymagania i sprzęt

- Node.js 24 lub nowszy
- Komputer i Roco z21 w tej samej sieci LAN
  (z21 start: LAN sterowanie musi być odblokowane w razie blokady)
  - komputer nie musi być połączony z z21 kablem - wystarczy, że jest w tej samej podsieci,
    np. połączony przez Wi-Fi z tym samym routerem, do którego kablem podłączona jest z21
  - adres IP i maska podsieci komputera muszą obejmować adres z21
    (np. z21: 192.168.0.111, komputer: 192.168.0.x, maska 255.255.255.0)
  - sieć Wi-Fi nie może izolować urządzeń od siebie (tak często działają sieci dla gości)
- Dekoder zwrotnic: jeden Lenz Digital plus Systembausteine LS100 (steruje czterema zwrotnicami, adresy 1–4)
- Cyfrowy adapter LA010 dla każdego pojedynczego napędu Tillig 86112
- Napęd zwrotnic podmakietowy Tillig 86112

## Instalacja i uruchomienie

1. Wykonaj: `npm install`
2. Uruchom:
  a. `npm start` - uruchamia panel sterowania samymi zwrotnicami
  -lub-
  b. `npm run dev` - uruchamia pulpit sterowania zwrotnicami i semaforami (nowy interfejs w React, w przygotowaniu - jeszcze niepołączony z serwerem)
3. Na komputerze otwórz: http://localhost:3000

## Konfiguracja

Ustawienia podaje się w zmiennych środowiskowych. Najprościej skopiować plik `.env.example` jako `.env`
i wpisać w nim własne wartości. Zmienne ustawione w terminalu mają pierwszeństwo przed `.env`.

| Zmienna    | Znaczenie                                    | Wartość domyślna |
| ---------- | -------------------------------------------- | ---------------- |
| `Z21_IP`   | adres IP centrali z21                        | 192.168.0.111    |
| `Z21_PORT` | port UDP z21 LAN                             | 21105            |
| `PORT`     | port HTTP panelu                             | 3000             |
| `PULSE_MS` | czas zasilania napędu po kliknięciu [ms]     | 1000             |
| `GAP_MS`   | przerwa między kolejnymi zwrotnicami [ms]    | 250              |

Wartości domyślne są w pliku `src/server/config.js`. Tam też jest lista zwrotnic `TURNOUTS` (obecnie 1–4),
wpisana w kodzie. Serwer uruchamiaj z głównego katalogu projektu (`npm start`).
Kod serwera jest w katalogu `src/server/` (punkt startowy: `src/server/index.js`),
a nowy interfejs w React w `src/client/`.
Szczegóły numeracji zwrotnic i adresów DCC opisuje [README_tech.md](README_tech.md).

## Uwagi techniczne

- Mapowanie użyte w projekcie: numer zwrotnicy Roco 1 -> FAdr 0, 2 -> FAdr 1 itd.
  (Sprawdź zgodność adresów LS100 z konfiguracją swojej centrali.)
- Panel wysyła `LAN_X_SET_TURNOUT` i żąda `LAN_X_GET_TURNOUT_INFO`.
- Stan „lokalny” to ostatnie polecenie wysłane przez panel.
- Stan „z21” to informacja otrzymana z centrali. Nie jest to gwarantowany pomiar
  fizycznego położenia iglic ani bezpośredni odczyt wejść R/S dekodera LS100.
- Napęd Tillig i jego styki pomocnicze wymagają osobnego, poprawnego podłączenia
  polaryzacji krzyżownicy zgodnie z instrukcją napędu.
- Jedno kliknięcie wysyła jeden ciągły impuls: z21 podaje polecenie na tor bez przerwy
  przez `PULSE_MS` (domyślnie 1000 ms), po czym panel je wyłącza (`LAN_X_SET_TURNOUT` z Q=0).
  Tryb Q=0 jest celowy: w trybie z kolejką (Q=1) z21 wysyła polecenie na tor tylko 4 razy,
  więc LS100 (fabrycznie impuls ok. 0,1 s) tylko szarpie napędem, a `PULSE_MS` nic nie zmienia.
- Czas impulsu zmienisz zmienną `PULSE_MS` (np. `PULSE_MS=1500`).
  Jeśli napęd nie dochodzi do końca, zwiększ wartość; jeśli się grzeje, zmniejsz.
- Polecenia są wykonywane jedno po drugim (z21 w trybie Q=0 dopuszcza naraz tylko jedno
  aktywne wyjście), z przerwą ok. 0,25 s. Powtórne kliknięcie tego samego przycisku w trakcie
  impulsu jest ignorowane. Ctrl+C w trakcie impulsu najpierw wyłącza wyjście, potem kończy program.
  Przy awaryjnym zabiciu procesu w trakcie impulsu (Menedżer zadań, utrata zasilania komputera)
  z21 może trzymać wyjście włączone do kolejnego polecenia dla tej samej zwrotnicy.

Jeśli z21 Start zgłasza blokadę sterowania LAN, odblokuj ją narzędziem Z21 Maintenance zgodnie z instrukcją Roco.
