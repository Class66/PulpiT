import path from 'node:path'

export const Z21_IP = process.env.Z21_IP || '192.168.0.111'
export const Z21_PORT = Number(process.env.Z21_PORT || 21105)
export const HTTP_PORT = Number(process.env.PORT || 3000)
export const PULSE_MS = Number(process.env.PULSE_MS || 1000)

// Pause after each pulse: the LS100 keeps an output on for its own pulse duration (0.1 s or more)
// after the deactivate arrives, so let it drop out before the next output is driven.
export const GAP_MS = Number(process.env.GAP_MS || 250)

// Turnout addresses: 4 turnouts (Tillig drives via 4 LA010 adapters) on one LS100, which covers addresses 1-4
export const TURNOUTS = [1, 2, 3, 4]

// Desk layout JSON written by the designer; relative paths are resolved against apps/server.
export const LAYOUT_FILE = path.resolve(
  import.meta.dirname,
  '..',
  process.env.LAYOUT_FILE || 'data/desk-layout.json'
)

// The built apps (npm run build), served by the server.
export const DESK_DIR = path.resolve(import.meta.dirname, '../../desk/dist')
export const DESIGNER_DIR = path.resolve(
  import.meta.dirname,
  '../../designer/dist'
)

// Which z21 turnout each desk turnout is; relative paths are resolved against apps/server.
export const TURNOUT_FILE = path.resolve(
  import.meta.dirname,
  '..',
  process.env.TURNOUT_FILE || 'data/turnout.json'
)

// Which desk turnouts a locked route moves on the layout; relative paths are resolved against apps/server.
export const TURNOUT_ROUTES_FILE = path.resolve(
  import.meta.dirname,
  '..',
  process.env.TURNOUT_ROUTES_FILE || 'data/turnout-routes.json'
)

// SemafoR (the program that drives the signals), usually on another computer on the LAN.
export const SEMAFOR_IP = process.env.SEMAFOR_IP || '192.168.100.21'
export const SEMAFOR_PORT = Number(process.env.SEMAFOR_PORT || 4000)

// Which SemafoR signal and code each desk signal maps to; relative paths are resolved against apps/server.
export const SEMAFOR_FILE = path.resolve(
  import.meta.dirname,
  '..',
  process.env.SEMAFOR_FILE || 'data/semafor.json'
)
