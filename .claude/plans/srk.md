# SRK module: operating the desk in the desk app

Work in progress, in stages. Read the whole file before working on a stage; update **Progress** and **Deviations**
as you go. When the last stage is done, move the permanent parts (terminology, rules, timing) to
`.claude/reference/srk.md` and delete this file.

## Context

The desk app (`apps/desk`) loads the desk from `GET /api/layout` and drew it read-only; the routes recorded in the
designer travel in the same `desk-layout.json` but nothing used them. `Tile` and `DeskGrid` already draw every state
this feature needs (route states, signal colours, `pressed` buttons and lamps, `tileStates`, `onTileButtonPress`).

The SRK module (Polish *sterowanie ruchem kolejowym*, an interlocking) is an independent module, plain TypeScript
without UI, that operates the desk from the layout and its routes: buttons, signals (shown after 1 s), locking and
releasing routes. The desk app uses it; the designer may later. The UI is in English, like the rest of both apps.

## Branches

- `feat/srk`: the whole feature; merged into `main` at the end (PR, on request).
- One branch per stage, created from `feat/srk`: `feat/srk-1-turnouts`, `feat/srk-2-signals`,
  `feat/srk-3-route-locking`, `feat/srk-4-route-release`, `docs/srk-5-reference`. Before a stage starts, its branch
  is fast-forwarded to `feat/srk` (`git merge --ff-only feat/srk`), after the previous stage was merged there.
- Every stage: implement, tests, `npm run format`, `typecheck`, `test`, `lint`, `stylelint`, `build`, then the
  `code-critic` subagent **with `feat/srk` as the base** (not `main`), then update this file. Commit, push and PR
  (into `feat/srk`) only when the user asks.

## Decisions (user)

- The substitute signal button has the symbol `Sz` + the signal (`SzA` for A), as in the desk rules; `Sp` is for
  repeater signals only.
- Signal buttons are toggles: the green button `A`, the white button `Am`, the button of a shunting signal (`Tm1`)
  and `SzA`. The first press gives the aspect and the button stays pressed; the next press sets stop again.
- Every proceed or shunting command (green, white, shunting signal) lights the lamp of the release button of its
  signal at once (`Za`, `Ztm1`).
- Turnouts are simulated by the SRK module (1 s, as in the designer); no commands to the z21 yet.
- A route locks together with the signal: the configuration counts from the commands, and the route locks 1 s after
  it is met, normally at the same moment the signal changes colour.
- A repeater signal is green only while its main signal shows green, orange otherwise.
- The module lives in `packages/layout/src/srk/`. The designer does not use it in this feature.

## Assumptions (accepted with the plan)

1. The substitute aspect is `white-red` alternating with `red` every 0.5 s (flashing white + red). It never locks a
   route. Counter tiles do not change.
2. One command per signal: while a signal has a command (proceed, shunting, substitute), a press of another of its
   buttons is refused until it is back at stop.
3. A proceed or shunting command is given even when no route matches; a route locks as soon as the configuration
   matches (e.g. after a turnout is thrown). A configuration with a command on any other signal of the route's tiles
   (an opposing one, or any other) does not match.
4. Two matching routes that share a tile: the one with more signals wins, then the longer one, then the one earlier
   in the file.
5. On a `locked` tile no proceed or shunting command is given to a signal that is not one of that route's signals
   (e.g. an opposing one); a signal of the route may get the same aspect again after stop. A substitute signal on a
   `locked` tile is always refused.
6. Release: the signals of the route may be set to stop in any order; when the release button is pressed they must
   all already show stop. Release is immediate.
7. A refused press changes nothing and shows a short notice in the top bar until the next press, e.g.
   `Turnout 1 is on a locked route`. Buttons with a target are always clickable.
8. A main signal is the `signalMain` tile beside a green button on its route and is named by that button's symbol
   (the definition of `checkDeskRules`); a shunting signal is named by its own symbol. A button without a target (a
   wrong or ambiguous symbol) and a route without a start signal do nothing; the desk lists them (`ErrorDialog` after
   loading) and the rest of the desk works.
9. The SRK state lives in the browser, separately in each tab. Server, z21 and SemafoR are out of scope.

