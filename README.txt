PANEL ZWROTNIC — ROCO z21 START + LENZ LS100

WYMAGANIA
- Node.js 18 lub nowszy
- Komputer i z21 w tej samej sieci LAN
- z21 start: LAN sterowanie musi być odblokowane w razie blokady

INSTALACJA
1. Rozpakuj ZIP.
2. Otwórz terminal w katalogu projektu.
3. Wykonaj: npm install
4. Uruchom: npm start
5. Na komputerze otwórz: http://localhost:3000
6. Na tablecie w tej samej sieci otwórz: http://ADRES_IP_KOMPUTERA:3000

KONFIGURACJA
Domyślny adres z21: 192.168.0.111
Port UDP z21 LAN: 21105
Numery zwrotnic w panelu: 1–4
Port HTTP: 3000

Zmiana IP centrali:
Windows PowerShell:
$env:Z21_IP="192.168.0.111"; npm start

Linux/macOS:
Z21_IP=192.168.0.111 npm start

UWAGI TECHNICZNE
- Mapowanie użyte w projekcie: numer zwrotnicy Roco 1 -> FAdr 0, 2 -> FAdr 1 itd.
  Sprawdź zgodność adresów LS100 z konfiguracją swojej centrali.
- Panel wysyła LAN_X_SET_TURNOUT i żąda LAN_X_GET_TURNOUT_INFO.
- Stan „lokalny” to ostatnie polecenie wysłane przez panel.
- Stan „z21” to informacja otrzymana z centrali. Nie jest to gwarantowany pomiar
  fizycznego położenia iglic ani bezpośredni odczyt wejść R/S dekodera LS100.
- Napęd Tillig i jego styki pomocnicze wymagają osobnego, poprawnego podłączenia
  polaryzacji krzyżownicy zgodnie z instrukcją napędu.
- Wyjście A/B może być odwrotne względem nazewnictwa toru. Sprawdź na jednej
  zwrotnicy i w razie potrzeby zamień kierunki w instalacji lub kodzie.
- Jedno kliknięcie wysyła jeden ciągły impuls: z21 podaje polecenie na tor bez przerwy
  przez PULSE_MS (domyślnie 1000 ms), po czym panel je wyłącza (LAN_X_SET_TURNOUT z Q=0).
  Tryb Q=0 jest celowy: w trybie z kolejką (Q=1) z21 wysyła polecenie na tor tylko 4 razy,
  więc LS100 (fabrycznie impuls ok. 0,1 s) tylko szarpie napędem, a PULSE_MS nic nie zmienia.
- Czas impulsu zmienisz zmienną PULSE_MS (np. $env:PULSE_MS="1500"; npm start).
  Jeśli napęd nie dochodzi do końca, zwiększ wartość; jeśli się grzeje, zmniejsz.
- Polecenia są wykonywane jedno po drugim (z21 w trybie Q=0 dopuszcza naraz tylko jedno
  aktywne wyjście), z przerwą ok. 0,25 s. Powtórne kliknięcie tego samego przycisku w trakcie
  impulsu jest ignorowane. Ctrl+C w trakcie impulsu najpierw wyłącza wyjście, potem kończy program.
  Przy awaryjnym zabiciu procesu w trakcie impulsu (Menedżer zadań, utrata zasilania komputera)
  z21 może trzymać wyjście włączone do kolejnego polecenia dla tej samej zwrotnicy.
- Otwórz port TCP 3000 w zaporze systemu dla tabletu.
- Nie testowano fizycznie z Twoją centralą i okablowaniem. Najpierw testuj
  pojedynczy napęd, bez taboru na rozjazdach.

Jeśli z21 start zgłasza blokadę sterowania LAN, odblokuj ją narzędziem
Z21 Maintenance zgodnie z instrukcją Roco.
