import { BUTTON_LAYERS, type TileLayers } from './layers.ts'

// Side of a tile graphic in pixels; hit areas use this grid.
export const TILE_SIZE = 125

// Centre and radius of a button, measured on the graphics.
export type HitArea = { cx: number; cy: number; r: number }

type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
type ButtonKind =
  | 'button-horizontal'
  | 'button-vertical'
  | 'signal-shunting-horizontal'
  | 'signal-shunting-diagonal'

const HIT_AREAS: Record<ButtonKind, Partial<Record<Corner, HitArea>>> = {
  'button-horizontal': {
    'top-left': { cx: 25, cy: 35, r: 14 },
    'top-right': { cx: 101, cy: 35, r: 14 },
    'bottom-left': { cx: 25, cy: 89, r: 14 },
    'bottom-right': { cx: 101, cy: 89, r: 14 }
  },
  'button-vertical': {
    'top-left': { cx: 35, cy: 24, r: 14 },
    'top-right': { cx: 90, cy: 24, r: 14 },
    'bottom-left': { cx: 35, cy: 100, r: 14 },
    'bottom-right': { cx: 90, cy: 100, r: 14 }
  },
  'signal-shunting-horizontal': {
    'top-left': { cx: 30, cy: 34, r: 14 },
    'top-right': { cx: 96, cy: 34, r: 14 },
    'bottom-left': { cx: 30, cy: 89, r: 14 },
    'bottom-right': { cx: 96, cy: 89, r: 14 }
  },
  'signal-shunting-diagonal': {
    'top-left': { cx: 38, cy: 38, r: 15 },
    'top-right': { cx: 83, cy: 38, r: 15 },
    'bottom-left': { cx: 40, cy: 85, r: 15 },
    'bottom-right': { cx: 83, cy: 85, r: 15 }
  }
}

// Buttons always in the same place; their file names have no position.
const FIXED_HIT_AREAS: Record<string, HitArea> = {
  'button-release': { cx: 31, cy: 29, r: 14 },
  'button-signal-substitute': { cx: 31, cy: 29, r: 14 }
}

const KINDS = Object.keys(HIT_AREAS) as ButtonKind[]

// Hit area of a button graphic; the position comes from the file name or the fixed table.
export function hitArea(file: string): HitArea | undefined {
  const base = /^([a-z-]+?)(?:-(?:pressed|locked))?\.png$/.exec(file)?.[1]
  if (base && Object.hasOwn(FIXED_HIT_AREAS, base)) {
    return FIXED_HIT_AREAS[base]
  }
  const kind = KINDS.find(k => file.startsWith(`${k}-`))
  const corner = /(?:top|bottom)-(?:left|right)/.exec(file)?.[0] as
    | Corner
    | undefined
  if (!kind || !corner) {
    return undefined
  }
  return HIT_AREAS[kind][corner]
}

// The tile's button: the types allow at most one button layer.
export function buttonHitArea(layers: TileLayers): HitArea | undefined {
  const file = BUTTON_LAYERS.map(layer => layers[layer]).find(Boolean)
  return file ? hitArea(file) : undefined
}
