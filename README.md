# PulpiT

![Pulpit Image](/images/pulpit.jpg)

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT) [![GitHub release](https://img.shields.io/github/v/release/Class66/PulpiT)](https://GitHub.com/Class66/PulpiT/releases/)

<a href="https://github.com/Class66/PulpiT/blob/main/README_PL.md"><code>Wersja polska **TUTAJ**</code></a><br>

PulpiT is an application for switching turnouts and setting signal aspects according to a chosen route. The signals are driven by a separate application, SemafoR.<br>

Once a route is selected and confirmed, the program sends the appropriate commands to the Lenz decoder, which throws the selected turnouts into the requested positions. After the turnouts have been thrown, it sends a request to the SemafoR application to show the matching aspects on the signals.

**Note**: For the signal aspects to be set correctly, the SemafoR application must be started beforehand. Starting its server is enough - there is no need to run its web application (UI) used for setting the signals manually.

## Requirements and hardware

- Node.js 24.12 or newer
- A computer and a Roco z21 on the same LAN
  (z21 start: LAN control must be unlocked if it is blocked)
  - the computer does not need a cable connection to the z21 - it only has to be in the same subnet,
    e.g. connected over Wi-Fi to the same router the z21 is plugged into with a cable
  - the computer's IP address and subnet mask must include the z21's address
    (e.g. z21: 192.168.0.111, computer: 192.168.0.x, mask 255.255.255.0)
  - the Wi-Fi network must not isolate devices from each other (guest networks often do)
- Turnout decoder: one Lenz Digital plus Systembausteine LS100 (drives four turnouts, addresses 1–4)
- An LA010 digital adapter for each individual Tillig 86112 motor
- Tillig 86112 under-baseboard turnout motors

## Installation and running

The project is an npm monorepo (workspaces) with three apps and one shared package:

| Folder             | What it is                                                                    |
| ------------------ | ----------------------------------------------------------------------------- |
| `apps/server`      | server: drives the turnouts through the z21, serves the API, WebSocket, old panel |
| `apps/desk`        | control desk (React) - skeleton for now, no logic                             |
| `apps/designer`    | desk designer (React): desk grid, saving and loading, tile gallery            |
| `packages/layout`  | shared by the desk and the designer: tile graphics, `Tile`, desk format and grid, UI components |

1. In the root folder run: `npm install`
2. Start the server: `npm start`. The old panel (turnouts only) is at http://localhost:3000
3. Control desk (to be implemented): `npm run dev`, then http://localhost:5173
4. Designer (in progress): `npm run dev:designer`, then http://localhost:5174. Create a desk of up to
   75 x 25 tiles or load one from a JSON file; it is kept in the browser and **Options → Save desk**
   downloads it as `desk-layout.json`. Drag tiles from the panel on the right onto the grid and drag a tile
   off the grid to remove it. **+** after the last column and below the last row adds a column or row of
   tiles with the default background of the desk; clicking a column or row header deletes it. Escape cancels a drag; near the edge of the grid the desk scrolls by itself.

## Configuration

Settings are given as environment variables. The easiest way is to copy `apps/server/.env.example` to
`apps/server/.env` and enter your own values there. Variables set in the terminal take precedence over `.env`.

| Variable      | Meaning                                          | Default          |
| ------------- | ------------------------------------------------ | ---------------- |
| `Z21_IP`      | IP address of the z21 command station           | 192.168.0.111    |
| `Z21_PORT`    | z21 LAN UDP port                                 | 21105            |
| `PORT`        | HTTP port of the panel                           | 3000             |
| `PULSE_MS`    | how long the motor is powered after a click [ms] | 1000             |
| `GAP_MS`      | pause between consecutive turnouts [ms]          | 250              |
| `LAYOUT_FILE` | desk layout file (relative to `apps/server`)     | data/desk-layout.json |

Default values are in `apps/server/src/config.ts`. The list of turnouts `TURNOUTS` (currently 1–4) is also
hardcoded there. The server code is in `apps/server/src/` (entry point: `apps/server/src/index.ts`).
Turnout numbering and DCC addresses are described in detail in [README_tech.md](README_tech.md) (in Polish).

## Desk tiles

A desk is built from square tiles. Each tile is the `Tile` component from `packages/layout/src/tile/`:
up to eight graphics stacked on top of each other (background, bumper, diagonal route, straight route,
button, main signal, repeater signal, shunting signal). Route states, signal colours and pressing a button
are props, so one tile shows every state. A tile with a straight route, a diagonal shunting signal, or a release or substitute button can also show a label (the `symbol` prop):
the symbol of a signal, turnout, track or button. The tile places it clear of the graphics. The font is u_DIN 1451 Mittelschrift under the SIL Open Font License 1.1
(`packages/layout/assets/fonts/`, licence in `OFL.txt` next to it). Ready-made tiles (presets) are entries in
`packages/layout/src/tile-presets/tile-presets.ts`. The full specification is in
[.claude/skills/tile/layers.md](.claude/skills/tile/layers.md).

To see all presets, run `npm run dev:designer`, open http://localhost:5174 and choose
**Options → Tile gallery**. The gallery has controls
for the background, route states, signal colours and clickability, and a symbol field for all tiles; a click on
a button presses it.

### Adding a tile with an AI assistant

The repository has an agent skill, `/tile` for creating new tiles. Give it the graphics of the new tile, joined with `+`:

```
/tile add route-horizontal-off.png + signal-main-horizontal-top-right-red.png
/tile add route-diagonal-top-left-off.png + signal-shunting-diagonal-bottom-left-blue.png with background tile-teal.png
/tile add tiles:
- route-vertical.png
- route-horizontal.png + button-horizontal-green-bottom-right.png
```

The background is `tile-teal-real.png` unless you name another one. Use the base variant of each graphic: a route as
`-off.png` (or without a state), a signal in any colour, a button without `-pressed` or `-locked`. The skill adds the
presets, tests and checks them, and shows them in the gallery. It stops and asks when a file does not
exist, two graphics fall on the same layer, or a tile would get two buttons (a button, shunting signal, release
button or signal substitute button).

Without an AI assistant, add an entry to `tile-presets.ts` by hand. A wrong file name, a graphic on the wrong layer
or two buttons on one tile are reported by `npm run typecheck`.

### Adding new graphics to a layer

Example: a diagonal shunting signal exists only in the bottom-left corner, and you want one in the
top-right corner.

1. Prepare 125×125 px PNG files with a transparent background, aligned like the other graphics of the
   layer (the source is `resources/tiles.psd`). Create every variant the layer needs:
   - route: `<name>-off.png`, `-busy.png`, `-locked.png`, `-set.png`, or a single `<name>.png` without states,
   - signal: one file for each colour of its kind (main: `red`, `green`, `white`, `white-red`;
     repeater: `orange`, `green`; shunting: `blue`, `white`), the colour at the end of the name,
   - button, shunting signal and signal substitute button: each file also as `-pressed.png`,
   - release button: `<name>.png` and `<name>-locked.png` (lamp lit),
   - counter: a single `<name>.png`,
   - plus mark: a single `plus-<orientation>-<position>.png` in the subfolder of its orientation
     (`plus/diagonal/`, `plus/horizontal/`, `plus/vertical/`).

   For the example: `signal-shunting-diagonal-top-right-blue.png`, `…-blue-pressed.png`, `…-white.png`,
   `…-white-pressed.png`. The name must contain the position (`top-left`, `top-right`, `bottom-left`,
   `bottom-right`).
2. Put the files in the layer's folder in `packages/layout/assets/tiles/` (for the example: `signal-shunting/`).
3. Add their names to the matching section of `packages/layout/src/tile/resource-tile-files.ts`.
4. Graphics with a button only: add the button's centre and radius (in the 125×125 grid) to
   `packages/layout/src/tile/hit-areas.ts`, for the example as `'top-right'` under
   `'signal-shunting-diagonal'`. To measure the button, compare a graphic with its `-pressed` variant:
   the pixels that differ are the button.
5. Run `npm run typecheck` and `npm test`. The tests check that the list matches the files on disk, that
   every state, colour and pressed variant exists, and that every button has a hit area.
6. Add a preset with the new graphic (`/tile add …`) and check it in the gallery.

A new kind of layer (other than the thirteen in [layers.md](.claude/skills/tile/layers.md)) needs a change in the
`Tile` component itself.

## Releasing a new version

1. Add your changes to [CHANGELOG.md](CHANGELOG.md) under `## Unreleased` and merge them into `main`.
2. Run `gh workflow run prepare-release.yml -f version=patch` (or `minor` / `major`, or an exact number such as `2.0.0`; the Actions tab works too).
   The workflow bumps the version and opens a Release PR.
   (CI runs on that PR only if the repository has a `RELEASE_TOKEN` secret.)
3. Merge the Release PR. The `release.yml` workflow then creates the `vX.Y.Z` tag and the GitHub release.

If the automatic run after the merge failed, start it by hand: `gh workflow run release.yml`.

## Technical notes

- Mapping used in the project: Roco turnout number 1 -> FAdr 0, 2 -> FAdr 1, and so on.
  (Check that the LS100 addresses match your command station configuration.)
- The panel sends `LAN_X_SET_TURNOUT` and requests `LAN_X_GET_TURNOUT_INFO`.
- The "local" state is the last command sent by the panel.
- The "z21" state is the information received from the command station. It is not a guaranteed
  measurement of the physical blade position, nor a direct reading of the LS100 R/S inputs.
- The Tillig motor and its auxiliary contacts need a separate, correct connection for
  frog polarity, according to the motor's manual.
- One click sends one continuous pulse: the z21 keeps sending the command to the track
  for `PULSE_MS` (1000 ms by default), after which the panel switches it off (`LAN_X_SET_TURNOUT` with Q=0).
  Q=0 mode is deliberate: in queue mode (Q=1) the z21 sends the command to the track only 4 times,
  so the LS100 (factory pulse of about 0.1 s) only jerks the motor and `PULSE_MS` has no effect.
- Change the pulse length with the `PULSE_MS` variable (e.g. `PULSE_MS=1500`).
  If the motor does not reach its end position, increase the value; if it gets hot, decrease it.
- Commands are executed one after another (in Q=0 mode the z21 allows only one active
  output at a time), with a pause of about 0.25 s. Clicking the same button again during
  a pulse is ignored. Ctrl+C during a pulse first switches the output off, then exits the program.
  If the process is killed abruptly during a pulse (Task Manager, computer power loss),
  the z21 may keep the output on until the next command for the same turnout.

If z21 Start reports that LAN control is blocked, unlock it with the Z21 Maintenance tool according to Roco's instructions.
