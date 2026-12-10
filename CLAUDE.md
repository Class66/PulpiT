# CLAUDE.md

Guidance for AI assistants working in this repository.

## Project

PulpiT is a small web app that switches model-railway turnouts through a Roco z21 command station
(LAN protocol over UDP) using a Lenz LS100 decoder (one LS100 drives all four turnouts). Node.js 24.12+, ESM (`"type": "module"`).

It is an npm workspaces monorepo:

- `apps/server` (`@pulpit/server`) - Node server: z21 client, turnout queue, Express + WebSocket, layout API. TypeScript run directly by Node (type stripping), no build step: only erasable syntax (no `enum`), relative imports end in `.ts`.
- `apps/panel` (`@pulpit/panel`) - the control desk (Vite + React + TS). Skeleton only, no logic yet.
- `apps/designer` (`@pulpit/designer`) - the layout designer (Vite + React + TS). Skeleton only, no logic yet.
- `packages/layout` (`@pulpit/layout`) - shared code of the two apps. Empty for now; tile PNG placeholders are in `assets/tiles/`. Consumed as TS source (`exports: ./src/index.ts`), no build.

Planned flow: designer → `layout.json` (placed in `apps/server/data/`) → server `GET /api/layout` → panel → WebSocket `set` → z21.
The layout format is not defined yet (`layout.json` is `{}`); the future panel and designer implementation will define it.

User-facing docs are in Polish: [README_PL.md](README_PL.md) (setup, config) and [README_tech.md](README_tech.md)
(turnout numbering and DCC address mapping). Code comments are in English.

## Commands

Run from the repo root:

- `npm install` - installs all workspaces.
- `npm start` - run the server (`npm start -w @pulpit/server`; loads `apps/server/.env`); old panel at http://localhost:3000
- `npm run dev` - panel on Vite, http://localhost:5173 (proxies `/api` and `/ws` to the server on :3000, so start the server too)
- `npm run dev:designer` - designer on Vite, http://localhost:5174
- `npm run build` / `npm run typecheck` - all workspaces that define the script
- `npm run lint` / `npm run lint:fix` - oxlint
- `npm run format` / `npm run format:check` - oxfmt
- Stylelint covers CSS (see `lint-staged` in [package.json](package.json)); husky + lint-staged run on commit.
- Lint/format tooling and TypeScript live in the root; runtime deps live in each workspace.
- `npm test` - vitest; tests sit next to the code (`*.test.ts`, so far only in `apps/server/src`).

Configuration comes from env vars (copy [apps/server/.env.example](apps/server/.env.example) to `apps/server/.env`): `Z21_IP`, `Z21_PORT`, `PORT`,
`PULSE_MS`, `GAP_MS`, `LAYOUT_FILE`. Defaults live in [apps/server/src/config.ts](apps/server/src/config.ts). The list of turnouts (`TURNOUTS`) is hardcoded there.

## Architecture

### Server (`apps/server/src`)

- [index.ts](apps/server/src/index.ts) - entry point; wires everything together and handles graceful shutdown (SIGINT/SIGTERM/SIGHUP).
- [config.ts](apps/server/src/config.ts) - env-based settings, `TURNOUTS` and `LAYOUT_FILE` (resolved against `apps/server`).
- [z21/protocol.ts](apps/server/src/z21/protocol.ts) - pure packet builders/parsers (`turnoutPacket`, `toFadr`, `parseTurnoutInfo`, ...).
- [z21/client.ts](apps/server/src/z21/client.ts) - UDP client; emits `ready` and `turnoutInfo`; exposes `setOutput`, `requestInfo`.
- [turnouts.ts](apps/server/src/turnouts.ts) - turnout state (`localState` vs `z21State`) and the switching queue; talks to the z21 only through the injected client.
- [web.ts](apps/server/src/web.ts) - Express static server (`apps/server/public`) + `/api/config` + `/api/layout` (reads `LAYOUT_FILE` on every request, checks JSON syntax only) + WebSocket (any path; the panel uses `/ws`); broadcasts `{ type: 'state', localState, z21State }`, accepts `{ type: 'set', number, position: 'A' | 'B' }`.
- [public/index.html](apps/server/public/index.html) - the old panel UI (inline script), still served until the React panel replaces it.
- [data/layout.json](apps/server/data/layout.json) - the desk layout served by `/api/layout`; an empty object for now.

### Panel and designer (`apps/panel`, `apps/designer`)

Each has only `main.tsx`, a placeholder `app.tsx` and global styles in `main.module.css`. The panel's Vite config proxies `/api` and `/ws` to the server.
Both use CSS modules (`*.module.css`, `localsConvention: 'camelCaseOnly'`) and extend [tsconfig.base.json](tsconfig.base.json).

## Invariants - do not break

- Turnout numbers in the panel are 1-based; the z21 `FAdr` is 0-based (`FAdr = n - 1`). The number must match the DCC address of the LS100 output pair the turnout is wired to (one LS100 covers four consecutive addresses, here 1-4).
- `LAN_X_SET_TURNOUT` is sent with Q=0 on purpose: every activate must be followed by a deactivate, and only one output may be active at a time. That is why clicks go through a queue, with `PULSE_MS` between activate and deactivate and `GAP_MS` after it. Do not switch to Q=1 (the pulse length would stop working).
- Debounce: only the latest click per turnout counts; a repeat of the move currently being driven is ignored.
- Shutdown must release the active output first (`turnouts.stop`) and never exit mid-pulse.
- `localState` is the last command sent by the panel; `z21State` is what the z21 reported. Neither is a measurement of the physical switch position.
- Validate all WebSocket input in [apps/server/src/web.ts](apps/server/src/web.ts); it comes from the network. The server must not rely on clients sending only valid values.
- Layout files are untrusted input: validate them before use.

## Conventions

- Prefer dependency injection (as in `createTurnouts({ z21, ... })`) so modules stay testable without hardware.
- Formatting is enforced by oxfmt (no semicolons, single quotes) - run `npm run format` after edits.
- Keep comments short and only where the intent is not obvious (hardware/protocol quirks).
