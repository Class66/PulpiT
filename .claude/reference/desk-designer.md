# Desk designer reference

The editor in `apps/designer` where the user arranges ready-made tiles (presets from
`packages/layout/src/tile-presets/tile-presets.ts`) on a grid and saves the desk as JSON.
It is built and in use; this file is its reference. Read the whole file before changing the designer.

The UI is in English.

## Start

- A valid desk in localStorage: show it at once, no start screen and no modal.
- No desk in localStorage: start screen with two buttons, **New desk** and **Load from file**.
- An invalid desk in localStorage: the start screen plus a message that the saved desk could not be read.
  Do not delete the stored value until a new desk replaces it.

## New desk modal

- Fields **Columns** (x axis), an integer from 1 to 75, and **Rows** (y axis), an integer from 1 to 25.
  These are absolute limits: no desk, created or loaded, may be larger.
- **Default tiles background**: thumbnails of every background-only preset, all visible, plus **None** (selected at first).
- **Cancel** closes the modal and returns to where it was opened (start screen or the current desk).
- **Save** is disabled while a field is invalid. It creates a grid of that size, with the default tile in every
  cell (empty for **None**), and shows it at once.

## Top bar

A narrow black bar across the top with the name **PulpiT Designer** and a dropdown menu **Options**:

- **New desk** - opens the New desk modal.
- **Save desk** - downloads the current desk as `desk-layout.json`.
- **Load desk** - picks a `.json` file from disk and loads it.
- **Tile gallery** - shows `TileGallery`. The `tile` skill checks new presets there, so it must stay reachable.

**Add route** and **Add shunting route** (right side of the bar) start the route editor, a recording mode with its own
rules, and **All routes** lists the recorded routes (Show, Rename, Delete): see `.claude/reference/route-editor.md`. The recorded routes are saved and loaded with the desk: **Save desk** adds
them to `desk-layout.json` as an optional `routes` list, **Load desk** reads them back (see "File format").

