# Specyfikacja edytora przebiegów (pociągowych i manewrowych)

Subedytor w `apps/desk`, który nagrywa drogi przebiegu pulpitu wczytanego z serwera. Powstaje etapami (na końcu).
Przed pracą nad dowolnym etapem przeczytaj cały plik. Wersja angielska: `route-editor.md` (obie wersje mają tę samą
treść). Interfejs aplikacji jest po angielsku.

## Kontekst

Aplikacja `desk` pokazuje dziś pulpit z serwera (`GET /api/layout`) tylko do odczytu, bez logiki zwrotnic.
Edytor przebiegów nagrywa drogi przebiegu pulpitu: które kafelki są utwierdzone (`locked`), w jakim położeniu są
zwrotnice i które sygnalizatory dają sygnał zezwalający. Nagrane drogi trafiają do pliku `desk-routes.json` na tej
samej zasadzie co `desk-layout.json`: przeglądarka pobiera plik, użytkownik kopiuje go ręcznie do `apps/server/data/`,
serwer go udostępnia. W przyszłości desk użyje tych dróg do nastawiania przebiegów.

## Terminologia

| Pojęcie | Znaczenie |
|---|---|
| semafor | zawsze kafelek z `signal-main` |
| tarcza manewrowa | zawsze kafelek z `signal-shunting` |
| sygnalizator powtarzający | zawsze kafelek z `signal-repeater` |
| sygnał zastępczy na semaforze | światło białe migające (co pół sekundy) + czerwone |
| jazda manewrowa dozwolona na semaforze | światło białe ciągłe |
| jazda manewrowa zabroniona na semaforze | światło czerwone ciągłe |
| jazda manewrowa dozwolona na tarczy manewrowej | światło białe |
| jazda manewrowa zabroniona na tarczy manewrowej | światło niebieskie |
| jazda dozwolona na semaforze | światło zielone |
| jazda zabroniona na semaforze | światło czerwone |
| kostki (kafelki) zwrotnicowe | kostki z czarnymi przyciskami i aktywną warstwą `route-straight` oraz `route-diagonal` |
| przebieg utwierdzony | odpowiednia droga przebiegu zapala się na biało (`locked`) |

## Działanie

### Tryb edytora przebiegów (wspólne)

- Nie można dodawać, usuwać ani przesuwać kafelków, ani zmieniać symboli; menu podręczne kafelków jest wyłączone.
  Wszystkie przyciski poza czarnymi przyciskami kafelków zwrotnicowych są zablokowane.
- Jedyną strefą interaktywną są czarne przyciski zwrotnic (jak w Tile gallery). Kliknięcie kafelka poza nimi
  przełącza go między `locked` a stanem domyślnym.
- Utwierdzenie wpisuje kafelek z jego pozycją na pulpicie do nagrywanej drogi; powrót do stanu domyślnego go usuwa.
- **Kafelki klika się po kolei.** Kliknięcie kafelka, który nie sąsiaduje z ostatnim kafelkiem drogi, nie zmienia
  jego stanu na `locked`: to akcja przezroczysta, nic nie zmienia (ani stanu, ani komunikatu). Kafelki zaznacza się
  zawsze pod kątem prostym: sąsiad to tylko komórka z lewej, z prawej, u góry lub u dołu (najwyżej 4 kandydatów);
  komórka po skosie nigdy nie jest sąsiadem. Pierwszy kafelek drogi nie ma tego warunku; odznaczenie już
  utwierdzonego kafelka działa jak dotąd.
- Kafelek zwrotnicowy zapisuje też, który route był `set` w chwili kliknięcia: `horizontal`, `vertical` lub
  `diagonal`.

### Przebiegi pociągowe

- Uruchamiane przyciskiem **Add route** na pasku nagłówka. Podczas nagrywania przycisk ma napis **Stop recording**
  (czerwony), a obok jest czerwona kropka. Wszystkie kafelki są klikalne, zwrotnice przestawia się czarnym przyciskiem.
