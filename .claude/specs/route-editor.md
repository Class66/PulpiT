# Route editor specification

A mode of the designer (`apps/designer`) that records routes (Polish: *drogi przebiegu*) on the current desk: the
user locks the tiles a train will use, with turnouts set the right way and the start signal at proceed, and names
the route. Routes are saved in the desk file, so the desk app will later get them with `GET /api/layout` and set
them on the layout (out of scope here). Read `desk-designer.md` first; this file adds to it. Built in four stages
(see the end). The UI is in English.

## Top bar

- With a desk shown (not the tile gallery), the right of the top bar has **Add route** and, beside it,
  **All routes**, before the Tiles button.
- **Add route** starts recording. While recording it reads **Stop recording**, is red (`Button` variant `danger`),
  and a red dot beside it shows that recording is on (`role="status"`, `aria-label="Recording"`; it pulses, but
  not with `prefers-reduced-motion`).
- **All routes** is disabled while recording and when the desk has no routes.

## Recording mode

- The desk is drawn by `DeskGrid` without its editing props: no dragging, no tile menu, no header menus, no **+**.
  The tile drawer and the Tiles button are hidden; the Options items are disabled. The desk itself does not change.
- Every tile with a button is clickable, as in the tile gallery: a turnout throws its points through `useTurnout`
  (1 s), other buttons (green, white, shunting signal, release, substitute) toggle `pressed`. Button presses are
  not recorded.
- A click on a tile outside its button area locks it; a click on a locked tile unlocks it (back to its default
  state). A click in a button area only presses the button (`Tile` stops the click there).
- **Lockable tile**: a tile with a route layer that has states (an `-off.png` file). Clicks on other tiles are
  ignored: backgrounds, counters, release and substitute buttons without a route, and routes without states
  (e.g. the `horizontalSignalMain*` presets draw `route-horizontal.png`, so only `horizontalOffSignalMain*` lock).
- Locking adds the tile to the recording, unlocking removes it. The recording keeps the order of locking.
  - A turnout records the route that was set when it was locked: `horizontal` or `vertical` (the axis of its
    straight route) or `diagonal`. A click while its points move is ignored. While it is locked, its button
    does nothing (the points cannot be thrown in a locked route); unlock it first.
  - A tile with a main signal (`signalMain`) records `signal: "green"`: the route starts at that signal and it
    shows proceed. Every locked main signal does, not only the first.
- How a locked tile looks (`lockedTileState`): each route layer with states is `locked`; on a turnout only the
  recorded route is `locked` and the other one `off`; a main signal is green.
- **Stop recording** with no locked tile leaves the mode at once. Otherwise it opens the name dialog.
- Leaving the mode puts every tile back in its default state. A recording is not stored until it is saved.

## Name dialog

- Title "Name the route", a `TextField` **Route name** (`maxLength` 40), empty at first.
- **Save** (primary) is disabled while the name is blank or, trimmed, equals the name of another route of the desk
  (a hint says so). It adds the route to the desk (`addRoute`) and leaves the mode; the desk is autosaved, and
  Save desk writes it to the file.
- **Back to recording** (and Esc) closes the dialog and keeps recording, with every lock in place.
- **Discard** drops the recording and leaves the mode.

## All routes

- A dialog with the routes of the desk in their order: name, number of tiles, **Show** and **Delete**.
- **Show** closes the dialog and shows the route on the desk, read-only, its tiles as when it was recorded
  (`lockedTileState`). The top bar shows the route name and **Close route**; Esc closes it too.
- **Delete** asks first (`ConfirmDialog`, "Delete the route?", "The route A - Tm1 will be deleted.") and then
  removes the route (`removeRoute`).
- The list is a generic component of the UI kit (`packages/layout/src/ui/`), not raw markup in the screen.

## File format

Routes are an optional field of desk files, version 1 (no new version: older files have no routes and stay valid):

```json
{
  "version": 1,
  "columns": 12,
  "rows": 8,
  "tiles": [],
  "routes": [
    {
      "name": "A - Tm1",
      "tiles": [
        { "column": 2, "row": 3, "signal": "green" },
        { "column": 3, "row": 3 },
        { "column": 4, "row": 3, "route": "diagonal" }
      ]
    }
  ]
}
```

- `name`: 1 to 40 characters (`MAX_ROUTE_NAME_LENGTH`), not blank, no control characters; stored trimmed and
  unique among the routes of the desk (compared trimmed, case matters).
