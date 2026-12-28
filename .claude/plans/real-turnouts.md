# Real turnouts from the desk app

## Context

The desk app only simulates turnouts; only the old panel (`apps/server/public/index.html`) drives the z21. The z21
cannot report where the points physically lie, so the operator needs a button that puts every real turnout to a known
state (straight). The desk must also drive the real turnouts: some on a click of the black button, others only when a
route locks. Desk numbers differ from the LS100 addresses, so a mapping file is needed.

The turnout lamp on the tile and the 1 s simulated move stay exactly as they are.

## Decisions (user)

- Start state: all straight, set by a **button** only. Nothing is sent when the server or the page starts.
- Straight = position `A` on all four drives, diverging = `B`.
- Mapping desk → z21: 5→1, 3→2, 4→3, 2→4. Desk turnout 1 is not mapped (desk only).
- Desk turnouts 3 and 4 do not move their drives on a click, only when a route from `turnout-routes.json` locks.
- `turnout-routes.json` gives explicit positions, which may differ from the points recorded in the route.
- SemafoR signals do not wait for the drives.

## Assumptions (confirmed with the plan)

- The desk app has **no menu** today (only the designer has one). The button goes in the top bar right after the title
  `PulpiT Desk`, in the `menu` slot of `TopBar`; a future menu would stand to its left.
- Label: `Set turnouts straight` (the UI is in English).
- The button also puts all turnouts on the desk straight (desk turnout 1 included), so desk and layout agree. It moves
  the drives of all mapped turnouts, also 3 and 4.
- While any route is locked, or any signal is not at stop, the button is refused with a notice: points could move under
  a train.

## Config files (`apps/server/data/`)

`turnout.json`: keys are the turnout symbols on the desk; `throwsOnClick` defaults to `true`.

```json
{
  "turnouts": {
    "2": { "z21": 4 },
    "3": { "z21": 2, "throwsOnClick": false },
    "4": { "z21": 3, "throwsOnClick": false },
    "5": { "z21": 1 }
  }
}
```

`turnout-routes.json`: keys are route names as in `desk-layout.json` (as in `semafor.json`).

```json
{ "routes": { "<F -> E -> C -> A>": { "3": "straight", "4": "diverging" } } }
```

A locked route moves only the turnouts listed for it. Initial content: turnouts 3 and 4, positions taken from the
recorded points, for the 13 routes that use them:

| Route | 3 | 4 |
|---|---|---|
| `<F -> E -> C)`, `<F -> E -> C -> A>`, `<F -> E -> C) shunting`, `<E -> F>`, `<E -> F> shunting` | straight | diverging |
| `<F -> Tm1 -> buffer) shunting`, `<Tm1 -> F> shunting` | diverging | diverging |
| `<Tm3 -> Tm1 -> buffer) shunting`, `<Tm1 -> Tm3 -> buffer)` | diverging | straight |
| `<A -> C -> E -> Tm3 -> buffer) shunting`, `<E -> Tm3 -> buffer) shunting`, `<Tm3 -> E -> C) shunting`, `<Tm3 -> E -> C -> A> shunting` | straight | straight |

## Design

```
desk: click / route locked / button --WebSocket /ws { type:'set', number, position }--> server queue --> z21
      ^-- GET /api/turnouts, GET /api/turnout-routes, GET /api/config (known addresses)
```

- **Server**: only the two GET endpoints are new. The `set` message, its validation and the queue
  (`turnouts.ts`: `PULSE_MS`, `GAP_MS`, debounce, safe shutdown) are reused unchanged.
- **Desk**: a new folder `apps/desk/src/turnouts/`, outside the SRK module, following `semafor.ts`/`route-log.ts`
  (`connectX(srk, …)` subscribes and returns the stop function; dependencies injected).
- **Click**: found by comparing `pressed` in `SrkState.turnouts` with the previous state. A refused or ignored press
  changes nothing there, so nothing is sent.
- **Route**: a new index in `SrkState.lockedRoutes` sends the positions listed for that route. Release sends nothing.
- **Bad config**: invalid entries are skipped and listed in the existing problems `ErrorDialog`. Checked: file shape,
  `z21` a whole number known to the server, one address used twice, a symbol that is no turnout or is ambiguous, an
  unknown route name, an unmapped turnout in a route or one that does not lie on it, a position other than `straight`/`diverging`.
  A missing `turnout.json` means a simulated desk as today, without the button.
- **No connection**: moves are dropped, never sent later (late moves could hit a train). The top bar shows
  `No connection to the server: real turnouts are not thrown`, the button is disabled, and the desk reconnects
  every 1.5 s.

Known limits (to document): each tab has its own desk state; after a page reload the desk shows straight while the
drives stay where they were, so press the button; several drives move one after another (about 1.25 s each).

## Branches

- Feature branch `feat/real-turnouts` from an up-to-date `main`. Each stage gets a branch from it, merged back into it;
  at the end one PR `feat/real-turnouts` → `main`.