- Kliknięcie kafelka z route i semaforem od razu zapisuje, że przebieg zaczyna się od tego semafora i że ma on
  sygnał jazda dozwolona (zielone).
- Zmieniają się tylko sygnalizatory na kafelkach przebiegu: startowy oraz te, które stoją po stronie toru zgodnej
  z kierunkiem, w którym kolejno zaznaczamy kafelki (reguły niżej).

### Przebiegi manewrowe

- Uruchamiane przyciskiem **Add shunting route** obok **Add route**; nagrywanie działa tak samo.
- Kliknięcie kafelka z route i semaforem lub tarczą manewrową zapisuje start. Semafor dostaje jazdę manewrową
  dozwoloną (białe ciągłe), tarcza manewrowa jazdę manewrową dozwoloną (białe).
- Obowiązują te same reguły kierunku oraz reguły dla tarcz manewrowych na route diagonalnym.

### Po nagraniu

- **Stop recording** (pociągowy i manewrowy) pyta w oknie modalnym o nazwę drogi przebiegu.
- **All routes**, obok obu przycisków Add, pokazuje listę wszystkich nagranych dróg.

## Ustalenia

| Temat | Decyzja |
|---|---|
| Zapis | `desk-routes.json`; serwer `GET /api/routes` (plik `ROUTES_FILE`, domyślnie `data/desk-routes.json`) |
| Kopia robocza | na starcie drogi z serwera; każda zmiana od razu w localStorage; gdy kopia ≠ plik z serwera → notice w pasku |
| Save routes | osobny przycisk na pasku nagłówka (pobiera `desk-routes.json`) |
| Semafor w przebiegu manewrowym | białe ciągłe (`white`); tarcza manewrowa – białe (`white`) |
| Semafor w przebiegu pociągowym | zielone (`green`) |
| Które sygnalizatory się zmieniają | startowy + każdy na kafelkach przebiegu stojący zgodnie z kierunkiem (także na ostatnim) |
| All routes | lista z podglądem na pulpicie, zmianą nazwy, usuwaniem |
| Kierunek | osobno dla każdego kroku: kafelek dostaje kierunek kroku, którym na niego weszliśmy (poprzedni kafelek → ten); pierwszy kafelek – kierunek kroku do drugiego. Zmiana kolumny → L→P / P→L, zmiana wiersza → G→D / D→G; droga, która skręca, zmienia kierunek |

## Założenia do potwierdzenia

- **Przebieg zaczyna się od sygnalizatora**: przy pustym nagraniu klik w kafelek bez semafora (pociągowy) lub bez
  semafora/tarczy (manewrowy) jest ignorowany z komunikatem w pasku. Sygnał startowy zapala się od razu.
- **Kafelek do zaznaczenia** = kafelek z warstwą route. `locked` rysuje się tylko na grafikach ze stanami (`-off`);
  kafelek z route bez stanów (np. `route-diagonal-top-left.png` + tarcza) też trafia do zapisu, bez zmiany grafiki.
  Kafelki bez route (tło, licznik, przyciski Z/Sz) – klik ignorowany.
- **Zwrotnica utwierdzona** ma zablokowany czarny przycisk (żeby ją przestawić, najpierw odznacz kafelek).
  Klik w kafelek podczas ruchu zwrotnicy (1 s) jest ignorowany.
- **Zwrotnice w trybie nagrywania są symulowane** (timer 1 s jak w galerii), bez komend do z21 – desk nie ma
  jeszcze logiki zwrotnic.
- Sygnalizatory `-top-left` / `-bottom-right` na route prostym nie pasują do żadnego kierunku → bez zmian.
  Reguły G→D (`-left-top`) i D→G (`-right-bottom`) są w tabeli, ale bez grafik nic do nich nie pasuje.