- `tiles`: the locked cells in the order they were locked, each cell at most once per route. Two routes may share
  cells. `column` and `row` are 0-based, as for desk tiles.
- `route` (turnouts only): `horizontal`, `vertical` or `diagonal`. `signal` (main signals only): `green`.
- The field is written only when the desk has at least one route; an empty list reads as no routes.
- Rejected when loading (`parseRoutes`, called by `parseDeskLayout`): a bad or repeated name, a tile outside the
  grid, a cell twice in one route, any other value of `route` or `signal`. Unknown fields are dropped.
- Not checked when loading: whether the cells still hold tiles that fit the route. That is a layout rule (below),
  so a desk edited after recording can always be autosaved and loaded.

## Editing the desk after recording

- Deleting a column or row drops the route tiles in it and moves the later ones like the desk tiles. A route may
  be left without tiles; it stays until it is deleted.
- Moving, replacing or removing a tile, and changing its background, leave the routes as they are.
- **Save desk** reports what no longer fits (`checkRouteRules`, with the other rules in `checkDeskRules`; the desk
  may still be saved): a route without tiles; a cell without a lockable tile; a `route` on a tile that is not a
  turnout; a turnout without its `route` or with one it cannot have; a main signal without `signal`, or `signal`
  on a tile without a main signal.

## Where the code goes

- `packages/layout/src/desk-layout/desk-routes.ts` - types (`DeskRoute`, `RouteTile`, `TurnoutRoute`),
  `isValidRouteName`, `isLockable`, `turnoutRoutes`, `parseRoutes`, `moveRouteTiles`, later `lockedTileState`,
  `addRoute`, `removeRoute`. Pure TS, no runtime import from `desk-layout.ts` (it imports this file).
- `packages/layout/src/desk-layout/route-rules.ts` - `checkRouteRules`, called by `checkDeskRules`.
- `packages/layout/src/desk-grid/` - an optional `renderTile(tile)` prop that draws a cell's tile in place of the
  default `Tile`.
- `apps/designer/src/route-recorder/` - the recording mode, its tile component, the pure recording logic
  (`route-recording.ts`: `toggleRouteTile`), the name dialog. `apps/designer/src/route-list/` - All routes.
- Everything else as in `desk-designer.md` (UI kit only, design tokens only, injected browser dependencies).

## Stages

Each stage is its own branch from an up-to-date `main` and its own PR.

### Stage 1 - `feat/desk-routes-format`

This specification; `desk-routes.ts` (types, names, lockable tiles, turnout routes, `parseRoutes`,
`moveRouteTiles`) and `route-rules.ts`, with tests; `routes` in `DeskLayout` and `parseDeskLayout`; routes in
`removeColumn` / `removeRow`; `checkRouteRules` in `checkDeskRules`. No UI.

### Stage 2 - `feat/route-recording-mode`

`Tile` stops the click of its button area; `DeskGrid` `renderTile`; `Button` variant `danger` and its tokens;
Add route / Stop recording with the red dot; the recording mode with lockable tiles, `toggleRouteTile` and
`lockedTileState` with tests. Stop recording only leaves the mode (nothing is saved yet).

### Stage 3 - `feat/route-saving`

The name dialog and `addRoute` (tested); a saved route goes into the desk and its autosave.

### Stage 4 - `feat/route-list`

All routes: the list component in the UI kit, Show, Delete with confirmation, `removeRoute` (tested).

## Verification

- Every stage: `npm run typecheck`, `npm test`, `npm run lint`, `npm run stylelint`, `npm run format`, then the
  `code-critic` subagent.
- Stage 1: tests for every rejection of `parseRoutes`, names of 40 and 41 characters and blank ones, a repeated
  name compared trimmed, `removeColumn` / `removeRow` with routes, each rule of `checkRouteRules`, a file without
  `routes`, and `deskToText` → `deskFromText` keeping routes. The desk app still shows the server's desk.
- Stages 2-4, in a browser with `npm run dev:designer`: lock a track, a turnout set to the diagonal and a main
  signal (green); a click on a button does not lock; a locked turnout does not move; Esc in the name dialog keeps
  the locks; a taken name disables Save; reload keeps the saved route; Save desk writes `routes`; deleting a column
  under a route moves it; a removed tile under a route is reported on Save desk; Show and Delete in All routes.
