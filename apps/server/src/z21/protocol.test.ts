import { describe, expect, it } from 'vitest'
import {
  broadcastFlagsPacket,
  parseTurnoutInfo,
  turnoutInfoRequestPacket,
  turnoutPacket
} from './protocol.ts'

const bytes = (buf: Buffer) => [...buf]

// LAN_X_TURNOUT_INFO frame for the given FAdr and status byte
const infoFrame = (fadr: number, status: number) =>
  Buffer.from([0x09, 0x00, 0x40, 0x00, 0x43, 0x00, fadr, status, 0x00])

describe('turnoutPacket', () => {
  it.each([
    [1, false, true, [0x09, 0, 0x40, 0, 0x53, 0, 0, 0x88, 0xdb]],
    [1, false, false, [0x09, 0, 0x40, 0, 0x53, 0, 0, 0x80, 0xd3]],
    [4, true, true, [0x09, 0, 0x40, 0, 0x53, 0, 3, 0x89, 0xd9]],
    [4, true, false, [0x09, 0, 0x40, 0, 0x53, 0, 3, 0x81, 0xd1]]
  ])('turnout %i branch %s activate %s', (number, branch, activate, frame) => {
    expect(bytes(turnoutPacket(number, branch, activate))).toEqual(frame)
  })
})

describe('request packets', () => {
  it('asks for turnout info with a 0-based address', () => {
    expect(bytes(turnoutInfoRequestPacket(2))).toEqual([
      0x08, 0, 0x40, 0, 0x43, 0, 1, 0x42
    ])
  })

  it('enables turnout broadcasts', () => {
    expect(bytes(broadcastFlagsPacket())).toEqual([
      0x08, 0, 0x50, 0, 1, 0, 0, 0
    ])
  })
})

describe('parseTurnoutInfo', () => {
  it.each([
    [0, 'unknown'],
    [1, 'A'],
    [2, 'B'],
    [3, 'unknown']
  ])('maps status %i to %s', (status, position) => {
    expect(parseTurnoutInfo(infoFrame(2, status))).toEqual({
      turnoutNumber: 3,
      position
    })
  })

  it('ignores short and unrelated frames', () => {
    expect(parseTurnoutInfo(Buffer.from([1, 2, 3]))).toBeNull()
    expect(parseTurnoutInfo(infoFrame(0, 1).subarray(0, 8))).toBeNull()
    expect(parseTurnoutInfo(broadcastFlagsPacket())).toBeNull()
  })
})