- Powtarzacze (`signal-repeater`) się nie zmieniają; w przebiegu pociągowym tarcze manewrowe też nie.
- **Stop recording** bez zaznaczonych kafelków kończy nagrywanie bez okna. Okno nazwy: **Discard** (porzuca),
  **Cancel** (wraca do nagrywania), **Save** (aktywny przy poprawnej nazwie i sygnale startowym).
  Nazwa: 1–40 znaków, nie pusta, bez znaków sterujących, unikalna bez względu na wielkość liter.
- Po zapisie/porzuceniu pulpit wraca do stanu domyślnego (route `off`, zwrotnice na wprost, kolory z plików).
- W trakcie nagrywania pozostałe przyciski paska (drugi Add…, All routes, Save routes) są wyłączone.

## Reguły sygnalizatorów

Route prosty (semafor i tarcza): L→P `-bottom-left`, P→L `-top-right`, G→D `-left-top`, D→G `-right-bottom`.

Tarcza na route diagonalnym (klucz = narożnik `route-diagonal-*` kafelka):

| Kierunek | route → sygnalizator |
|---|---|
| L→P | `top-left` → `diagonal-bottom-left`; `bottom-left` → `diagonal-top-left` |
| P→L | `bottom-right` → `diagonal-top-right`; `top-right` → `diagonal-bottom-right` |
| G→D | `top-left` → `diagonal-top-right`; `top-right` → `diagonal-top-left` |
| D→G | `bottom-left` → `diagonal-bottom-right`; `bottom-right` → `diagonal-bottom-left` |

## Format `desk-routes.json`, wersja 1

```json
{
  "version": 1,
  "routes": [
    {
      "name": "A - Tm1",
      "kind": "train",
      "tiles": [
        { "column": 3, "row": 5, "signal": { "layer": "signalMain", "aspect": "green" } },
        { "column": 4, "row": 5 },
        { "column": 5, "row": 5, "points": "diagonal" }
      ]
    }
  ]
}
```

- `kind`: `train` | `shunting`; `tiles` w kolejności zaznaczania (wyznacza kierunek).
- `points` tylko na zwrotnicach: `horizontal` | `vertical` | `diagonal` (route `set` w chwili kliknięcia).
- `signal` tylko na kafelkach, których sygnalizator się zmienia: `signalMain` (`green` w train, `white` w shunting)
  lub `signalShunting` (`white`, tylko shunting).
- Walidacja względem bieżącego pulpitu (plik i localStorage to dane niezaufane): wersja, unikalne nazwy,
  kafelek istnieje i ma route, brak duplikatów w drodze, `points` tylko na zwrotnicy i zgodne z jej osią,
  `signal` tylko na kafelku z tą warstwą i z kolorem dozwolonym dla `kind`. Nieznane pola są pomijane.
  Błąd → cały plik odrzucony, lista błędów w `Alert`, desk działa z pustą listą.

## Etapy

Każdy etap: osobna gałąź z aktualnego `main` i osobny PR; po implementacji `npm run format`, subagent
`code-critic`, `npm run typecheck`, `npm test`, `npm run lint`, `npm run stylelint`.

### Etap 1 – `feat/desk-routes-format` (czysty TS)

- Ta specyfikacja (obie wersje): aktualizacja, jeśli coś się zmieni.
- `packages/layout/src/desk-routes/desk-routes.ts`: typy `DeskRoutes`, `DeskRoute`, `RouteTile`, `RouteKind`,
  `ROUTES_VERSION`, `MAX_ROUTE_NAME_LENGTH`; `parseDeskRoutes(file, layout)`; `isValidRouteName`;
  `addRoute`, `renameRoute`, `removeRoute` (niemutujące). Wzór: `parseDeskLayout` i `deskTile` w
  `packages/layout/src/desk-layout/desk-layout.ts`; kolory z `SignalMainColor` / `SignalShuntingColor` w
  `packages/layout/src/tile/layers.ts`; użyć `isTurnout`, `tileAt`, `tileLayers`.
