import {
  GAP_MS,
  HTTP_PORT,
  PULSE_MS,
  TURNOUTS,
  Z21_IP,
  Z21_PORT
} from './src/config.js'
import { createTurnouts } from './src/turnouts.js'
import { createWebServer } from './src/web.js'
import { createZ21Client } from './src/z21/client.js'

const z21 = createZ21Client({ ip: Z21_IP, port: Z21_PORT })
const turnouts = createTurnouts({
  z21,
  ids: TURNOUTS,
  pulseMs: PULSE_MS,
  gapMs: GAP_MS
})
const server = createWebServer({
  turnouts,
  config: { z21Ip: Z21_IP, turnouts: TURNOUTS }
})

// Fill in z21State at startup instead of leaving it 'unknown'.
z21.on('ready', turnouts.refresh)
z21.start()

server.listen(HTTP_PORT, () => {
  console.log(`Panel: http://localhost:${HTTP_PORT}`)
  console.log(`z21: ${Z21_IP}:${Z21_PORT}`)
})

function shutdown() {
  turnouts.stop(() => process.exit(0))
}

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.once(signal, shutdown)
}
