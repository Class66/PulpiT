# SRK module: operating the desk in the desk app

The SRK module (Polish *sterowanie ruchem kolejowym*, an interlocking) is an independent module, plain TypeScript
without UI, in `apps/desk/src/srk/`. It operates the desk from the layout and its routes (route editor,
`.claude/reference/route-editor.md`): buttons, signals (shown after 1 s), locking and releasing routes. The desk app
(`apps/desk`) uses it; the designer does not. The UI is in English, like the rest of both apps.

Turnouts are simulated by the module (1 s, as in the designer). The state lives in the browser, separately in each
tab. Server and z21 are out of scope: the desk app throws the real turnouts (`.claude/reference/real-turnouts.md`) and
sends the shown aspects to SemafoR (`.claude/reference/semafor.md`).

## Terminology

| Term | Meaning |
|---|---|
| main signal | a `signal-main` tile; shows `red` (stop), `green` (proceed), `white` (shunting), substitute (`white-red` flashing with `red`) |
| shunting signal | a `signal-shunting` tile; shows `blue` (stop) or `white` (shunting); its button is on the tile |
| repeater signal | a `signal-repeater` tile `Sp` + S; shows `green` only while main signal S shows green, `orange` otherwise |
| command | what the operator set for a signal: stop, proceed, shunting or substitute |
| shown aspect | what the signal shows; it follows the command after `SIGNAL_DELAY_MS` (1 s) |
| release lamp | the lamp of a release button (`pressed` draws `button-release-locked.png`) |
| locked route | every tile of the route `locked`; a turnout shows its set branch `locked`, the other `off` |

## Elements, from the layout

| Element | Tile | Symbol | Does |
|---|---|---|---|
| main signal S | `signalMain` beside the green button S on its route | the green button's | – |
| green button | `button` with `-green-` | S | proceed on S |
| white button | `button` with `-white-` | S + `m` | shunting on S |
| substitute button | `buttonSignalSubstitute` | `Sz` + S (`SzA` for A) | substitute on S |
| repeater signal | `signalRepeater` | `Sp` + S | follows S |
| shunting signal T | `signalShunting` (the button is on the tile) | its own, T | shunting on T |
| release button | `buttonRelease` | `Z` + S or T with its first letter in lower case (`Za`, `Ztm1`) | releases the route started at S or T |
| turnout | a turnout tile (black button, `isTurnout`) | its number | throws the points in 1 s |

A main signal is the `signalMain` tile beside a green button on its route and is named by that button's symbol (the
definition of `checkDeskRules`); a shunting signal is named by its own symbol. Start: main signals red, shunting
signals blue, repeaters orange, turnouts straight, lamps off, nothing locked.

Problems the desk lists after loading (`ErrorDialog`) and then ignores, the rest of the desk works: a button without a
target (a wrong or ambiguous symbol), a main signal with no green button beside it, a symbol that names two signals, a
button or repeater signal whose symbol names no signal, a route without a start signal, a route whose start signal
has no release button.

## Signals

- Signal buttons are toggles: the green button `A`, the white button `Am`, the button of a shunting signal (`Tm1`) and
  `SzA`. The first press gives the aspect and the button stays pressed (the lamp of `Sz…` lights up); the next press
  sets stop again.
- A command changes the shown aspect after `SIGNAL_DELAY_MS` (1 s); a press within that second takes the command
  back (nothing changes on the signal). A repeater changes at the same moment as its main signal.
- One command per signal: while a signal has a command (proceed, shunting, substitute), a press of another of its
  buttons is refused until it is back at stop. A signal never goes from one aspect to another without showing stop:
  a new command is refused with `Signal A has not shown stop yet` while it still shows the old aspect.
- The substitute aspect is `white-red` alternating with `red` every `SUBSTITUTE_FLASH_MS` (0.5 s). It never locks a
  route. Counter tiles do not change.
- Every proceed or shunting command that is given lights the lamp of the release button of its signal at once (`Za`,
  `Ztm1`). Only that button turns it off, or the release button of another signal of its locked route (see Release).
- A proceed or shunting command is given only when some route could lock for it: the route needs that command on the
  signal, each of its turnouts is set (or moving) to the position the route needs, none of its tiles is on a `locked`
  route (except one the route extends, see Locking) and no other signal on its tiles has a command. Its other signals
  may get their commands later (D before A for `<A -> B -> D -> F>`). A locked route counts for its own signals. Otherwise the press is refused with
  `No route for signal A`: the signal, its button and the release lamp stay as they were. Substitute is not checked.
- The check is made only when the command is given; a turnout thrown afterwards does not take it back, and the route
  locks as soon as the configuration matches again.

## Locking

- A route matches when every signal of the route (the tiles with `signal`) has the command of its aspect (`green` →
  proceed, `white` → shunting), every turnout of the route is at rest in its `points` position (no `points` means
  straight), no other signal on its tiles has a command (an opposing one, or any other) and no tile of the route is
  `locked` (except the tiles of a locked route it extends).
- After `ROUTE_LOCK_DELAY_MS` (1 s) of uninterrupted match the route locks, normally at the same moment the signal
  changes colour. A change within that second (a turnout thrown, a command taken back, another route locked over it)
  cancels it.
