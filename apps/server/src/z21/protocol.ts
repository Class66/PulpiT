// Pure z21 LAN protocol helpers: building and parsing frames, no I/O.

export type Position = 'A' | 'B' | 'unknown'

export interface TurnoutInfo {
  turnoutNumber: number
  position: Position
}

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

// Broadcast flag: accessory (turnout) info
const BROADCAST_TURNOUT_INFO = 0x00000001

// Builds a z21 LAN frame: [length u16 LE][header u16 LE][data...].
// The length field covers the whole frame, including these 4 header bytes.
export function packet(header: number, data: Buffer = Buffer.alloc(0)): Buffer {
  const b = Buffer.alloc(4 + data.length)
  b.writeUInt16LE(b.length, 0)
  b.writeUInt16LE(header, 2)
  data.copy(b, 4)
  return b
}

// Builds a LAN_X frame carrying an XpressNet command: [X-header][data...][XOR].
// The trailing byte is the XOR of the X-header and all data bytes, as XpressNet requires.
export function xPacket(xHeader: number, data: number[] = []): Buffer {
  const payload = Buffer.from([xHeader, ...data])
  let xor = 0
  for (const v of payload) {
    xor ^= v
  }
  return packet(LAN_X, Buffer.from([...payload, xor]))
}

// Converts a turnout number as printed on the Roco/LS100 side (1-based) into the
// zero-based function address (FAdr) used in LAN_X turnout commands.
export function toFadr(turnoutNumber: number): number {
  // Roco switch number 1 maps to FAdr 0; number 2 to FAdr 1, etc.
  return turnoutNumber - 1
}

export function fromFadr(fadr: number): number {
  return fadr + 1
}

// Builds a LAN_X_SET_TURNOUT frame for turnout `turnoutNumber`: [X-header][FAdr high][FAdr low][DB2][XOR].
// `branch` picks the output (false = output 1 / position A, true = output 2 / position B),
// `activate` powers that output (true) or switches it off again (false).
export function turnoutPacket(
  turnoutNumber: number,
  branch: boolean,
  activate: boolean
): Buffer {
  const fadr = toFadr(turnoutNumber)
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

// Builds an X_GET_TURNOUT_INFO request for a turnout. The reply uses the same X header.
export function turnoutInfoRequestPacket(turnoutNumber: number): Buffer {
  const fadr = toFadr(turnoutNumber)
  return xPacket(X_GET_TURNOUT_INFO, [
    (fadr >> 8) & BYTE_MASK,
    fadr & BYTE_MASK
  ])
}

// Builds LAN_SET_BROADCASTFLAGS enabling accessory-info broadcasts.
export function broadcastFlagsPacket(): Buffer {
  const flags = Buffer.alloc(4)
  flags.writeUInt32LE(BROADCAST_TURNOUT_INFO, 0)
  return packet(LAN_SET_BROADCASTFLAGS, flags)
}

// Parses a datagram received from the z21. Returns { turnoutNumber, position } for a
// LAN_X_TURNOUT_INFO frame (position is 'A', 'B' or 'unknown'), or null for anything else.
// The z21 answers X_GET_TURNOUT_INFO requests and also sends these unsolicited once
// broadcast flags are enabled.
export function parseTurnoutInfo(msg: Buffer): TurnoutInfo | null {
  if (msg.length < 5) {
    return null
  }
  const isTurnoutInfoResponse =
    msg.readUInt16LE(2) === LAN_X &&
    msg.length >= 9 &&
    msg[4] === X_GET_TURNOUT_INFO
  if (!isTurnoutInfoResponse) {
    return null
  }
  const turnoutNumber = fromFadr((msg[5] << 8) | msg[6])
  const status = msg[7] & TURNOUT_STATUS_MASK
  let position: Position = 'unknown'
  if (status === TURNOUT_STATUS_A) {
    position = 'A'
  } else if (status === TURNOUT_STATUS_B) {
    position = 'B'
  }
  return { turnoutNumber, position }
}
