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

### Signals (the SemafoR program on a second computer)

The desk sends signal aspects to the SemafoR program, also when it runs on another computer on the same network.

1. In `.env` enter the address of the computer running SemafoR, e.g.:

   ```
   SEMAFOR_IP=192.168.100.21
   ```

2. In `apps\server\data\semafor.json` assign each desk signal a SemafoR signal and its codes, e.g.:

   ```json
   "D": {
     "semaphore": "Sm2",
     "aspects": { "stop": "S1", "proceed": "S2", "shunting": "MS2", "substitute": "SZ" }
   }
   ```

   - `D` is the signal's name on the desk (the symbol of the green button beside a main signal, or the symbol of a
     shunting signal),
   - `Sm2` is the signal's name in SemafoR,
   - `stop`, `proceed`, `shunting` and `substitute` are the desk aspects; `S1`, `S2`, `SZ`, `MS1`… are SemafoR's
     codes. An aspect without a code is not sent.
   - The shunting aspect "shunting allowed" (`Ms2`, white light) is `"shunting": "MS2"` - also on a main signal (e.g.
     `Sm1`) that has a white lamp.

   If a signal must show a different code on a particular route, add it under `routes` with the route's name from the
   designer. List only what differs; the rest comes from `aspects`:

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

   Signal `F` shows `S2` on route `<F -> E -> C -> A>`, `S10` on `<F -> D -> B -> A>`, and `S13` on any other (e.g.
   `<F -> D -> B)`).

   > **Note:** you add the route rules to `semafor.json` by hand, separately for every route on which a signal must
   > show a different code. The designer does not create them. The route name must be exactly as in the designer
   > (brackets, arrows and spaces included, e.g. `<F -> E -> C -> A>`); you will find the names in the route editor or
   > in `desk-layout.json`. A route whose name does not match gets the defaults from `aspects`. After renaming a route
   > in the designer, rename it in `semafor.json` too.

   > **Important:** on a route with several signals (e.g. `<F -> E -> C -> A>`) give all its signals their aspects
   > within 1 s or from the end (first `C`, then `F`). If you set `F` more than 1 s before `C`, the shorter route
   > (`<F -> E -> C)`) locks and signal `F` shows the default code (`S13`) instead of the route's (`S2`).

   A real repeater signal (SemafoR type `Sp`, e.g. `Sp1`) follows the code of a main signal. Add it under `repeaters`
   of that main signal, with the repeater's name in SemafoR:

   ```json
   "F": {
     "semaphore": "Sm1",
     "aspects": { "stop": "S1", "proceed": "S13", "shunting": "MS2", "substitute": "SZ" },
     "repeaters": {
       "Sp1": { "default": "SP1", "codes": { "S2": "SP2", "S13": "SP3" } }
     }
   }
   ```

   - `default` is shown when the main signal shows `S1` or a code not listed in `codes` (here e.g. `SZ`),
   - `codes` gives, by the main signal's code (written exactly as in `aspects` and `routes`), the repeater's code.
     Here `Sp1` shows `SP2` while `Sm1` shows `S2`, and `SP3` while it shows `S13`.
   - One main signal may have several repeaters.

3. On the computer running SemafoR allow incoming connections on TCP port `4000` in Windows Firewall. Preferably
   give that computer a fixed IP address (in the router).

4. Check the connection: on the PulpiT computer open `http://192.168.100.21:4000/Sm1/S2` in a browser - signal `Sm1`
   should change.

When the desk opens, every mapped signal is set to stop. A real signal gets proceed or shunting only once the SRK
module locks its route - then all signals of that route change together. On the desk the aspect lights up earlier,
1 s after the button press. Stop and the substitute aspect reach the real signal as on the desk, 1 s after the press.

## How to run the application

1. Switch on the z21 and (if you use signals) the SemafoR program

2. Open a console window in the application folder (as in step 4 of the installation) and start the server:

```
npm start
```

3. Open a second console window the same way and start the desk:

```
npm run dev
```