- Two matching routes that share a tile: the one with more signals wins, then the longer one, then the one earlier in
  the file. When a stronger route becomes met while a weaker one is pending, the weaker one is dropped and the
  stronger locks 1 s after it.
- Routes without a common tile lock independently; any number of them may be locked.
- The longest route wins: route R *extends* a locked route L when R has more tiles and the tiles of L come in R as
  one run in the same order (one chain, same direction) with L's turnouts at the same positions; two routes over the
  same tiles never replace each other. When R is met (all its signals have
  their commands), it locks 1 s later and replaces every locked route it extends, which is released with no
  further action: `<A -> B -> D)` locked, green on D locks `<A -> B -> D -> F>` in its place. If a signal of R is
  at stop (A after the train passed), R locks only once it has its command again. A locked route is never replaced
  by a route that does not extend it.

## Release

- The release button of any signal of a locked route releases the whole route when every signal of the route has no
  command and shows stop (in any order). Release is immediate: the tiles go `off`, the turnouts show their branch
  `set` (they keep their position), the lamps of all signals of the route go off.
- Otherwise the press is refused and the notice lists the signals that do not show stop yet:
  `Signal A does not show stop yet`, `Signals A, D do not show stop yet`.
- A release button of a signal with no locked route does nothing while its lamp is off; with the lamp lit it turns it
  off once the signal is at stop (refused with `is set; set it to stop first` or `does not show stop` before that).

## Restrictions

- A turnout on a `locked` tile is not thrown (`Turnout 1 is on a locked route`); a press while its points move is
  ignored.
- On a `locked` tile no proceed or shunting command is given to a signal that is not one of that route's signals
  (e.g. an opposing one); a signal of the route may get the same aspect again after stop. A substitute signal on a
  `locked` tile is always refused.
- Setting stop is always allowed.
- `setTurnouts` throws every turnout to the given position at once (the desk app's default turnouts, on load and by
  the `Set default turnouts` button). It is refused while a route is locked or a signal has a command or shows an
  aspect.
- A refused press changes nothing and shows a short notice in the top bar until the next press; a press that changes
  nothing ends the previous notice. Buttons with a target are always clickable.

## Architecture

The core has no React and no DOM; time comes in as `now`, so the tests need no timers.

| File | Role |
|---|---|
| `srk-topology.ts` | `buildSrkTopology(layout, routes)`: signals, buttons and what they do, repeaters, turnouts, routes (start signal, signals with commands, turnouts with positions, `lockedStates`) and `problems` |
| `srk-state.ts` | state types, `initialSrkState`, `SIGNAL_DELAY_MS`, `ROUTE_LOCK_DELAY_MS`, `SUBSTITUTE_FLASH_MS` |
| `srk-commands.ts` | `pressTile(state, topology, cell, now)`: signals, substitute, release, turnouts; `setTurnouts(state, topology, diverging, now)` and `setTurnoutsRefusal(state)`; refusals set `notice` |
| `srk-routes.ts` | matching, choice between colliding routes, pending locks, locking |
| `srk-time.ts` | `advance(state, topology, now)` applies what fell due (turnouts, signals, locks, flashing) in time order; `nextDueAt(state)` |
| `srk-tile-states.ts` | `srkTileStates(state, topology)`: the states of the tiles the module operates (a `TileOptions` pick); `createStableTileStates` keeps the previous object of a tile that did not change, so the memoized cells of the grid do not render again |
| `srk-engine.ts` | `createSrk(topology, clock)`: holds the state and the topology, `press`, `setTurnouts`, `getState`, `subscribe`; one timer for the next due time; the clock `{ now, setTimer }` is injected (`setTimer` returns the function that cancels the call); timers run only while someone subscribes (safe in StrictMode) |
| `use-srk.ts` | `useSrk(srk)`: React adapter (`useSyncExternalStore`) of an engine that `app.tsx` creates when the desk loads |

Reused (from `@pulpit/layout`): `desk-layout/desk-symbols.ts` (the prefixes `Sz`, `Sp`, `Z`, `m`, `releaseSymbolFor`, `mainSignalButtons`,
`mainSignalsBeside`, `routeAxis`, `hasButtonColour`), `desk-routes/route-recording.ts` (`lockedRoute`),
`tile/layers.ts` (`isTurnout`, `turnoutRouteStates`), `tile/turnout-position.ts` (`TURNOUT_MOVE_MS`, `positionOf`,
`pressTurnout`, `settleTurnout`, shared with the designer's `useTurnout(s)`), `desk-routes/desk-with-routes.ts`
(`deskWithRoutesFromText`), the UI kit (`TopBar` with `notice`, `ErrorDialog`).

`apps/desk/src/`: `server-desk.ts` returns the layout with the routes; `app.tsx` loads it and builds the topology;
`control-desk/` holds the operated desk (`useSrk`, `DeskGrid` with `tileStates` and `onTileButtonPress`, the notice,
the problems in `ErrorDialog`, the button of the real turnouts); `turnouts/` throws the real turnouts
(`real-turnouts.md`); `desk-page/` is the page shell (top bar + scrolling main).

Tests sit next to the files; `test-fixtures/` holds a copy of the server desk (`desk-layout.json`).
