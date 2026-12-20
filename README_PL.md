# PulpiT

![Pulpit Image](/images/pulpit.jpg)

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT) [![GitHub release](https://img.shields.io/github/v/release/Class66/PulpiT)](https://GitHub.com/Class66/PulpiT/releases/)

<a href="https://github.com/Class66/PulpiT/blob/main/README.md"><code>English version **HERE**</code></a><br>

PulpiT to program, który symuluje prawdziwy pulpit nastawczy. Pozwala zatwierdzać i utwierdzać przebiegi,
przestawiać zwrotnice i podawać sygnały na semaforach w sposób, który wcześniej skonfigurujesz. Sygnały
na semaforach wyświetla osobny program SemafoR.

**Uwaga**: żeby semafory pokazywały sygnały, program SemafoR musi być uruchomiony wcześniej. Wystarczy jego
serwer, strona do ręcznego ustawiania semaforów nie jest potrzebna.

## Czego potrzebujesz

**Sprzęt na makiecie**

- centrala Roco z21,
- dekoder zwrotnic Lenz LS100 (jeden dekoder obsługuje cztery zwrotnice),
- napędy zwrotnic Tillig 86112, do każdego adapter Lenz LA010.

**Komputer**

- komputer z systemem Windows (lub innym, na którym działa Node.js),
- darmowy program **Node.js** w wersji 24.12 lub nowszej: pobierz wersję „LTS” ze strony
  [nodejs.org](https://nodejs.org) i zainstaluj ją, klikając „Dalej”,
- komputer i z21 w tej samej sieci domowej: komputer łączy się z tym samym routerem, do którego podłączona
  jest z21, kablem albo przez Wi-Fi. Sieć Wi-Fi dla gości zwykle nie zadziała, bo oddziela od siebie urządzenia.

## Pierwsze uruchomienie

1. Pobierz program: na stronie [Releases](https://github.com/Class66/PulpiT/releases) kliknij najnowszą wersję,
   pobierz plik **Source code (zip)** i rozpakuj go w wybranym miejscu.
2. Otwórz rozpakowany folder PulpiT, kliknij pasek adresu u góry okna, wpisz `cmd` i naciśnij Enter.
   Otworzy się czarne okno poleceń.
3. Wpisz w nim `npm install` i naciśnij Enter. Program pobierze potrzebne pliki; to trwa kilka minut
   i robisz to tylko raz (oraz po pobraniu nowej wersji).
4. Ustaw adres swojej centrali z21 (patrz [Ustawienia](#ustawienia)).

## Codzienne uruchamianie

1. Włącz centralę z21 i (jeśli używasz semaforów) program SemafoR.
2. Otwórz okno poleceń w folderze PulpiT (jak w punkcie 2 powyżej), wpisz `npm start` i naciśnij Enter.
3. Otwórz przeglądarkę i wejdź na adres http://localhost:3000. Zobaczysz panel z przyciskami zwrotnic.
4. Żeby zakończyć, kliknij czarne okno i naciśnij **Ctrl+C**. Program najpierw bezpiecznie wyłączy napęd,
   potem się zamknie.

Okno poleceń musi być otwarte przez cały czas pracy z panelem.

## Ustawienia

Ustawienia zapisuje się w pliku tekstowym:

1. Wejdź do folderu `apps\server` i skopiuj plik `.env.example`. Kopii nadaj nazwę `.env`.
2. Otwórz `.env` w Notatniku.
3. W wierszu `Z21_IP=` wpisz adres swojej centrali z21 (znajdziesz go w aplikacji Z21 lub w ustawieniach
   routera), np. `Z21_IP=192.168.0.111`.
4. Zapisz plik i uruchom program ponownie.

Jeśli napęd nie dochodzi do końca, zwiększ wartość `PULSE_MS` (np. z `1000` na `1500`). Jeśli napęd się
grzeje, zmniejsz ją. To czas w milisekundach, przez który napęd dostaje prąd po kliknięciu.

## Numery zwrotnic

Zwrotnice 1–4 w panelu to kolejne wyjścia dekodera LS100 (dekoder musi mieć ustawione adresy 1–4).
Jeśli zamienisz kable dwóch napędów na dekoderze, w panelu zamienią się też ich przyciski.

## Projektant pulpitu (w budowie)

Projektant służy do narysowania pulpitu nastawczego z kostek, tak jak wygląda na prawdziwej nastawni.

1. W oknie poleceń w folderze PulpiT wpisz `npm run dev:designer` i naciśnij Enter.
2. Wejdź w przeglądarce na http://localhost:5174.
3. Utwórz nowy pulpit (do 75 × 25 kostek) albo wczytaj zapisany.
4. Przeciągaj kostki z panelu po prawej na siatkę. Kostkę przeciągniętą poza siatkę usuwasz, a klawisz Esc
   przerywa przeciąganie. Przy krawędzi siatki pulpit sam się przewija.
5. **+** za ostatnią kolumną i pod ostatnim wierszem dodaje kolumnę lub wiersz. Kliknięcie nagłówka kolumny
   lub wiersza pozwala go usunąć.
6. Pulpit jest pamiętany w przeglądarce. **Options → Save desk** zapisuje go do pliku `desk-layout.json`.

Wszystkie dostępne kostki zobaczysz w menu **Options → Tile gallery**.

Właściwy pulpit do sterowania (`npm run dev`, adres http://localhost:5173) jest dopiero przygotowywany.

## Gdy coś nie działa

| Problem                                  | Co zrobić                                                                                           |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Zwrotnice nie reagują                    | Sprawdź, czy z21 jest włączona, a w pliku `.env` jest jej właściwy adres.                           |
| Komputer nie łączy się z z21             | Połącz komputer z tą samą siecią co z21 (nie z siecią dla gości).                                   |
| z21 Start zgłasza blokadę sterowania LAN | Odblokuj ją programem Z21 Maintenance według instrukcji Roco.                                       |
| Napęd tylko drgnie albo nie dochodzi     | Zwiększ `PULSE_MS` w pliku `.env`.                                                                  |
| Napęd się grzeje                         | Zmniejsz `PULSE_MS` w pliku `.env`.                                                                 |
| Semafory nie zmieniają sygnałów          | Uruchom program SemafoR przed PulpiT.                                                               |
| Po wpisaniu `npm` pojawia się błąd       | Zainstaluj Node.js (patrz [Czego potrzebujesz](#czego-potrzebujesz)) i otwórz okno poleceń na nowo. |

Kliknięcie przycisku drugi raz, zanim zwrotnica skończy się przestawiać, nic nie zmienia. Zwrotnice
przestawiają się po kolei, jedna po drugiej.

Panel pokazuje ostatnie polecenie wysłane do zwrotnicy i to, co zgłosiła centrala. Nie widzi, w jakim
położeniu naprawdę jest zwrotnica na makiecie.

Polaryzację krzyżownicy podłącz przez styki napędu Tillig według instrukcji napędu.

## Dla zaawansowanych

Budowę projektu, wszystkie ustawienia, tworzenie nowych kostek, wydawanie wersji i szczegóły komunikacji
z z21 opisuje [README_tech.md](README_tech.md).
