import { describe, expect, it, vi } from 'vitest'
import { createTickSound } from './tick-sound.ts'

function fakeContext() {
  const oscillator = {
    frequency: { value: 0 },
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn()
  }
  const gain = {
    gain: {
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn()
    },
    connect: vi.fn()
  }
  return {
    oscillator,
    context: {
      state: 'running',
      currentTime: 0,
      destination: {},
      createOscillator: () => oscillator,
      createGain: () => gain
    } as unknown as AudioContext
  }
}

describe('createTickSound', () => {
  it('creates one audio context, on the first tick', () => {
    const { context, oscillator } = fakeContext()
    const createContext = vi.fn(() => context)
    const tick = createTickSound(createContext)
    expect(createContext).not.toHaveBeenCalled()

    tick()
    tick()

    expect(createContext).toHaveBeenCalledOnce()
    expect(oscillator.start).toHaveBeenCalledTimes(2)
    expect(oscillator.stop).toHaveBeenCalledTimes(2)
  })

  it('does not throw without audio', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const tick = createTickSound(() => {
      throw new Error('no audio')
    })

    expect(tick).not.toThrow()
    warn.mockRestore()
  })
})
