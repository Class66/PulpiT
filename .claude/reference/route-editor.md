# Route editor (train and shunting routes)

A mode of the designer (`apps/designer`) that records the routes of the desk being designed. The UI is in English.

## Context

The route editor lives in the designer, not in the desk app: the designer already holds the desk (localStorage, files)
and has no connection to the server. The desk app (`apps/desk`) operates the server's desk and locks and releases
these routes through the SRK module (`.claude/reference/srk.md`). A route records which tiles are locked (`locked`), the position of
each turnout, and which signals show a proceed aspect.

The routes go into the same file as the desk, `desk-layout.json`, as an optional `routes` list: Save desk writes them,
Load desk reads them, the user copies the file by hand to `apps/server/data/` and the server serves it at
`GET /api/layout`. The desk app reads the routes from that response into the SRK module.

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

### Recording mode (common)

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
- **A route starts at a signal**: with nothing recorded yet, a click on a tile without a main signal (train) or
  without a main or shunting signal (shunting) is ignored and the top bar shows "Start at a main signal" (train) or
  "Start at a main or shunting signal" (shunting). A tile without a route (background, counter, release and substitute
  buttons) is ignored without a message. The start aspect lights up at once.
- **A recordable tile** is a tile with a route layer. `locked` is drawn only on graphics with states (`-off`); a tile
  whose route has no states (e.g. `route-diagonal-top-left.png` + shunting signal) is still recorded, without a change
  of graphic.
- **A locked turnout** has its black button blocked (unlock the tile first to throw it). A click on the tile while the
  points move (1 s) is ignored. A turnout without `points` is shown set straight.
- **Turnouts are simulated while recording** (1 s timer, as in the gallery), with no commands to the z21: the designer
  never talks to the z21.
- Signals `-top-left` / `-bottom-right` on a straight route match no direction, so they never change. The T→B
  (`-left-top`) and B→T (`-right-bottom`) rules are in the table below, but without graphics nothing matches them.
- Repeater signals never change; in a train route shunting signals do not change either.
- A diagonal shunting signal is matched against `route-diagonal-<corner>` only, so on a turnout's diagonal
  (`route-diagonal-horizontal-…`) it never changes; no such preset exists.

### Train routes

- Started with **Add route** in the top bar. While recording, the button reads **Stop recording** (red) with a red
  dot beside it. All tiles with a route become clickable and turnouts can be thrown with their black button.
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

- **Stop recording** with no tile recorded ends recording without a dialog. Otherwise it asks for the name in a
  modal: **Discard** (drops the route), **Cancel** (back to recording), **Save** (enabled with a valid name and a
  start signal). Name: 1–40 characters, not blank, unique ignoring case.
- After Save or Discard the desk returns to its default state (routes `off`, turnouts straight, file colours).
  After **Save** the top bar shows `Route "name" recorded` until the next recording starts or the route is gone.
- While recording, the other top bar buttons (the other Add button and All routes are hidden; Tiles stays visible but disabled, and the tile drawer is closed because the desk is shown in recording mode).

### All routes

- **All routes** (top bar, next to the Add buttons; hidden while recording, disabled when there are no routes) opens a
  dialog with every route: its name, its kind (train / shunting) and the buttons **Show**, **Rename**, **Delete**.
- **Show** closes the dialog and shows the route on the desk (`routeTileStates`): the tiles `locked`, the signals in
  their colours. The top bar says "Route: name" and has **Hide route**. The desk is not clickable and the tile drawer
  is hidden. The route also stops being shown when another recording starts, when All routes is opened, when the
  route is gone, and when the desk is replaced.
- **Rename** opens the name dialog with the current name (same rules; the route may keep its name or change its
  case). **Delete** asks for confirmation. Both return to the list; deleting the last route closes it. Every change is
  stored at once.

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

Which signals change: the start signal and every signal on the route's tiles standing in the direction of travel (the
last tile too). Colour: main signal `green` in a train route, `white` in a shunting route; shunting signal `white`.

**Direction** is per step: a tile takes the direction of the step that entered it (previous tile → this tile); the
first tile takes the direction of the step to the second tile. A change of column → L→R / R→L, a change of row →
T→B / B→T; a route that turns changes direction. A one-tile route has no direction yet.

## File format: the `routes` list of `desk-layout.json`, version 1

The desk file (`.claude/reference/desk-designer.md`) has one optional field. A file without it has no routes; the
desk file `version` stays 1. The desk parser (`parseDeskLayout`) drops fields it does not know; the desk app reads `routes` with `deskWithRoutesFromText`.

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
- An error rejects the whole file: the errors are listed (`ErrorDialog`) and the designer keeps the desk and routes it
  had. A stored copy with errors (localStorage) is not deleted: an empty list is used and the errors are shown.
- Save desk writes `routes` only when there are routes. There is no separate routes file, endpoint or buttons.

## Storage and desk edits

- The working copy of the routes is in localStorage (key `pulpit.designer.routes`, next to the desk key); every change
  is stored at once. The designer never talks to the server.
- **Routes and desk edits: warn before the edit.** Every desk change goes through `routesAfterDeskChange`. A route fits
  when `parseDeskRoutes` accepts it on the new desk and its stored signals equal what recording it there would give.
  When some routes no longer fit, a `ConfirmDialog` "Delete routes?" lists them; confirm → the change is applied and
  those routes are deleted, cancel → nothing changes. Removing a column or row that holds a tile of any route deletes
  **all** the routes of the desk (same warning); removing one without route tiles shifts the routes' coordinates with
  their tiles. New desk drops the routes; Load desk replaces them with those of the file.

## Where the code is

- `packages/layout/src/desk-routes/`: `desk-routes.ts` (types, `parseDeskRoutes`, name rules, `addRoute`,
  `renameRoute`, `removeRoute`), `route-recording.ts` (the rules above: `routeTileInfo`, `canStartRoute`,
  `isNeighbour`, `toggleRouteTile`, `tileDirections`, `facesDirection`, `routeSignals`, `withRouteSignals`,
  `routeTileStates`), `routes-file.ts` (text of the localStorage copy), `desk-with-routes.ts` (the `routes` field in
  the desk file), `routes-after-desk-change.ts`. `cellKey` is in `desk-layout/desk-layout.ts`.
- `packages/layout/src/desk-grid/desk-grid.tsx`: optional `tileStates`, `onTileClick`, `onTileButtonPress`; a click
  on the button area does not call `onTileClick`. Without them the grid is read-only. `DeskCell` is `memo`: cells
  without a state are not drawn again; the route's tiles and the turnouts get new state objects on every change.
- `packages/layout/src/tile/use-turnouts.ts`: many turnouts at once (see `.claude/skills/tile/layers.md` → Turnout).
- UI kit (`packages/layout/src/ui/`): `Button variant="danger"`, `recording-indicator/`, `action-list/` (the list) and
  `action-list-item/` (a row: a label, a detail line and buttons).
- `apps/designer/src/route-editor/`: `use-route-editing.ts` (recorder + turnouts), `use-route-preview.ts` (Show),
  `recording/` (`route-recorder.ts` the rules as a reducer, `use-route-recorder.ts`, `desk-tile-states.ts`),
  `route-actions/` (top bar buttons), `route-desk/` (the desk while recording or showing), `route-name-dialog/`
  (new name and rename), `route-name/` (the name problem shown under the field), `all-routes-dialog/`.
- `apps/designer/src/route-storage/routes-storage.ts` (localStorage, injected storage) and `apps/designer/src/app.tsx`
  (the routes state, the dialogs, the desk changes).
