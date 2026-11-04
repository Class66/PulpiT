# RozjazD - Sterowanie rozjazdami

## Wymagania i sprzęt

- Node.js 24 lub nowszy
- Komputer i Roco z21 w tej samej sieci LAN
  (z21 start: LAN sterowanie musi być odblokowane w razie blokady)
- Dekoder zwrotnic: Lenz Digital plus Systembausteine LS100
- Cyfrowy adapter LA010 dla każdego pojedynczego napędu Tillig 86112
- Napęd zwrotnic podmakietowy Tillig 86112

## Instalacja i uruchomienie

1. Wykonaj: `npm install`
2. Uruchom: `npm start`
3. Na komputerze otwórz: http://localhost:3000

## Konfiguracja

- Domyślny adres z21: 192.168.100.111
- Port UDP z21 LAN: 21105
- Numery zwrotnic w panelu: 1–4
- Port HTTP: 3000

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
