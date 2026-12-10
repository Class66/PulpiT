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
  Buffer.from([
    0x09,
    0x00,
    0x40,
    0x00,
    0x43,
    fadr >> 8,
    fadr & 0xff,
    status,
    0x00
  ])

const withByte = (frame: Buffer, index: number, value: number) => {
  const copy = Buffer.from(frame)
  copy[index] = value
  return copy
}

describe('turnoutPacket', () => {
  it.each([
    [1, false, true, [0x09, 0, 0x40, 0, 0x53, 0, 0, 0x88, 0xdb]],
    [1, false, false, [0x09, 0, 0x40, 0, 0x53, 0, 0, 0x80, 0xd3]],
    [4, true, true, [0x09, 0, 0x40, 0, 0x53, 0, 3, 0x89, 0xd9]],
    [4, true, false, [0x09, 0, 0x40, 0, 0x53, 0, 3, 0x81, 0xd1]],
    [300, false, true, [0x09, 0, 0x40, 0, 0x53, 1, 0x2b, 0x88, 0xf1]]
  ])('turnout %i branch %s activate %s', (number, branch, activate, frame) => {
    expect(bytes(turnoutPacket(number, branch, activate))).toEqual(frame)
  })
})

describe('request packets', () => {
  it.each([
    [2, [0x08, 0, 0x40, 0, 0x43, 0, 1, 0x42]],
    [300, [0x08, 0, 0x40, 0, 0x43, 1, 0x2b, 0x69]]
  ])(
    'asks for info about turnout %i with a 0-based address',
    (number, frame) => {
      expect(bytes(turnoutInfoRequestPacket(number))).toEqual(frame)
    }
  )

  it('enables turnout broadcasts', () => {
    expect(bytes(broadcastFlagsPacket())).toEqual([
      0x08, 0, 0x50, 0, 1, 0, 0, 0
    ])
  })
})

describe('parseTurnoutInfo', () => {
  it.each([
    [0x00, 'unknown'],
    [0x01, 'A'],
    [0x02, 'B'],
    [0x03, 'unknown'],
    // only bits 0-1 carry the position
    [0xfd, 'A'],
    [0x06, 'B']
  ])('maps status byte %i to %s', (status, position) => {
    expect(parseTurnoutInfo(infoFrame(2, status))).toEqual({
      turnoutNumber: 3,
      position
    })
  })

  it('reads both address bytes', () => {
    expect(parseTurnoutInfo(infoFrame(299, 1))?.turnoutNumber).toBe(300)
  })

  it.each([
    ['shorter than a header', Buffer.from([1, 2, 3])],
    ['truncated', infoFrame(0, 1).subarray(0, 8)],
    // full length, so only the checked byte can reject them
    ['with another LAN header', withByte(infoFrame(0, 1), 2, 0x50)],
    ['with another X-header', withByte(infoFrame(0, 1), 4, 0x53)]
  ])('ignores a frame %s', (_name, frame) => {
    expect(parseTurnoutInfo(frame)).toBeNull()
  })
})
