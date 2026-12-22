# Route editor plan (train and shunting routes)

A sub-editor in `apps/designer` that records the routes of the desk being designed. It is built in stages
(see the end). Read the whole file before working on any stage. The UI is in English.

## Context

The route editor is a mode of the designer (`apps/designer`), not of the desk app: the designer already holds the
desk (localStorage, files) and has no connection to the server. The desk app (`apps/desk`) shows the server's desk
read-only, without turnout logic, and stays unchanged until it uses the routes. The route editor records the routes of
a desk: which tiles are locked (`locked`), the position of each turnout, and which signals show a proceed aspect.
Recorded routes go into the same file as the desk, `desk-layout.json`, as an optional `routes` list: Save desk writes
them, Load desk reads them, the user copies the file by hand to `apps/server/data/` and the server serves it at
`GET /api/layout`. Later the desk app will read the routes from that response to set routes on the layout.

## Terminology

| Term | Meaning |
|---|---|
| main signal | always a tile with `signal-main` |
| shunting signal | always a tile with `signal-shunting` |
| repeater signal | always a tile with `signal-repeater` |
| substitute aspect (main signal) | flashing white (every half second) + red |
| shunting allowed (main signal) | steady white |
| shunting forbidden (main signal) | steady red |
| shunting allowed (shunting signal) | white |
| shunting forbidden (shunting signal) | blue |
| proceed (main signal) | green |
| stop (main signal) | red |
| turnout tiles | tiles with a black button and active `route-straight` and `route-diagonal` layers |
| locked route | the route of the tiles lights up white (`locked`) |

## Behaviour

### Route editor mode (common)

- While a route is recorded the designer does not edit: no tile can be added, removed, moved or given a symbol; the
  tile drawer, the tile menu, the column and row menus and the + buttons are gone, and New desk, Load desk and Tile
  gallery in **Options** are disabled. Every button except the black buttons of turnout tiles is blocked.
- The only interactive areas are the black turnout buttons (as in the Tile gallery). A click on a tile outside them
  toggles the tile between `locked` and its default state.
- Locking adds the tile and its desk position to the route being recorded; unlocking removes it.
- **Only the last tile of the route can be unlocked** (a click on it); a click on a locked tile elsewhere in the
  route changes nothing, so the route never has a gap. To change the middle, unlock tile by tile from the end.
- **Tiles are clicked in order.** A click on a tile that is not a neighbour of the last tile of the route does not
  lock it: the click is transparent and changes nothing (no state, no message). Tiles are always chosen at a right
  angle: a neighbour is only the cell to the left, right, above or below (at most 4 candidates); a diagonal cell is
  never a neighbour. The first tile of a route has no such condition.
- A turnout tile also stores which route was `set` when it was clicked: `horizontal`, `vertical` or `diagonal`.

### Train routes

- Started with **Add route** in the top bar. While recording, the button reads **Stop recording** (red) with a red
  dot beside it. All tiles become clickable and turnouts can be thrown with their black button.
- A click on a tile with a route and a main signal records at once that the route starts at this signal and that it
  shows proceed (green).
- Only signals on the tiles of the route change: the start signal and those standing on the side of the track that
  matches the direction in which the tiles are clicked (rules below).

### Shunting routes

- Started with **Add shunting route**, next to **Add route**; same recording controls.
- A click on a tile with a route and a main signal or shunting signal records the start. A main signal shows
  shunting allowed (steady white), a shunting signal shows shunting allowed (white).
- The same direction rules apply, plus the rules for shunting signals on diagonal routes.

### After recording

- **Stop recording** (train or shunting) asks for the name of the route in a modal.
- **All routes**, next to the two Add buttons, lists every recorded route.

## Decisions

| Topic | Decision |
|---|---|
| Storage | the optional `routes` list of `desk-layout.json`, written by the designer; the server serves the file as it is (`GET /api/layout`), no separate routes file or endpoint |
| Working copy | in localStorage (key `pulpit.designer.routes`, next to the desk key); every change is stored at once. The designer never talks to the server |
| Save / Load | **Save desk** and **Load desk** carry the routes; there are no Save routes / Load routes buttons. A file whose routes break the rules is rejected as a whole |
| Main signal in a shunting route | steady white (`white`); shunting signal white (`white`) |
| Main signal in a train route | green (`green`) |
| Which signals change | the start signal + every signal on the route's tiles standing in the direction of travel (the last tile too) |
| All routes | a list with preview on the desk, rename, delete |
| Direction | per step: a tile takes the direction of the step that entered it (previous tile → this tile); the first tile takes the direction of the step to the second tile. A change of column → L→R / R→L, a change of row → T→B / B→T; a route that turns changes direction |