## Terminology

| Term | Meaning |
|---|---|
| main signal | a `signal-main` tile; shows `red` (stop), `green` (proceed), `white` (shunting), substitute (`white-red` flashing with `red`) |
| shunting signal | a `signal-shunting` tile; shows `blue` (stop) or `white` (shunting); its button is on the tile |
| repeater signal | a `signal-repeater` tile `Sp` + S; shows `green` when main signal S shows green, `orange` otherwise |
| command | what the operator set for a signal: stop, proceed, shunting or substitute |
| shown aspect | what the signal shows; it follows the command after `SIGNAL_DELAY_MS` |
| release lamp | the lamp of a release button (`pressed` draws `button-release-locked.png`) |
| locked route | every tile of the route `locked`; a turnout shows its set branch `locked`, the other `off` |

## Rules

### Elements, from the layout

| Element | Tile | Symbol | Does |
|---|---|---|---|
| main signal S | `signalMain` beside the green button S on its route | the green button's | – |
| green button | `button` with `-green-` | S | proceed on S |
| white button | `button` with `-white-` | S + `m` | shunting on S |
| substitute button | `buttonSignalSubstitute` | `Sz` + S | substitute on S |
| repeater signal | `signalRepeater` | `Sp` + S | follows S |
| shunting signal T | `signalShunting` (the button is on the tile) | its own, T | shunting on T |
| release button | `buttonRelease` | `Z` + S or T with its first letter in lower case (`Za`, `Ztm1`) | releases the route started at S or T |
| turnout | a turnout tile (black button, `isTurnout`) | its number | throws the points in 1 s |

Start: main signals red, shunting signals blue, repeaters orange, turnouts straight, lamps off, nothing locked.

### Signals

- A command changes the shown aspect after `SIGNAL_DELAY_MS` (1 s); a press within that second takes the command
  back (nothing changes on the signal).
- A signal button is pressed while its command lasts (the lamp of `Sz…` lights up).
- A repeater changes at the same moment as its main signal.
- A release button of a signal with no locked route, pressed while its signal is at stop, turns its lamp off.

### Locking

- A route matches when every signal of the route (the tiles with `signal`) has the command of its aspect (`green` →
  proceed, `white` → shunting), every turnout of the route is at rest in its `points` position (no `points` means
  straight), no other signal on its tiles has a command and no tile of the route is `locked`.
- After `ROUTE_LOCK_DELAY_MS` (1 s) of uninterrupted match the route locks. A change within that second (a turnout
  thrown, a command taken back, another route locked over it) cancels it.
- Routes without a common tile lock independently; any number of them may be locked.

### Release

- The release button of the start signal of a locked route, pressed while every signal of the route shows stop (and
  is not about to change): the tiles go `off`, the turnouts show their branch `set` (they keep their position), the
  lamp goes off. Otherwise the press is refused and the notice lists the signals that do not show stop yet.

### Restrictions

- A turnout on a `locked` tile is not thrown; a press while its points move is ignored.
- Assumptions 2 and 5. Setting stop is always allowed.

## Architecture

`packages/layout/src/srk/`: the core has no React and no DOM; time comes in as `now`, so the tests need no timers.

| File | Role |
|---|---|
| `srk-topology.ts` | `buildSrkTopology(layout, routes)`: signals, buttons and what they do, repeaters, turnouts, routes (start signal, signals with commands, turnouts with positions) and `problems` |
| `srk-state.ts` | state types, `initialSrkState`, `SIGNAL_DELAY_MS`, `ROUTE_LOCK_DELAY_MS` (1000), `SUBSTITUTE_FLASH_MS` (500) |
| `srk-commands.ts` | `pressTile(state, topology, cell, now)`: signals, substitute, release, turnouts; refusals set `notice` |
| `srk-routes.ts` | matching, choice between colliding routes, pending locks, locking, release |
| `srk-time.ts` | `advance(state, now)` applies what fell due (turnouts; later signals, flashing, locks) in time order; `nextDueAt(state)`. Stage 3 adds the topology to `advance`: locks need the routes |
| `srk-tile-states.ts` | `srkTileStates(state, topology)`: the states of the tiles the module operates (a `TileOptions` pick, no import from the UI) |
| `srk-engine.ts` | `createSrk(topology, clock)`: holds the state and the topology, `press`, `getState`, `subscribe`; one timer for the next due time; the clock `{ now, setTimer }` is injected (`setTimer` returns the function that cancels the call); timers run only while someone subscribes (safe in StrictMode) |
| `use-srk.ts` | `useSrk(srk)`: React adapter (`useSyncExternalStore`) of an engine that `app.tsx` creates when the desk loads, so no render loses the state |

