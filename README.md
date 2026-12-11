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
| `apps/panel`       | control desk (React) - skeleton for now, no logic                             |
| `apps/designer`    | desk designer (React) - skeleton for now, no logic                            |
| `packages/layout`  | shared by the desk and the designer - for now only tile graphics (.png)       |

1. In the root folder run: `npm install`
2. Start the server: `npm start`. The old panel (turnouts only) is at http://localhost:3000
3. Control desk (to be implemented): `npm run dev`, then http://localhost:5173
4. Designer (to be implemented): `npm run dev:designer`, then http://localhost:5174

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
| `LAYOUT_FILE` | desk layout file (relative to `apps/server`)     | data/layout.json |

Default values are in `apps/server/src/config.ts`. The list of turnouts `TURNOUTS` (currently 1–4) is also
hardcoded there. The server code is in `apps/server/src/` (entry point: `apps/server/src/index.ts`).
Turnout numbering and DCC addresses are described in detail in [README_tech.md](README_tech.md) (in Polish).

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