## Assumptions (to confirm)

- **A route starts at a signal**: with nothing recorded yet, a click on a tile without a main signal (train) or
  without a main or shunting signal (shunting) is ignored and the top bar shows a message. The start aspect lights up
  at once.
- **A recordable tile** is a tile with a route layer. `locked` is drawn only on graphics with states (`-off`); a tile
  whose route has no states (e.g. `route-diagonal-top-left.png` + shunting signal) is still recorded, without a
  change of graphic. Tiles without a route (background, counter, release and substitute buttons): click ignored.
- **A locked turnout** has its black button blocked (unlock the tile first to throw it). A click on the tile while
  the points move (1 s) is ignored.
- **Turnouts are simulated while recording** (1 s timer, as in the gallery), with no commands to the z21: the
  designer never talks to the z21.
- Signals `-top-left` / `-bottom-right` on a straight route match no direction, so they never change.
  The T→B (`-left-top`) and B→T (`-right-bottom`) rules are in the table, but without graphics nothing matches them.
- Repeater signals (`signal-repeater`) never change; in a train route shunting signals do not change either.
- **Stop recording** with no tile recorded ends recording without the modal. Name modal: **Discard** (drops the
  route), **Cancel** (back to recording), **Save** (enabled with a valid name and a start signal).
  Name: 1–40 characters, not blank, no control characters, unique ignoring case.
- After Save or Discard the desk returns to its default state (routes `off`, turnouts straight, file colours).
- While recording, the other top bar buttons (the other Add button, All routes) are disabled.

## Signal rules

Straight route (main and shunting signals): L→R `-bottom-left`, R→L `-top-right`, T→B `-left-top`,
B→T `-right-bottom`.

