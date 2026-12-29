# Changelog

Add new changes as bullet points under `## Unreleased`. The `prepare-release.yml` workflow moves them
under the new version number, and they become the description of the GitHub release.

## Unreleased

## 1.2.0 — 2026-12-29

The desk app now throws the real turnouts through the z21, and the server serves the desk and the designer.

- Server: serves the built desk app and the designer (`/designer/`), so `npm run build` and `npm start` are enough
  to use them (also from other computers on the network).
- Desk designer: the browser keeps the desk being edited separately for each address. To move it to
  `/designer/`, use **Save desk** at the old address (`npm run dev:designer`), then **Load desk** at the new one.
- The desk dev server is started with `npm run dev:desk` (was `npm run dev`).
- Desk app: throws the real turnouts through the z21. `apps/server/data/turnout.json` maps the desk turnouts to the
  z21 addresses, says which of them move on a click of their button and sets their default positions.
- Desk app: a locked route throws the turnouts listed for it in `apps/server/data/turnout-routes.json`.
- Desk app: the **Set default turnouts** button sets the desk and the real turnouts to the default positions; it is
  disabled while a route is locked, a signal is not at stop or the server is not reachable. The desk opens with the
  default positions and sends nothing on load.
- Server: `GET /api/turnouts` and `GET /api/turnout-routes`; new variables `TURNOUT_FILE` and `TURNOUT_ROUTES_FILE`.
- Server: the old turnout panel at http://localhost:3000 is gone; use the desk app (`npm run build` and `npm start`,
  http://localhost:3000). `README_tech.md` shows how to throw a turnout from a short JavaScript file.
- Desk designer: hovering a tile in the drawer shows its name in a tooltip.
- Desk designer: the Tile gallery is gone; the tile drawer lists every tile.
- Both apps: buttons, menus and desk headers look pushed in while they are pressed.

## 1.1.1 — 2026-12-27

The desk app now operates the desk: signals, turnouts and recorded routes work through the new SRK module.

- Desk app: operates the desk from the server (`GET /api/layout`) through the new SRK module. Turnouts throw in 1 s
  (simulated, nothing goes to the z21 yet). Signal buttons (green, white, shunting signal, substitute `Sz…`) are
  toggles; a signal changes 1 s after the press and its repeater with it; a release lamp lights up with every
  proceed or shunting command.
- Desk app: routes recorded in the designer lock 1 s after their signals and turnouts match (tiles `locked`) and are
  released with the release button of the start signal once all its signals show stop. Refused presses show a notice
  in the top bar; problems in the desk file are listed after loading.
- Controls (buttons, fields, menus, dialogs, desk headers, drawer handle) have a subtle glass look.
- Desk designer: **+** after the last column and below the last row adds a column or row of tiles at the end;
  clicking a column or row header deletes it (with confirmation when it holds tiles). Added cells get the default
  background chosen in New desk, which the desk file now keeps.
- Desk designer: the thumbnails in the tile menu and the New desk dialog no longer show a tooltip on hover.
- Tile gallery: each tile has its preset name under it, the controls share one look (same height, bold labels) and
  the symbol takes at most 8 characters.
- Tile symbol on the diagonal shunting signal tiles (route from the top left or to the bottom right corner), drawn in
  the free corner of the tile, and on the release button (below it) and signal substitute button (right of it) tiles.
- Tile gallery: the arrow of the drop-down filters sits further from the right edge.
- Desk designer: Save desk also checks symbols: a repeater signal has `Sp` + the symbol of a signal's green button
  (`SpA` for `A`), and every turnout, button, shunting signal and repeater signal tile has a symbol.
- Desk designer: Save desk also requires a symbol on every main signal tile. The desk app does not draw the symbols
  of main signals; the designer does. Main signals stand on a horizontal or vertical route only, not a diagonal one.

## 1.1.0 — 2026-12-18

The first working version of the desk designer: build a desk from tiles in the browser, label them and save it
as a desk file.

- Desk designer: start screen, new desk of up to 75 x 25 tiles, grid with sticky row and column headers,
  automatic saving in the browser, saving to and loading from a JSON file. The tile gallery moved to the Options menu.
- Desk designer: tile drawer; tiles are placed, moved, replaced and removed by dragging (mouse, pen and touch).
- Tile symbol: a label of up to 8 characters on tiles with a straight route, set in the cell menu next to the
  background and saved in the desk file. It is placed clear of the graphics, in the DIN 1451 Mittelschrift font.

## 1.0.3 — 2026-12-11

- Project restructured into an npm monorepo: server, control desk, designer and a shared layout package.
- Server rewritten in TypeScript and covered with tests.
- Desk layout API (`GET /api/layout`).
- Desk tile graphics.
- Automated releases with GitHub Actions.
