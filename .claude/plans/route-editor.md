# Route editor plan (train and shunting routes)

A sub-editor in `apps/designer` that records the routes of the desk being designed. It is built in stages
(see the end). Read the whole file before working on any stage. The UI is in English.

## Context

The route editor is a mode of the designer (`apps/designer`), not of the desk app: the designer already holds the
desk (localStorage, files) and has no connection to the server. The desk app (`apps/desk`) shows the server's desk
read-only, without turnout logic, and stays unchanged until it uses the routes. The route editor records the routes of
a desk: which tiles are locked (`locked`), the position of each turnout, and which signals show a proceed aspect.
Recorded routes go to `desk-routes.json`, the same way as `desk-layout.json`: the designer downloads the file, the
user copies it by hand to `apps/server/data/`, and the server serves it (`GET /api/routes`, stage 3). Later the desk
app will read these routes from the server to set routes on the layout.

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
| Storage | `desk-routes.json`, written by the designer; the server serves `GET /api/routes` (file `ROUTES_FILE`, default `data/desk-routes.json`) for the future desk app |
| Working copy | in localStorage (key `pulpit.designer.routes`), like the desk; every change is stored at once; **Load routes** reads a file from disk. The designer never talks to the server |
| Save routes / Load routes | buttons in the top bar (download `desk-routes.json` / read one, like Save desk / Load desk) |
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
- While recording, the other top bar buttons (the other Add button, All routes, Save routes, Load routes) are disabled.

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

## File format `desk-routes.json`, version 1

```json
{
  "version": 1,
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
- Validated against the current desk (the file and localStorage are untrusted): version, unique names, the tile
  exists and has a route, no tile twice in a route, `points` only on a turnout and matching its axis, `signal` only on
  a tile with that layer and with a colour allowed for `kind`. Unknown fields are dropped.
  An error rejects the whole file: the errors are listed (`ErrorDialog` for a file, `Alert` for a stored copy) and the
  designer keeps the routes it had.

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
- `packages/layout/src/desk-routes/routes-file.ts`: `ROUTES_FILE_NAME`, `routesToText`, `routesFromText(text, layout)`
  (model: `packages/layout/src/desk-layout/desk-file.ts`).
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

### Stage 3 – `feat/server-routes-endpoint` – done

- `apps/server/src/config.ts`: `ROUTES_FILE` (env, default `data/desk-routes.json`); `.env.example`.
- `apps/server/src/web.ts`: `GET /api/routes` like `/api/layout` (read on every request, JSON syntax only, 404 when
  the file is missing); one helper for both files; tests in `web.test.ts`.
- `apps/desk/src/server-routes.ts`: `fetchServerRoutes(layout, fetchFn)`; 404 → empty list, other failures → a list
  of errors (model and tests: `apps/desk/src/server-desk.ts`).
- Docs: "Planned flow" in `CLAUDE.md`, a user-facing description of the file in Polish (`README_tech.md`, next to the layout file; the same file lists `ROUTES_FILE`).

Deviations: `fetchServerRoutes` and `fetchServerDesk` share `apps/desk/src/server-fetch.ts` (`Fetch`, `readServerError`);
the web server builds both file routes with one `jsonFileHandler`.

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

### Stage 5 – `feat/route-storage`

- `apps/designer/src/route-storage/routes-storage.ts`: the working copy in localStorage (key
  `pulpit.designer.routes`), injected storage (model: `apps/designer/src/desk-file/desk-storage.ts`); an invalid copy is
  not deleted, an empty list is used and a message is shown. The copy is validated against the stored desk.
- **Save routes** in the top bar: downloads `desk-routes.json` (`routesToText`, `downloadFile` is already in the
  designer). **Load routes**: picks a file, `routesFromText`; errors in an `ErrorDialog`; asks for confirmation when
  routes exist ("The current routes will be replaced. Use Save routes first to keep them.").
- **Open question (decide in this stage): routes and desk edits.** A desk edit (a tile moved, replaced or deleted, a
  column removed) can break a route. Proposal: every desk change re-validates the routes against the new desk; when
  some no longer fit, the top bar shows a notice and Save routes is blocked until those routes are deleted (stage 6).
  New desk and Load desk drop the routes (done in stage 4).

### Stage 6 – `feat/all-routes`

- **All routes** → `apps/designer/src/all-routes/all-routes-dialog.tsx`: a list (name, kind) with **Show**, **Rename**,
  **Delete**. No list component in `ui/` yet → a new `ui/action-list/` (row: label + actions).
- **Show**: closes the dialog, the designer shows the route on `RouteDesk` (`routeTileStates`), notice "Route: name" + a
  **Hide route** button; the desk is not clickable. **Rename**: a dialog with the name rules. **Delete**: `ConfirmDialog`.
  Every change → localStorage.

## Verification

- Every stage: typecheck, test, lint, stylelint, format; `code-critic` before reporting or committing.
- Stages 1–2: vitest (formats, every table rule, turnouts, direction).
- Stage 3: `web.test.ts` (200, 404, invalid JSON) and `server-routes.test.ts`; `curl localhost:3000/api/routes`.
- Stages 4–6 in a browser (`npm run dev:designer`; no server needed):
  - Add route → red Stop recording + dot; click a `-bottom-left` main signal → green, tile `locked`; next tiles to
    the right `locked`; a `-top-right` main signal on the route unchanged; turnout: throw it with the black button,
    then click the tile → the `set` branch is `locked`, button blocked; a second click → default state.
  - A click on a tile that is not a neighbour of the last tile of the route, or on a diagonal cell → nothing changes.
  - Add shunting route from a diagonal shunting signal → white; a main signal at the start → steady white.
  - Stop recording → name modal (empty or duplicate name blocks Save), Discard, Cancel.
  - Reloading the page keeps the routes; Save routes downloads the file; Load routes reads it back (a broken file →
    `ErrorDialog` with errors, the routes stay as they were).
  - All routes: Show / Hide, Rename, Delete with confirmation.
  - Outside recording the designer works as before (grid, dragging, gallery); the desk app (`npm run dev`) is unchanged.
