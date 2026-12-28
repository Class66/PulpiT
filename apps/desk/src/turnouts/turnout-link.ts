export const RECONNECT_DELAY_MS = 1500

// A: straight, B: diverging.
export type TurnoutPosition = 'A' | 'B'

// The part of a WebSocket the link uses.
export type TurnoutSocket = {
  readonly readyState: number
  send: (data: string) => void
  close: () => void
  addEventListener: (type: 'open' | 'close', listener: () => void) => void
}

export type TurnoutLink = {
  send: (address: number, position: TurnoutPosition) => void
  close: () => void
}

function serverSocket(): TurnoutSocket {
  const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
  return new WebSocket(`${protocol}://${location.host}/ws`)
}

// The WebSocket that carries turnout moves to the server; it reconnects until closed. A move made while
// there is no connection is dropped: sent later it could throw the points under a train.
export function openTurnoutLink(
  onConnectionChange: (isDisconnected: boolean) => void,
  createSocket: () => TurnoutSocket = serverSocket
): TurnoutLink {
  let socket: TurnoutSocket
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined
  let isClosed = false

  function connect(): void {
    socket = createSocket()
    socket.addEventListener('open', () => {
      if (!isClosed) {
        onConnectionChange(false)
      }
    })
    socket.addEventListener('close', () => {
      if (!isClosed) {
        onConnectionChange(true)
        reconnectTimer = setTimeout(connect, RECONNECT_DELAY_MS)
      }
    })
  }

  // Not connected until the first socket opens: a move made before that is dropped too.
  onConnectionChange(true)
  connect()

  return {
    send: (address, position) => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'set', number: address, position }))
      }
    },
    close: () => {
      isClosed = true
      clearTimeout(reconnectTimer)
      socket.close()
    }
  }
}
