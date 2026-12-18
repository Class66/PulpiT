const TICK_SECONDS = 0.03
const TICK_HZ = 1800
const TICK_VOLUME = 0.08
// An exponential ramp cannot reach zero.
const SILENCE = 0.001

// A quiet click, synthesized so that no audio file is needed.
export function createTickSound(
  createContext: () => AudioContext = () => new AudioContext()
): () => void {
  // Created on the first tick: browsers allow audio only after a user gesture.
  let context: AudioContext | undefined

  return () => {
    // The sound is an extra: a browser without audio must not break the drop.
    try {
      context ??= createContext()
      if (context.state === 'suspended') {
        context.resume().catch(() => {})
      }
      const start = context.currentTime
      const end = start + TICK_SECONDS
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.frequency.value = TICK_HZ
      gain.gain.setValueAtTime(TICK_VOLUME, start)
      gain.gain.exponentialRampToValueAtTime(SILENCE, end)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(start)
      oscillator.stop(end)
    } catch (error) {
      console.warn('Tick sound failed', error)
    }
  }
}

export const playTick = createTickSound()
