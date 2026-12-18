# Desk tile – specification

## Graphics

- The source of truth for names is `packages/layout/src/tile/resource-tile-files.ts` (key = directory, values = files).
  The files are in `packages/layout/assets/tiles` (`assets/tiles…` keys are relative to `packages/layout`).
  Do not copy or move them. Skip the `resources` section (`tiles.psd`).
- All graphics are 125×125 px and transparent; they are stacked on top of each other at full size, without offsets.
- Derive the file types of the layers from `resourceTileFiles` (it is `as const`), e.g.
  `(typeof resourceTileFiles)['assets/tiles/bumper'][number]`, and filter subsets with template literal types.
  Do not retype names by hand: a wrong name must be a compile error.

## Layers (bottom to top)

| # | Layer | Key in `layers` | Allowed files | Variable at runtime |
|---|---|---|---|---|
| 1 | background | `background` | `assets/tiles/background` | – (default `tile-gray.png`) |
| 2 | bumper | `bumper` | `assets/tiles/bumper` | – |
| 3 | route-diagonal | `routeDiagonal` | `assets/tiles`, only `route-diagonal-*` | state, if the file ends with `-off.png` |
| 4 | route-straight | `routeStraight` | `assets/tiles`, only `route-horizontal*` and `route-vertical*` | state, if the file ends with `-off.png` |
| 5 | button | `button` | `assets/tiles/button/horizontal` and `assets/tiles/button/vertical` | `pressed` |
| 6 | signal-main | `signalMain` | `assets/tiles/signal-main` | colour |
| 7 | signal-repeater | `signalRepeater` | `assets/tiles/signal-repeater` | colour |
| 8 | signal-shunting | `signalShunting` | `assets/tiles/signal-shunting` | colour, `pressed` |
| 9 | button-release | `buttonRelease` | `assets/tiles/button-release` | `pressed` (draws `-locked`) |
| 10 | button-signal-substitute | `buttonSignalSubstitute` | `assets/tiles/button-signal-substitute` | `pressed` |
| 11 | counter | `counter` | `assets/tiles/counter` | – |
| 12 | plus | `plus` | `assets/tiles/plus/diagonal`, `assets/tiles/plus/horizontal` and `assets/tiles/plus/vertical` | – |

- Every layer is optional and holds at most one graphic. No layer may use a file from outside its column.
- A tile configuration (`layers`) takes the base variant of a file: a route as `-off.png` or without a state,
  never `-busy`, `-locked`, `-set` or `-pressed`. The layer types must exclude those variants.
- Layers combine freely, except for buttons (below). `counter.png` is opaque, so it hides the layers under it.
- `plus` is a fixed mark (a small "+" in the corner named in the file) drawn on top of every layer, the counter too.
  Its file is in the subfolder of its orientation (`plus-diagonal-*` in `plus/diagonal`, and so on).

## Route state (layers 3 and 4)

- States: `off | busy | locked | set`. File: `<base>-off.png` → `<base>-<state>.png`. Default `off`
  (except a turnout, below).
- Layers 3 and 4 each have their own state (a turnout: straight route set, diagonal route off).
- A graphic without `-off` in its name (e.g. `route-horizontal.png`, `route-diagonal-top-left.png`) has no states:
  a state given for it is ignored. `route-horizontal.png` and `route-horizontal-off.png` are two different graphics.

### Turnout

- A turnout tile has both route layers, both as `-off` files (e.g. `route-horizontal-off.png` +
  `route-diagonal-horizontal-bottom-left-off.png`); `isTurnout(layers)` in `layers.ts` checks this.
- Like a signal defaults to the colour of its file, a turnout defaults to the straight route: `routeStraightState`
  `set`, `routeDiagonalState` `off`. A state given as a prop still wins.
- The button (black on the existing presets) throws the points. `turnoutRouteStates(pressed, moving)` gives the states:

| Situation | `pressed` | routeStraight | routeDiagonal |
|---|---|---|---|
| released | `false` | `set` | `off` |
| points moving (1 s) | the new value | `off` | `off` |
| pressed | `true` | `off` | `set` |

- A click flips `pressed` at once; the routes stay `off` for `TURNOUT_MOVE_MS` (1000 ms, the simulated time to
  throw the points), then show the new direction. Clicks while the points move are ignored.
- The timer lives in the hook `useTurnout()` (`use-turnout.ts`), used by the parent. `Tile` stays stateless.

## Signal colour (layers 6–8)

- The colour is a prop that changes at runtime. It defaults to the colour of the file in the configuration.
- Allowed colours, per layer:
  - signal-main: `red | green | white | white-red`,
  - signal-repeater: `orange | green`,
  - signal-shunting: `blue | white`.
- File: the colour replaces the end of the name, e.g. `signal-main-horizontal-top-right-red.png` + `green` →
  `signal-main-horizontal-top-right-green.png`. Note: `white-red` is one colour made of two segments.

## Button

- A tile has at most one button: the `button` layer, `signalShunting` (the shunting signal has a white button),
  `buttonRelease` or `buttonSignalSubstitute`. Never two. Enforce this in the `layers` type.
