import { existsSync } from 'node:fs'
import path from 'node:path'
import {
  DESIGNER_DIR,
  DESK_DIR,
  GAP_MS,
  HTTP_PORT,
  LAYOUT_FILE,
  PULSE_MS,
  SEMAFOR_FILE,
  SEMAFOR_IP,
  SEMAFOR_PORT,
  TURNOUT_FILE,
  TURNOUT_ROUTES_FILE,
  TURNOUTS,
  Z21_IP,
  Z21_PORT
} from './config.ts'
import { createTurnouts } from './turnouts.ts'
import { createWebServer } from './web.ts'
import { createZ21Client } from './z21/client.ts'

const z21 = createZ21Client({ ip: Z21_IP, port: Z21_PORT })

const turnouts = createTurnouts({
  z21,
  ids: TURNOUTS,
  pulseMs: PULSE_MS,
  gapMs: GAP_MS
})

const server = createWebServer({
  turnouts,
  config: { z21Ip: Z21_IP, turnouts: TURNOUTS },
  layoutFile: LAYOUT_FILE,
  turnoutFile: TURNOUT_FILE,
  turnoutRoutesFile: TURNOUT_ROUTES_FILE,
  deskDir: DESK_DIR,
  designerDir: DESIGNER_DIR,
  semafor: {
    url: `http://${SEMAFOR_IP}:${SEMAFOR_PORT}`,
    file: SEMAFOR_FILE
  }
})

// Fill in z21State at startup instead of leaving it 'unknown'.
z21.on('ready', turnouts.refresh)
z21.start()

server.listen(HTTP_PORT, () => {
  console.log(`Server: http://localhost:${HTTP_PORT}`)
  const isBuilt = [DESK_DIR, DESIGNER_DIR].every(dir =>
    existsSync(path.join(dir, 'index.html'))
  )
  if (!isBuilt) {
    console.log('Apps not built: run "npm run build"')
  }
  console.log(`z21: ${Z21_IP}:${Z21_PORT}`)
  console.log(`SemafoR: http://${SEMAFOR_IP}:${SEMAFOR_PORT}`)
})

function shutdown() {
  turnouts.stop(() => process.exit(0))
}

// Ctrl+C, kill / service stop, closed terminal window.
const SHUTDOWN_SIGNALS: NodeJS.Signals[] = ['SIGINT', 'SIGTERM', 'SIGHUP']

for (const signal of SHUTDOWN_SIGNALS) {
  process.once(signal, shutdown)
}
