# Jak to działa

### Adres zwrotnicy to numer, pod którym dekoder odbiera polecenia po torze DCC. Panel działa tak:

**1. Numer z panelu → adres w protokole z21.** Funkcja `fadrForRocoNumber` ([server.js:55-58](server.js#L55-L58)) zamienia numer 1-based, jaki widzi użytkownik, na adres 0-based, którego oczekuje z21: `FAdr = n - 1`. Zwrotnica 1 idzie jako FAdr 0, zwrotnica 2 jako FAdr 1 itd. To konwencja protokołu LAN z21, a nie coś, co wynika z sieci.

**2. Adres → pakiet DCC.** `turnoutPacket` ([server.js:60-69](server.js#L60-L69)) buduje komendę `0x53` (przełączenie zwrotnicy) z trzema bajtami:
- `FAdr` w dwóch bajtach (MSB, LSB),
- `DB2 = 1 0 Q 0 A 0 0 P`:
  - **A** = 1 to załącz, 0 to wyłącz,
  - **P** = 0 to wyjście 1, 1 to wyjście 2 (u Ciebie: skręt/prosto, czyli `branch`),
  - **Q** = 0, czyli wykonaj od razu. Przy Q=1 z21 wysyła impuls tylko kilka razy i LS100 odcina go po własnym czasie (ok. 0,1 s), więc `PULSE_MS` nie działa. Stąd Q=0 i osobne wysłanie wyłączenia.

**3. Po stronie dekodera.** W standardzie NMRA pakiet dla dekodera zwrotnicowego niesie adres 11-bitowy: 9 bitów adresu dekodera i 2 bity wyboru pary wyjść w obrębie dekodera, a bit P wybiera wyjście w parze. Dlatego jeden adres obsługuje jedną zwrotnicę (dwa wyjścia). W praktyce:
- LS100 ustawiasz (programowaniem CV, w tym CV1/CV9) na adres DCC równy numerowi z panelu. Zwrotnica 3 w panelu wymaga LS100 zaprogramowanego na adres 3.
- Każda zwrotnica z własnym LS100 potrzebuje własnego, unikalnego adresu. Dwie zwrotnice nie mogą mieć tego samego adresu, bo odbiorą wspólne polecenie.
- Dekodery wielowyjściowe (np. czterokanałowe) mają adresy grupowane po cztery. Tu ta zasada nie dotyczy, bo LS100 obsługuje pojedynczą zwrotnicę.

**Co to znaczy dla konfiguracji.** Zmiana `TURNOUTS` w [server.js:14](server.js#L14) (zmienna `TURNOUTS` w `.env`) nie przeprogramowuje dekoderów. Dodanie zwrotnicy 5 wymaga LS100 zaprogramowanego na adres 5, a numer w tablicy musi się zgadzać z tym adresem. Jeśli fizyczne adresy są inne (np. zwrotnice zaczynają się od 10), trzeba je przeprogramować albo zmienić mapowanie w `fadrForRocoNumber`.

**Uwaga do komentarza.** Komentarz przy `TURNOUTS` mówi „4 tournouts + 4 adapters + 1 didital LS100", a tablica ma tylko cztery numery. Liczbę dekoderów i adresy warto sprawdzić w rzeczywistej instalacji, bo kod i komentarz się rozjeżdżają.

Szczegóły zakresów adresów i CV zweryfikuj w instrukcji Lenz LS100 i specyfikacji z21 LAN, jeśli będziesz programować dekodery.