- Names use hyphens: git cannot hold both `feat/real-turnouts` and `feat/real-turnouts/...`.
- CI (`pr-checks.yml`) runs only for PRs to `main`, so every stage runs the checks locally.
- Commits, pushes, merges and PRs only on the user's request: work stops after each stage with a report.

## Stages

Every stage ends with: tests, `npm run format`, `lint`, `typecheck`, `test`, `code-critic`, progress updated in the plan.

### Stage 1: config files and server (`feat/real-turnouts-config`) - done 2026-12-28
- Copy this plan to `.claude/plans/real-turnouts.md`.
- Add both JSON files. `config.ts` and `.env.example`: `TURNOUT_FILE`, `TURNOUT_ROUTES_FILE` (defaults as above).
- `web.ts`: `GET /api/turnouts`, `GET /api/turnout-routes` through the existing `sendJsonFile`; wire in `index.ts`.
- Tests in `web.test.ts`: content served, 404 when missing, 500 when not JSON.
- Done when: both endpoints return the files, and an edited file shows up without a server restart.

### Stage 2: click moves the drive (`feat/real-turnouts-click`) - done 2026-12-28
- `turnouts/turnout-config.ts`: loads and validates against the topology; returns the config and `problems`.
  Symbols are matched against turnout tiles only: track tiles on the desk also carry the symbols 1 and 2.
- `turnouts/turnout-link.ts`: WebSocket to `/ws` (already proxied by Vite), reconnect, connection status, `send`.
- `turnouts/turnout-driver.ts`: `connectTurnouts(srk, config, link)` sends the clicks of `throwsOnClick` turnouts.
- `control-desk.tsx`: start it, merge the problems, show the connection notice when there is no SRK notice.
- Done when: a click on 2 sends z21 address 4 and on 5 address 1; clicks on 1, 3, 4 send nothing; lamps work as before.
- Deviation: a `use-turnouts.ts` hook loads the files and ties the link to the driver, so the driver takes `send` only.
- Open: on a network cut without a TCP close (desk over the LAN) a socket stays open and may deliver a move late, with
  no notice. A fix needs a heartbeat in the server and the desk; the user has not decided yet.

### Stage 3: a locked route moves the drives (`feat/real-turnouts-routes`) - done 2026-12-28
- `turnout-config.ts` validates `turnout-routes.json`; `turnout-driver.ts` reacts to newly locked routes.
- Done when: locking `<F -> E -> C -> A>` sends 2→`A` (desk 3) and 3→`B` (desk 4) once; release and routes that are not
  listed send nothing; a longer route that replaces a shorter one sends its own list.
- Added after review: a route may list only turnouts that lie on it (no flank protection).
- Known limit for stage 5: a route that locks with no connection stays locked with its drives unmoved (SemafoR still
  shows proceed); release it and set it again.

### Stage 4: the button (`feat/real-turnouts-straighten`) - done 2026-12-28
- SRK: `straightenTurnouts(state, topology, now)` in `srk-commands.ts` (refused while a route is locked; diverging
  turnouts move for `TURNOUT_MOVE_MS`; locks rescheduled) and `straightenTurnouts()` on `Srk` in `srk-engine.ts`,
  returning whether it was accepted.
- Driver: when accepted, sends `A` to every mapped address. A clickable turnout may be sent twice (click detection plus
  the button); the server debounce absorbs it, covered by a test.
- `desk-page.tsx`: pass a `menu` slot to `TopBar`; `control-desk.tsx`: the existing `Button`, size `small`.
- Done when: a press sends `A` to all four addresses and the desk shows all straight; with a locked route nothing is
  sent.

- Changed after review (user's decision): refused also while a signal has a command or shows an aspect, so a route
  cannot lock right after the press. No lock is pending then, so the command reschedules none.
- Known limits for stage 5: wait about 5 s after the button before setting a route; the button does not know about
  routes locked in another tab or before a reload, so press it only with no train on the points.

### Stage 5: docs and layout test (`docs/real-turnouts`)
- `README.md`, `README_PL.md`, `README_tech.md`: the button, both files, new variables, the limits.
- New `.claude/reference/real-turnouts.md` (permanent parts); update `srk.md` and `CLAUDE.md` ("nothing goes to the z21
  yet"); delete `.claude/plans/real-turnouts.md`.
- The user tests on the layout; then the PR to `main`.

## Verification

1. After each stage: `npm run typecheck`, `npm run lint`, `npm run stylelint`, `npm test`, `npm run build`.
2. Without hardware: a small UDP listener in the scratchpad stands in for the z21 (`Z21_IP=127.0.0.1`); run `npm start`
   and `npm run dev`, operate the desk in the browser and check addresses, positions and that each activate is
   followed by its deactivate. Stop the server to check the notice, the disabled button and the reconnect.
3. On the layout (user), no trains: the button first, then clicks on 2 and 5, then one route from each table row.
   If a drive goes the wrong way or the wrong drive moves, correct `turnout.json` or the wiring.
