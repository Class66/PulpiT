export const Z21_IP = process.env.Z21_IP || '192.168.0.111'
export const Z21_PORT = Number(process.env.Z21_PORT || 21105)
export const HTTP_PORT = Number(process.env.PORT || 3000)
export const PULSE_MS = Number(process.env.PULSE_MS || 1000)

// Pause after each pulse: the LS100 keeps an output on for its own pulse duration (0.1 s or more)
// after the deactivate arrives, so let it drop out before the next output is driven.
export const GAP_MS = Number(process.env.GAP_MS || 250)

// Number of connected turnouts (4 turnouts + 4 adapters + 1 digital LS100)
export const TURNOUTS = [1, 2, 3, 4]