When a desk exists, New desk and Load desk first ask for confirmation in a modal
("The current desk will be replaced. Use Save desk first to keep it."; with recorded routes: "The current desk and
its routes will be replaced. Use Save desk first to keep them."). Esc and a click outside close menus and modals.

## Grid

- Cells are 125 x 125 px. An empty cell shows a neutral background with a thin outline.
- Header bars are black with white labels and stay visible while the grid scrolls (sticky).
  Rows: `1` ... `25`. Columns as in a spreadsheet: `A` ... `Z`, `AA` ... `AZ`, `BA` ... `BW` (column 75).
- A desk larger than the window scrolls in both directions.
- A **+** after the last column header and below the last row header adds a column or row at the end;
  it is disabled at 75 columns or 25 rows. The new cells get the background chosen in New desk (`fill`).
- Clicking a column or row header opens a menu with **Delete column C** / **Delete row 3**. A column or row with
  tiles asks for confirmation first; the tiles after it move one column left or one row up. The last column
  or row cannot be deleted.

## Tile drawer

- A panel on the right, open by default, collapsed and expanded with a button on the right of the top bar
  (**Hide tiles** / **Tiles**). It takes its own space, so it never covers grid cells.
- Its left edge is a strip (16 px), always visible, with a grip of three vertical bars in the middle, shaded like the
  secondary buttons but across (`--glass-surface-across`). Open, the strip is the resize handle. Collapsed, the drawer
  shrinks to the strip alone, looking the same, and the strip is a button (**Show tiles**) that expands it again; the
  width chosen by resizing survives collapsing.
- Lists every preset in `tilePresets`, in its default state (`<Tile layers={preset} />` with no state props),
  without a visible name. Smaller thumbnails are fine.
- The drawer is a catalogue: dragging a preset out never removes it, and a preset can be placed any number of times.

## Drag and drop

Built on Pointer Events (mouse, pen and touch alike), with no new dependency.

- While dragging, a full-size (125 px) ghost of the tile follows the pointer, keeping the offset at which it was grabbed.
  The cell it would land in is highlighted.
- **Target cell**: the cell under the pointer, anywhere within its area. Outside the cells there is no target.
  Scrolling or resizing during a drag finds it again under the pointer, which does not move.
- From the drawer: a target cell gets the tile (a tile already there is replaced). No target: the ghost animates back
  to the drawer and nothing changes.
- From the grid: a target cell gets the tile (moved, not copied; a tile already there is replaced). No target but
  over the grid: the tile returns to its cell. Outside the grid or over the drawer: the tile is removed.
- **Replacing** a tile first asks in a modal ("Replace the tile?", "The tile in cell B3 will be replaced."). The ghost
  waits where it was dropped; Replace applies the drop, Cancel or Esc sends the ghost back and nothing changes.
  No question for a background-only tile, for the same preset from the drawer, or for a tile dropped on its own cell.
- **Escape** during a drag cancels it: the ghost animates back and nothing changes, also for a tile from the grid.
- **Auto-scroll**: with the pointer in a strip (48 px) along an edge of the desk area, the area scrolls that way, faster
  the closer to the edge (up to 900 px/s). Not over the drawer; it stops when the pointer leaves the strip, on drop,
  and on Escape.
- Touch: dragging a tile must not scroll the page (`touch-action: none` on draggable tiles only); scrolling the grid
  elsewhere still works.

## Tile menu

- A click on a cell (a press that moves at most 4 px) opens a popup menu next to it (`apps/designer/src/tile-menu/`)
  with the same background thumbnails as **Default tiles background** in the New desk modal. A choice applies at
  once; the menu closes on Esc, a press outside it, scrolling or resizing.
- Only the background changes. A background-only tile or an empty cell takes the chosen background preset,
  **None** empties the cell. A tile with more layers keeps its preset (and symbol) and has no **None**.
- On a tile with a straight route, a diagonal shunting signal tile with a free corner, or a release or substitute
  button (`canHaveSymbol`), the menu also has a **Symbol** text field: up to 8 characters,
  applied on every keystroke (`setSymbol`). An empty or blank value removes the symbol; control characters are
  dropped. The tile draws it (`symbol` layer in `.claude/skills/tile/layers.md`).
- A symbol moves with its tile and survives a background change; a tile replaced by another preset loses it.

## Saving

- Every change is saved to localStorage at once.
- A file from disk and the localStorage value go through `JSON.parse` and then `parseDeskLayout`.
  Text that is not JSON (`JSON.parse` throws) or a desk that breaks the rules shows the errors
  and leaves the current desk unchanged.
- The routes are saved the same way, under their own localStorage key (`pulpit.designer.routes`), and checked against
  the stored desk; an invalid copy is not deleted, an empty list is used and a message is shown.
- Editing the desk checks the routes again. A change that makes some routes no longer fit (a route tile moved, removed
  or replaced so that its points, signal or layer are gone) first asks "Delete routes?"; confirming applies the change
  and deletes those routes, cancelling leaves the desk as it was. Taking out a column or row that holds tiles of any
  route deletes all the routes of the desk (same warning). A column or row without route tiles only moves the routes
  along with their tiles. New desk drops the routes; Load desk replaces them with those of the file.

### Layout rules (Save desk only)

**Save desk** first runs `checkDeskRules` (`desk-layout/desk-rules.ts`). Errors open a dialog with the list and
**Cancel** / **Save anyway**: the desk may still be saved. Autosave and Load desk do not check these rules, so an
unfinished desk can always be kept and loaded. The rules look at layers and the route direction (the `-off` routes
count), not at preset names:

- A tile with a main signal on a horizontal (vertical) route needs a neighbour on the left or right (above or below)
  with a straight route in the same direction and a green button.
- A tile with a white button needs the same, and has the symbol of a signal button + `m` (`Am` for `A`, case matters).
- A signal button is a green-button tile with a main signal (`signal-main`) beside it on its route; its symbol
  identifies the signal.
- Every substitute signal button (`button-signal-substitute`) has the symbol `Sz` + the symbol of a signal button,
  e.g. `SzA` for `A` (exact case).
- Every repeater signal (`signal-repeater`) has the symbol `Sp` + the symbol of a signal button, e.g. `SpA` for `A`
  (exact case).
- Every release button (`button-release`) has the symbol `Z` + the symbol of a tile with a shunting signal
  (`signal-shunting`, any route) or of a signal button, with its first letter in lower case, e.g. `Ztm1` for `Tm1`,
  `Za` for `A`. The case matters: a symbol that does not start with a capital has no release symbol.
- The symbols of signal buttons and of shunting signal tiles are unique among them (each is the target of `Sz` / `Z`
  buttons). Other tiles may share symbols.
- Every tile with a button layer (turnouts, green and white buttons, shunting signals, release and substitute
  buttons), a main signal (`signal-main`) or a repeater signal has a symbol. Tiles with a symbol rule above report a
  missing symbol by that rule. The symbol of a main signal is shown in the designer only: the desk app does not draw
  it (`DeskGrid` with `showsMainSignalSymbols={false}`).
- With at least one substitute signal button, the desk has exactly as many `counter` tiles as substitute buttons.

> **Main signals stand on a horizontal or vertical route only.** The application does not support main signals on a
> diagonal route yet: there are no such presets (a test in `tile-presets.test.ts` guards this) and the rules above
> know only the two straight axes. Do not add one without changing the rules first.

## File format, version 1

```json
{
  "version": 1,
  "columns": 12,
  "rows": 8,
  "tiles": [{ "column": 0, "row": 2, "preset": "horizontalOff" }]
}
```

- `column` and `row` are 0-based (column 0 is labelled `A`, row 0 is labelled `1`).
- `preset` is a key of `tilePresets`. Preset names are stored in files, so presets are never renamed.
- The file is assumed to have the right shape: every field present, numbers as integers, `preset` as a string.
  Field types are not checked; only the desk rules are.
- Rejected: `version` other than 1, `columns` not from 1 to 75, `rows` not from 1 to 25,
  a tile outside the grid, two tiles in one cell, an unknown preset.
- Unknown extra fields are dropped, not copied.
- A desk may have `fill`, the background-only preset of the cells of an added column or row; `null` leaves them
  empty. Without the field (an older file) each new cell copies the background of the cell beside it.
  An unknown or not background-only name is rejected.
- A tile may have `background`, the name of a background-only preset that replaces the preset's own background.
  An unknown or not background-only name is rejected.
- A tile may have `symbol`, a label of 1 to 8 characters (UTF-16 units, as an input's `maxLength` counts them), not
  blank, without control characters, e.g. `{ "column": 0, "row": 2, "preset": "horizontalOff", "symbol": "Zw12" }`.
  Rejected: any other value, and a symbol on a preset without a place for it (`canHaveSymbol`).
- A desk may have `routes`, the list of the routes recorded on it (the route editor; format and rules in
  `.claude/reference/route-editor.md`, code in `packages/layout/src/desk-routes/`). Without the field there are no routes.
  The desk parser (`parseDeskLayout`, also used by the desk app) drops it; `deskWithRoutesFromText` reads it against
  the desk, and routes that break the rules reject the whole file.
- Later versions (e.g. turnout addresses for the desk app) add a new `version`; out of scope now.

## Where the code goes

- `packages/layout/src/desk-layout/` - pure TS shared with the desk app: types, validation, grid operations,
  column labels, finding the cell under a point, the layout rules checked on Save desk (`desk-rules.ts`), reading and writing desk file text (`desk-file.ts`).
  Covered by vitest.
- `packages/layout/src/desk-grid/` - grid that draws tiles at their cells, with optional headers, for the designer
  and the desk app. Read-only unless given the editing props (drop target, lifted tile, pointer handler);
  the designer passes them, the desk app does not (it passes `tileStates` and `onTileButtonPress` from the SRK module,
  `.claude/reference/srk.md`).
- `packages/layout/src/ui/` - the UI kit shared by the designer and the desk app: `Button`, `Dialog` + `DialogActions`,
  `ConfirmDialog`, `NumberField`, `SelectField`, `Checkbox`, `TilePicker`, `DropdownMenu`, `Alert`, `ErrorList`, `ErrorDialog`, `FileInput`, `TopBar`, `RecordingIndicator`, `ActionList`, `ActionListItem`.
  One folder per component (`button/button.tsx` + `button/button.module.css`). `field.module.css` (next to `tokens.css`) is not
  a component: it holds the look the form fields share.
- `apps/designer/src/` - screens, modals, drawer, drag and drop, persistence. Built from the UI kit.
  One folder per feature (`start-screen/`, `new-desk-modal/`, `desk-editor/`, `tile-drawer/`,
  `drag-drop/`, `desk-file/`, `route-storage/`, `route-editor/`), a component next to its CSS module; only `main.tsx` and `app.tsx` stay at the root.
  `route-editor/` has a folder per component (`route-actions/`, `route-desk/`, `route-name-dialog/`, `all-routes-dialog/`), `route-name/` (the name rules shown under the field) and `recording/` (the recorder reducer and hook, the tile states of the recording desk); `use-route-editing.ts` (recording) and `use-route-preview.ts` (Show), which join them, stay in `route-editor/`.
- Reusable components only: screens do not use raw interactive or repeated HTML (`button`, `input`, `select`,
  `textarea`, `dialog`, lists of messages). Use a component from `packages/layout/src/ui/`; if none fits, add or
  extend one there first. Layout elements (`div`, `section`, `header`, `main`, `form`, `p`) and their CSS stay in
  the screen. Do not copy markup or styles between files: shared pieces become a component. The only exception is
  the invisible hit area inside `Tile`. A few lines of style shared between components inside `ui/` are fine;
  extract a common base on the third use.
- Design tokens only: colours, spacing, borders, radii, font sizes and weights, shadows, z-indexes and fixed sizes
  come from `packages/layout/src/ui/tokens.css` (`var(--color-*)`, `var(--space-*)`, `var(--radius-*)` …), which
  each app imports once in `main.tsx`. Raw values live only there: the palette, then semantic tokens by role;
  components use the semantic ones. Need a new value? Add a token. Plain layout values (`0`, `100%`, `auto`) are fine.
- Follow `.claude/rules/pulpit-frontend.md` (CSS modules, kebab-case files, `type`, no barrel files, no new deps).
- Inject browser dependencies (storage, file download) so the logic can be tested without a browser.
