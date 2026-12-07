import http from 'node:http'
import express from 'express'
import WebSocket, { WebSocketServer } from 'ws'

// HTTP + WebSocket front for the panel. Pushes turnout state to every connected panel
// and turns valid 'set' messages into turnouts.set() calls.
export function createWebServer({ turnouts, config }) {
  const app = express()
  const server = http.createServer(app)
  const wss = new WebSocketServer({ server })

  const stateMessage = state => JSON.stringify({ type: 'state', ...state })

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

  app.use(express.static('public'))
  app.get('/api/config', (_req, res) => res.json(config))

  wss.on('connection', ws => {
    ws.send(stateMessage(turnouts.getState()))
    ws.on('message', raw => {
      try {
        const m = JSON.parse(raw.toString())
        const isValidSetCommand =
          m.type === 'set' &&
          turnouts.ids.includes(Number(m.number)) &&
          (m.position === 'A' || m.position === 'B')
        if (isValidSetCommand) {
          turnouts.set(Number(m.number), m.position === 'B')
        }
      } catch (e) {
        console.error('WS message:', e.message)
      }
    })
  })

  return server
}
