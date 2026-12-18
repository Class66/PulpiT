# PulpiT

![Pulpit Image](/images/pulpit.jpg)

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT) [![GitHub release](https://img.shields.io/github/v/release/Class66/PulpiT)](https://GitHub.com/Class66/PulpiT/releases/)

<a href="https://github.com/Class66/PulpiT/blob/main/README.md"><code>English version **HERE**</code></a><br>

Jest to aplikacja do sterowania zwrotnicami oraz podawaniem sygnałów na semafory w zależności od ustalonego przebiegu. Syganły na semaforach obsługiwane są przez zewnętrzną aplikację SemafoR.<br>

Po zadaniu wybranego przebiegu i jego zatwierdzeniu, program wysyła odpowiednie sygnały do sterownika Lenz, który ustawia wybrane zwrotnice w zadane przełożenie a następnie po ich przełożeniu wysyła odpowiedni sygnał do aplikacji SemafoR żądaniem wyświetlenia odpowiednich wskazań na semaforach.

**Uwaga**: Aby wskazania na semaforach zostały poprawnie ustawione, aplikacja SemafoR musi być wcześniej uruchomiona. Wystarczy uruchomić jej serwer - bez konieczności uruchamiania aplikacji web służącej do samego ustawiania sygnałów semaforów (UI).

## Wymagania i sprzęt

- Node.js 24.12 lub nowszy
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

Projekt to monorepo npm (workspaces) z trzema aplikacjami i jednym wspólnym pakietem:

| Katalog            | Co to jest                                                                     |
| ------------------ | ------------------------------------------------------------------------------ |
| `apps/server`      | serwer: steruje zwrotnicami przez z21, udostępnia API, WebSocket i stary panel |
| `apps/desk`        | pulpit nastawczy (React) - na razie sam szkielet, bez logiki                   |
| `apps/designer`    | projektant pulpitu (React): siatka pulpitu, zapis i wczytywanie, galeria kostek |
| `packages/layout`  | wspólne dla pulpitu i projektanta: grafiki kostek, `Tile`, format i siatka pulpitu, komponenty UI |

1. Wykonaj w głównym katalogu: `npm install`
2. Uruchom serwer: `npm start`. Stary panel (same zwrotnice) jest pod http://localhost:3000
3. Pulpit (do zaimplementowania): `npm run dev`, potem http://localhost:5173
4. Projektant (w budowie): `npm run dev:designer`, potem http://localhost:5174. Utwórz pulpit do
   75 x 25 kostek albo wczytaj go z pliku JSON; jest zapamiętywany w przeglądarce, a **Options → Save desk**
   pobiera go jako `desk-layout.json`. Kostki przeciągasz na siatkę z panelu po prawej a kostkę przeciągniętą
   poza siatkę usuwasz. Kliknięcie komórki otwiera menu zmiany jej tła, a na kostce z prostym przebiegiem także
   pole **Symbol** na oznaczenie (do 8 znaków, np. `Zw12`; puste pole usuwa napis).

## Konfiguracja

Ustawienia podaje się w zmiennych środowiskowych. Najprościej skopiować plik `apps/server/.env.example` jako
`apps/server/.env` i wpisać w nim własne wartości. Zmienne ustawione w terminalu mają pierwszeństwo przed `.env`.

| Zmienna       | Znaczenie                                    | Wartość domyślna   |
| ------------- | -------------------------------------------- | ------------------ |
| `Z21_IP`      | adres IP centrali z21                        | 192.168.0.111      |
| `Z21_PORT`    | port UDP z21 LAN                             | 21105              |
| `PORT`        | port HTTP panelu                             | 3000               |
| `PULSE_MS`    | czas zasilania napędu po kliknięciu [ms]     | 1000               |
| `GAP_MS`      | przerwa między kolejnymi zwrotnicami [ms]    | 250                |
| `LAYOUT_FILE` | plik układu pulpitu (względem `apps/server`) | data/desk-layout.json   |

Wartości domyślne są w pliku `apps/server/src/config.ts`. Tam też jest lista zwrotnic `TURNOUTS` (obecnie 1–4),
wpisana w kodzie. Kod serwera jest w katalogu `apps/server/src/` (punkt startowy: `apps/server/src/index.ts`).
Szczegóły numeracji zwrotnic i adresów DCC opisuje [README_tech.md](README_tech.md).

## Kostki pulpitu

Pulpit składa się z kwadratowych kostek. Każda kostka to komponent `Tile` z `packages/layout/src/tile/`:
do ośmiu grafik nałożonych na siebie (tło, kozioł oporowy, przebieg skośny, przebieg prosty, przycisk,
semafor, powtarzacz, tarcza manewrowa). Stan przebiegu, kolor sygnału i wciśnięcie przycisku to propsy,
więc jedna kostka pokazuje wszystkie stany. Kostka z prostym przebiegiem może mieć też napis (prop `symbol`):
oznaczenie sygnału, zwrotnicy, toru albo przycisku. Kostka sama ustawia go tak, żeby nie nachodził na grafiki.
Font to u_DIN 1451 Mittelschrift na licencji SIL OFL 1.1
(`packages/layout/assets/fonts/`, licencja w `OFL.txt` obok). Gotowe kostki (presety) to wpisy w
`packages/layout/src/tile-presets/tile-presets.ts`. Pełna specyfikacja jest w
[.claude/skills/tile/layers.md](.claude/skills/tile/layers.md).

Wszystkie presety zobaczysz po uruchomieniu `npm run dev:designer` pod http://localhost:5174,
w menu **Options → Tile gallery**. Galeria ma
przełączniki tła, stanów przebiegu, kolorów sygnałów i klikalności oraz pole napisu dla wszystkich kostek;
kliknięcie w przycisk go wciska.

### Dodawanie kostki z asystentem AI

W repozytorium jest skill agenta `/tile` do tworzenia nowych kostek. Podaj mu grafiki nowej kostki połączone znakiem `+`:

```
/tile dodaj route-horizontal-off.png + signal-main-horizontal-top-right-red.png
/tile dodaj route-diagonal-top-left-off.png + signal-shunting-diagonal-bottom-left-blue.png na tle tile-teal.png
/tile dodaj kostki:
- route-vertical.png
- route-horizontal.png + button-horizontal-green-bottom-right.png
```

Tło to `tile-teal-real.png`, chyba że podasz inne. Podawaj podstawowy wariant każdej grafiki: przebieg jako `-off.png`
(albo bez stanu), sygnał w dowolnym kolorze, przycisk bez `-pressed` i `-locked`. Skill dodaje presety, testuje je,
sprawdza i pokazuje w galerii. Zatrzymuje się i pyta, gdy plik nie istnieje, dwie grafiki trafiają na tę
samą warstwę albo kostka miałaby dwa przyciski (przycisk, tarcza manewrowa, przycisk zwolnienia, przycisk
sygnału zastępczego).

Bez asystenta AI dopisz wpis do `tile-presets.ts` ręcznie. Złą nazwę pliku, grafikę na złej warstwie albo dwa
przyciski na jednej kostce zgłosi `npm run typecheck`.

### Dodawanie nowych grafik do warstwy

Przykład: skośna tarcza manewrowa istnieje tylko w lewym dolnym rogu, a chcesz dodać ją w prawym górnym.

1. Przygotuj pliki PNG 125×125 px z przezroczystym tłem, wyrównane jak inne grafiki tej warstwy
   (źródło: `resources/tiles.psd`). Utwórz wszystkie warianty, których warstwa potrzebuje:
   - przebieg: `<nazwa>-off.png`, `-busy.png`, `-locked.png`, `-set.png` albo jeden plik `<nazwa>.png` bez stanów,
   - sygnał: po jednym pliku na każdy kolor danego rodzaju (semafor: `red`, `green`, `white`, `white-red`;
     powtarzacz: `orange`, `green`; tarcza manewrowa: `blue`, `white`), kolor na końcu nazwy,
   - przycisk, tarcza manewrowa i przycisk sygnału zastępczego: każdy plik także jako `-pressed.png`,
   - przycisk zwolnienia: `<nazwa>.png` i `<nazwa>-locked.png` (zapalona lampka),
   - licznik: jeden plik `<nazwa>.png`,
   - oznaczenie plus: jeden plik `plus-<orientacja>-<położenie>.png` w podkatalogu orientacji
     (`plus/diagonal/`, `plus/horizontal/`, `plus/vertical/`).

   Dla przykładu: `signal-shunting-diagonal-top-right-blue.png`, `…-blue-pressed.png`, `…-white.png`,
   `…-white-pressed.png`. Nazwa musi zawierać położenie (`top-left`, `top-right`, `bottom-left`,
   `bottom-right`).
2. Włóż pliki do katalogu warstwy w `packages/layout/assets/tiles/` (dla przykładu: `signal-shunting/`).
3. Dopisz ich nazwy do odpowiedniej sekcji `packages/layout/src/tile/resource-tile-files.ts`.
4. Tylko grafiki z przyciskiem: dopisz środek i promień przycisku (w siatce 125×125) do
   `packages/layout/src/tile/hit-areas.ts`, dla przykładu jako `'top-right'` w `'signal-shunting-diagonal'`.
   Przycisk najłatwiej zmierzyć, porównując grafikę z jej wariantem `-pressed`: piksele, które się różnią,
   to przycisk.
5. Uruchom `npm run typecheck` i `npm test`. Testy sprawdzają, że lista zgadza się z plikami na dysku, że
   istnieje każdy wariant stanu, koloru i wciśnięcia oraz że każdy przycisk ma obszar klikalny.
6. Dodaj preset z nową grafiką (`/tile dodaj …`) i sprawdź go w galerii.

Nowy rodzaj warstwy (inny niż trzynaście z [layers.md](.claude/skills/tile/layers.md)) wymaga zmiany w samym
komponencie `Tile`.

## Wydawanie nowej wersji

1. Dopisz zmiany w [CHANGELOG.md](CHANGELOG.md) pod `## Unreleased` i zmerguj je do `main`.
2. Uruchom `gh workflow run prepare-release.yml -f version=patch` (albo `minor` / `major`, albo konkretny numer,
   np. `2.0.0`; można też z zakładki Actions). Workflow podbija wersję i otwiera Release PR.
   (CI uruchomi się na tym PR tylko wtedy, gdy w repozytorium jest sekret `RELEASE_TOKEN`.)
3. Zmerguj Release PR. Workflow `release.yml` utworzy wtedy tag `vX.Y.Z` i release na GitHubie.

Jeśli automat po merge'u zawiódł, uruchom go ręcznie: `gh workflow run release.yml`.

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
