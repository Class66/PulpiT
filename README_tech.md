# Dokumentacja techniczna

Opis dla osób, które rozwijają program albo chcą go dokładniej skonfigurować. Instrukcja dla użytkownika jest
w [README_PL.md](README_PL.md).

## Budowa projektu

Projekt to monorepo npm (workspaces) z trzema aplikacjami i jednym wspólnym pakietem:

| Katalog           | Co to jest                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| `apps/server`     | serwer: steruje zwrotnicami przez z21, udostępnia API i WebSocket                                 |
| `apps/desk`       | pulpit nastawczy (React): obsługuje pulpit z serwera przez SRK i przestawia zwrotnice             |
| `apps/designer`   | projektant pulpitu (React): siatka pulpitu, zapis i wczytywanie, szuflada z kostkami              |
| `packages/layout` | wspólne dla pulpitu i projektanta: grafiki kostek, `Tile`, format i siatka pulpitu, komponenty UI |

| Polecenie              | Co robi                                              |
| ---------------------- | ---------------------------------------------------- |
| `npm install`          | instaluje zależności i hooki Git                     |
| `npm run build`        | buduje pulpit i projektanta (`apps/*/dist`)          |
| `npm start`            | serwer, pulpit i projektant (`/designer/`), port 3000 |
| `npm run dev:desk`     | pulpit pod http://localhost:5173, wymaga `npm start` |
| `npm run dev:designer` | projektant pod http://localhost:5174                 |
| `npm run typecheck`    | sprawdzenie typów                                    |
| `npm test`             | testy                                                |
| `npm run format`       | formatowanie kodu                                    |

Serwer podaje pliki z `apps/desk/dist` i `apps/designer/dist`. Po zmianie w aplikacjach lub aktualizacji programu uruchom ponownie
`npm run build`, inaczej serwer poda starą wersję. Przy pracy nad pulpitem używaj `npm run dev:desk`.

Zbudowany projektant leży pod `/designer/`, więc [apps/designer/vite.config.js](apps/designer/vite.config.js) ustawia
przedrostek adresów plików (`base`) zależnie od tego, jak uruchomiono Vite. `isPreview` to informacja od samego Vite:
`true` oznacza `vite preview`, czyli podgląd zbudowanej aplikacji. Samo `command` nie wystarcza, bo podgląd i tryb
deweloperski mają `command === 'serve'`.

| Polecenie                  | `command` | `isPreview` | `base`       |
| -------------------------- | --------- | ----------- | ------------ |
| `vite` (`dev:designer`)    | `serve`   | `false`     | `/`          |
| `vite build`               | `build`   | `false`     | `/designer/` |
| `vite preview`             | `serve`   | `true`      | `/designer/` |

Podgląd projektanta (`npm run preview -w @pulpit/designer`) jest więc pod http://localhost:4173/designer/. Przy
`npm start` serwer tylko podaje gotowe pliki i Vite nie działa.

Kod serwera jest w `apps/server/src/` (punkt startowy: `apps/server/src/index.ts`).

