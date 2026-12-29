import { readFile } from 'node:fs/promises'
import http from 'node:http'
import express from 'express'
import WebSocket, { WebSocketServer } from 'ws'
import type { Turnouts, TurnoutState } from './turnouts.ts'

export type WebServerOptions = {
  turnouts: Pick<Turnouts, 'ids' | 'getState' | 'set' | 'on'>
  config: { z21Ip: string; turnouts: number[] }
  layoutFile: string
  // Which z21 turnout each desk turnout is, and which of them a locked route moves.
  turnoutFile: string
  turnoutRoutesFile: string
  // SemafoR's address and the file mapping desk signals to it; absent = /api/semafor answers 404.
  semafor?: { url: string; file: string }
  // Built desk app (vite build) served at /; absent or not built = API only.
  deskDir?: string
  // Built designer served at /designer/.
  designerDir?: string
}

// Shape is not guaranteed: every field comes from the network and must be checked.
type ClientMessage = {
  type?: unknown
  number?: unknown
  position?: unknown
}

// HTTP + WebSocket front for the desk app. Pushes turnout state to every connected client
// and turns valid 'set' messages into turnouts.set() calls.
export function createWebServer({
  turnouts,
  config,
  layoutFile,
  turnoutFile,
  turnoutRoutesFile,
  semafor,
  deskDir,
  designerDir
}: WebServerOptions): http.Server {
  const app = express()
  const server = http.createServer(app)
  const wss = new WebSocketServer({ server })

  const stateMessage = (state: TurnoutState) =>
    JSON.stringify({ type: 'state', ...state })

  // Pushes the current state to every WebSocket client that is connected and ready.
  turnouts.on('change', state => {
    const msg = stateMessage(state)
    for (const c of wss.clients) {
      if (c.readyState === WebSocket.OPEN) {
        c.send(msg)
      }
    }
  })

  if (deskDir) {
    app.use(express.static(deskDir))
  }
  if (designerDir) {
    app.use('/designer', express.static(designerDir))
  }

  app.get('/api/config', (_req, res) => res.json(config))

  // Read on every request, so a newly saved file shows up without a restart.
  // Only the JSON syntax is checked here.
  async function sendJsonFile(
    res: express.Response,
    name: string,
    file: string,
    toBody: (json: unknown) => unknown = json => json
  ): Promise<void> {
    try {
      res.json(toBody(JSON.parse(await readFile(file, 'utf8'))))
    } catch (e) {
      const { code, message } = e as NodeJS.ErrnoException
      if (code === 'ENOENT') {
        res.status(404).json({ error: `${name} file not found: ${file}` })
      } else {
        console.error(`${name}:`, message)
        res
          .status(500)
          .json({ error: `Invalid ${name.toLowerCase()} file: ${message}` })
      }
    }
  }

  // Full validation happens in the desk app (parseLayout).
  app.get('/api/layout', (_req, res) => sendJsonFile(res, 'Layout', layoutFile))

  // Validated by the desk app, which knows the turnouts and routes they name.
  app.get('/api/turnouts', (_req, res) =>
    sendJsonFile(res, 'Turnout', turnoutFile)
  )
  app.get('/api/turnout-routes', (_req, res) =>
    sendJsonFile(res, 'Turnout routes', turnoutRoutesFile)
  )

  app.get('/api/semafor', (_req, res) => {
    if (!semafor) {
      res.status(404).json({ error: 'SemafoR is not configured.' })
      return
    }
    void sendJsonFile(res, 'SemafoR', semafor.file, json => ({
      url: semafor.url,
      signals: (json as { signals?: unknown } | null)?.signals
    }))
  })

  wss.on('connection', ws => {
    ws.send(stateMessage(turnouts.getState()))
    ws.on('message', raw => {
      try {
        const m = JSON.parse(raw.toString()) as ClientMessage
        const isValidSetCommand =
          m.type === 'set' &&
          turnouts.ids.includes(Number(m.number)) &&
          (m.position === 'A' || m.position === 'B')
        if (isValidSetCommand) {
          turnouts.set(Number(m.number), m.position === 'B')
        }
      } catch (e) {
        console.error('WS message:', (e as Error).message)
      }
    })
  })

  return server
}
