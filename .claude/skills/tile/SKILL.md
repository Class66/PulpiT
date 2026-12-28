---
name: tile
description: Adds or changes ready-made PulpiT control desk tiles (presets) built on the generic Tile component, using graphics from packages/layout/assets/tiles. Use when a specific desk tile, its layers, states, signals or buttons need to be added, changed or checked.
argument-hint: '[tiles to add, e.g. route-horizontal-off.png + signal-main-horizontal-top-right-red.png]'
---

# Desk tile presets

Before changing anything, read the whole specification [layers.md](layers.md) and the file
`packages/layout/src/tile/resource-tile-files.ts`.

Task: $ARGUMENTS

If the task is empty and does not follow from the conversation, ask which tiles to add or change.

## Precondition

The generic `Tile` component must already exist in `packages/layout/src/tile/` (it is built once, separately).
If it does not, stop and tell the user to build it first. Do not build or redesign it here.
Change `Tile` itself only when a new preset cannot be expressed with it, and then ask first.

## Steps

1. **Presets.** Break every tile in the task down into layers and add it as an entry in
   `packages/layout/src/tile-presets/tile-presets.ts`.
   - Background: `tile-teal-real.png`, unless the task says otherwise.
   - Check every file name in `resourceTileFiles`. Stop and ask when a file does not exist or belongs to no layer,
     when two graphics land on the same layer, or when a tile would have two buttons (`button`, `signalShunting`,
     `buttonRelease`, `buttonSignalSubstitute`). Also stop when a main signal (`signal-main`) would stand on a
     diagonal route: the application supports main signals on a horizontal or vertical route only.
     Do not substitute another file on your own.
   - Do not create a separate component per tile: a preset is data.
2. **Tests.** Tests of presets are in `tile-presets/tile-presets.test.ts`; they already check every preset's graphics
   and hit area. Add a case for anything new a preset relies on (e.g. a layer or colour used for the first time),
   and check that the props of each new preset are narrowed as `layers.md` requires.
3. **Verification.** Run `npm run typecheck`, `npm test`, `npm run lint`, `npm run format`.
   Then run `npm run dev:designer` and, in a browser, create or load a desk (the drawer needs one) and open the tile drawer (**Tiles**):
   - every new tile looks like the given graphics stacked together and shows its preset name on hover,
   - a tile with a place for a symbol, put on the desk, shows the symbol clear of the graphics,
   - a turnout, put on the desk and clicked while a route is recorded (**Add route**), starts on the straight route (`set`); a click turns both routes off for 1 s, then sets the diagonal
     one; a click during that second changes nothing.

   States, colours, `pressed` and hit areas of the other tiles are covered by the tests from step 2.
4. **Report.** List the presets added or changed (name → layers) and the verification results.
   If something could not be checked, say so plainly.
