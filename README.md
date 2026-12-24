# PulpiT

![Pulpit Image](/images/pulpit.jpg)

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT) [![GitHub release](https://img.shields.io/github/v/release/Class66/PulpiT)](https://GitHub.com/Class66/PulpiT/releases/)

<a href="https://github.com/Class66/PulpiT/blob/main/README_PL.md"><code>Polska wersja **TUTAJ**</code></a><br>

PulpiT is a program that simulates a real railway control desk. It lets you set and lock routes, throw
turnouts and show aspects on signals in a way you configure beforehand. The signals are driven by a separate
program, SemafoR.

> For the signals to show aspects, the SemafoR program must be started first. Its server is enough; the page
> for setting signals by hand is not needed.

## Contents

- [Hardware requirements](#hardware-requirements)
- [Software requirements](#software-requirements)
- [How to install the application](#how-to-install-the-application)
- [How to configure the application](#how-to-configure-the-application)
- [How to run the application](#how-to-run-the-application)
- [Turnout numbers](#turnout-numbers)
- [How to design the desk](#how-to-design-the-desk)
- [When something does not work](#when-something-does-not-work)
- [For advanced users](#for-advanced-users)
- [License and copyrights](#license-and-copyrights)

## Hardware requirements

- Roco z21 command station
- Lenz LS100 turnout decoder (one decoder handles four turnouts)
- Tillig 86112 turnout motors, each with a Lenz LA010 adapter
- A computer with Windows/Mac/Linux
- A router the z21 is connected to; the computer connects to it with a cable or over Wi-Fi
  > A guest Wi-Fi network usually will not work, because it keeps devices apart.

## Software requirements

- NodeJS 24.12 or newer - to be installed on your computer (https://nodejs.org/)
  (Download the version marked `LTS`)
- The SemafoR program, if you want to control signals (https://github.com/Class66/SemafoR)

## How to install the application

1. Install NodeJS (https://nodejs.org/)

2. Download this application: on the [Releases](https://github.com/Class66/PulpiT/releases) page click the
   latest version and download **Source code (zip)**

3. Unzip the application to some folder

4. Open the application folder, click the address bar at the top of the window, type `cmd` and press Enter.
   A console window opens. Run the command:

```
npm install
```

> The installation takes a few minutes. You do it only once (and again after downloading a new version).

## How to configure the application

Settings are kept in the `.env` file (one-time setup on each computer):

1. In the `apps\server` folder copy the `.env.example` file and name the copy `.env`

2. Open `.env` in Notepad

3. On the `Z21_IP=` line enter the address of your z21 (you will find it in the Z21 app or in your router's
   settings), e.g.:

   ```
   Z21_IP=192.168.0.111
   ```

4. Save the file. Restart the application after every change of `.env`.

> If a motor does not reach its end position, increase `PULSE_MS` (e.g. from `1000` to `1500`). If a motor
> gets hot, decrease it. It is the time in milliseconds for which the motor gets power after a click.

## How to run the application

1. Switch on the z21 and (if you use signals) the SemafoR program

2. Open a console window in the application folder (as in step 4 of the installation) and run:

```
npm start
```

3. Open a web browser and go to http://localhost:3000. You will see a panel with turnout buttons.

4. To finish, click the console window and press **Ctrl+C**. The application first switches the motor off
   safely, then closes.

> The console window must stay open the whole time you use the panel.

## How to operate the desk

The desk app shows the desk saved by the designer and operates it like a real signal box. Turnouts are only
simulated for now: nothing is sent to the z21 yet.

1. Copy the `desk-layout.json` saved by the designer to `apps/server/data/desk-layout.json`.

2. Run `npm start` in one console window and `npm run dev` in another, then go to http://localhost:5173

3. A turnout button throws the points in 1 s. A button of a signal (green `A`, white `Am`, a shunting signal,
   substitute `SzA`) gives the aspect and stays pressed; press it again to set stop. A signal changes 1 s after
   the press, and a repeater signal with it.

4. A route recorded in the designer locks 1 s after its signals have their aspects and its turnouts lie as the route
   needs; its tiles turn `locked`. A locked route cannot be changed: its turnouts are not thrown and other signals on it
   are refused.

5. To release a route, set its signals to stop and press the release button of its start signal (`Za` for signal `A`).
   If a signal does not show stop yet, the top bar says which one.

> A press that is refused changes nothing and shows a short notice in the top bar. If the desk file has errors the
> desk lists them after loading and leaves out the buttons concerned.

[![PulpiT Designer - creating locked shunting route](/images/designer.png)](https://www.youtube.com/watch?v=HVeBNKbdSB8)
[![PulpiT Desk - locking routes](/images/desk.png)](https://www.youtube.com/watch?v=ylIK0TLurSw8)

## Turnout numbers

Turnouts 1–4 in the panel are the consecutive outputs of the LS100 decoder (the decoder must be set to
addresses 1–4). If you swap the cables of two motors on the decoder, their buttons in the panel swap too.

## How to design the desk

The designer is for drawing the control desk from tiles, the way it looks in a real signal box.

1. Open a console window in the application folder and run:

```
npm run dev:designer
```

2. Go to http://localhost:5174 in your browser

3. Create a new desk (up to 75 × 25 tiles) or load a saved one

4. Drag tiles from the panel on the right onto the grid. Drag a tile off the grid to remove it; Esc cancels
   a drag. Near the edge of the grid the desk scrolls by itself.

5. **+** after the last column and below the last row adds a column or row. Clicking a column or row header
   lets you delete it.

6. The desk is remembered in the browser. **Options → Save desk** saves it to a `desk-layout.json` file. If the layout breaks the rules (e.g. a main signal with no route button next to it, a missing counter for an `Sz` button), the designer lists the errors and asks whether to save anyway.

7. Every main signal needs a symbol (click the tile and type it in the **Symbol** field). The symbol of a main
   signal is shown in the designer only; the desk app does not show it.

> **Note:** main signals can currently be placed on a horizontal or vertical route only. The application does not
> let you define a main signal on a diagonal route.

> You can see all available tiles under **Options → Tile gallery**.

## When something does not work

| Problem                                         | What to do                                                                                   |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Turnouts do not respond                         | Check that the z21 is on and that `.env` holds its correct address.                          |
| The computer cannot reach the z21               | Connect the computer to the same network as the z21 (not a guest network).                   |
| z21 Start reports that LAN control is blocked   | Unlock it with the Z21 Maintenance tool according to Roco's instructions.                    |
| A motor only twitches or does not reach the end | Increase `PULSE_MS` in `.env`.                                                               |
| A motor gets hot                                | Decrease `PULSE_MS` in `.env`.                                                               |
| Signals do not change                           | Start the SemafoR program before PulpiT.                                                     |
| Typing `npm` gives an error                     | Install NodeJS (see [Software requirements](#software-requirements)) and open a new console. |

Clicking a button again before the turnout has finished moving changes nothing. Turnouts are thrown one
after another.

The panel shows the last command sent to a turnout and what the command station reported. It cannot see
where the turnout on the layout really is.

Wire the frog polarity through the Tillig motor's contacts according to the motor's manual.

## For advanced users

The project structure, all settings, making new tiles, releasing versions and the details of talking to the
z21 are described in [README_tech.md](README_tech.md) (in Polish).

## License and copyrights

Copyright (c) Marcin Gierczak

Licensed under the MIT license: https://github.com/Class66/PulpiT/blob/main/LICENSE
