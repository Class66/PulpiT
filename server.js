import dgram from 'node:dgram'
import http from 'node:http'
import express from 'express'
import WebSocket, { WebSocketServer } from 'ws'

const Z21_IP = process.env.Z21_IP || '192.168.0.111'
const Z21_PORT = Number(process.env.Z21_PORT || 21105)
const HTTP_PORT = Number(process.env.PORT || 3000)
const PULSE_MS = Number(process.env.PULSE_MS || 1000)

// Pause after each pulse: the LS100 keeps an output on for its own pulse duration (0.1 s or more)
// after the deactivate arrives, so let it drop out before the next output is driven.
const GAP_MS = Number(process.env.GAP_MS || 250)
const TURNOUTS = [1, 2, 3, 4] // Number of connected turnouts (4 tournouts + 4 adapters + 1 didital LS100)

const app = express()
const server = http.createServer(app)
const wss = new WebSocketServer({ server })
const udp = dgram.createSocket('udp4')

let localState = Object.fromEntries(
  TURNOUTS.map(turnoutNumber => [turnoutNumber, 'unknown'])
)
let z21State = Object.fromEntries(
  TURNOUTS.map(turnoutNumber => [turnoutNumber, 'unknown'])
)

// z21 LAN protocol headers
const LAN_X = 0x0040 // XpressNet tunnel
const LAN_SET_BROADCASTFLAGS = 0x0050

// XpressNet X-headers
const X_GET_TURNOUT_INFO = 0x43 // request; the z21 answers with the same X-header
const X_SET_TURNOUT = 0x53

const BYTE_MASK = 0xff

// LAN_X_SET_TURNOUT DB2 bits (see turnoutPacket)
const DB2_SET_TURNOUT_BASE = 0x80 // fixed leading bit: 1 0 Q 0 A 0 0 P with Q=0
const DB2_ACTIVATE = 0x08 // A bit
const DB2_OUTPUT_2 = 0x01 // P bit

// LAN_X_TURNOUT_INFO: DB2 bits 0-1 hold the turnout position
const TURNOUT_STATUS_MASK = 0x03
const TURNOUT_STATUS_A = 1
const TURNOUT_STATUS_B = 2

// Builds a z21 LAN frame: [length u16 LE][header u16 LE][data...].
// The length field covers the whole frame, including these 4 header bytes.
function packet(header, data = Buffer.alloc(0)) {
  const b = Buffer.alloc(4 + data.length)
  b.writeUInt16LE(b.length, 0)
  b.writeUInt16LE(header, 2)
  data.copy(b, 4)
  return b
}

// Builds a LAN_X frame carrying an XpressNet command: [X-header][data...][XOR].
// The trailing byte is the XOR of the X-header and all data bytes, as XpressNet requires.
function xPacket(xHeader, data = []) {
  const payload = Buffer.from([xHeader, ...data])
  let xor = 0
  for (const v of payload) {
    xor ^= v
  }
  return packet(LAN_X, Buffer.from([...payload, xor]))
}

