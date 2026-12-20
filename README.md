# PulpiT

![Pulpit Image](/images/pulpit.jpg)

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT) [![GitHub release](https://img.shields.io/github/v/release/Class66/PulpiT)](https://GitHub.com/Class66/PulpiT/releases/)

<a href="https://github.com/Class66/PulpiT/blob/main/README_PL.md"><code>Wersja polska **TUTAJ**</code></a><br>

PulpiT is a program that simulates a real railway control desk. It lets you set and lock routes, throw
turnouts and show aspects on signals in a way you configure beforehand. The signals are driven by a separate
program, SemafoR.

**Note**: for the signals to show aspects, the SemafoR program must be started first. Its server is enough;
the page for setting signals by hand is not needed.

## What you need

**Layout hardware**

- a Roco z21 command station,
- a Lenz LS100 turnout decoder (one decoder handles four turnouts),
- Tillig 86112 turnout motors, each with a Lenz LA010 adapter.

**Computer**

- a Windows computer (or any other that runs Node.js),
- the free **Node.js** program, version 24.12 or newer: download the "LTS" version from
  [nodejs.org](https://nodejs.org) and install it by clicking "Next",
- the computer and the z21 on the same home network: the computer connects to the same router as the z21,
  with a cable or over Wi-Fi. A guest Wi-Fi network usually will not work, because it keeps devices apart.

## First start

1. Download the program: on the [Releases](https://github.com/Class66/PulpiT/releases) page click the latest
   version, download **Source code (zip)** and unpack it wherever you like.
2. Open the unpacked PulpiT folder, click the address bar at the top of the window, type `cmd` and press Enter.
   A black command window opens.
3. Type `npm install` in it and press Enter. The program downloads the files it needs; this takes a few
   minutes and is done only once (and again after downloading a new version).
4. Set the address of your z21 (see [Settings](#settings)).

## Everyday start

1. Switch on the z21 and (if you use signals) the SemafoR program.
2. Open a command window in the PulpiT folder (as in step 2 above), type `npm start` and press Enter.
3. Open a web browser and go to http://localhost:3000. You will see a panel with turnout buttons.
4. To finish, click the black window and press **Ctrl+C**. The program first switches the motor off safely,
   then closes.

The command window must stay open the whole time you use the panel.

## Settings

Settings are kept in a text file:

1. Go to the `apps\server` folder and copy the `.env.example` file. Name the copy `.env`.
2. Open `.env` in Notepad.
3. On the `Z21_IP=` line enter the address of your z21 (you will find it in the Z21 app or in your router's
   settings), e.g. `Z21_IP=192.168.0.111`.
4. Save the file and start the program again.

If a motor does not reach its end position, increase `PULSE_MS` (e.g. from `1000` to `1500`). If a motor gets
hot, decrease it. It is the time in milliseconds for which the motor gets power after a click.

## Turnout numbers

Turnouts 1–4 in the panel are the consecutive outputs of the LS100 decoder (the decoder must be set to
addresses 1–4). If you swap the cables of two motors on the decoder, their buttons in the panel swap too.

## Desk designer (in progress)

The designer is for drawing the control desk from tiles, the way it looks in a real signal box.

1. In a command window in the PulpiT folder type `npm run dev:designer` and press Enter.
2. Go to http://localhost:5174 in your browser.
3. Create a new desk (up to 75 × 25 tiles) or load a saved one.
4. Drag tiles from the panel on the right onto the grid. Drag a tile off the grid to remove it; Esc cancels
   a drag. Near the edge of the grid the desk scrolls by itself.
5. **+** after the last column and below the last row adds a column or row. Clicking a column or row header
   lets you delete it.
6. The desk is remembered in the browser. **Options → Save desk** saves it to a `desk-layout.json` file.

You can see all available tiles under **Options → Tile gallery**.

The actual control desk (`npm run dev`, address http://localhost:5173) is still being prepared.

## When something does not work

| Problem                                         | What to do                                                                           |
| ----------------------------------------------- | ------------------------------------------------------------------------------------ |
| Turnouts do not respond                         | Check that the z21 is on and that `.env` holds its correct address.                  |
| The computer cannot reach the z21               | Connect the computer to the same network as the z21 (not a guest network).           |
| z21 Start reports that LAN control is blocked   | Unlock it with the Z21 Maintenance tool according to Roco's instructions.            |
| A motor only twitches or does not reach the end | Increase `PULSE_MS` in `.env`.                                                       |
| A motor gets hot                                | Decrease `PULSE_MS` in `.env`.                                                       |
| Signals do not change                           | Start the SemafoR program before PulpiT.                                             |
| Typing `npm` gives an error                     | Install Node.js (see [What you need](#what-you-need)) and open a new command window. |

Clicking a button again before the turnout has finished moving changes nothing. Turnouts are thrown one
after another.

The panel shows the last command sent to a turnout and what the command station reported. It cannot see
where the turnout on the layout really is.

Wire the frog polarity through the Tillig motor's contacts according to the motor's manual.

## For advanced users

The project structure, all settings, making new tiles, releasing versions and the details of talking to the
z21 are described in [README_tech.md](README_tech.md) (in Polish).
