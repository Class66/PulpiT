import { describe, expect, it } from 'vitest'
import { scrollVelocity } from './auto-scroll.ts'

const area = { left: 100, top: 100, right: 500, bottom: 400 }
const edge = 50
const speed = 1000
const at = (x: number, y: number) => scrollVelocity({ x, y }, area, edge, speed)

describe('scrollVelocity', () => {
  it('is zero in the middle of the area', () => {
    expect(at(300, 250)).toEqual({ x: 0, y: 0 })
  })

  it('scrolls towards each edge', () => {
    expect(at(110, 250).x).toBeLessThan(0)
    expect(at(490, 250).x).toBeGreaterThan(0)
    expect(at(300, 110).y).toBeLessThan(0)
    expect(at(300, 390).y).toBeGreaterThan(0)
    expect(at(110, 250).y).toBe(0)
  })

  it('scrolls both ways in a corner', () => {
    const { x, y } = at(105, 395)
    expect(x).toBeLessThan(0)
    expect(y).toBeGreaterThan(0)
  })

  it('speeds up towards the edge, up to the maximum', () => {
    expect(at(475, 250).x).toBe(500)
    expect(at(490, 250).x).toBeGreaterThan(at(475, 250).x)
    expect(at(100, 250).x).toBe(-speed)
  })

  it('does not scroll just inside the strip boundary', () => {
    expect(at(450, 250).x).toBe(0)
  })

  it('is zero outside the area', () => {
    expect(at(50, 250)).toEqual({ x: 0, y: 0 })
    expect(at(300, 450)).toEqual({ x: 0, y: 0 })
    expect(at(500, 250)).toEqual({ x: 0, y: 0 })
  })

  it('does not jitter in an area narrower than two strips', () => {
    const narrow = { left: 0, top: 0, right: 60, bottom: 300 }
    expect(scrollVelocity({ x: 30, y: 150 }, narrow, edge, speed).x).toBe(0)
  })
})