Shunting signal on a diagonal route (key = the corner of the tile's `route-diagonal-*`):

| Direction | route → signal |
|---|---|
| L→R | `top-left` → `diagonal-bottom-left`; `bottom-left` → `diagonal-top-left` |
| R→L | `bottom-right` → `diagonal-top-right`; `top-right` → `diagonal-bottom-right` |
| T→B | `top-left` → `diagonal-top-right`; `top-right` → `diagonal-top-left` |
| B→T | `bottom-left` → `diagonal-bottom-right`; `bottom-right` → `diagonal-bottom-left` |

## File format: the `routes` list of `desk-layout.json`, version 1

The desk file (`.claude/reference/desk-designer.md`) gets one optional field. A file without it has no routes; the
desk file `version` stays 1. The desk app drops fields it does not know, so it ignores `routes`.

```json
{
  "version": 1,
  "columns": 8,
  "rows": 6,
  "fill": "blankGray",
  "tiles": [ ... ],
  "routes": [
    {
      "name": "A - Tm1",
      "kind": "train",
      "tiles": [
        { "column": 3, "row": 5, "signal": { "layer": "signalMain", "aspect": "green" } },
        { "column": 4, "row": 5 },
        { "column": 5, "row": 5, "points": "diagonal" }
      ]
    }
  ]
}
```

- `kind`: `train` | `shunting`; `tiles` in the order they were clicked (it sets the direction).
- `points` on turnouts only: `horizontal` | `vertical` | `diagonal` (the route `set` when the tile was clicked).
- `signal` only on tiles whose signal changes: `signalMain` (`green` in train, `white` in shunting) or
  `signalShunting` (`white`, shunting only).
- Validated against the desk of the same file (the file and localStorage are untrusted): unique names, the tile
  exists and has a route, no tile twice in a route, `points` only on a turnout and matching its axis, `signal` only on
  a tile with that layer and with a colour allowed for `kind`. Unknown fields are dropped.
  An error rejects the whole file: the errors are listed (`ErrorDialog`) and the designer keeps the desk and routes
  it had. A stored copy with errors (localStorage) is not deleted: an empty list is used and the errors are shown.

## Stages

Each stage is its own branch from an up-to-date `main` and its own PR. After implementing: `npm run format`, the
`code-critic` subagent, `npm run typecheck`, `npm test`, `npm run lint`, `npm run stylelint`.

### Stage 1 – `feat/desk-routes-format` (pure TS)

- This spec: update it if anything changes.
- `packages/layout/src/desk-routes/desk-routes.ts`: types `DeskRoutes`, `DeskRoute`, `RouteTile`, `RouteKind`,
  `ROUTES_VERSION`, `MAX_ROUTE_NAME_LENGTH`; `parseDeskRoutes(file, layout)`; `isValidRouteName`;
  `addRoute`, `renameRoute`, `removeRoute` (not mutating). Model: `parseDeskLayout` and `deskTile` in
  `packages/layout/src/desk-layout/desk-layout.ts`; colours from `SignalMainColor` / `SignalShuntingColor` in
  `packages/layout/src/tile/layers.ts`; reuse `isTurnout`, `tileAt`, `tileLayers`.
- `packages/layout/src/desk-routes/routes-file.ts`: `routesToText`, `routesFromText(text, layout)`, used for the
  localStorage copy (model: `packages/layout/src/desk-layout/desk-file.ts`). Originally also `ROUTES_FILE_NAME`; the
  separate `desk-routes.json` was dropped in stage 5.
- Tests: every rejection case, dropping unknown fields, the list operations.

### Stage 2 – `feat/route-recording-rules` (pure TS) – done

`packages/layout/src/desk-routes/route-recording.ts` (+ tests):

- `routeTileInfo(layers)`: whether the tile can be recorded, whether it is a turnout, its axis, its signal layers.
- `canStartRoute(kind, layers)`; `isNeighbour(a, b)` (left, right, above or below; never diagonal);
  `toggleRouteTile(tiles, tile, points)` – removes the last tile when it is clicked again (a locked tile elsewhere in the route is left alone, so there is no gap), appends a neighbour of
  the last tile (or any tile to an empty route), otherwise returns `tiles` itself.
- `tileDirections(tiles)` – the direction of each tile, per step (decision above); `undefined` for a one-tile route.
- `facesDirection(direction, layers, layer)` – the rule tables; corners parsed from file names.
- `routeSignals(layout, tiles, kind)` – per tile the signal that changes (the start signal + those facing their
  tile's direction), colour by `kind`; `withRouteSignals` puts them into `RouteTile`s (what the recorder saves).
- `routeTileStates(layout, route)` – `Map` cellKey → `Tile` props for a route: route `locked` (on a turnout the layer
  named by `points`, `pressed` for `diagonal`), signal colours; shared by recording and preview.
- Tests: every row of both tables, horizontal and vertical turnouts, a start without a signal, recomputing after an
  unlock, a tile without states, a non-neighbour click and a diagonal cell (nothing changes), each of the 4
  neighbours (appended), a route that turns (direction per tile), a one-tile route (no direction yet).

Deviations from the first draft:

- `facesDirection` takes the signal layer (`signalMain` | `signalShunting`) as a third argument.
- Added `withRouteSignals` and `cellKey` (`desk-layout.ts`, next to `sameCell`: the key of `routeTileStates` and of the
  grid's `tileStates` in stage 4). `hasRoute` and `straightAxis` are exported from `desk-routes.ts` and shared.
- A turnout without `points` is shown set straight.
- A diagonal shunting signal is matched against `route-diagonal-<corner>` only, so on a turnout's diagonal
  (`route-diagonal-horizontal-…`) it never changes; no such preset exists.

### Stage 3 – `feat/server-routes-endpoint` – done, then reverted in stage 5

Stage 3 added a separate routes file: `ROUTES_FILE`, `GET /api/routes` and `fetchServerRoutes` for the desk app.
Stage 5 removed all of it, because the routes now travel inside `desk-layout.json` and `GET /api/layout` already
serves them. `apps/server` and `apps/desk` are as before stage 3; the desk app reads the routes later from the layout
response.

### Stage 4 – `feat/route-recording` (recording mode) – done

- `packages/layout/src/desk-grid/desk-grid.tsx`: optional `tileStates` (map cell → `Tile` props),
  `onTileClick(tile)`, `onTileButtonPress(tile)`. A click on the button area does not call `onTileClick`.
  Without these props the grid stays read-only (the designer's editor is unchanged). `DeskCell` stays `memo`: cells without a state (most of the desk) are not drawn again; the route's tiles and the
  turnouts get new state objects on every change (cheap at desk sizes; reuse the old objects if it ever matters).
- `packages/layout/src/tile/use-turnouts.ts`: many turnouts at once (map cell → `pressed` / `moving`, timer
  `TURNOUT_MOVE_MS`, cleanup), built on `useTurnout` / `turnoutRouteStates`; described in
  `.claude/skills/tile/layers.md` → Turnout.
- UI kit: `Button` with `variant="danger"` (`--color-danger`), `ui/recording-indicator/` (red dot, `role="status"`,
  text for screen readers); tokens in `tokens.css`.
- `apps/designer/src/route-editor/`: `route-recorder.ts` (the rules of recording as a reducer), `desk-tile-states.ts`
  (`recordingTileStates`), `use-route-recorder.ts`, `use-route-editing.ts` (recorder + turnouts + the routes recorded so
  far), `route-actions.tsx` (the top bar buttons), `route-desk.tsx` (the desk while recording),
  `route-name-dialog.tsx` (`Dialog`, `TextField`, Discard / Cancel / Save).
- `apps/designer/src/app.tsx`: **Add route** / **Add shunting route** in the `TopBar`; while recording the button turns
  into a red **Stop recording** + dot and `RouteDesk` replaces `DeskEditor`; routes are kept in app state (not
  stored yet) and dropped with the desk (New desk, Load desk). Active only: a click on a tile with a route (toggles
  `locked`) and the black turnout buttons; shunting signals and other buttons blocked (`clickable=false`). Messages
  (e.g. "Start at a main signal") in the top bar `notice`.

Details:

- A click on a turnout tile while its points move is ignored. The handlers read the turnout positions through a ref,
  so they keep their identity (the memoised cells are not redrawn).
- A first click on a tile that cannot start the route puts "Start at a main signal" (train) or "Start at a main or
  shunting signal" (shunting) in the top bar; a tile without a route is ignored without a message. After **Save** the
  top bar shows `Route "name" recorded` until the next recording starts.
- Checked in a browser (`npm run dev:designer`): train and shunting routes, turnout thrown and locked, name dialog with
  an empty, blank and duplicate name, Cancel, Discard, Options disabled while recording.

### Stage 5 – `feat/route-storage` – done

- `apps/designer/src/route-storage/routes-storage.ts`: the working copy in localStorage (key
  `pulpit.designer.routes`), injected storage (model: `apps/designer/src/desk-file/desk-storage.ts`); an invalid copy is
  not deleted, an empty list is used and a message is shown. The copy is validated against the stored desk.
- **Routes in the desk file (changed during the stage; there are no Save routes / Load routes buttons).**
  `packages/layout/src/desk-routes/desk-with-routes.ts`: `deskWithRoutesToText(layout, routes)` (the `routes` field is
  written only when there are routes), `deskWithRoutesFromText`, `deskWithRoutesFromFile`. **Save desk** writes the
  routes after the desk fields; **Load desk** reads the desk first (`deskFromText`) and then the routes against it; any
  error rejects the whole file. The old confirmation of Load desk now says the desk and its routes will be replaced.
- **Routes and desk edits (decided): warn before the edit.** Every desk change goes through `routesAfterDeskChange`
  (`packages/layout/src/desk-routes/routes-after-desk-change.ts`). A route fits when `parseDeskRoutes` accepts it on the
  new desk and its stored signals equal what recording it there would give. When some routes no longer fit, a
  `ConfirmDialog` "Delete routes?" lists them; confirm → the change is applied and those routes are deleted, cancel →
  nothing changes. Removing a column or row that holds a tile of any route deletes **all** the routes of the desk (same
  warning); removing one without route tiles shifts the routes' coordinates with their tiles. New desk and Load desk
  drop the routes. `DeskEditor.onChange(layout, removed?)` passes the removed line.
- The routes state lives in `App` (`useRouteEditing(layout, routes, onRoutesChange)`).

### Stage 6 – `feat/all-routes`

- **All routes** → `apps/designer/src/all-routes/all-routes-dialog.tsx`: a list (name, kind) with **Show**, **Rename**,
  **Delete**. No list component in `ui/` yet → a new `ui/action-list/` (row: label + actions).
- **Show**: closes the dialog, the designer shows the route on `RouteDesk` (`routeTileStates`), notice "Route: name" + a
  **Hide route** button; the desk is not clickable. **Rename**: a dialog with the name rules. **Delete**: `ConfirmDialog`.
  Every change → localStorage.

## Verification

- Every stage: typecheck, test, lint, stylelint, format; `code-critic` before reporting or committing.
- Stages 1–2: vitest (formats, every table rule, turnouts, direction).
- Stages 4–6 in a browser (`npm run dev:designer`; no server needed):
  - Add route → red Stop recording + dot; click a `-bottom-left` main signal → green, tile `locked`; next tiles to
    the right `locked`; a `-top-right` main signal on the route unchanged; turnout: throw it with the black button,
    then click the tile → the `set` branch is `locked`, button blocked; a second click → default state.
  - A click on a tile that is not a neighbour of the last tile of the route, or on a diagonal cell → nothing changes.
  - Add shunting route from a diagonal shunting signal → white; a main signal at the start → steady white.
  - Stop recording → name modal (empty or duplicate name blocks Save), Discard, Cancel.
  - Reloading the page keeps the routes; Save desk downloads `desk-layout.json` with a `routes` list; Load desk reads
    it back with the routes (a file with broken routes → `ErrorDialog`, the desk and routes stay as they were).
  - All routes: Show / Hide, Rename, Delete with confirmation.
  - Outside recording the designer works as before (grid, dragging, gallery); the desk app (`npm run dev`) is unchanged.