- `packages/layout/src/desk-routes/routes-file.ts`: `ROUTES_FILE_NAME`, `routesToText`, `routesFromText(text, layout)`
  (wzór: `packages/layout/src/desk-layout/desk-file.ts`).
- Testy: każdy przypadek odrzucenia, pomijanie nieznanych pól, operacje na liście.

### Etap 2 – `feat/route-recording-rules` (czysty TS)

`packages/layout/src/desk-routes/route-recording.ts` (+ testy):

- `routeTileInfo(layers)`: czy kafelek da się zaznaczyć, czy to zwrotnica, oś, sygnalizatory.
- `canStartRoute(kind, layers)`; `isNeighbour(a, b)` (z lewej, z prawej, u góry lub u dołu; nigdy po skosie);
  `toggleRouteTile(tiles, tile, points)` – usuwa utwierdzony kafelek, dodaje na końcu sąsiada ostatniego kafelka,
  w pozostałych przypadkach zwraca `tiles` bez zmian.
- `tileDirections(tiles)` – kierunek każdego kafelka, osobno dla każdego kroku (ustalenie wyżej).
- `facesDirection(direction, layers)` – tabele reguł; narożniki parsowane z nazw plików.
- `routeSignals(layout, tiles, kind)` – startowy + zgodne z kierunkiem swojego kafelka, kolor wg `kind`.
- `routeTileStates(layout, route)` – propsy `Tile` dla drogi: route `locked` (na zwrotnicy warstwa z `points`,
  `pressed` dla `diagonal`), kolory sygnałów; wspólne dla nagrywania i podglądu.
- Testy: każdy wiersz obu tabel, zwrotnica pozioma/pionowa, start bez sygnału, przeliczenie po odznaczeniu,
  kafelek bez stanów, klik w kafelek niesąsiadujący i w komórkę po skosie (bez zmian), każdy z 4 sąsiadów (dodany),
  droga, która skręca (kierunek na każdym kafelku), droga z jednego kafelka (jeszcze bez kierunku).

### Etap 3 – `feat/server-routes-endpoint`

- `apps/server/src/config.ts`: `ROUTES_FILE` (env, domyślnie `data/desk-routes.json`); `.env.example`.
- `apps/server/src/web.ts`: `GET /api/routes` jak `/api/layout` (czytany przy każdym żądaniu, tylko składnia JSON,
  404 gdy brak pliku); wspólny helper dla obu plików; testy w `web.test.ts`.
- `apps/desk/src/server-routes.ts`: `fetchServerRoutes(layout, fetchFn)`; 404 → pusta lista, inne błędy → lista
  błędów (wzór i testy: `apps/desk/src/server-desk.ts`).
- Dokumentacja: „Planned flow” w `CLAUDE.md`, opis pliku dla użytkownika po polsku (README).

### Etap 4 – `feat/route-recording` (tryb nagrywania)

- `packages/layout/src/desk-grid/desk-grid.tsx`: opcjonalne `tileStates` (mapa komórka → propsy `Tile`),
  `onTileClick(tile)`, `onTileButtonPress(tile)`. Klik w obszar przycisku nie wywołuje `onTileClick`.
  Bez tych propsów siatka zostaje tylko do odczytu (designer bez zmian). `DeskCell` zostaje `memo` – stabilne obiekty.
- `packages/layout/src/tile/use-turnouts.ts`: wiele zwrotnic naraz (mapa komórka → `pressed` / `moving`, timer
  `TURNOUT_MOVE_MS`, sprzątanie), na bazie `useTurnout` / `turnoutRouteStates`; opis w
  `.claude/skills/tile/layers.md` → Turnout.
- UI kit: `Button` z `variant="danger"` (`--color-danger`), `ui/recording-indicator/` (czerwona kropka,
  `role="status"`, tekst dla czytników ekranu); tokeny w `tokens.css`.