Reused, not copied:

- `desk-layout/desk-symbols.ts` (taken out of `desk-rules.ts`): the prefixes `Sz`, `Sp`, `Z`, `m`,
  `releaseSymbolFor`, `mainSignalButtons`, `mainSignalsBeside`, `routeAxis`, `hasButtonColour`.
- `desk-routes/route-recording.ts`: `lockedRoute` (exported in stage 3, where it is first used).
- `tile/layers.ts`: `isTurnout`, `turnoutRouteStates`.
- `tile/turnout-position.ts` (taken out of `use-turnouts.ts` and `use-turnout.ts`): `TURNOUT_MOVE_MS`,
  `TurnoutPosition(s)`, `positionOf`, `pressTurnout`, `settleTurnout`, without React.
- `desk-routes/desk-with-routes.ts`: `deskWithRoutesFromText` reads the server's desk with its routes.
- UI kit: `TopBar` (`notice`), `ErrorDialog`.

`apps/desk/src/`: `server-desk.ts` returns the layout with the routes; `app.tsx` loads it and builds the topology;
`control-desk/` holds the operated desk (`useSrk`, `DeskGrid` with `tileStates` and `onTileButtonPress`, the notice,
the problems in `ErrorDialog`); `desk-page/` is the page shell (top bar + scrolling main) both use.

## Stages

### Stage 1 – `feat/srk-1-turnouts`: SRK skeleton, turnouts on the desk

- This plan file.
- Take out `desk-symbols.ts` and `turnout-position.ts`; behaviour unchanged, existing tests green.
- The full `srk-topology.ts` with its problems; state, engine, `use-srk.ts` and tile states for turnouts only.
- Desk: loads the layout with its routes (routes that break the rules reject the file, as before); turnouts throw
  in 1 s (both branches `off` while moving); the other buttons do nothing yet; problems in `ErrorDialog`.
- `CLAUDE.md`: the turnout invariant says the timer is outside `Tile` (`useTurnout(s)` in the designer, the SRK
  module in the desk); the desk app is no longer read-only.
- Tests: topology (a small test desk and a copy of the current server desk as a fixture), turnouts in time, the
  engine with a fake clock, `server-desk` with routes.

### Stage 2 – `feat/srk-2-signals`: signals and buttons

- Tile states: keep the previous object of a tile that did not change, so the memoized cells of the grid do not
  render again (with many operated tiles every change would redraw all of them).
- Toggles: green, white, shunting signal, substitute; the 1 s delay; flashing substitute; repeaters; pressed
  buttons; release lamps (turned off by `Z…` at stop); assumption 2; notices.
- Tests: every button, the delay, taking a command back within 1 s, repeaters, flashing, refusals.

### Stage 3 – `feat/srk-3-route-locking`: locking routes

- Matching, the 1 s delay, cancelling, colliding routes (assumption 4), several routes, restrictions (turnouts,
  substitute, assumption 5), notices.
- Tests: the example of the request (turnout 1 straight, green A: after 1 s A green and C4–M4 `locked`), a route
  over a diverging turnout, two disjoint routes, a collision, a route with two signals, cancelling by a turnout.

### Stage 4 – `feat/srk-4-route-release`: releasing routes

- The release button of the start signal, the stop condition, unlocking (tiles `off`, turnouts `set`), the lamp, a
  notice listing the signals that do not show stop.
- Tests: release after stop, refused while green, a route with two signals, a shunting route from a shunting
  signal.

### Stage 5 – `docs/srk-5-reference`: documentation

- `.claude/reference/srk.md` (the permanent parts of this file); delete this file.
- Update `CLAUDE.md` (desk app, `srk/`), `route-editor.md` and `desk-designer.md` (the desk uses the routes),
  `README_PL.md` and `README.md` (how to operate the desk), `README_tech.md`, `CHANGELOG.md`.

