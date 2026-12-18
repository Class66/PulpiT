import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject
} from 'react'
import {
  sameCell,
  type Cell,
  type DeskLayout,
  type DeskTile
} from '@pulpit/layout/desk-layout/desk-layout.ts'
import { cellAt, type Point } from '@pulpit/layout/desk-layout/cell-at.ts'
import { TILE_SIZE } from '@pulpit/layout/tile/hit-areas.ts'
import { scrollVelocity } from './auto-scroll.ts'
import { playTick } from './tick-sound.ts'
import {
  contains,
  dropTile,
  replacedTile,
  type DragSource
} from './tile-drop.ts'

export const RETURN_MS = 200
// A press that moves no further than this is a click, not a drag.
const CLICK_SLOP = 4

function ghostTransform({ x, y }: Point, scale: number): string {
  return `translate(${x}px, ${y}px) scale(${scale})`
}

// Scrolls the desk area while the pointer is in a strip along its edge. The
// scroll event moves the drop target: track() listens for it.
function startAutoScroll(
  getArea: () => HTMLElement | null,
  getPointer: () => Point | null
): () => void {
  const loop = { frame: 0, last: performance.now() }
  const step = (now: number) => {
    const dt = Math.min(now - loop.last, 100) / 1000
    loop.last = now
    const area = getArea()
    const pointer = getPointer()
    if (area && pointer) {
      const speed = scrollVelocity(pointer, area.getBoundingClientRect())
      if (speed.x || speed.y) {
        area.scrollBy(speed.x * dt, speed.y * dt)
      }
    }
    loop.frame = requestAnimationFrame(step)
  }
  loop.frame = requestAnimationFrame(step)
  return () => cancelAnimationFrame(loop.frame)
}

export type TileDrag = {
  source: DragSource
  pointerId: number
  // The grabbed element; a returning ghost flies back to it.
  element: HTMLElement
  // Where the pointer holds the full-size ghost, from its top-left corner.
  grab: Point
  // Top-left corner of the ghost, in viewport px, where it is put when the drag
  // starts and when it flies back. Dragging moves it in the DOM only.
  position: Point
  scale: number
  target: Cell | null
  returning: boolean
  // A drop that replaces a tile, waiting for the user to confirm it.
  pending?: { next: DeskLayout; replaced: DeskTile }
}

type TileDragOptions = {
  layout: DeskLayout
  onChange: (layout: DeskLayout) => void
  // The scrolling area around the grid, and the cell A1 inside it.
  areaRef: RefObject<HTMLElement | null>
  originRef: RefObject<HTMLDivElement | null>
  // A tile in the grid was clicked, not dragged.
  onTileClick: (cell: Cell, element: HTMLElement) => void
}

type TileDragResult = {
  drag: TileDrag | undefined
  ghostRef: RefObject<HTMLDivElement | null>
  startDrag: (source: DragSource, event: ReactPointerEvent<HTMLElement>) => void
  // Settle a pending drop: apply it, or send the ghost back.
  confirmDrop: () => void
  cancelDrop: () => void
}

