import { EventEmitter, once } from 'node:events'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import WebSocket from 'ws'
import type { Turnouts, TurnoutState } from './turnouts.ts'
import { createWebServer } from './web.ts'

const STATE: TurnoutState = {
  localState: { 1: 'A', 2: 'unknown' },
  z21State: { 1: 'unknown', 2: 'B' }
}
const CONFIG = { z21Ip: '127.0.0.1', turnouts: [1, 2] }
const SEMAFOR_URL = 'http://127.0.0.1:4000'

function createFakeTurnouts() {
  const events = new EventEmitter()
  const on: Turnouts['on'] = (event, listener) => {
    events.on(event, listener)
  }
  return {
    ids: [1, 2],
    getState: () => STATE,
    set: vi.fn<Turnouts['set']>(),
    on,
    emit: (state: TurnoutState) => events.emit('change', state)
  }
}

describe('createWebServer', () => {
  let turnouts: ReturnType<typeof createFakeTurnouts>
  let server: Server
  let dir: string
  let deskDir: string
  let designerDir: string
  let layoutFile: string
  let semaforFile: string
  let turnoutFile: string
  let turnoutRoutesFile: string
  let host: string
  let sockets: WebSocket[]

  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), 'pulpit-'))
    deskDir = path.join(dir, 'desk')
    designerDir = path.join(dir, 'built-designer')
    layoutFile = path.join(dir, 'layout.json')
    turnouts = createFakeTurnouts()
    sockets = []
    semaforFile = path.join(dir, 'semafor.json')
    turnoutFile = path.join(dir, 'turnout.json')
    turnoutRoutesFile = path.join(dir, 'turnout-routes.json')
    server = createWebServer({
      turnouts,
      config: CONFIG,
      layoutFile,
      turnoutFile,
      turnoutRoutesFile,
      deskDir,
      designerDir,
      semafor: { url: SEMAFOR_URL, file: semaforFile }
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    host = `127.0.0.1:${(server.address() as AddressInfo).port}`
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    sockets.forEach(socket => socket.terminate())
    server.closeAllConnections()
    server.close()
    await rm(dir, { recursive: true, force: true })
  })

  async function connect() {
    const socket = new WebSocket(`ws://${host}/ws`)
    const messages: unknown[] = []
    sockets.push(socket)
    socket.on('message', raw => messages.push(JSON.parse(raw.toString())))
    await once(socket, 'open')
    return { socket, messages }
  }

  const get = (url: string) => fetch(`http://${host}${url}`)

  describe('HTTP', () => {
    it('serves the config', async () => {
      const res = await get('/api/config')

      expect(await res.json()).toEqual(CONFIG)
    })

    it('serves the built desk app next to the API', async () => {
      await mkdir(deskDir)
      await writeFile(path.join(deskDir, 'index.html'), '<title>Desk</title>')

      const page = await get('/')
      const api = await get('/api/config')

      expect(page.status).toBe(200)
      expect(await page.text()).toBe('<title>Desk</title>')
      expect(await api.json()).toEqual(CONFIG)
    })

    it('answers 404 for the page when the desk app is not built', async () => {
      const res = await get('/')

      expect(res.status).toBe(404)
    })

    it('serves the built designer under /designer/', async () => {
      await mkdir(designerDir)
      await writeFile(path.join(designerDir, 'index.html'), 'Designer')

      // /designer is redirected to /designer/
      const page = await get('/designer')

      expect(page.url).toMatch(/\/designer\/$/)
      expect(await page.text()).toBe('Designer')
    })

    it('reads the layout file on every request', async () => {
      await writeFile(layoutFile, '{"version":1}')
      expect(await (await get('/api/layout')).json()).toEqual({ version: 1 })

      await writeFile(layoutFile, '{"version":2}')
      expect(await (await get('/api/layout')).json()).toEqual({ version: 2 })
    })

    it('answers 404 when the layout file is missing', async () => {
      const res = await get('/api/layout')

      expect(res.status).toBe(404)
    })

    it('answers 500 when the layout file is not JSON', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      await writeFile(layoutFile, '{broken')

      const res = await get('/api/layout')

      expect(res.status).toBe(500)
    })

    describe.each([
      ['/api/turnouts', () => turnoutFile],
      ['/api/turnout-routes', () => turnoutRoutesFile]
    ])('%s', (url, file) => {
      it('reads its file on every request', async () => {
        await writeFile(file(), '{"version":1}')
        expect(await (await get(url)).json()).toEqual({ version: 1 })

        await writeFile(file(), '{"version":2}')
        expect(await (await get(url)).json()).toEqual({ version: 2 })
      })

      it('answers 404 when its file is missing', async () => {
        const res = await get(url)

        expect(res.status).toBe(404)
        expect(await res.json()).toEqual({
          error: expect.stringContaining(file())
        })
      })

      it('answers 500 when its file is not JSON', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
        await writeFile(file(), '{broken')

        const res = await get(url)

        expect(res.status).toBe(500)
      })
    })

    it('serves the SemafoR address with the signals from its file', async () => {
      const signals = { A: { semaphore: 'Sm1', aspects: { stop: 'S1' } } }
      await writeFile(semaforFile, JSON.stringify({ signals }))

      const res = await get('/api/semafor')

      expect(await res.json()).toEqual({ url: SEMAFOR_URL, signals })
    })

    it('answers 404 when the SemafoR file is missing', async () => {
      const res = await get('/api/semafor')

      expect(res.status).toBe(404)
    })

    it('answers 404 when SemafoR is not configured', async () => {
      const bare = createWebServer({
        turnouts,
        config: CONFIG,
        layoutFile,
        turnoutFile,
        turnoutRoutesFile
      })
      bare.listen(0, '127.0.0.1')
      await once(bare, 'listening')
      const { port } = bare.address() as AddressInfo

      const res = await fetch(`http://127.0.0.1:${port}/api/semafor`)
      bare.closeAllConnections()
      bare.close()

      expect(res.status).toBe(404)
    })
  })

  describe('WebSocket', () => {
    it('sends the state on connection', async () => {
      const { messages } = await connect()

      await vi.waitFor(() =>
        expect(messages).toEqual([{ type: 'state', ...STATE }])
      )
    })

    it('pushes changes to every client', async () => {
      const first = await connect()
      const second = await connect()
      const next: TurnoutState = { ...STATE, localState: { 1: 'B', 2: 'A' } }

      turnouts.emit(next)

      await vi.waitFor(() => {
        expect(first.messages.at(-1)).toEqual({ type: 'state', ...next })
        expect(second.messages.at(-1)).toEqual({ type: 'state', ...next })
      })
    })

    it.each([
      ['A', false],
      ['B', true]
    ])('turns position %s into a set call', async (position, branch) => {
      const { socket } = await connect()

      socket.send(JSON.stringify({ type: 'set', number: 2, position }))

      await vi.waitFor(() =>
        expect(turnouts.set).toHaveBeenCalledExactlyOnceWith(2, branch)
      )
    })

    it('accepts the turnout number as a string', async () => {
      const { socket } = await connect()

      socket.send('{"type":"set","number":"2","position":"A"}')

      await vi.waitFor(() =>
        expect(turnouts.set).toHaveBeenCalledExactlyOnceWith(2, false)
      )
    })

    it.each([
      ['an unknown turnout', '{"type":"set","number":9,"position":"A"}'],
      ['a missing number', '{"type":"set","position":"A"}'],
      ['an invalid position', '{"type":"set","number":2,"position":"C"}'],
      ['a missing position', '{"type":"set","number":2}'],
      ['another message type', '{"type":"get","number":2,"position":"A"}'],
      ['null', 'null'],
      ['text that is not JSON', 'not json']
    ])('ignores %s', async (_name, message) => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      const { socket } = await connect()

      socket.send(message)
      // Messages arrive in order: once this one is handled, so is the bad one.
      socket.send('{"type":"set","number":1,"position":"B"}')

      await vi.waitFor(() => expect(turnouts.set).toHaveBeenCalledWith(1, true))
      expect(turnouts.set).toHaveBeenCalledOnce()
    })
  })
})
