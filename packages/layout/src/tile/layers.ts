import { resourceTileFiles } from './resource-tile-files.ts'

type Dir = keyof typeof resourceTileFiles
type FilesIn<D extends Dir> = (typeof resourceTileFiles)[D][number]
// State and pressed variants are chosen by props, never in a configuration.
type Variant = `${string}-${'busy' | 'locked' | 'set' | 'pressed'}.png`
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
export type ButtonReleaseFile = Base<FilesIn<'assets/tiles/button-release'>>
export type ButtonSignalSubstituteFile = Base<
  FilesIn<'assets/tiles/button-signal-substitute'>
>
export type CounterFile = FilesIn<'assets/tiles/counter'>
export type PlusFile =
  | FilesIn<'assets/tiles/plus/diagonal'>
  | FilesIn<'assets/tiles/plus/horizontal'>
  | FilesIn<'assets/tiles/plus/vertical'>

// Layers with a clickable button.
type ButtonLayerFiles = {
  button: ButtonFile
  signalShunting: SignalShuntingFile
  buttonRelease: ButtonReleaseFile
  buttonSignalSubstitute: ButtonSignalSubstituteFile
}
export type ButtonLayerName = keyof ButtonLayerFiles

export type LayerName =
  | 'background'
  | 'bumper'
  | 'routeDiagonal'
  | 'routeStraight'
  | 'signalMain'
  | 'signalRepeater'
  | 'counter'
  | 'plus'
  | ButtonLayerName

// At most one button per tile: one of the button layers, never two.
type OneButton = {
  [K in ButtonLayerName]: Partial<Pick<ButtonLayerFiles, K>> & {
    [P in Exclude<ButtonLayerName, K>]?: never
  }
}[ButtonLayerName]

export type TileLayers = {
  background?: BackgroundFile
  bumper?: BumperFile
  routeDiagonal?: RouteDiagonalFile
  routeStraight?: RouteStraightFile
  signalMain?: SignalMainFile
  signalRepeater?: SignalRepeaterFile
  counter?: CounterFile
  plus?: PlusFile
} & OneButton

// Bottom to top.
export const LAYER_ORDER: readonly LayerName[] = [
  'background',
  'bumper',
  'routeDiagonal',
  'routeStraight',
  'button',
  'signalMain',
  'signalRepeater',
  'signalShunting',
  'buttonRelease',
  'buttonSignalSubstitute',
  'counter',
  'plus'
]

export const BUTTON_LAYERS: readonly ButtonLayerName[] = [
  'button',
  'signalShunting',
  'buttonRelease',
  'buttonSignalSubstitute'
]

export const BACKGROUND_FILES: readonly BackgroundFile[] =
  resourceTileFiles['assets/tiles/background']
export const DEFAULT_BACKGROUND: BackgroundFile = 'tile-gray.png'

export type RouteState = 'off' | 'busy' | 'locked' | 'set'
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
} & SymbolProps &
  ButtonProps

// A label drawn on a tile with a straight route, or in the free corner of a diagonal shunting signal
// tile (symbolPlacement); an empty one draws nothing.
type SymbolProps = {
  symbol?: string
}

type Field<L, K extends PropertyKey> = K extends keyof L ? L[K] : undefined
type Present<F> = [Exclude<F, undefined>] extends [never] ? false : true
type Or<A extends boolean, B extends boolean> = A extends true ? true : B
type And<A extends boolean, B extends boolean> = A extends true ? B : false
type CornerRouteDiagonal =
  | `route-diagonal-top-left${string}`
  | `route-diagonal-bottom-right${string}`
type HasSymbolPlace<L> = Or<
  Or<
    Present<Field<L, 'routeStraight'>>,
    Present<Field<L, 'buttonRelease'> | Field<L, 'buttonSignalSubstitute'>>
  >,
  And<
    Present<Extract<Field<L, 'routeDiagonal'>, CornerRouteDiagonal>>,
    Present<Field<L, 'signalShunting'>>
  >
>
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
  Allow<HasSymbolPlace<L>, SymbolProps> &
  Allow<
    Present<
      | Field<L, 'button'>
      | Field<L, 'signalShunting'>
      | Field<L, 'buttonRelease'>
      | Field<L, 'buttonSignalSubstitute'>
    >,
    ButtonProps
  >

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

