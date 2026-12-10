import { readFile } from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import express from 'express'
import WebSocket, { WebSocketServer } from 'ws'
import type { Turnouts, TurnoutState } from './turnouts.ts'

export interface WebServerOptions {
  turnouts: Pick<Turnouts, 'ids' | 'getState' | 'set' | 'on'>
  config: { z21Ip: string; turnouts: number[] }
  layoutFile: string
}

// Shape is not guaranteed: every field comes from the network and must be checked.
interface ClientMessage {
  type?: unknown
  number?: unknown
  position?: unknown
}

// HTTP + WebSocket front for the panel. Pushes turnout state to every connected panel
// and turns valid 'set' messages into turnouts.set() calls.
export function createWebServer({
  turnouts,
  config,
  layoutFile
}: WebServerOptions): http.Server {
  const app = express()
  const server = http.createServer(app)
  const wss = new WebSocketServer({ server })

  const stateMessage = (state: TurnoutState) =>
    JSON.stringify({ type: 'state', ...state })

  // Pushes the current state to every WebSocket client that is connected and ready,
  // so all open panels stay in sync.
  turnouts.on('change', state => {
    const msg = stateMessage(state)
    for (const c of wss.clients) {
      if (c.readyState === WebSocket.OPEN) {
        c.send(msg)
      }
    }
  })

  app.use(express.static(path.join(import.meta.dirname, '..', 'public')))
  app.get('/api/config', (_req, res) => res.json(config))

  // Read on every request, so a newly saved layout shows up without a restart.
  // Full validation happens in the panel (parseLayout); here only the JSON syntax is checked.
  app.get('/api/layout', async (_req, res) => {
    try {
      const text = await readFile(layoutFile, 'utf8')
      res.json(JSON.parse(text))
    } catch (e) {
      const { code, message } = e as NodeJS.ErrnoException
      if (code === 'ENOENT') {
        res.status(404).json({ error: `Layout file not found: ${layoutFile}` })
      } else {
        console.error('Layout:', message)
        res.status(500).json({ error: `Invalid layout file: ${message}` })
      }
    }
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
