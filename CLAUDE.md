# CLAUDE.md

PulpiT switches model-railway turnouts through a Roco z21 command station (LAN protocol over UDP)
using a Lenz LS100 decoder. npm workspaces monorepo; commands are in [package.json](package.json).

## Layout

- `apps/server` - z21 client, turnout queue, Express + WebSocket. Run directly by Node (type stripping, no build): only erasable syntax (no `enum`), relative imports end in `.ts`.
- `apps/desk` (control desk) - shows the server's desk (`GET /api/layout`) read-only, without the symbols of main signals (designer only). No turnout logic yet. `apps/designer` (layout designer) - desk editor, described
  per `.claude/reference/desk-designer.md`; the tile gallery is under Options → Tile gallery. It also records routes
  (route editor, plan in `.claude/plans/route-editor.md`).
- `packages/layout` - shared code of the two apps, consumed as TS source: tile graphics (`assets/tiles`), the tile
  symbol font (`assets/fonts`, SIL OFL: keep `OFL.txt` with it), the `Tile`
  component (`src/tile`, spec in `.claude/skills/tile/layers.md`), presets (`src/tile-presets`), the gallery (`src/tile-gallery`),
  the desk format and its rules (`src/desk-layout`), the desk grid (`src/desk-grid`, editing props optional), the UI kit (`src/ui`: buttons, dialogs, fields, menu, top bar;
  apps build their screens from it, no raw controls).
- `apps/server/public/index.html` - the old panel, still served until the React one replaces it.

Planned flow: the designer reads and writes desk files through the browser (Save desk / Load desk, `desk-layout.json`);
the file is copied by hand to `apps/server/data/desk-layout.json` (`LAYOUT_FILE`). The desk app runs in a browser, which
cannot read the disk, so it gets the layout from the server: `GET /api/layout` → desk → WebSocket `set` → z21.
The desk file format (version 1) is in `.claude/reference/desk-designer.md` and `packages/layout/src/desk-layout`.

Routes (route editor, plan in `.claude/plans/route-editor.md`) go the same way: the designer records them into
`desk-routes.json`, the file is copied by hand to `apps/server/data/desk-routes.json` (`ROUTES_FILE`) and the server
serves it at `GET /api/routes` (404 = no routes yet) for the desk app, which does not use them yet.
Format: `packages/layout/src/desk-routes`.

The desk dev server (`npm run dev`) proxies to the server, so run `npm start` too.

## Invariants - do not break

- Turnout numbers are 1-based; the z21 `FAdr` is 0-based (`FAdr = n - 1`). The number must match the DCC address of the LS100 output pair the turnout is wired to ([README_tech.md](README_tech.md)).
- `LAN_X_SET_TURNOUT` is sent with Q=0 on purpose: every activate must be followed by a deactivate, and only one output may be active at a time. Hence the queue, with `PULSE_MS` between activate and deactivate and `GAP_MS` after it. Do not switch to Q=1 (the pulse length would stop working).
- Debounce: only the latest click per turnout counts; a repeat of the move currently being driven is ignored.
- Shutdown must release the active output first (`turnouts.stop`) and never exit mid-pulse.
- `localState` is the last command sent by the panel; `z21State` is what the z21 reported. Neither measures the physical switch position.
- WebSocket input and layout files are untrusted: validate them before use.
- A turnout tile defaults to the straight route and its button throws the points in 1 s (timer in `useTurnout`, never in `Tile`): `.claude/skills/tile/layers.md` → Turnout.

## Conventions

- Before changing any file, create a branch from an up-to-date `main` (stay on the current one if it already belongs to this task). Name it `type/short-description` in kebab-case, with type `feat`, `fix`, `docs`, `chore`, `ci`, `refactor` or `assets`. `release-X.Y.Z` branches come from the release workflow only.
- Inject dependencies (as in `createTurnouts({ z21, ... })`) so modules stay testable without hardware.
- Never add a `Co-Authored-By: Claude` trailer to commits or PR bodies (the `commit-msg` hook and the `PR trailer` CI check reject it).
- Run `npm run format` after edits.
- After every finished implementation, before reporting, committing or pushing, run the `code-critic` subagent
  (`.claude/agents/code-critic.md`) on the change and act on its report. Skip it only for docs-only changes.
- Code comments are in English, short, only where intent is not obvious. User-facing docs are in Polish.

## Task Complexity

- Assess task complexity before starting.
- Use minimal reasoning and tooling for simple tasks.
- For complex tasks, break problems into smaller steps.
- For critical changes, verify assumptions and test results.
- Avoid unnecessary analysis, tool calls, and token consumption.
- If something is not clear, ask me.

## Implementation Plans

- Implementation plans (with stages, for work in progress) are stored in `.claude/plans/`.
- Permanent references (behaviour, file formats, rules) are stored in `.claude/reference/`.
- When the last stage of a plan is done, move its permanent parts (terminology, rules, file format) to `.claude/reference/`
  and delete the plan.
- Before implementing a feature based on a plan, read the entire plan.
- Follow implementation steps and acceptance criteria.
- Update implementation progress in the plan.
- Document deviations and reasons.
- Never silently skip plan requirements.
