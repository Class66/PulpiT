import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  openTurnoutLink,
  RECONNECT_DELAY_MS,
  type TurnoutSocket
} from './turnout-link.ts'

function createFakeSocket() {
  const listeners = new Map<'open' | 'close', () => void>()
  return {
    readyState: WebSocket.CONNECTING as number,
    send: vi.fn<TurnoutSocket['send']>(),
    close: vi.fn<TurnoutSocket['close']>(),
    addEventListener: (type: 'open' | 'close', listener: () => void) => {
      listeners.set(type, listener)
    },
    emit: (type: 'open' | 'close') => listeners.get(type)?.()
  }
}

type FakeSocket = ReturnType<typeof createFakeSocket>

function open(socket: FakeSocket): void {
  socket.readyState = WebSocket.OPEN
  socket.emit('open')
}

function drop(socket: FakeSocket): void {
  socket.readyState = WebSocket.CLOSED
  socket.emit('close')
}

describe('openTurnoutLink', () => {
  let sockets: FakeSocket[]
  let onConnectionChange: ReturnType<
    typeof vi.fn<(isDisconnected: boolean) => void>
  >
  const createSocket = () => {
    const socket = createFakeSocket()
    sockets.push(socket)
    return socket
  }

  beforeEach(() => {
    vi.useFakeTimers()
    sockets = []
    onConnectionChange = vi.fn()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('sends a set message once connected', () => {
    const link = openTurnoutLink(onConnectionChange, createSocket)
    open(sockets[0])

    link.send(4, 'B')

    expect(sockets[0].send).toHaveBeenCalledExactlyOnceWith(
      '{"type":"set","number":4,"position":"B"}'
    )
  })

  it('drops a move made while not connected, also after it connects', () => {
    const link = openTurnoutLink(onConnectionChange, createSocket)

    link.send(4, 'B')
    open(sockets[0])

    expect(sockets[0].send).not.toHaveBeenCalled()
  })

  it('reports no connection until the first one opens', () => {
    openTurnoutLink(onConnectionChange, createSocket)
    expect(onConnectionChange).toHaveBeenLastCalledWith(true)

    open(sockets[0])

    expect(onConnectionChange).toHaveBeenLastCalledWith(false)
  })

  it('reports a lost connection and connects again', () => {
    openTurnoutLink(onConnectionChange, createSocket)
    open(sockets[0])

    drop(sockets[0])
    expect(onConnectionChange).toHaveBeenLastCalledWith(true)
    vi.advanceTimersByTime(RECONNECT_DELAY_MS)
    expect(sockets).toHaveLength(2)
    open(sockets[1])

    expect(onConnectionChange).toHaveBeenLastCalledWith(false)
  })

  it('stays closed once closed', () => {
    const link = openTurnoutLink(onConnectionChange, createSocket)

    link.close()
    drop(sockets[0])
    vi.advanceTimersByTime(RECONNECT_DELAY_MS)

    expect(sockets[0].close).toHaveBeenCalled()
    expect(sockets).toHaveLength(1)
    // Only the report made when it opened the link.
    expect(onConnectionChange).toHaveBeenCalledExactlyOnceWith(true)
  })

  it('cancels a pending reconnect when closed', () => {
    const link = openTurnoutLink(onConnectionChange, createSocket)
    drop(sockets[0])

    link.close()
    vi.advanceTimersByTime(RECONNECT_DELAY_MS)

    expect(sockets).toHaveLength(1)
  })
})
