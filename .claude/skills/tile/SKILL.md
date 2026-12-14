---
name: tile
description: Builds and extends the PulpiT control desk tiles – the generic Tile component made of graphic layers from packages/layout/assets/tiles, and ready-made tile configurations (presets). Use when a desk tile, its states, signals or buttons need to be added, changed or checked.
argument-hint: '[tiles to add, e.g. route-horizontal-off.png + signal-main-horizontal-top-right-red.png]'
---

# Desk tile

Before changing anything, read the whole specification [layers.md](layers.md) and the file
`packages/layout/src/resource-tile-files.ts`.

Task: $ARGUMENTS

## Steps

1. **Component.** If there is no `Tile` in `packages/layout/src/tile/` yet, build it according to `layers.md`.
   First show a plan (files, `TileLayers` types, props) and wait for approval.
2. **Presets.** Break every tile in the task down into layers and add it as an entry in `presets.ts`.
   - Background: `tile-gray.png`, unless the task says otherwise.
   - Check every file name in `resourceTileFiles`. Stop and ask when a file does not exist or belongs to no layer,
     when two graphics land on the same layer, or when a tile would have two buttons.
     Do not substitute another file on your own.
3. **Tests.** The file selection function has vitest tests: route state, signal colour, `pressed`, ignoring the state
   for a graphic without `-off`. A separate test checks that every name in `resourceTileFiles` exists in the directory
   given by its key (`resources` in the repository root, `assets/…` in `packages/layout`).
4. **Verification.** Run `npm run typecheck`, `npm test`, `npm run lint`, `npm run format`.
   Then `npm run dev:designer` and look at the gallery in a browser:
   - every new tile looks like the given graphics stacked together,
   - changing a state or a colour swaps the graphic,
   - a click works only over the button and only with `clickable`, and `pressed` stays after the click.
5. **Report.** List the presets added or changed (name → layers) and the verification results.
   If something could not be checked, say so plainly.
