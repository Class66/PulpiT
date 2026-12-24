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

## Jak uruchomić tę aplikację

1. Włącz centralę z21 i (jeśli używasz semaforów) program SemafoR

2. Otwórz okno konsoli w folderze aplikacji (jak w punkcie 4 instalacji) i wpisz polecenie:

```
npm start
```

3. Otwórz przeglądarkę i wejdź na adres http://localhost:3000. Zobaczysz panel z przyciskami zwrotnic.

4. Żeby zakończyć, kliknij okno konsoli i naciśnij **Ctrl+C**. Aplikacja najpierw bezpiecznie wyłączy napęd,
   potem się zamknie.

> Okno konsoli musi być otwarte przez cały czas pracy z panelem.

## Jak obsługiwać pulpit

Pulpit (aplikacja `desk`) pokazuje pulpit zapisany w projektancie i obsługuje go jak prawdziwa nastawnia. Zwrotnice są na
razie tylko symulowane: nic nie jest jeszcze wysyłane do z21.

1. Skopiuj plik `desk-layout.json` zapisany w projektancie do `apps/server/data/desk-layout.json`.

2. Uruchom `npm start` w jednym oknie konsoli i `npm run dev` w drugim, potem wejdź na http://localhost:5173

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

[![PulpiT Designer - creating locked shunting route](/images/designer.png)](https://www.youtube.com/watch?v=HVeBNKbdSB8)
[![PulpiT Desk - locking routes](/images/desk.png)](https://www.youtube.com/watch?v=ylIK0TLurSw8)

## Numery zwrotnic

Zwrotnice 1–4 w panelu to kolejne wyjścia dekodera LS100 (dekoder musi mieć ustawione adresy 1–4).
Jeśli zamienisz kable dwóch napędów na dekoderze, w panelu zamienią się też ich przyciski.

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

> Wszystkie dostępne kostki zobaczysz w menu **Options → Tile gallery**.

## Gdy coś nie działa

| Problem                                  | Co zrobić                                                                                             |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Zwrotnice nie reagują                    | Sprawdź, czy z21 jest włączona, a w pliku `.env` jest jej właściwy adres.                             |
| Komputer nie łączy się z z21             | Połącz komputer z tą samą siecią co z21 (nie z siecią dla gości).                                     |
| z21 Start zgłasza blokadę sterowania LAN | Odblokuj ją programem Z21 Maintenance według instrukcji Roco.                                         |
| Napęd tylko drgnie albo nie dochodzi     | Zwiększ `PULSE_MS` w pliku `.env`.                                                                    |
| Napęd się grzeje                         | Zmniejsz `PULSE_MS` w pliku `.env`.                                                                   |
| Semafory nie zmieniają sygnałów          | Uruchom program SemafoR przed PulpiT.                                                                 |
| Po wpisaniu `npm` pojawia się błąd       | Zainstaluj NodeJS (patrz [Wymagane oprogramowanie](#wymagane-oprogramowanie)) i otwórz konsolę na nowo. |

Kliknięcie przycisku drugi raz, zanim zwrotnica skończy się przestawiać, nic nie zmienia. Zwrotnice
przestawiają się po kolei, jedna po drugiej.

Panel pokazuje ostatnie polecenie wysłane do zwrotnicy i to, co zgłosiła centrala. Nie widzi, w jakim
położeniu naprawdę jest zwrotnica na makiecie.

Polaryzację krzyżownicy podłącz przez styki napędu Tillig według instrukcji napędu.

## Dla zaawansowanych

Budowę projektu, wszystkie ustawienia, tworzenie nowych kostek, wydawanie wersji i szczegóły komunikacji
z z21 opisuje [README_tech.md](README_tech.md).

## Licencja i prawa autorskie

Copyright (c) Marcin Gierczak

Aplikacji tej możesz używać w pełni bezpłatnie na zasadach licencji MIT: https://github.com/Class66/PulpiT/blob/main/LICENSE
