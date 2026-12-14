import { resourceTileFiles } from './resource-tile-files.ts'

type Dir = keyof typeof resourceTileFiles
type FilesIn<D extends Dir> = (typeof resourceTileFiles)[D][number]
// State and pressed variants are chosen by props, never in a configuration.
type Variant = `${string}-${'busy' | 'set' | 'set-2' | 'pressed'}.png`
type Base<F extends string> = Exclude<F, Variant>

export type BackgroundFile = FilesIn<'assets/tiles/background'>
export type BumperFile = FilesIn<'assets/tiles/bumper'>
export type RouteDiagonalFile = Base<
  Extract<FilesIn<'assets/tiles'>, `route-diagonal-${string}`>
>
export type RouteStraightFile = Base<
  Extract<
    FilesIn<'assets/tiles'>,
    `route-horizontal${string}` | `route-vertical${string}`
  >
>
export type ButtonFile = Base<
  | FilesIn<'assets/tiles/button/horizontal'>
  | FilesIn<'assets/tiles/button/vertical'>
>
export type SignalMainFile = FilesIn<'assets/tiles/signal-main'>
export type SignalRepeaterFile = FilesIn<'assets/tiles/signal-repeater'>
export type SignalShuntingFile = Base<FilesIn<'assets/tiles/signal-shunting'>>

// At most one button per tile: the button layer or the shunting signal's button.
export type TileLayers = {
  background?: BackgroundFile
  bumper?: BumperFile
  routeDiagonal?: RouteDiagonalFile
  routeStraight?: RouteStraightFile
  signalMain?: SignalMainFile
  signalRepeater?: SignalRepeaterFile
} & (
  | { button?: ButtonFile; signalShunting?: never }
  | { button?: never; signalShunting?: SignalShuntingFile }
)

export type LayerName =
  | 'background'
  | 'bumper'
  | 'routeDiagonal'
  | 'routeStraight'
  | 'button'
  | 'signalMain'
  | 'signalRepeater'
  | 'signalShunting'

// Bottom to top.
export const LAYER_ORDER: readonly LayerName[] = [
  'background',
  'bumper',
  'routeDiagonal',
  'routeStraight',
  'button',
  'signalMain',
  'signalRepeater',
  'signalShunting'
]

export const BACKGROUND_FILES: readonly BackgroundFile[] =
  resourceTileFiles['assets/tiles/background']
export const DEFAULT_BACKGROUND: BackgroundFile = 'tile-gray.png'

export type RouteState = 'off' | 'busy' | 'set' | 'set-2'
export type SignalMainColor = 'red' | 'green' | 'white' | 'white-red'
export type SignalRepeaterColor = 'orange' | 'green'
export type SignalShuntingColor = 'blue' | 'white'

export type ButtonProps = {
  pressed?: boolean
  clickable?: boolean
  onPress?: () => void
  buttonLabel?: string
}

// Props without narrowing: what a tile accepts when its layers are not known statically.
export type TileOptions = {
  layers: TileLayers
  routeDiagonalState?: RouteState
  routeStraightState?: RouteState
  signalMainColor?: SignalMainColor
  signalRepeaterColor?: SignalRepeaterColor
  signalShuntingColor?: SignalShuntingColor
} & ButtonProps

type Field<L, K extends PropertyKey> = K extends keyof L ? L[K] : undefined
type Present<F> = [Exclude<F, undefined>] extends [never] ? false : true
type Allow<Ok extends boolean, P> = Ok extends true
  ? P
  : { [K in keyof P]?: never }

// A runtime prop exists only when the given layers can use it.
export type TileProps<L extends TileLayers = TileLayers> = {
  layers: L
} & Allow<
  Present<Extract<Field<L, 'routeDiagonal'>, `${string}-off.png`>>,
  { routeDiagonalState?: RouteState }
> &
  Allow<
    Present<Extract<Field<L, 'routeStraight'>, `${string}-off.png`>>,
    { routeStraightState?: RouteState }
  > &
  Allow<
    Present<Field<L, 'signalMain'>>,
    { signalMainColor?: SignalMainColor }
  > &
  Allow<
    Present<Field<L, 'signalRepeater'>>,
    { signalRepeaterColor?: SignalRepeaterColor }
  > &
  Allow<
    Present<Field<L, 'signalShunting'>>,
    { signalShuntingColor?: SignalShuntingColor }
  > &
  Allow<Present<Field<L, 'button'> | Field<L, 'signalShunting'>>, ButtonProps>

export type ResolvedLayer = {
  layer: LayerName
  file: string
  // Key of resourceTileFiles joined with the file name, e.g. 'assets/tiles/bumper/bumper-top.png'.
  path: string
}

const SIGNAL_FILE = /^(.*-(?:top|bottom)-(?:left|right))-([a-z-]+)\.png$/

function withState(file: string, state: RouteState | undefined): string {
  if (!file.endsWith('-off.png') || !state) {
    return file
  }
  return file.replace(/-off\.png$/, `-${state}.png`)
}

function withColor(file: string, color: string | undefined): string {
  const match = SIGNAL_FILE.exec(file)
  if (!match || !color) {
    return file
  }
  return `${match[1]}-${color}.png`
}

function withPressed(file: string, pressed: boolean): string {
  return pressed ? file.replace(/\.png$/, '-pressed.png') : file
}

const LAYER_DIRS: Record<LayerName, Dir> = {
  background: 'assets/tiles/background',
  bumper: 'assets/tiles/bumper',
  routeDiagonal: 'assets/tiles',
  routeStraight: 'assets/tiles',
  button: 'assets/tiles/button/horizontal',
  signalMain: 'assets/tiles/signal-main',
  signalRepeater: 'assets/tiles/signal-repeater',
  signalShunting: 'assets/tiles/signal-shunting'
}

// The button layer is the only one split into two directories.
function dirOf(layer: LayerName, file: string): Dir {
  if (layer === 'button' && file.startsWith('button-vertical')) {
    return 'assets/tiles/button/vertical'
  }
  return LAYER_DIRS[layer]
}

function fileFor(layer: LayerName, options: TileOptions): string | undefined {
  const { layers, pressed = false } = options
  switch (layer) {
    case 'background':
      return layers.background ?? DEFAULT_BACKGROUND
    case 'bumper':
      return layers.bumper
    case 'routeDiagonal':
      return (
        layers.routeDiagonal &&
        withState(layers.routeDiagonal, options.routeDiagonalState)
      )
    case 'routeStraight':
      return (
        layers.routeStraight &&
        withState(layers.routeStraight, options.routeStraightState)
      )
    case 'button':
      return layers.button && withPressed(layers.button, pressed)
    case 'signalMain':
      return (
        layers.signalMain &&
        withColor(layers.signalMain, options.signalMainColor)
      )
    case 'signalRepeater':
      return (
        layers.signalRepeater &&
        withColor(layers.signalRepeater, options.signalRepeaterColor)
      )
    case 'signalShunting':
      return (
        layers.signalShunting &&
        withPressed(
          withColor(layers.signalShunting, options.signalShuntingColor),
          pressed
        )
      )
  }
}

// Files to draw, bottom to top, after applying route states, signal colours and pressed.
export function resolveTileFiles(options: TileOptions): ResolvedLayer[] {
  const resolved: ResolvedLayer[] = []
  for (const layer of LAYER_ORDER) {
    const file = fileFor(layer, options)
    if (file) {
      resolved.push({ layer, file, path: `${dirOf(layer, file)}/${file}` })
    }
  }
  return resolved
}
