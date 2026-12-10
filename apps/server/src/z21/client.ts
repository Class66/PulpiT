import dgram from 'node:dgram'
import { EventEmitter } from 'node:events'
import {
  broadcastFlagsPacket,
  parseTurnoutInfo,
  turnoutInfoRequestPacket,
  turnoutPacket,
  type TurnoutInfo
} from './protocol.ts'

export interface Z21Events {
  ready: []
  turnoutInfo: [TurnoutInfo]
}

export interface Z21Client {
  on<E extends keyof Z21Events>(
    event: E,
    listener: (...args: Z21Events[E]) => void
  ): void
  start(): void
  setOutput(
    turnoutNumber: number,
    branch: boolean,
    activate: boolean,
    done?: () => void
  ): void
  requestInfo(turnoutNumber: number): void
}

// UDP client for the z21. Emits:
//   'ready'       - socket is bound and accessory-info broadcasts are enabled
//   'turnoutInfo' - { turnoutNumber, position } from a LAN_X_TURNOUT_INFO frame
export function createZ21Client({
  ip,
  port
}: {
  ip: string
  port: number
}): Z21Client {
  const events = new EventEmitter()
  const udp = dgram.createSocket('udp4')

  // Sends a raw UDP datagram to the z21.
  // Send errors are only logged, never thrown; the optional `done` callback
  // is called after the send attempt whether it succeeded or failed.
  function send(buf: Buffer, done?: () => void) {
    udp.send(buf, port, ip, err => {
      if (err) {
        console.error('UDP send:', err.message)
      }
      if (done) {
        done()
      }
    })
  }

  udp.on('message', msg => {
    const info = parseTurnoutInfo(msg)
    if (info) {
      events.emit('turnoutInfo', info)
    }
  })

  udp.on('listening', () => {
    const addr = udp.address()
    console.log(`UDP client ${addr.address}:${addr.port} -> z21 ${ip}:${port}`)
    send(broadcastFlagsPacket())
    events.emit('ready')
  })

  udp.on('error', e => console.error('UDP:', e.message))

  return {
    on: (event, listener) => {
      events.on(event, listener)
    },
    start: () => {
      udp.bind(0)
    },
    setOutput: (turnoutNumber, branch, activate, done) =>
      send(turnoutPacket(turnoutNumber, branch, activate), done),
    requestInfo: turnoutNumber => send(turnoutInfoRequestPacket(turnoutNumber))
  }
}
