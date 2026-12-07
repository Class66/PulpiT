# CLAUDE.md

Guidance for AI assistants working in this repository.

## Project

PulpiT is a small web panel that switches model-railway turnouts through a Roco z21 command station
(LAN protocol over UDP) using a Lenz LS100 decoder (one LS100 drives all four turnouts). Node.js 24+, ESM (`"type": "module"`), no build step for the server.

User-facing docs are in Polish: [README_PL.md](README_PL.md) (setup, config) and [README_tech.md](README_tech.md)
(turnout numbering and DCC address mapping). Code comments are in English.

## Commands

- `npm start` - run the server (`node --env-file-if-exists=.env src/server/index.js`); run it from the repo root (`public/` and `.env` are resolved from the working directory); panel at http://localhost:3000
- `npm run dev` - Vite dev server for the new React frontend (work in progress, see below)
- `npm run lint` / `npm run lint:fix` - oxlint
- `npm run format` / `npm run format:check` - oxfmt
- Stylelint covers CSS (see `lint-staged` in [package.json](package.json)); husky + lint-staged run on commit.
- There are no tests yet (vitest is installed but unused).

Configuration comes from env vars (copy [.env.example](.env.example) to `.env`): `Z21_IP`, `Z21_PORT`, `PORT`,
`PULSE_MS`, `GAP_MS`. Defaults live in [src/server/config.js](src/server/config.js). The list of turnouts (`TURNOUTS`) is hardcoded there.

## Architecture

All server code lives in `src/server/`; the React frontend lives in `src/client/`.

- [src/server/index.js](src/server/index.js) - entry point; wires everything together and handles graceful shutdown (SIGINT/SIGTERM/SIGHUP).
- [src/server/config.js](src/server/config.js) - env-based settings and the `TURNOUTS` list.
- [src/server/z21/protocol.js](src/server/z21/protocol.js) - pure packet builders/parsers (`turnoutPacket`, `toFadr`, `parseTurnoutInfo`, ...).
- [src/server/z21/client.js](src/server/z21/client.js) - UDP client; emits `ready` and `turnoutInfo`; exposes `setOutput`, `requestInfo`.
- [src/server/turnouts.js](src/server/turnouts.js) - turnout state (`localState` vs `z21State`) and the switching queue; talks to the z21 only through the injected client.
- [src/server/web.js](src/server/web.js) - Express static server + `/api/config` + WebSocket; broadcasts state, accepts `{ type: 'set', number, position: 'A' | 'B' }`.
- [public/index.html](public/index.html) - the current panel UI, served statically by Express (inline script).

### React frontend (work in progress)

A Vite + React + TypeScript frontend is being added to replace `public/index.html`. It is only a stub so far
and is not yet wired to the server (no WebSocket/API calls, not served by `npm start`).

- [index.html](index.html) - Vite entry page (`#root`, loads `src/client/main.tsx`).
- [src/client/main.tsx](src/client/main.tsx) - mounts `<App />` in `StrictMode`.
- [src/client/app.tsx](src/client/app.tsx) - root component (placeholder).
- `*.module.css` - CSS modules; [vite.config.js](vite.config.js) sets `localsConvention: 'camelCaseOnly'`.
- [tsconfig.json](tsconfig.json) - `noEmit`, bundler resolution; type-checks `src` only (`checkJs: false`).

## Invariants - do not break

- Turnout numbers in the panel are 1-based; the z21 `FAdr` is 0-based (`FAdr = n - 1`). The number must match the DCC address of the LS100 output pair the turnout is wired to (one LS100 covers four consecutive addresses, here 1-4).
- `LAN_X_SET_TURNOUT` is sent with Q=0 on purpose: every activate must be followed by a deactivate, and only one output may be active at a time. That is why clicks go through a queue, with `PULSE_MS` between activate and deactivate and `GAP_MS` after it. Do not switch to Q=1 (the pulse length would stop working).
- Debounce: only the latest click per turnout counts; a repeat of the move currently being driven is ignored.
- Shutdown must release the active output first (`turnouts.stop`) and never exit mid-pulse.
- `localState` is the last command sent by the panel; `z21State` is what the z21 reported. Neither is a measurement of the physical switch position.
- Validate all WebSocket input in [src/server/web.js](src/server/web.js); it comes from the network.

## Conventions

- Prefer dependency injection (as in `createTurnouts({ z21, ... })`) so modules stay testable without hardware.
- Formatting is enforced by oxfmt (no semicolons, single quotes) - run `npm run format` after edits.
- Keep comments short and only where the intent is not obvious (hardware/protocol quirks).