Projektant zapisuje pulpit do pliku `desk-layout.json` (**Options → Save desk**). Plik trzeba skopiować ręcznie do
`apps/server/data/desk-layout.json` (zmienna `LAYOUT_FILE`). Pulpit pobiera układ z serwera przez `GET /api/layout`,
a polecenia przestawienia zwrotnic wysyła przez WebSocket (patrz [Zwrotnice z pulpitu](#zwrotnice-z-pulpitu)).

Przebiegi (trasy pociągowe i manewrowe) nagrane w projektancie trafiają do tego samego pliku `desk-layout.json`, w
opcjonalnym polu `routes` (edytor przebiegów w projektancie). **Save desk** zapisuje je razem z układem, a
**Load desk** wczytuje oba. Serwer wystawia plik pod `GET /api/layout`, więc przebiegi są w tej samej odpowiedzi; pulpit
czyta je do modułu SRK (`apps/desk/src/srk`, opis w `.claude/reference/srk.md`), który zamyka i rozwiązuje przebiegi. Plik bez pola `routes` jest poprawny i oznacza brak przebiegów. Pole `routes` ma
postać (reszta pliku bez zmian):

```json
{
  "version": 1,
  "columns": 8,
  "rows": 6,
  "fill": "blankGray",
  "tiles": [ ... ],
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

- `kind`: `train` (przebieg pociągowy) lub `shunting` (manewrowy); `tiles` są w kolejności klikania, od sygnału startowego.
- `column` i `row` liczone są od 0 (kolumna 0 to `A`, wiersz 0 to `1`).
- `points` (tylko na zwrotnicach): `horizontal`, `vertical` lub `diagonal` - ustawienie zwrotnicy w przebiegu.
- `signal` (tylko na kaflach, na których zmienia się sygnał): `signalMain` (`green` w pociągowym, `white` w manewrowym)
  albo `signalShunting` (`white`, tylko w manewrowym).
- Nazwy przebiegów są unikalne (bez względu na wielkość liter), mają 1-40 znaków. Przebiegi muszą pasować do układu z
  tego samego pliku; błąd w nich powoduje odrzucenie całego pliku, a program pokazuje listę błędów.

## Konfiguracja

Ustawienia podaje się w zmiennych środowiskowych. Najprościej skopiować plik `apps/server/.env.example` jako
`apps/server/.env` i wpisać w nim własne wartości. Zmienne ustawione w terminalu mają pierwszeństwo przed `.env`.

| Zmienna               | Znaczenie                                    | Wartość domyślna         |
| --------------------- | -------------------------------------------- | ------------------------ |
| `Z21_IP`              | adres IP centrali z21                        | 192.168.0.111            |
| `Z21_PORT`            | port UDP z21 LAN                             | 21105                    |
| `PORT`                | port HTTP (`dev:desk` oczekuje 3000)         | 3000                     |
| `PULSE_MS`            | czas zasilania napędu po kliknięciu [ms]     | 1000                     |
| `GAP_MS`              | przerwa między kolejnymi zwrotnicami [ms]    | 250                      |
| `LAYOUT_FILE`         | plik układu pulpitu (względem `apps/server`) | data/desk-layout.json    |
| `TURNOUT_FILE`        | która zwrotnica z21 to która z pulpitu       | data/turnout.json        |
| `TURNOUT_ROUTES_FILE` | które zwrotnice przestawia przebieg          | data/turnout-routes.json |
| `SEMAFOR_IP`          | adres IP komputera z programem SemafoR       | 192.168.100.21           |
| `SEMAFOR_PORT`        | port HTTP programu SemafoR                   | 4000                     |
| `SEMAFOR_FILE`        | który semafor z pulpitu to który w SemafoR   | data/semafor.json        |

Wartości domyślne są w pliku `apps/server/src/config.ts`. Tam też jest lista zwrotnic `TURNOUTS` (obecnie 1–4),
wpisana w kodzie.

### Sieć

- Komputer nie musi być połączony z z21 kablem - wystarczy ta sama podsieć.
- Adres IP i maska podsieci komputera muszą obejmować adres z21
  (np. z21: 192.168.0.111, komputer: 192.168.0.x, maska 255.255.255.0).
- Sieć Wi-Fi nie może izolować urządzeń od siebie (tak często działają sieci dla gości).
- Jeśli z21 Start zgłasza blokadę sterowania LAN, odblokuj ją narzędziem Z21 Maintenance zgodnie z instrukcją Roco.

## Sterowanie zwrotnicami

- Serwer wysyła `LAN_X_SET_TURNOUT` i żąda `LAN_X_GET_TURNOUT_INFO`.
- Stan „lokalny” to ostatnie polecenie wysłane przez serwer.
- Stan „z21” to informacja otrzymana z centrali. Nie jest to gwarantowany pomiar
  fizycznego położenia iglic ani bezpośredni odczyt wejść R/S dekodera LS100.
- Jedno kliknięcie wysyła jeden ciągły impuls: z21 podaje polecenie na tor bez przerwy
  przez `PULSE_MS` (domyślnie 1000 ms), po czym serwer je wyłącza (`LAN_X_SET_TURNOUT` z Q=0).
  Tryb Q=0 jest celowy: w trybie z kolejką (Q=1) z21 wysyła polecenie na tor tylko 4 razy,
  więc LS100 (fabrycznie impuls ok. 0,1 s) tylko szarpie napędem, a `PULSE_MS` nic nie zmienia.
- Jeśli napęd nie dochodzi do końca, zwiększ `PULSE_MS` (np. `PULSE_MS=1500`); jeśli się grzeje, zmniejsz.
- Polecenia są wykonywane jedno po drugim (z21 w trybie Q=0 dopuszcza naraz tylko jedno
  aktywne wyjście), z przerwą `GAP_MS` (ok. 0,25 s). Powtórne kliknięcie tego samego przycisku w trakcie
  impulsu jest ignorowane. Ctrl+C w trakcie impulsu najpierw wyłącza wyjście, potem kończy program.
  Przy awaryjnym zabiciu procesu w trakcie impulsu (Menedżer zadań, utrata zasilania komputera)
  z21 może trzymać wyjście włączone do kolejnego polecenia dla tej samej zwrotnicy.
- Napęd Tillig i jego styki pomocnicze wymagają osobnego, poprawnego podłączenia
  polaryzacji krzyżownicy zgodnie z instrukcją napędu.

## Zwrotnice z pulpitu

To, które zwrotnice na makiecie przestawia pulpit, ustawia się w dwóch plikach w `apps/server/data`. Pliki w repozytorium
opisują makietę autora, więc dopasuj je do swojej. Po zmianie odśwież stronę pulpitu; błędne wpisy pulpit pomija i
wypisuje po otwarciu. Pełne zasady: [.claude/reference/real-turnouts.md](.claude/reference/real-turnouts.md).

### Plik turnout.json

Mówi, która zwrotnica na makiecie (`z21`, 1–4) odpowiada której zwrotnicy na pulpicie. Kluczem jest symbol zwrotnicy
na pulpicie:

```json
{
  "turnouts": {
    "2": { "z21": 4 },
    "3": { "z21": 2, "throwsOnClick": false, "default": "diverging" }
  }
}
```

- `z21` to kolejne wyjście dekodera LS100 (patrz [Adresy zwrotnic](#adresy-zwrotnic)). Symbol na pulpicie nie musi być
  taki sam jak ten numer. Jeśli zamienisz kable dwóch napędów na dekoderze, zamień też ich numery.
- Zwrotnica, której nie ma w pliku, działa tylko na pulpicie.
- Przy `"throwsOnClick": false` czarny przycisk zmienia tylko światełko na pulpicie. Napęd dla tak oznaczonych zwrotnic rusza dopiero, gdy zamknie
  się przebieg wpisany w `turnout-routes.json`. Bez tego ustawienia napęd rusza po każdym kliknięciu.
- `"default"` to domyślne położenie, `"straight"` (na wprost) lub `"diverging"` (na skos): pulpit pokazuje je po
  otwarciu, a przycisk **Set default turnouts** je ustawia do stanu domyślnego. Bez tego ustawienia, i dla zwrotnicy spoza pliku, jest to
  `straight`.

### Plik turnout-routes.json

Mówi, jak zamknięty przebieg ustawia zwrotnice, które na nim leżą. UWAGA! Nazwa przebiegu musi być dokładnie taka jak w
projektancie:

```json
{
  "routes": {
    "<F -> E -> C -> A>": { "3": "straight", "4": "diverging" }
  }
}
```

### Przycisk Set default turnouts

- Ustawia wszystkie zwrotnice pulpitu w położeniach domyślnych i wysyła je do każdej zwrotnicy z `turnout.json`. Samo
  otwarcie pulpitu niczego nie wysyła.
- Jest nieaktywny, gdy jakiś przebieg jest zamknięty, jakiś semafor nie pokazuje „stój” albo nie ma połączenia z serwerem.
- Napędy przestawiają się po kolei, więc przed podaniem przebiegu odczekaj ok. 5 sekund.
- Pulpit nie wie o przebiegach zamkniętych w innej karcie przeglądarki ani sprzed odświeżenia strony.

### Komunikacja z serwerem

- Pulpit czyta przy otwarciu `GET /api/turnouts`, `GET /api/turnout-routes` i `GET /api/config` (numery zwrotnic znane
  serwerowi). Serwer czyta pliki przy każdym żądaniu, więc po zmianie wystarczy odświeżyć stronę.
- Polecenia idą przez WebSocket `/ws` jako `{ "type": "set", "number": 4, "position": "A" }` (`A` - na wprost, `B` - na
  skos) i trafiają do kolejki opisanej w [Sterowanie zwrotnicami](#sterowanie-zwrotnicami).
- Bez połączenia polecenia przepadają; pulpit łączy się ponownie co 1,5 s. Przebieg zamknięty w tym czasie trzeba
  rozwiązać i podać ponownie. Semafory na makiecie nie czekają na napędy.
- Przerwanie sieci bez zamknięcia połączenia TCP (np. zanik Wi-Fi) nie jest wykrywane i polecenie może dojść z
  opóźnieniem. Dotyczy tylko pulpitu otwartego z innego urządzenia (port 3000 jest dostępny w całej sieci; serwer
  deweloperski z `npm run dev:desk` nasłuchuje domyślnie tylko na tym komputerze).

### Przykład: przestawienie zwrotnicy z JavaScriptu

Zwrotnicę można przestawić bez pulpitu, np. żeby sprawdzić napęd albo okablowanie. Zapisz ten kod jako `zwrotnica.mjs`
(nie wymaga instalowania bibliotek):

```js
const [number, position] = process.argv.slice(2)
const socket = new WebSocket('ws://localhost:3000/ws')

socket.addEventListener('open', () => {
  socket.send(JSON.stringify({ type: 'set', number: Number(number), position }))
  socket.close()
})
socket.addEventListener('error', () => {
  console.error('Brak połączenia z serwerem (npm start)')
})
```

Przy działającym `npm start` uruchom go w drugim oknie konsoli:

```
node zwrotnica.mjs 1 B
node zwrotnica.mjs 1 A
```

Pierwsze polecenie przestawia zwrotnicę 1 z A (na wprost) na B (na skos), drugie z B na A.

- Numer to numer z21 (1–4, pole `z21` w `turnout.json`), a nie symbol zwrotnicy na pulpicie.
- Serwer pomija bez komunikatu polecenie z nieznanym numerem albo położeniem innym niż `A` i `B` (wielkie litery).
- Pulpit nie widzi tego przestawienia, a serwer nie sprawdza zamkniętych przebiegów. Używaj przykładu tylko wtedy, gdy
  na zwrotnicach nie ma pociągu, a potem naciśnij na pulpicie **Set default turnouts**.
- Po połączeniu i po każdej zmianie serwer wysyła stan wszystkich zwrotnic (zdarzenie `message`):
  `{ "type": "state", "localState": { "1": "B", … }, "z21State": { "1": "B", … } }`. Wartości to `A`, `B` lub
  `unknown`; co znaczą oba stany, opisuje [Sterowanie zwrotnicami](#sterowanie-zwrotnicami).

## Semafory (SemafoR)

Pulpit wysyła sygnały do programu [SemafoR](https://github.com/Class66/SemafoR), który może działać na innym komputerze w
tej samej sieci. Wystarczy jego serwer; strona do ręcznego ustawiania semaforów nie jest potrzebna. Szczegóły:
[.claude/reference/semafor.md](.claude/reference/semafor.md).

### Połączenie

1. W `apps/server/.env` wpisz adres komputera z programem SemafoR, np. `SEMAFOR_IP=192.168.100.21`.
2. Na komputerze z programem SemafoR zezwól w Zaporze systemu Windows na połączenia przychodzące na port TCP `4000`.
   Najlepiej ustaw mu stały adres IP (w routerze).
3. Sprawdź połączenie: na komputerze z PulpiT otwórz w przeglądarce `http://192.168.100.21:4000/Sm1/S2` - semafor `Sm1`
   powinien pokazać sygnał.

### Plik semafor.json

W `apps/server/data/semafor.json` przypisz każdemu semaforowi z pulpitu semafor z programu SemafoR i jego sygnały. Plik w
repozytorium opisuje makietę autora.

```json
{
  "signals": {
    "D": {
      "semaphore": "Sm2",
      "aspects": { "stop": "S1", "proceed": "S2", "shunting": "MS2", "substitute": "SZ" }
    }
  }
}
```

- `D` to nazwa semafora na pulpicie: symbol zielonego przycisku obok semafora albo symbol tarczy manewrowej.
- `Sm2` to nazwa semafora w programie SemafoR.
- `stop` (stój), `proceed` (jazda), `shunting` (jazda manewrowa) i `substitute` (sygnał zastępczy) to sygnały pulpitu, a
  `S1`, `S2`, `SZ`, `MS1`… to kody programu SemafoR. Sygnał bez kodu nie jest wysyłany.
- Sygnał manewrowy „jazda dozwolona” (`Ms2`, białe światło) to `"shunting": "MS2"`, także na semaforze głównym (np.
  `Sm1`), jeśli ma białą komorę.

### Inny sygnał w wybranym przebiegu

Dopisz go w `routes` pod nazwą przebiegu z projektanta. Wpisujesz tylko to, co się różni; reszta zostaje z `aspects`:

```json
"F": {
  "semaphore": "Sm1",
  "aspects": { "stop": "S1", "proceed": "S13", "shunting": "MS2", "substitute": "SZ" },
  "routes": {
    "<F -> E -> C -> A>": { "proceed": "S2" },
    "<F -> D -> B -> A>": { "proceed": "S10" }
  }
}
```

Semafor `F` pokaże `S2` w przebiegu `<F -> E -> C -> A>`, `S10` w przebiegu `<F -> D -> B -> A>`, a w każdym innym (np.
`<F -> D -> B)`) `S13`.

- Reguły dopisujesz ręcznie, osobno dla każdego przebiegu. Projektant ich nie tworzy.
- Nazwa przebiegu musi być identyczna jak w projektancie, razem z nawiasami, strzałkami i spacjami. Nazwy znajdziesz w
  projektancie (**All routes**) albo w `desk-layout.json`. Przebieg o nazwie, która się nie zgadza, dostaje sygnały z
  `aspects`. Po zmianie nazwy w projektancie popraw ją też tutaj.
- W przebiegu z kilkoma semaforami podaj sygnały wszystkim w ciągu 1 s albo od końca (najpierw `C`, potem `F`). Jeśli
  podasz sygnał na `F` więcej niż 1 s przed `C`, zamknie się krótszy przebieg (`<F -> E -> C)`) i `F` pokaże sygnał
  domyślny (`S13`) zamiast sygnału przebiegu (`S2`).

### Semafory powtarzające

Semafor powtarzający (typ `Sp` w programie SemafoR, np. `Sp1`) pokazuje sygnał zależny od kodu semafora głównego. Dopisz go
w `repeaters` tego semafora głównego, pod nazwą z programu SemafoR:

```json
"F": {
  "semaphore": "Sm1",
  "aspects": { "stop": "S1", "proceed": "S13", "shunting": "MS2", "substitute": "SZ" },
  "repeaters": {
    "Sp1": { "default": "SP1", "codes": { "S2": "SP2", "S13": "SP3" } }
  }
}
```

- `codes` podaje dla kodu semafora głównego (zapisanego dokładnie tak jak w `aspects` i `routes`) kod semafora
  powtarzającego. Tu `Sp1` pokazuje `SP2`, gdy `Sm1` pokazuje `S2`, i `SP3`, gdy pokazuje `S13`.
- `default` pokazuje, gdy semafor główny pokazuje `S1` albo kod, którego nie ma w `codes` (tu np. `SZ`).
- Jeden semafor główny może mieć kilka semaforów powtarzających.

### Kiedy zmienia się prawdziwy semafor

- Po otwarciu pulpitu wszystkie przypisane semafory dostają sygnał „stój”.
- Sygnał jazdy lub manewrowy prawdziwy semafor dostaje dopiero, gdy przebieg się zamknie. Wtedy wszystkie semafory tego
  przebiegu zmieniają się razem. Na pulpicie sygnał zapala się 1 s po naciśnięciu przycisku.
- „Stój” i sygnał zastępczy prawdziwy semafor dostaje razem z pulpitem, 1 s po naciśnięciu przycisku.

## Adresy zwrotnic

### Adres zwrotnicy to numer, pod którym dekoder odbiera polecenia po torze DCC. Serwer działa tak:

**1. Numer zwrotnicy → adres w protokole z21.** Funkcja `toFadr` ([apps/server/src/z21/protocol.ts:56-59](apps/server/src/z21/protocol.ts#L56-L59)) zamienia numer 1-based (pole `z21` w `turnout.json`) na adres 0-based, którego oczekuje z21: `FAdr = n - 1`. Zwrotnica 1 idzie jako FAdr 0, zwrotnica 2 jako FAdr 1 itd. To konwencja protokołu LAN z21, a nie coś, co wynika z sieci.

**2. Adres → pakiet DCC.** `turnoutPacket` ([apps/server/src/z21/protocol.ts:68-88](apps/server/src/z21/protocol.ts#L68-L88)) buduje komendę `0x53` (przełączenie zwrotnicy) z trzema bajtami:
- `FAdr` w dwóch bajtach (MSB, LSB),
- `DB2 = 1 0 Q 0 A 0 0 P`:
  - **A** = 1 to załącz, 0 to wyłącz,
  - **P** = 0 to wyjście 1, 1 to wyjście 2 (u Ciebie: skręt/prosto, czyli `branch`),
  - **Q** = 0, czyli wykonaj od razu. Przy Q=1 z21 wysyła impuls tylko kilka razy i LS100 odcina go po własnym czasie (ok. 0,1 s), więc `PULSE_MS` nie działa. Stąd Q=0 i osobne wysłanie wyłączenia.

**3. Po stronie dekodera.** W standardzie NMRA pakiet dla dekodera zwrotnicowego niesie adres 11-bitowy: 9 bitów adresu dekodera i 2 bity wyboru pary wyjść w obrębie dekodera, a bit P wybiera wyjście w parze. Jeden dekoder ma więc cztery pary wyjść, czyli cztery kolejne adresy zwrotnic, a każdy z tych adresów steruje jedną zwrotnicą (dwa wyjścia). W tej instalacji:
- Jest jeden LS100, który steruje czterema zwrotnicami (przez cztery adaptery LA010 i cztery napędy Tillig). Każda zwrotnica jest podłączona do innej pary wyjść tego samego dekodera.
- LS100 zajmuje grupę czterech kolejnych adresów: 1–4, 5–8, 9–12 itd. Tutaj jest ustawiony na grupę 1–4, więc zwrotnica 1 to pierwsza para wyjść, zwrotnica 4 to czwarta.
- Numer zwrotnicy musi więc odpowiadać adresowi wyjścia LS100, do którego podłączony jest dany napęd. Zamiana kabli między wyjściami zamienia zwrotnice, które ruszają.
- Adresy w grupie nie mogą się powtarzać w innym dekoderze. Drugi dekoder zwrotnicowy musiałby dostać inną grupę (np. 5–8).

**Co to znaczy dla konfiguracji.** Zmiana listy `TURNOUTS` w [apps/server/src/config.ts:13](apps/server/src/config.ts#L13) (lista jest wpisana w kodzie, nie ma jej w `.env`) nie przeprogramowuje dekodera. Obecna lista `[1, 2, 3, 4]` wykorzystuje wszystkie wyjścia jednego LS100. Zwrotnica 5 wymaga drugiego dekodera ustawionego na grupę 5–8. Jeśli LS100 jest ustawiony na inną grupę (np. 9–12), trzeba go przeprogramować albo zmienić numery w `TURNOUTS` (np. na `[9, 10, 11, 12]`).

Sposób ustawiania grupy adresów zweryfikuj w instrukcji Lenz LS100 i specyfikacji z21 LAN, jeśli będziesz programować dekodery.

## Kostki pulpitu

Pulpit składa się z kwadratowych kostek. Każda kostka to komponent `Tile` z `packages/layout/src/tile/`:
do ośmiu grafik nałożonych na siebie (tło, kozioł oporowy, przebieg skośny, przebieg prosty, przycisk,
semafor, powtarzacz, tarcza manewrowa). Stan przebiegu, kolor sygnału i wciśnięcie przycisku to propsy,
więc jedna kostka pokazuje wszystkie stany. Kostka z prostym przebiegiem, skośną tarczą manewrową albo przyciskiem
zwolnienia lub sygnału zastępczego może mieć też napis (prop `symbol`): oznaczenie sygnału, zwrotnicy, toru albo
przycisku. Kostka sama ustawia go tak, żeby nie nachodził na grafiki. Font to u_DIN 1451 Mittelschrift na licencji
SIL OFL 1.1 (`packages/layout/assets/fonts/`, licencja w `OFL.txt` obok). Gotowe kostki (presety) to wpisy w
`packages/layout/src/tile-presets/tile-presets.ts`. Pełna specyfikacja jest w
[.claude/skills/tile/layers.md](.claude/skills/tile/layers.md).

Wszystkie presety zobaczysz po uruchomieniu `npm run dev:designer` pod http://localhost:5174,
w szufladzie po prawej stronie pulpitu (przycisk **Tiles**, po utworzeniu lub wczytaniu pulpitu). Po najechaniu kursorem na kostkę widać nazwę presetu.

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
sprawdza i ogląda w szufladzie projektanta. Zatrzymuje się i pyta, gdy plik nie istnieje, dwie grafiki trafiają na tę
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
6. Dodaj preset z nową grafiką (`/tile dodaj …`) i sprawdź go w szufladzie projektanta.

Nowy rodzaj warstwy (inny niż trzynaście z [layers.md](.claude/skills/tile/layers.md)) wymaga zmiany w samym
komponencie `Tile`.

## Wydawanie nowej wersji

1. Dopisz zmiany w [CHANGELOG.md](CHANGELOG.md) pod `## Unreleased` i zmerguj je do `main`.
2. Uruchom `gh workflow run prepare-release.yml -f version=patch` (albo `minor` / `major`, albo konkretny numer,
   np. `2.0.0`; można też z zakładki Actions). Workflow podbija wersję i otwiera Release PR.
   (CI uruchomi się na tym PR tylko wtedy, gdy w repozytorium jest sekret `RELEASE_TOKEN`.)
3. Zmerguj Release PR. Workflow `release.yml` utworzy wtedy tag `vX.Y.Z` i release na GitHubie.

Jeśli automat po merge'u zawiódł, uruchom go ręcznie: `gh workflow run release.yml`.

## Hook Git (Husky)

`npm install` konfiguruje hooki Git przez Husky (skrypt `prepare`). Hook `.husky/pre-commit` przed commitem uruchamia kolejno `check:staged`, `typecheck` i `test`. Błąd któregokolwiek kroku przerywa commit.

Hook `.husky/pre-push` odrzuca push do `main` (także usunięcie tej gałęzi): wypchnij osobną gałąź i otwórz pull request. To zabezpieczenie tylko lokalne: działa po `npm install` i można je pominąć przez `git push --no-verify`.

Ten sam hook wysyła pliki Git LFS, więc bez zainstalowanego `git-lfs` push się nie powiedzie.

## Git LFS

Plik `resources/tiles.psd` (źródło grafik kafli) jest przechowywany w [Git LFS](https://git-lfs.com). Przed sklonowaniem repo lub pobraniem zmian zainstaluj Git LFS i jednorazowo uruchom `git lfs install`. Jeśli zamiast grafiki masz mały plik tekstowy zaczynający się od `version https://git-lfs.github.com/spec/v1`, pobierz właściwy plik przez `git lfs pull`.

Do budowania i uruchamiania aplikacji ten plik nie jest potrzebny. Starsze wersje sprzed przejścia na LFS zostały w zwykłej historii Gita.