- `apps/desk/src/route-editor/`: `use-route-recorder.ts` (rodzaj, kafelki, toggle, sygnały pochodne),
  `route-name-dialog.tsx` (`Dialog`, `TextField`, Discard / Cancel / Save).
- `apps/desk/src/app.tsx`: przyciski **Add route** / **Add shunting route** w `TopBar`; nagrywanie → przycisk
  zmienia się w czerwony **Stop recording** + kropka; drogi trzymane w stanie aplikacji (jeszcze bez zapisu).
  Aktywne tylko: klik w kafelek z route (toggle `locked`) i czarne przyciski zwrotnic; tarcze i inne przyciski
  zablokowane (`clickable=false`). Komunikaty (np. „Start at a main signal”) w `notice` paska.

### Etap 5 – `feat/route-storage`

- Przeniesienie `downloadFile` z `apps/designer/src/desk-file/download-file.ts` do
  `packages/layout/src/download-file/` (designer i desk importują stamtąd).
- `apps/desk/src/route-storage/routes-storage.ts`: kopia robocza w localStorage (klucz `pulpit.desk.routes`),
  wstrzykiwany storage (wzór: `apps/designer/src/desk-file/desk-storage.ts`); niepoprawna kopia nie jest kasowana,
  używany jest plik z serwera + komunikat.
- Start: pulpit + drogi z serwera; poprawna kopia robocza różna od pliku wygrywa i pokazuje notice
  „Routes differ from the server file – use Save routes”. Notice znika po **Save routes**.
- **Save routes** na pasku: pobiera `desk-routes.json` (`routesToText`).

### Etap 6 – `feat/all-routes`

- Przycisk **All routes** → `apps/desk/src/all-routes/all-routes-dialog.tsx`: lista (nazwa, rodzaj), akcje
  **Show**, **Rename**, **Delete**. Brak komponentu listy w `ui/` → nowy `ui/action-list/` (wiersz: etykieta + akcje).
- **Show**: zamyka okno, pulpit pokazuje drogę (`routeTileStates`), notice „Route: nazwa” + przycisk **Hide route**;
  pulpit nieklikalny. **Rename**: okno z regułami nazwy. **Delete**: `ConfirmDialog`. Każda zmiana → localStorage.

## Weryfikacja

- Każdy etap: typecheck, test, lint, stylelint, format; `code-critic` przed raportem/commitem.
- Etapy 1–2: testy vitest (formaty, każda reguła tabel, zwrotnice, kierunek).
- Etap 3: `web.test.ts` (200, 404, zły JSON) i `server-routes.test.ts`; `curl localhost:3000/api/routes`.
- Etapy 4–6 w przeglądarce (`npm start` + `npm run dev`):
  - Add route → czerwony Stop recording + kropka; klik w semafor `-bottom-left` → zielony, kafelek `locked`;
    kolejne kafelki w prawo `locked`; semafor `-top-right` na trasie bez zmian; zwrotnica: przestawienie czarnym
    przyciskiem, potem klik w kafelek → `locked` gałęzi `set`, przycisk zablokowany; drugi klik → stan domyślny.
  - Klik w kafelek niesąsiadujący z ostatnim kafelkiem drogi lub w komórkę po skosie → nic się nie zmienia.
  - Add shunting route od tarczy diagonalnej → białe; semafor na starcie → białe ciągłe.
  - Stop recording → okno nazwy (pusta/zdublowana nazwa blokuje Save), Discard, Cancel.
  - Odświeżenie strony zachowuje drogi i pokazuje notice; Save routes pobiera plik; po skopiowaniu do
    `apps/server/data/` i odświeżeniu notice znika.
  - All routes: Show/Hide, Rename, Delete z potwierdzeniem; uszkodzony `desk-routes.json` → `Alert` z błędami.
  - Designer (`npm run dev:designer`) działa bez zmian (siatka, przeciąganie, galeria).
