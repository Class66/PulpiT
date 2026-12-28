# PulpiT

![Pulpit Image](/images/pulpit.jpg)

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT) [![GitHub release](https://img.shields.io/github/v/release/Class66/PulpiT)](https://GitHub.com/Class66/PulpiT/releases/)

<a href="https://github.com/Class66/PulpiT/blob/main/README.md"><code>English version **HERE**</code></a><br>

PulpiT to program, który symuluje prawdziwy pulpit nastawczy. Pozwala zatwierdzać i utwierdzać przebiegi,
przestawiać zwrotnice i podawać sygnały na semaforach w sposób, który wcześniej skonfigurujesz. Sygnały
na semaforach wyświetla osobny program SemafoR.

> Żeby semafory pokazywały sygnały, program SemafoR musi być uruchomiony wcześniej. Wystarczy jego serwer,
> strona do ręcznego ustawiania semaforów nie jest potrzebna.

## Menu

- [Wymagania sprzętowe](#wymagania-sprzętowe)
- [Wymagane oprogramowanie](#wymagane-oprogramowanie)
- [Jak zainstalować tę aplikację](#jak-zainstalować-tę-aplikację)
- [Jak skonfigurować tę aplikację](#jak-skonfigurować-tę-aplikację)
- [Jak uruchomić tę aplikację](#jak-uruchomić-tę-aplikację)
- [Numery zwrotnic](#numery-zwrotnic)
- [Jak zaprojektować pulpit](#jak-zaprojektować-pulpit)
- [Gdy coś nie działa](#gdy-coś-nie-działa)
- [Dla zaawansowanych](#dla-zaawansowanych)
- [Licencja i prawa autorskie](#licencja-i-prawa-autorskie)

## Wymagania sprzętowe

- Centrala Roco z21
- Dekoder zwrotnic Lenz LS100 (jeden dekoder obsługuje cztery zwrotnice)
- Napędy zwrotnic Tillig 86112, do każdego adapter Lenz LA010
- Komputer z systemem operacyjnym Windows/Mac/Linux
- Router, do którego podłączona jest z21, a komputer łączy się z nim kablem albo przez Wi-Fi
  > Sieć Wi-Fi dla gości zwykle nie zadziała, bo oddziela od siebie urządzenia.

## Wymagane oprogramowanie

- NodeJS w wersji 24.12 lub nowszej - do zainstalowania na Twoim komputerze (https://nodejs.org/)
  (Należy pobrać wersję oznaczoną jako `LTS`)
- Program SemafoR, jeśli chcesz sterować semaforami (https://github.com/Class66/SemafoR)

## Jak zainstalować tę aplikację

1. Zainstaluj NodeJS (https://nodejs.org/)

2. Pobierz tę aplikację: na stronie [Releases](https://github.com/Class66/PulpiT/releases) kliknij najnowszą
   wersję i pobierz plik **Source code (zip)**

3. Rozpakuj aplikację do wybranego folderu

4. Otwórz folder aplikacji, kliknij pasek adresu u góry okna, wpisz `cmd` i naciśnij Enter.
   Otworzy się okno konsoli. Wpisz w nim polecenie:

```
npm install
```

> Instalacja trwa kilka minut. Wykonujesz ją tylko raz (oraz po pobraniu nowej wersji).

## Jak skonfigurować tę aplikację

Ustawienia zapisuje się w pliku `.env` (jednorazowo na każdym komputerze):

1. W folderze `apps\server` skopiuj plik `.env.example` i nadaj kopii nazwę `.env`

2. Otwórz `.env` w Notatniku

3. W wierszu `Z21_IP=` wpisz adres swojej centrali z21 (znajdziesz go w aplikacji Z21 lub w ustawieniach
   routera), np.:

   ```
   Z21_IP=192.168.0.111
   ```

4. Zapisz plik. Po każdej zmianie `.env` uruchom aplikację ponownie.

> Jeśli napęd nie dochodzi do końca, zwiększ wartość `PULSE_MS` (np. z `1000` na `1500`). Jeśli napęd się
> grzeje, zmniejsz ją. To czas w milisekundach, przez który napęd dostaje prąd po kliknięciu.

### Semafory (program SemafoR na drugim komputerze)

Pulpit wysyła sygnały semaforów do programu SemafoR, także gdy działa on na innym komputerze w tej samej sieci.

1. W pliku `.env` wpisz adres komputera z programem SemafoR, np.:

   ```
   SEMAFOR_IP=192.168.100.21
   ```

2. W pliku `apps\server\data\semafor.json` przypisz każdemu semaforowi z pulpitu semafor z programu SemafoR i jego
   sygnały, np.:

   ```json
   "D": {
     "semaphore": "Sm2",
     "aspects": { "stop": "S1", "proceed": "S2", "shunting": "MS2", "substitute": "SZ" }
   }
   ```

   - `D` to nazwa semafora na pulpicie (symbol zielonego przycisku obok semafora albo symbol tarczy manewrowej),
   - `Sm2` to nazwa semafora w programie SemafoR,
   - `stop` (stój), `proceed` (jazda), `shunting` (jazda manewrowa), `substitute` (sygnał zastępczy) to sygnały
     pulpitu, a `S1`, `S2`, `SZ`, `MS1`… to kody sygnałów programu SemafoR. Sygnał bez kodu nie jest wysyłany.
   - Sygnał manewrowy „jazda dozwolona" (`Ms2`, białe światło) to `"shunting": "MS2"` - także na semaforze głównym
     (np. `Sm1`), jeśli ma białą komorę.

   Jeśli w danym przebiegu semafor ma pokazywać inny sygnał, dopisz go w `routes` pod nazwą przebiegu z projektanta.
   Wpisujesz tylko to, co się różni; reszta zostaje z `aspects`:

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

   Semafor `F` pokaże `S2` w przebiegu `<F -> E -> C -> A>`, `S10` w przebiegu `<F -> D -> B -> A>`, a w każdym innym
   (np. `<F -> D -> B)`) `S13`.

   > **Uwaga:** reguły sygnałów dla przebiegów dopisujesz ręcznie w `semafor.json`, osobno dla każdego przebiegu, w
   > którym semafor ma pokazywać inny sygnał. Projektant ich nie tworzy. Nazwa przebiegu musi być identyczna jak w
   > projektancie (razem z nawiasami, strzałkami i spacjami, np. `<F -> E -> C -> A>`); nazwy znajdziesz w edytorze
   > przebiegów albo w pliku `desk-layout.json`. Przebieg o nazwie, która się nie zgadza, dostaje sygnały domyślne z
   > `aspects`. Po zmianie nazwy przebiegu w projektancie popraw ją też w `semafor.json`.

   > **Ważne:** w przebiegu z kilkoma semaforami (np. `<F -> E -> C -> A>`) podaj sygnały wszystkim semaforom
   > w ciągu 1 s albo od końca (najpierw `C`, potem `F`). Jeśli podasz sygnał na `F` więcej niż 1 s przed `C`,
   > utwierdzi się krótszy przebieg (`<F -> E -> C)`) i semafor `F` pokaże sygnał domyślny (`S13`) zamiast sygnału
   > przebiegu (`S2`).

   Prawdziwy semafor powtarzający (typ `Sp` w programie SemafoR, np. `Sp1`) pokazuje sygnał zależny od kodu semafora
   głównego. Dopisz go w `repeaters` tego semafora głównego, pod nazwą semafora powtarzającego z programu SemafoR:

   ```json
   "F": {
     "semaphore": "Sm1",
     "aspects": { "stop": "S1", "proceed": "S13", "shunting": "MS2", "substitute": "SZ" },
     "repeaters": {
       "Sp1": { "default": "SP1", "codes": { "S2": "SP2", "S13": "SP3" } }
     }
   }
   ```

   - `default` (sygnał domyślny) semafor powtarzający pokazuje, gdy semafor główny pokazuje `S1` albo kod, którego nie
     wpisano w `codes` (tu np. `SZ`),
   - `codes` podaje dla kodu semafora głównego (zapisanego dokładnie tak jak w `aspects` i `routes`) kod semafora
     powtarzającego. Tu `Sp1` pokazuje `SP2`, gdy `Sm1` pokazuje `S2`, i `SP3`, gdy pokazuje `S13`.
   - Jeden semafor główny może mieć kilka semaforów powtarzających.

3. Na komputerze z programem SemafoR zezwól w Zaporze systemu Windows na połączenia przychodzące na port TCP `4000`.
   Najlepiej ustaw temu komputerowi stały adres IP (w routerze).

4. Sprawdź połączenie: na komputerze z PulpiT otwórz w przeglądarce `http://192.168.100.21:4000/Sm1/S2` - semafor
   `Sm1` powinien pokazać sygnał.

Po otwarciu pulpitu wszystkie przypisane semafory dostają sygnał „stój". Sygnał jazdy lub manewrowy prawdziwy semafor
dostaje dopiero wtedy, gdy SRK utwierdzi (zamknie) przebieg - wtedy wszystkie semafory tego przebiegu zmieniają się
razem. Na pulpicie kostkowym sygnał zapala się wcześniej, 1 s po naciśnięciu przycisku. „Stój" i sygnał zastępczy
prawdziwy semafor dostaje tak jak pulpit, 1 s po naciśnięciu przycisku.

## Jak uruchomić tę aplikację

1. Włącz centralę z21 i (jeśli używasz semaforów) program SemafoR

2. Otwórz okno konsoli w folderze aplikacji (jak w punkcie 4 instalacji) i wpisz polecenie, które uruchamia serwer:

```
npm start
```

3. Otwórz tak samo drugie okno konsoli i wpisz polecenie, które uruchamia pulpit:

```
npm run dev
```

4. Otwórz przeglądarkę i wejdź na adres http://localhost:5173. Zobaczysz pulpit (patrz
   [Jak obsługiwać pulpit](#jak-obsługiwać-pulpit)).

5. Żeby zakończyć, naciśnij **Ctrl+C** w obu oknach konsoli. Serwer najpierw bezpiecznie wyłączy napęd, potem się
   zamknie.

> Oba okna konsoli muszą być otwarte przez cały czas pracy z pulpitem.

## Jak obsługiwać pulpit

Pulpit (aplikacja `desk`) pokazuje pulpit zapisany w projektancie i obsługuje go jak prawdziwa nastawnia. Przestawia też
zwrotnice na makiecie przez z21 (patrz [Zwrotnice na makiecie](#zwrotnice-na-makiecie)).

1. Skopiuj plik `desk-layout.json` zapisany w projektancie do `apps/server/data/desk-layout.json`.

2. Uruchom aplikację i otwórz pulpit w przeglądarce (patrz [Jak uruchomić tę aplikację](#jak-uruchomić-tę-aplikację)).

3. Przycisk zwrotnicy przestawia ją w 1 s. Przycisk semafora (zielony `A`, biały `Am`, semafor manewrowy, zastępczy
   `SzA`) daje sygnał i zostaje wciśnięty; kolejne naciśnięcie ustawia „stój". Semafor zmienia się 1 s po
   naciśnięciu, razem z nim powtarzacz. Sygnał jazdy lub manewrowy jest przyjmowany tylko wtedy, gdy przy obecnym
   ustawieniu zwrotnic istnieje przebieg, który można zamknąć; w przeciwnym razie semafor zostaje na „stój", lampka
   przycisku rozwiązania się nie zapala, a górny pasek pokazuje `No route for signal A`.

4. Przebieg nagrany w projektancie zamyka się 1 s po tym, jak jego semafory mają sygnały, a zwrotnice leżą tak, jak
   przebieg wymaga; jego kostki stają się `locked`. Zamkniętego przebiegu nie można zmienić: jego zwrotnice nie
   przestawiają się, a inne semafory na nim są odrzucane.

5. Żeby rozwiązać przebieg, ustaw jego semafory na „stój" i naciśnij przycisk rozwiązania semafora początkowego (`Za` dla
   semafora `A`). Jeśli któryś semafor jeszcze nie pokazuje „stój", górny pasek podaje który.

> Odrzucone naciśnięcie nic nie zmienia i pokazuje krótką informację na górnym pasku. Jeśli plik pulpitu ma błędy,
> pulpit wypisze je po wczytaniu i pominie przyciski, których dotyczą.

### Zwrotnice na makiecie

To, które zwrotnice przestawia pulpit, ustawiasz w dwóch plikach w folderze `apps\server\data`. Pulpit czyta je przy
otwarciu, więc po zmianie odśwież stronę.

**`turnout.json`** mówi, która zwrotnica na makiecie (`z21`, 1–4) odpowiada której zwrotnicy na pulpicie. Kluczem jest
symbol zwrotnicy na pulpicie:

```json
{
  "turnouts": {
    "2": { "z21": 4 },
    "3": { "z21": 2, "throwsOnClick": false, "default": "diverging" }
  }
}
```

- Zwrotnica, której nie ma w pliku, działa tylko na pulpicie.
- Przy `"throwsOnClick": false` czarny przycisk zmienia tylko światełko na pulpicie. Napęd rusza dopiero, gdy zamknie
  się przebieg wpisany w `turnout-routes.json`. Bez tego ustawienia napęd rusza po każdym kliknięciu.
- `"default"` to domyślne położenie zwrotnicy, `"straight"` lub `"diverging"`: pulpit pokazuje je po otwarciu, a
  przycisk opisany niżej je ustawia. Bez tego ustawienia, i dla zwrotnicy spoza pliku, jest to `straight`.

**`turnout-routes.json`** mówi, jak zamknięty przebieg ustawia zwrotnice, które na nim leżą: `straight` (na wprost) lub
`diverging` (na skos). Nazwa przebiegu musi być dokładnie taka jak w projektancie:

```json
{
  "routes": {
    "<F -> E -> C -> A>": { "3": "straight", "4": "diverging" }
  }
}
```

Przycisk **Set default turnouts** na górze pulpitu:

- Program nie widzi, w jakim położeniu są iglice. Naciśnij go po uruchomieniu lub odświeżeniu pulpitu: ustawia wszystkie
  zwrotnice pulpitu w położeniach domyślnych i wysyła je do każdej zmapowanej zwrotnicy na makiecie. Samo otwarcie
  pulpitu niczego nie wysyła.
- Jest nieaktywny, gdy jakiś przebieg jest zamknięty albo jakiś semafor nie pokazuje „stój”.
- Napędy przestawiają się po kolei, więc przed podaniem przebiegu odczekaj ok. 5 sekund.
- Naciskaj go tylko wtedy, gdy na zwrotnicach nie stoi pociąg: pulpit nie wie o przebiegach zamkniętych w innej karcie
  przeglądarki ani sprzed odświeżenia strony.

> **Ważne:** gdy na górnym pasku widać `No connection to the server: real turnouts are not thrown`, napędy się nie
> ruszają, a kliknięcia z tego czasu nie są wysyłane później. Jeśli w tym czasie zamknął się przebieg, rozwiąż go i
> podaj ponownie. Semafory na makiecie nie czekają na napędy.

[![PulpiT Designer - creating locked shunting route](/images/designer.png)](https://www.youtube.com/watch?v=HVeBNKbdSB8)
[![PulpiT Desk - locking routes](/images/desk.png)](https://www.youtube.com/watch?v=ylIK0TLurSw8)

## Numery zwrotnic

Numery `z21` (1–4) w `turnout.json` to kolejne wyjścia dekodera LS100 (dekoder musi mieć ustawione adresy 1–4). Jeśli
zamienisz kable dwóch napędów na dekoderze, zamień też ich numery w `turnout.json`. Symbole zwrotnic na pulpicie nie
muszą zgadzać się z tymi numerami: łączy je `turnout.json`. Jeśli napęd przestawia się w złą stronę, zamień jego dwa
przewody na dekoderze.

## Jak zaprojektować pulpit

Projektant służy do narysowania pulpitu nastawczego z kostek, tak jak wygląda na prawdziwej nastawni.

1. Otwórz okno konsoli w folderze aplikacji i wpisz polecenie:

```
npm run dev:designer
```

2. Wejdź w przeglądarce na http://localhost:5174

3. Utwórz nowy pulpit (do 75 × 25 kostek) albo wczytaj zapisany

4. Przeciągaj kostki z panelu po prawej na siatkę. Kostkę przeciągniętą poza siatkę usuwasz, a klawisz Esc
   przerywa przeciąganie. Przy krawędzi siatki pulpit sam się przewija.

5. **+** za ostatnią kolumną i pod ostatnim wierszem dodaje kolumnę lub wiersz. Kliknięcie nagłówka kolumny
   lub wiersza pozwala go usunąć.

6. Pulpit jest pamiętany w przeglądarce. **Options → Save desk** zapisuje go do pliku `desk-layout.json`. Jeśli układ łamie reguły (np. semafor bez przycisku przebiegu obok, brak licznika dla przycisku `Sz`), program pokaże listę błędów i zapyta, czy zapisać mimo to.

7. Każdy semafor musi mieć symbol (kliknij kostkę i wpisz go w polu **Symbol**). Symbol semafora widać tylko w
   projektancie; pulpit (aplikacja `desk`) go nie pokazuje.

> **Uwaga:** obecnie semafory można ustawiać tylko na przebiegu poziomym lub pionowym. Aplikacja nie pozwala
> zdefiniować semafora na przebiegu skośnym.

> Wszystkie dostępne kostki są w panelu po prawej (przycisk **Tiles**). Najedź kursorem na kostkę, a zobaczysz jej nazwę.

## Gdy coś nie działa

| Problem                                  | Co zrobić                                                                                               |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Zwrotnice nie reagują                    | Sprawdź, czy z21 jest włączona, a w pliku `.env` jest jej właściwy adres.                               |
| Pulpit nie rusza napędem                 | Sprawdź `turnout.json`, błędy wypisane po otwarciu pulpitu i czy działa `npm start`.                    |
| Makieta nie zgadza się z pulpitem        | Naciśnij **Set default turnouts**.                                                                      |
| Komputer nie łączy się z z21             | Połącz komputer z tą samą siecią co z21 (nie z siecią dla gości).                                       |
| z21 Start zgłasza blokadę sterowania LAN | Odblokuj ją programem Z21 Maintenance według instrukcji Roco.                                           |
| Napęd tylko drgnie albo nie dochodzi     | Zwiększ `PULSE_MS` w pliku `.env`.                                                                      |
| Napęd się grzeje                         | Zmniejsz `PULSE_MS` w pliku `.env`.                                                                     |
| Semafory nie zmieniają sygnałów          | Uruchom program SemafoR przed PulpiT. Sprawdź `SEMAFOR_IP` w `.env`, plik `semafor.json` i zaporę.      |
| Po wpisaniu `npm` pojawia się błąd       | Zainstaluj NodeJS (patrz [Wymagane oprogramowanie](#wymagane-oprogramowanie)) i otwórz konsolę na nowo. |

Kliknięcie przycisku drugi raz, zanim zwrotnica skończy się przestawiać, nic nie zmienia. Zwrotnice
przestawiają się po kolei, jedna po drugiej.

Pulpit pokazuje położenie, w którym sam ustawił zwrotnicę. Nie widzi, w jakim położeniu naprawdę jest zwrotnica na
makiecie.

Polaryzację krzyżownicy podłącz przez styki napędu Tillig według instrukcji napędu.

## Dla zaawansowanych

Budowę projektu, wszystkie ustawienia, tworzenie nowych kostek, wydawanie wersji i szczegóły komunikacji
z z21 opisuje [README_tech.md](README_tech.md).

## Licencja i prawa autorskie

Copyright (c) Marcin Gierczak

Aplikacji tej możesz używać w pełni bezpłatnie na zasadach licencji MIT: https://github.com/Class66/PulpiT/blob/main/LICENSE
