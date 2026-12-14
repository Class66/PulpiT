import type { TileLayers } from './layers.ts'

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
    'bottom-left': { cx: 40, cy: 85, r: 15 }
  }
}

const KINDS = Object.keys(HIT_AREAS) as ButtonKind[]

// Hit area of a button or shunting signal graphic; the position comes from its file name.
export function hitArea(file: string): HitArea | undefined {
  const kind = KINDS.find(k => file.startsWith(`${k}-`))
  const corner = /(?:top|bottom)-(?:left|right)/.exec(file)?.[0] as
    | Corner
    | undefined
  if (!kind || !corner) {
    return undefined
  }
  return HIT_AREAS[kind][corner]
}

export function buttonHitArea(layers: TileLayers): HitArea | undefined {
  const file = layers.button ?? layers.signalShunting
  return file ? hitArea(file) : undefined
}
