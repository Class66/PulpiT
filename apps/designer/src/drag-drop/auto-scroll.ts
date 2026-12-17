import type { Point } from '@pulpit/layout/desk-layout/cell-at.ts'
import { contains } from './tile-drop.ts'

// Width of the strip along each edge of the desk area that scrolls it, in px.
export const SCROLL_EDGE = 48
// Speed at the very edge, in px per second (about 7 tiles).
export const SCROLL_MAX_SPEED = 900

type Rect = { left: number; top: number; right: number; bottom: number }

// Along one axis: negative near the start, positive near the end, 0 elsewhere.
function axisSpeed(
  position: number,
  start: number,
  end: number,
  edge: number,
  maxSpeed: number
): number {
  // Stays 0 in the middle of an area narrower than two strips.
  const reach = Math.min(edge, (end - start) / 2)
  if (position < start + reach) {
    return -maxSpeed * Math.min(1, (start + reach - position) / reach)
  }
  if (position > end - reach) {
    return maxSpeed * Math.min(1, (position - (end - reach)) / reach)
  }
  return 0
}

// How fast the desk area scrolls for a pointer at that place, in px per second.
export function scrollVelocity(
  pointer: Point,
  area: Rect,
  edge: number = SCROLL_EDGE,
  maxSpeed: number = SCROLL_MAX_SPEED
): Point {
  if (!contains(area, pointer)) {
    return { x: 0, y: 0 }
  }
  return {
    x: axisSpeed(pointer.x, area.left, area.right, edge, maxSpeed),
    y: axisSpeed(pointer.y, area.top, area.bottom, edge, maxSpeed)
  }
}