// Layers with a button, and the suffix of the file drawn when it is pressed.
const PRESSED_SUFFIX: Partial<Record<LayerName, string>> = {
  button: 'pressed',
  signalShunting: 'pressed',
  buttonRelease: 'locked',
  buttonSignalSubstitute: 'pressed'
}

function withPressed(file: string, suffix: string | undefined): string {
  return suffix ? file.replace(/\.png$/, `-${suffix}.png`) : file
}

const LAYER_DIRS: Record<LayerName, Dir> = {
  background: 'assets/tiles/background',
  bumper: 'assets/tiles/bumper',
  routeDiagonal: 'assets/tiles',
  routeStraight: 'assets/tiles',
  button: 'assets/tiles/button/horizontal',
  signalMain: 'assets/tiles/signal-main',
  signalRepeater: 'assets/tiles/signal-repeater',
  signalShunting: 'assets/tiles/signal-shunting',
  buttonRelease: 'assets/tiles/button-release',
  buttonSignalSubstitute: 'assets/tiles/button-signal-substitute',
  counter: 'assets/tiles/counter',
  plus: 'assets/tiles/plus/horizontal'
}

// The button and plus layers are split into directories by orientation.
function dirOf(layer: LayerName, file: string): Dir {
  if (layer === 'button' && file.startsWith('button-vertical')) {
    return 'assets/tiles/button/vertical'
  }
  if (layer === 'plus' && file.startsWith('plus-diagonal')) {
    return 'assets/tiles/plus/diagonal'
  }
  if (layer === 'plus' && file.startsWith('plus-vertical')) {
    return 'assets/tiles/plus/vertical'
  }
  return LAYER_DIRS[layer]
}

// A turnout: both route layers present, both with states.
export function isTurnout(layers: TileLayers): boolean {
  return Boolean(
    layers.routeStraight?.endsWith('-off.png') &&
    layers.routeDiagonal?.endsWith('-off.png')
  )
}

export type RouteAxis = 'horizontal' | 'vertical'

// The direction of the straight route; the "off" variants count too.
export function routeStraightAxis(layers: TileLayers): RouteAxis | undefined {
  if (layers.routeStraight?.startsWith('route-horizontal')) {
    return 'horizontal'
  }
  if (layers.routeStraight?.startsWith('route-vertical')) {
    return 'vertical'
  }
  return undefined
}

export type TurnoutRouteStates = {
  routeStraightState: RouteState
  routeDiagonalState: RouteState
}

// Released button: straight route set; pressed: diagonal set; both off while the points move.
export function turnoutRouteStates(
  pressed: boolean,
  moving: boolean
): TurnoutRouteStates {
  if (moving) {
    return { routeStraightState: 'off', routeDiagonalState: 'off' }
  }
  return pressed
    ? { routeStraightState: 'off', routeDiagonalState: 'set' }
    : { routeStraightState: 'set', routeDiagonalState: 'off' }
}

function fileFor(layer: LayerName, options: TileOptions): string | undefined {
  const { layers, pressed = false } = options
  const file =
    layers[layer] ?? (layer === 'background' ? DEFAULT_BACKGROUND : undefined)
  if (!file) {
    return undefined
  }
  // A turnout defaults to the straight route, like a signal to its file's colour.
  const turnoutDefault = isTurnout(layers)
    ? turnoutRouteStates(false, false)
    : undefined
  // Which runtime prop changes which layer.
  const states: Partial<Record<LayerName, RouteState>> = {
    routeDiagonal:
      options.routeDiagonalState ?? turnoutDefault?.routeDiagonalState,
    routeStraight:
      options.routeStraightState ?? turnoutDefault?.routeStraightState
  }
  const colors: Partial<Record<LayerName, string>> = {
    signalMain: options.signalMainColor,
    signalRepeater: options.signalRepeaterColor,
    signalShunting: options.signalShuntingColor
  }
  const fileInState = withState(file, states[layer])
  const fileInColor = withColor(fileInState, colors[layer])
  const fileToDraw = withPressed(
    fileInColor,
    pressed ? PRESSED_SUFFIX[layer] : undefined
  )

  return fileToDraw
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