// Sends a raw UDP datagram to the z21 (Z21_IP:Z21_PORT).
// Send errors are only logged, never thrown; the optional `done` callback
// is called after the send attempt whether it succeeded or failed.
function send(buf, done) {
  udp.send(buf, Z21_PORT, Z21_IP, err => {
    if (err) {
      console.error('UDP send:', err.message)
    }
    if (done) {
      done()
    }
  })
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// Pushes the current state ({ localState, z21State }) as JSON to every
// WebSocket client that is connected and ready, so all open panels stay in sync.
function broadcast() {
  const msg = JSON.stringify({ type: 'state', localState, z21State })
  for (const c of wss.clients) {
    if (c.readyState === WebSocket.OPEN) {
      c.send(msg)
    }
  }
}

// Converts a turnout number as printed on the Roco/LS100 side (1-based) into the
// zero-based function address (FAdr) used in LAN_X turnout commands.
function fadrForRocoNumber(turnoutNumber) {
  // Roco switch number 1 maps to FAdr 0; number 2 to FAdr 1, etc.
  return turnoutNumber - 1
}

// Builds a LAN_X_SET_TURNOUT frame for turnout `turnoutNumber`: [X-header][FAdr high][FAdr low][DB2][XOR].
// `branch` picks the output (false = output 1 / position A, true = output 2 / position B),
// `activate` powers that output (true) or switches it off again (false).
function turnoutPacket(turnoutNumber, branch, activate) {
  const fadr = fadrForRocoNumber(turnoutNumber)
  // DB2 = 1 0 Q 0 A 0 0 P: A=1 activate / A=0 deactivate, P=0 output 1 / P=1 output 2.
  // Q=0 (execute immediately): the z21 keeps repeating the activate on the track until the
  // deactivate arrives, so the output stays powered for exactly as long as we hold it. With Q=1
  // it writes the activate only four times, the LS100 then runs just its own short pulse
  // (factory setting 0.1 s) and PULSE_MS has no effect - the drive only twitches.
  const db2 =
    DB2_SET_TURNOUT_BASE |
    (activate ? DB2_ACTIVATE : 0) |
    (branch ? DB2_OUTPUT_2 : 0)
  return xPacket(X_SET_TURNOUT, [
    (fadr >> 8) & BYTE_MASK,
    fadr & BYTE_MASK,
    db2
  ])
}

// With Q=0 the z21 allows one active output at a time and every activate must be followed by
// its deactivate (LAN spec 5.2.1), so clicks are queued and driven one after another.
const pending = []
let current = null // output that is powered right now: { turnoutNumber, branch }
let running = false
let stopping = false

function setTurnout(turnoutNumber, branch) {
  // branch - the direction of turnout - left (A) or right (B)
  if (!TURNOUTS.includes(turnoutNumber)) {
    throw new Error('Unknown turnout number')
  }
  if (stopping) {
    return {}
  }
  localState[turnoutNumber] = branch ? 'B' : 'A'
  broadcast()
  enqueueDebounced(turnoutNumber, branch)
  if (!running) {
    runPending().catch(e => console.error('Switching:', e.message))
  }
}

// Debounce - only the latest click per turnout counts: replace a request that is still waiting and
// ignore one that repeats the move being driven right now (e.g. a double click).
function enqueueDebounced(turnoutNumber, branch) {
  const waiting = pending.findIndex(job => job.turnoutNumber === turnoutNumber)
  if (waiting >= 0) {
    pending.splice(waiting, 1)
  }
  const isAlreadySwitchingToBranch =
    current &&
    current.turnoutNumber === turnoutNumber &&
    current.branch === branch // It means that this switch is currently being set to the same branch as requested by the new command.
  if (!isAlreadySwitchingToBranch) {
    pending.push({ turnoutNumber, branch })
  }
}

// Przetwarza kolejkę przełączeń zwrotnic po kolei: wysyła impuls na zwrotnicę,
// czeka PULSE_MS, zwalnia wyjście i robi przerwę GAP_MS przed następną.
// Pętla kończy się, gdy kolejka jest pusta lub serwer się zatrzymuje.
async function runPending() {
  running = true
  try {
    while (pending.length > 0 && !stopping) {
      const { turnoutNumber, branch } = pending.shift()
      current = { turnoutNumber, branch }
      send(turnoutPacket(turnoutNumber, branch, true))
      requestInfo(turnoutNumber)
      await sleep(PULSE_MS)
      release()
      await sleep(GAP_MS)
    }
  } finally {
    release()
    running = false
  }
}

// Zwalnia wyjście aktualnie uruchomionej zwrotnicy (wysyła pakiet z wyłączonym impulsem).
// Jeśli nic nie jest w toku, nie wysyła nic, a opcjonalny callback `done` wywoływany jest od razu.
function release(done) {
  const job = current
  current = null
  if (job) {
    send(turnoutPacket(job.turnoutNumber, job.branch, false), done)
  } else if (done) {
    done()
  }
}

// Asks the Z21 central for a turnout's state (X_GET_TURNOUT_INFO packet).
// The reply uses the same X header and is handled in `udp.on('message')`, which updates `z21State`.
function requestInfo(turnoutNumber) {
  const fadr = fadrForRocoNumber(turnoutNumber)
  send(xPacket(X_GET_TURNOUT_INFO, [(fadr >> 8) & BYTE_MASK, fadr & BYTE_MASK]))
}

// Handles every UDP datagram received from the z21. Only LAN_X turnout-info replies are used:
// the z21 answers X_GET_TURNOUT_INFO requests and also sends them unsolicited once broadcast
// flags are enabled (see 'listening'). The reply's FAdr gives the turnout, and DB2 bits 0-1 give
// its position, which is stored in `z21State` and pushed to the panels via `broadcast()`.
// Any other datagram, or a turnout that is not in TURNOUTS, is ignored.
udp.on('message', msg => {
  if (msg.length < 5) {
    return
  }
  const header = msg.readUInt16LE(2)
  const isTurnoutInfoResponse =
    header === LAN_X && msg.length >= 9 && msg[4] === X_GET_TURNOUT_INFO
  if (isTurnoutInfoResponse) {
    const fadr = (msg[5] << 8) | msg[6]
    const turnoutNumber = fadr + 1
    if (TURNOUTS.includes(turnoutNumber)) {
      const status = msg[7] & TURNOUT_STATUS_MASK
      z21State[turnoutNumber] =
        status === TURNOUT_STATUS_A
          ? 'A'
          : status === TURNOUT_STATUS_B
            ? 'B'
            : 'unknown'
      broadcast()
    }
  }
})

// Runs once the UDP socket is bound. Logs the local address, asks the z21 to send turnout-info
// broadcasts (LAN_SET_BROADCASTFLAGS), and queries the current position of every configured
// turnout so `z21State` is filled in at startup instead of staying 'unknown'.
udp.on('listening', () => {
  const addr = udp.address()
  console.log(
    `UDP client ${addr.address}:${addr.port} -> z21 ${Z21_IP}:${Z21_PORT}`
  )
  // Enable accessory-info broadcasts
  const flags = Buffer.alloc(4)
  flags.writeUInt32LE(0x00000001, 0)
  send(packet(LAN_SET_BROADCASTFLAGS, flags))
  TURNOUTS.forEach(requestInfo)
})

udp.on('error', e => console.error('UDP:', e.message))
udp.bind(0)

app.use(express.static('public'))
app.get('/api/config', (_req, res) =>
  res.json({ z21Ip: Z21_IP, turnouts: TURNOUTS })
)

wss.on('connection', ws => {
  ws.send(JSON.stringify({ type: 'state', localState, z21State }))
  ws.on('message', raw => {
    try {
      const m = JSON.parse(raw.toString())
      const isValidSetCommand =
        m.type === 'set' &&
        TURNOUTS.includes(Number(m.number)) &&
        (m.position === 'A' || m.position === 'B')
      if (isValidSetCommand) {
        setTurnout(Number(m.number), m.position === 'B')
      }
    } catch (e) {
      console.error('WS message:', e.message)
    }
  })
})

server.listen(HTTP_PORT, () => {
  console.log(`Panel: http://localhost:${HTTP_PORT}`)
  console.log(`z21: ${Z21_IP}:${Z21_PORT}`)
})

// With Q=0 the z21 keeps the output powered until the deactivate arrives, so never exit mid-pulse.
function shutdown() {
  stopping = true
  pending.length = 0
  release(() => process.exit(0))
}

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.once(signal, shutdown)
}