## Verification

- Every stage: the commands above and `code-critic`; vitest as listed per stage.
- Stages 1–4 in a browser: `npm start` and `npm run dev` (http://localhost:5173) with the current
  `apps/server/data/desk-layout.json`:
  1. turnout 1 (E4) throws in 1 s, both branches `off` while moving;
  2. green A: lamp `Za` at once, after 1 s A green and tiles C4–M4 `locked`;
  3. the button of turnout 1 and `SzB`: refused with a notice;
  4. `Za` while A is green: refused; A again: red after 1 s; `Za`: tiles `off`, turnout `set`, lamp off;
  5. green F: F and `SpF` green at the same moment; `SzA`: flashing white + red, lamp of `SzA` lit.

## Progress

- [x] Stage 1 – SRK skeleton, turnouts on the desk (browser: turnouts 1 and 2 throw in 1 s, a press while
  they move is ignored; a broken copy of the desk lists its problems)
- [x] Stage 2 – signals and buttons (not yet tried in a browser)
- [x] Stage 3 – locking routes (not yet tried in a browser)
- [x] Stage 4 – releasing routes (not yet tried in a browser)
- [ ] Stage 5 – documentation

## Deviations

- Stage 1: `lockedRoute` is exported in stage 3, where it is first used, not in stage 1.
- Stage 1: `CLAUDE.md` gets the lines that stage 1 makes false (desk read-only, no turnout logic, routes ignored)
  updated at once; the full description waits for stage 5.
- Stage 1: the clock is `{ now, setTimer }` instead of `now`, `setTimeout` and `clearTimeout`: no timer handle type
  has to be shared between the browser and Node.
- Stage 1: `advance(state, now)` takes no topology yet and the state has no `notice`: stage 1 needs neither (no
  routes in time, nothing refused). Stage 2 adds `notice`, stage 3 the topology.
- Stage 1: assumption 8 goes further. A main signal with no green button beside it, a symbol that names two
  signals, a button or repeater signal whose symbol names no signal, and a route whose start signal has no release
  button (it could never be released) are listed too and do nothing.
- Stage 2: stage 1 was not yet merged into `feat/srk` (PR #79 open), so `feat/srk-2-signals` was fast-forwarded to
  `feat/srk-1-turnouts` instead; `code-critic` reviewed the uncommitted diff only.
- Stage 2: a signal with a command never changes aspect directly: a new command is refused with `Signal A has not
  shown stop yet` while the signal still shows another aspect (after a command is set back to stop, within the 1 s).
- Stage 2: a release button with an unlit lamp does nothing (no notice); with the lamp lit it is refused while the
  signal has a command (`is set; set it to stop first`) or shows an aspect (`does not show stop`). A press that
  changes nothing ends the previous notice.
- Stage 3: `advance(state, topology, now)` takes the topology; the state has `lockedRoutes` and `lockAt` (by route
  index); `lockedRoute` is exported from `route-recording.ts`; each route carries `lockedStates` (its route layers
  drawn `locked`).
- Stage 3: a route is met only if no other signal on its tiles has a command (an opposing signal, e.g. B on
  `<A -> B -> D)`; a signal of the route may only have the command the route needs). Added after `code-critic`
  found that a route locked head-on against a green signal; assumptions 3 and 5 alone did not prevent it.
- Stage 3, open point: when a stronger route becomes met while a weaker one is pending (A green, D green 900 ms
  later), the weaker one is dropped and the stronger locks 1 s after it, so A may turn green before any route
  locks. It follows assumption 4 and "uninterrupted match".

- Stage 4: stages 1–3 were not yet merged into `feat/srk` (PRs #79–#81 open), so `feat/srk-4-route-release` was
  fast-forwarded to `feat/srk-3-route-locking`.
- Stage 4: releasing refuses while any signal of the route has a command or shows an aspect, with one notice
  (`Signal A does not show stop yet` / `Signals A, D do not show stop yet`); only the lamp of the start signal goes
  off, the lamps of other signals of the route stay until their own release buttons are pressed.
