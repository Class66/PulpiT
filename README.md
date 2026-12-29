# PulpiT

![Pulpit Image](/images/pulpit.jpg)

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT) [![GitHub release](https://img.shields.io/github/v/release/Class66/PulpiT)](https://GitHub.com/Class66/PulpiT/releases/)

<a href="https://github.com/Class66/PulpiT/blob/main/README_PL.md"><code>Polska wersja **TUTAJ**</code></a><br>

PulpiT is a control desk for a model railway, in your web browser. You draw the desk of your station, then use it to
throw turnouts, set signals and lock routes, as in a real signal box.

Watch how it works (the designer and the desk):

[![PulpiT Designer - creating locked shunting route](/images/designer.png)](https://www.youtube.com/watch?v=HVeBNKbdSB8)
[![PulpiT Desk - locking routes](/images/desk.png)](https://www.youtube.com/watch?v=ylIK0TLurSw)

## Contents

- [What you need](#what-you-need)
- [Installation](#installation)
- [First run](#first-run)
- [Your own desk](#your-own-desk)
- [Connecting the layout](#connecting-the-layout)
- [Operating the desk](#operating-the-desk)
- [When something does not work](#when-something-does-not-work)
- [For advanced users](#for-advanced-users)
- [License](#license)

## What you need

To try the program, a computer with Windows, Mac or Linux is enough. To control a layout you also need:

- a Roco z21 command station connected to a router; the computer must be on the same network (not a guest Wi-Fi),
- a Lenz LS100 turnout decoder (it handles four turnouts),
- Tillig 86112 turnout motors, each with a Lenz LA010 adapter,
- the [SemafoR](https://github.com/Class66/SemafoR) program, if you want to control signals.

## Installation

1. Install NodeJS from https://nodejs.org/ (the version marked `LTS`, at least 24.12).
2. On the [Releases](https://github.com/Class66/PulpiT/releases) page click the latest version and download
   **Source code (zip)**.
3. Unzip it to a folder of your choice.
4. Open that folder, click the address bar at the top of the window, type `cmd` and press Enter. A console window opens.
5. Type these commands in it, one after the other, and wait a few minutes:

   ```
   npm install
   npm run build
   ```

> Installing a new version? Copy the `apps\server\.env` file and the `apps\server\data` folder to it from the old one.
> They hold your settings and your desk. Then run `npm install` and `npm run build` again.

## First run

The program comes with a sample desk. Try it **with the z21 switched off**, because it is set up for the author's layout.

1. In the console window type:

   ```
   npm start
   ```

2. Open http://localhost:3000 in your browser. You will see the desk.

   From another computer or a tablet on the same network use `http://<IP address of this computer>:3000`. If Windows
   asks about the firewall, allow access on private networks only. Anyone on the network can then operate your layout. Operate the layout from one open
   desk at a time: two desks do not see each other’s locked routes.

3. Press the green button `A`. After a moment the signal turns green and the track of the route lights up white.
4. Press `A` again, wait for the red light and press `Za`. The route is released.

The console window must stay open while you work. To finish, press **Ctrl+C** in it.

## Your own desk

You draw the desk in the designer, from tiles.

1. With `npm start` running, open http://localhost:3000/designer/ in your browser.

2. Click **New desk** and enter the size of the desk (up to 75 × 25 tiles). You can enlarge it later with the **+**
   buttons at its edges, and delete a column or row by clicking its header.

   If you already have a desk file, click **Load from file** instead (later: **Options → Load desk**). It loads the tiles
   and the recorded routes. To start with, you can open the sample `apps\server\data\desk-layout.json`.
3. Drag tiles from the panel on the right onto the desk. To remove a tile, drag it off the desk.
4. Click a tile with a signal, a turnout or a button and type its name in the **Symbol** field. An example for the main
   signal `A` and the shunting signal `Tm1`:

   | Tile                                   | Symbol       |
   | -------------------------------------- | ------------ |
   | main signal and the green button by it | `A`          |
   | white button (shunting)                | `Am`         |
   | substitute signal button               | `SzA`        |
   | repeater signal                        | `SpA`        |
   | shunting signal                        | `Tm1`        |
   | route release button                   | `Za`, `Ztm1` |
   | turnout                                | e.g. `1`     |

5. Record the routes. Without them signals refuse to show proceed.
   1. Click **Add route** (for trains) or **Add shunting route**.
   2. Click the track tiles one after another, starting with the signal at which the route begins. Set a turnout with its
      black button before you click its tile.
   3. Click **Stop recording**, type a name and click **Save**.
6. Choose **Options → Save desk**. If something is missing, the program lists the errors.
7. Copy the saved `desk-layout.json` file to the `apps\server\data` folder (replace the sample one) and reload the desk page.

> A main signal can stand on a horizontal or vertical track only, not on a diagonal one.

## Connecting the layout

**The z21 command station**

1. In the `apps\server` folder copy the `.env.example` file and name the copy `.env`.
2. Open `.env` in Notepad and enter the address of your z21 on the `Z21_IP=` line. You will find it in the Z21 app or in
   your router's settings.
3. Save the file and restart the program. Do so after every change in `.env`.

**Turnouts.** In the `turnout.json` and `turnout-routes.json` files in the `apps\server\data` folder enter which turnout
on the desk is which on the layout. [See how to do it](README_tech.md#zwrotnice-z-pulpitu) (in Polish).

**Signals.** On the `SEMAFOR_IP=` line of `.env` enter the address of the computer running SemafoR, and in
`apps\server\data\semafor.json` the names of the signals and their aspects.
[See how to do it](README_tech.md#semafory-semafor) (in Polish).

> **Important:** these three files in the `data` folder describe the author's layout. Change them before you switch the
> z21 on.

## Operating the desk

Switch on the z21 and the SemafoR program first, then start PulpiT.

1. **At the start** press **Set default turnouts** and wait about 5 seconds. The program cannot see how the turnouts
   really lie, so it sets them all again. No train may stand on the turnouts then.
2. **A turnout** is thrown with its black button.
3. **A signal** is set with its button: green - proceed, white - shunting, `Sz` - substitute signal. A second press sets
   it to stop.
4. **A route** locks by itself after 1 s, once its turnouts and signals are set, and lights up white. Its turnouts cannot
   be thrown then.
5. **A route with several signals** is set from the end: the last signal first, the first one last.
6. **To release a route**, set its signals to stop and press the release button (e.g. `Za`).

When the program refuses a press, nothing changes and the top bar says why.

## When something does not work

| Problem                                         | What to do                                                                                                |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Typing `npm` gives an error                     | Install NodeJS and open a new console.                                                                    |
| The page shows `Cannot GET /`                   | Run `npm run build`, then `npm start` again.                                                              |
| The bar shows `No route for signal A`           | Set the turnouts, release the route that is in the way, or record the missing one in the designer.        |
| The bar shows `No connection to the server…`    | Check that `npm start` is running. Release a route that locked meanwhile and set it again.                |
| No turnout responds                             | Check that the z21 is on, on the same network as the computer, and that its address in `.env` is right.   |
| One turnout does not respond                    | Check `turnout.json` and the errors listed when the desk opens.                                           |
| A turnout goes to the wrong side                | Swap the two wires of its motor on the decoder.                                                           |
| The layout does not match the desk              | Press **Set default turnouts**.                                                                           |
| A motor only twitches or does not reach the end | Increase `PULSE_MS` in `.env` (e.g. from `1000` to `1500`). It is the motor's power time in milliseconds. |
| A motor gets hot                                | Decrease `PULSE_MS` in `.env`.                                                                            |
| Signals do not change                           | Start SemafoR before PulpiT. Check `SEMAFOR_IP` in `.env`, `semafor.json` and the firewall.               |
| z21 Start reports that LAN control is blocked   | Unlock it with the Z21 Maintenance tool according to Roco's instructions.                                 |

## For advanced users

All the settings, the project structure, making new tiles and talking to the z21 are described in
[README_tech.md](README_tech.md) (in Polish).

## License

Copyright (c) Marcin Gierczak

Licensed under the MIT license: https://github.com/Class66/PulpiT/blob/main/LICENSE