- `pressed` (default `false`) selects the `<file>-pressed.png` variant of the button or the signal; on
  `buttonRelease` it selects `<file>-locked.png` (the lamp next to the button lights up). The tile does not
  store this state. A click only calls `onPress`; the parent sets `pressed` and keeps it until it changes it itself.
  The tile never goes back to unpressed on its own: no `:active`, timers or `useState`.
- `clickable` (default `false`) enables the clickable area. When it is `false`, or the tile has no button,
  there is no area and `onPress` is never called.
- A click on a pressed button also calls `onPress`; the parent decides what happens.
- `pressed` and `clickable` are independent.
- The clickable area is a `<button type="button">` with `aria-label` and `aria-pressed={pressed}`, round,
  placed only over the button, not over the whole tile. Position in the 125×125 grid, scaled proportionally (in %):

| Graphic (position taken from the file name) | top-left | top-right | bottom-left | bottom-right | radius |
|---|---|---|---|---|---|
| `button-horizontal-*` | 25, 35 | 101, 35 | 25, 89 | 101, 89 | 14 |
| `button-vertical-*` | 35, 24 | 90, 24 | 35, 100 | 90, 100 | 14 |
| `signal-shunting-horizontal-*` | 30, 34 | 96, 34 | 30, 89 | 96, 89 | 14 |
| `signal-shunting-diagonal-bottom-left-*` | – | – | 40, 85 | – | 15 |
| `button-release*`, `button-signal-substitute*` (no position in the name, always here) | 31, 29 | – | – | – | 14 |

The values (centre x, y) were measured on the graphics; keep them in `hit-areas.ts` (by corner, and a separate
table for buttons with a fixed position).

## Component API

```ts
type RouteState = 'off' | 'busy' | 'locked' | 'set'

type TileProps = {
  layers: TileLayers // base files of layers 1–12, typed from resourceTileFiles
  routeDiagonalState?: RouteState // default 'off'
  routeStraightState?: RouteState // default 'off', on a turnout 'set'
  signalMainColor?: 'red' | 'green' | 'white' | 'white-red'
  signalRepeaterColor?: 'orange' | 'green'
  signalShuntingColor?: 'blue' | 'white'
  pressed?: boolean // default false
  clickable?: boolean // default false
  onPress?: () => void
  buttonLabel?: string // aria-label of the clickable area, default 'Button'
}
```

- `Tile` is purely presentational: no state, no effects. It fills its container as a square; the parent sets the size.
- Choosing the files (state, colour, `pressed`) is the pure function `resolveTileFiles(options)` in `layers.ts`,
  returning `{ layer, file, path }` bottom to top; it is tested with vitest without a DOM.
- Ready-made tiles are data, not separate components, kept in `packages/layout/src/tile-presets/tile-presets.ts`:
  `export const tilePresets = { ... } as const satisfies Record<string, TileLayers>`.
  Preset names: descriptive, English, camelCase, no numbers (e.g. `horizontalOffSignalMainTopRight`).
  A preset name is what a layout file will store, so keep names stable once used.
- The props are narrowed by the layers type: `TileProps` is generic over the given `layers`, and a runtime prop exists
  only when its layer can take it. E.g. `<Tile layers={tilePresets.horizontalOffSignalMainTopRight} signalMainColor="green" />`
  compiles, while `signalMainColor` on a preset without `signalMain`, a route state on a route without `-off`,
  or `pressed`/`clickable`/`onPress` on a tile without a button (e.g. a counter) are compile errors.
  With a wide `TileLayers` (e.g. a validated layout file) all of them are optional.

## Location and conventions

- Code in `packages/layout/src/tile/`: `tile.tsx`, `tile.module.css`, `layers.ts`, `hit-areas.ts`,
  `tile-images.ts` (graphic URLs), `resource-tile-files.ts`, `use-turnout.ts` (turnout timer). Presets are in `packages/layout/src/tile-presets/`, the gallery in
  `packages/layout/src/tile-gallery/`: one directory per component. `tile/` must not import presets, even in tests. Export directly from the specific file; no barrel files.
- `packages/layout/package.json` exports `"./*": "./src/*"`, so apps import a file by its path with the extension,
  e.g. `import { Tile } from '@pulpit/layout/tile/tile.tsx'`. Do not add an `index.ts` or a `"."` export.
- Import the graphics with `import.meta.glob` (`eager`, `query: '?url'`, `import: 'default'`) from a relative path
  to `packages/layout/assets/tiles` (from `src/tile/` that is `../../assets/tiles`), and map file names to URLs.
- `packages/layout` needs `react` in `peerDependencies` (the same library as in the apps).
  Do not add other dependencies without asking.
- The gallery (`TileGallery`) shows all presets. It keeps its own state so the tile can be tested:
  a click toggles `pressed` (on a turnout through `useTurnout`, so the points move for 1 s), and switches change
  states and colours; each route switch other than `default` overrides the turnout's state of its own layer only. It is rendered by `apps/designer/src/app.tsx`.
- Other rules (CSS modules, oxfmt, braces on one-line `if`s, TypeScript, comments in English):
  `CLAUDE.md` and `.claude/rules/pulpit-frontend.md`.