4. Open a web browser and go to http://localhost:5173. You will see the desk (see
   [How to operate the desk](#how-to-operate-the-desk)).

5. To finish, press **Ctrl+C** in both console windows. The server first switches the motor off safely, then closes.

> Both console windows must stay open the whole time you use the desk.

## How to operate the desk

The desk app shows the desk saved by the designer and operates it like a real signal box. It also throws the
turnouts on the layout through the z21 (see [Real turnouts](#real-turnouts)).

1. Copy the `desk-layout.json` saved by the designer to `apps/server/data/desk-layout.json`.

2. Start the application and open the desk in a browser (see [How to run the application](#how-to-run-the-application)).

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

### Real turnouts

Two files in `apps\server\data` say which turnouts the desk drives. The desk reads them when it opens, so reload the
page after a change.

**`turnout.json`** says which turnout on the layout (`z21`, 1–4) each desk turnout is. The key is the symbol of the
turnout on the desk:

```json
{
  "turnouts": {
    "2": { "z21": 4 },
    "3": { "z21": 2, "throwsOnClick": false, "default": "diverging" }
  }
}
```

- A turnout that is not listed exists on the desk only.
- With `"throwsOnClick": false` the black button changes only the lamp on the desk. The motor moves when a route
  listed in `turnout-routes.json` locks. Without the setting the motor moves on every click.
- `"default"` is the turnout's usual position, `"straight"` or `"diverging"`: the desk shows it when it opens, and
  the button below sets it. Without the setting, and for a turnout that is not listed, it is `straight`.

**`turnout-routes.json`** says how a locked route sets the turnouts that lie on it, `straight` or `diverging`. The
route name must be exactly as in the designer:

```json
{
  "routes": {
    "<F -> E -> C -> A>": { "3": "straight", "4": "diverging" }
  }
}
```

The button **Set default turnouts** at the top of the desk:

- The program cannot see where the points lie. Press it after you start or reload the desk: it sets every turnout on
  the desk to its default position and sends that to every mapped turnout on the layout. Opening the desk alone sends
  nothing.
- It is disabled while a route is locked or a signal does not show stop.
- The motors move one after another, so wait about 5 seconds before you set a route.
- Press it only when no train stands on the turnouts: the desk does not know about routes locked in another browser
  tab, or locked before the page was reloaded.

> **Important:** when the top bar shows `No connection to the server: real turnouts are not thrown`, the motors do not
> move, and clicks made then are not sent later. If a route locked meanwhile, release it and set it again. The signals
> on the layout do not wait for the motors.

[![PulpiT Designer - creating locked shunting route](/images/designer.png)](https://www.youtube.com/watch?v=HVeBNKbdSB8)
[![PulpiT Desk - locking routes](/images/desk.png)](https://www.youtube.com/watch?v=ylIK0TLurSw8)

## Turnout numbers

The `z21` numbers (1–4) in `turnout.json` are the consecutive outputs of the LS100 decoder (the decoder must be set to
addresses 1–4). If you swap the cables of two motors on the decoder, swap their numbers in `turnout.json` too. The
symbols of the turnouts on the desk need not match these numbers: `turnout.json` connects them. If a motor goes to the
wrong side, swap its two wires on the decoder.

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

> All available tiles are in the panel on the right (**Tiles** button). Hover over a tile to see its name.

## When something does not work

| Problem                                         | What to do                                                                                   |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Turnouts do not respond                         | Check that the z21 is on and that `.env` holds its correct address.                          |
| The desk does not move a motor                  | Check `turnout.json`, the errors listed when the desk opens, and that `npm start` runs.      |
| The layout does not match the desk              | Press **Set default turnouts**.                                                              |
| The computer cannot reach the z21               | Connect the computer to the same network as the z21 (not a guest network).                   |
| z21 Start reports that LAN control is blocked   | Unlock it with the Z21 Maintenance tool according to Roco's instructions.                    |
| A motor only twitches or does not reach the end | Increase `PULSE_MS` in `.env`.                                                               |
| A motor gets hot                                | Decrease `PULSE_MS` in `.env`.                                                               |
| Signals do not change                           | Start SemafoR before PulpiT. Check `SEMAFOR_IP` in `.env`, `semafor.json` and the firewall.  |
| Typing `npm` gives an error                     | Install NodeJS (see [Software requirements](#software-requirements)) and open a new console. |

Clicking a button again before the turnout has finished moving changes nothing. Turnouts are thrown one
after another.

The desk shows the position it set a turnout to. It cannot see where the turnout on the layout really is.

Wire the frog polarity through the Tillig motor's contacts according to the motor's manual.

## For advanced users

The project structure, all settings, making new tiles, releasing versions and the details of talking to the
z21 are described in [README_tech.md](README_tech.md) (in Polish).

## License and copyrights

Copyright (c) Marcin Gierczak

Licensed under the MIT license: https://github.com/Class66/PulpiT/blob/main/LICENSE