export function useTileDrag({
  layout,
  onChange,
  areaRef,
  originRef,
  onTileClick
}: TileDragOptions): TileDragResult {
  const [drag, setDrag] = useState<TileDrag>()
  const ghostRef = useRef<HTMLDivElement>(null)
  // Where the pointer last was, to find the target again after a scroll.
  const pointerRef = useRef<Point | null>(null)
  const pressRef = useRef<Point>({ x: 0, y: 0 })
  const movedRef = useRef(false)

  const startDrag = useCallback(
    (source: DragSource, event: ReactPointerEvent<HTMLElement>) => {
      if (!event.isPrimary || event.button !== 0) {
        return
      }
      // Keeps the browser from selecting text while dragging.
      event.preventDefault()
      const element = event.currentTarget
      const rect = element.getBoundingClientRect()
      const zoom = TILE_SIZE / rect.width
      const grab = {
        x: (event.clientX - rect.left) * zoom,
        y: (event.clientY - rect.top) * zoom
      }
      pointerRef.current = { x: event.clientX, y: event.clientY }
      pressRef.current = pointerRef.current
      movedRef.current = false
      setDrag({
        source,
        pointerId: event.pointerId,
        element,
        grab,
        position: { x: event.clientX - grab.x, y: event.clientY - grab.y },
        scale: 1,
        target: source.kind === 'grid' ? source.from : null,
        returning: false
      })
    },
    []
  )

  // The ghost's transform is never a prop: React skips a prop equal to the one it
  // rendered last, which would leave a ghost moved by hand where it is instead of
  // flying back. Only a new position or scale (start, return) is written here.
  const position = drag?.position
  const scale = drag?.scale
  useLayoutEffect(() => {
    if (ghostRef.current && position && scale !== undefined) {
      ghostRef.current.style.transform = ghostTransform(position, scale)
    }
  }, [position, scale])

  // The ghost flies back to where it was grabbed and nothing changes.
  const goBack = useCallback(() => {
    if (!drag) {
      return
    }
    const rect = drag.element.getBoundingClientRect()
    setDrag({
      ...drag,
      position: { x: rect.left, y: rect.top },
      scale: rect.width / TILE_SIZE,
      target: null,
      returning: true,
      pending: undefined
    })
  }, [drag])

  const confirmDrop = useCallback(() => {
    if (!drag?.pending) {
      return
    }
    setDrag(undefined)
    onChange(drag.pending.next)
    playTick()
  }, [drag, onChange])

  // While a drop waits for confirmation, the dialog has the pointer and the keys.
  useEffect(() => {
    if (!drag || drag.returning || drag.pending) {
      return
    }

    const locate = (pointer: Point) => {
      const area = areaRef.current
      const origin = originRef.current
      if (!area || !origin?.parentElement) {
        return { target: null, overGrid: false }
      }
      const visible = contains(area.getBoundingClientRect(), pointer)
      const cell = origin.getBoundingClientRect()
      return {
        target: visible
          ? cellAt(pointer, {
              left: cell.left,
              top: cell.top,
              cellSize: cell.width,
              columns: layout.columns,
              rows: layout.rows
            })
          : null,
        overGrid:
          visible &&
          contains(origin.parentElement.getBoundingClientRect(), pointer)
      }
    }

    // Also after a scroll or resize: the cells move under a pointer that does not.
    const track = () => {
      if (!pointerRef.current) {
        return
      }
      const { target } = locate(pointerRef.current)
      const sameTarget =
        target && drag.target
          ? sameCell(target, drag.target)
          : target === drag.target
      if (!sameTarget) {
        setDrag({ ...drag, target })
      }
    }

    const move = (event: PointerEvent) => {
      if (event.pointerId !== drag.pointerId) {
        return
      }
      const pointer = { x: event.clientX, y: event.clientY }
      pointerRef.current = pointer
      movedRef.current ||=
        Math.hypot(
          pointer.x - pressRef.current.x,
          pointer.y - pressRef.current.y
        ) > CLICK_SLOP
      // Moved directly: rendering the whole desk on every move makes the ghost lag.
      if (ghostRef.current) {
        ghostRef.current.style.transform = ghostTransform(
          { x: pointer.x - drag.grab.x, y: pointer.y - drag.grab.y },
          drag.scale
        )
      }
      track()
    }

    const drop = (event: PointerEvent) => {
      if (event.pointerId !== drag.pointerId) {
        return
      }
      if (!movedRef.current && drag.source.kind === 'grid') {
        setDrag(undefined)
        onTileClick(drag.source.from, drag.element)
        return
      }
      const { target, overGrid } = locate({
        x: event.clientX,
        y: event.clientY
      })
      const next = dropTile(layout, drag.source, target, overGrid)
      if (!next) {
        goBack()
        return
      }
      const replaced = replacedTile(layout, drag.source, target)
      if (replaced) {
        setDrag({ ...drag, target, pending: { next, replaced } })
        return
      }
      setDrag(undefined)
      if (next !== layout) {
        onChange(next)
        // Without a target the tile was taken off the desk.
        if (target) {
          playTick()
        }
      }
    }

    const cancel = (event: PointerEvent) => {
      if (event.pointerId === drag.pointerId) {
        goBack()
      }
    }

    // Like a drop without a target: the ghost flies back and nothing changes.
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        goBack()
      }
    }

    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', drop)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', escape)
    // Scroll does not bubble: the capture phase also sees the desk area's.
    window.addEventListener('scroll', track, true)
    window.addEventListener('resize', track)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', drop)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', escape)
      window.removeEventListener('scroll', track, true)
      window.removeEventListener('resize', track)
    }
  }, [drag, layout, onChange, onTileClick, areaRef, originRef, goBack])

  // Keyed on whether a drag is under way, not on the drag itself: a new drop
  // target must not restart the loop.
  const dragging = !!drag && !drag.returning && !drag.pending
  useEffect(() => {
    if (!dragging) {
      return
    }
    return startAutoScroll(
      () => areaRef.current,
      // A click near an edge must not scroll the desk.
      () => (movedRef.current ? pointerRef.current : null)
    )
  }, [dragging, areaRef])

  const returning = drag?.returning ?? false
  useEffect(() => {
    if (!returning) {
      return
    }
    const timer = setTimeout(() => setDrag(undefined), RETURN_MS)
    return () => clearTimeout(timer)
  }, [returning])

  return { drag, ghostRef, startDrag, confirmDrop, cancelDrop: goBack }
}
