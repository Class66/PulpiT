# Signals from the desk to SemafoR (second computer) - simplest version

## Context

PulpiT runs on PC1, SemafoR (wired to the signal electronics) on PC2. When the SRK module changes what a signal shows,
the real signal must follow. SemafoR already has an HTTP API open to the LAN (CORS `*`):
`GET http://<PC2>:4000/<semaphore>/<signal>`, e.g. `/Sm1/S2`. So the desk app in the browser calls it directly with
`fetch`. No WebSocket, no new protocol, SemafoR unchanged.

## Progress

- [x] 0. Plan saved on branch `docs/semafor-signals-plan`.
- [ ] 1-7. Implementation (waits for a separate request).

## Steps

1. Branch `feat/semafor-signals` from `main`.
2. Address of PC2 in `apps/server/.env.example` (same style as `Z21_IP`), read in `config.ts`
   (`process.env.SEMAFOR_IP || '192.168.100.20'`, port likewise):
   ```
   # IP address of the computer running SemafoR on the LAN
   SEMAFOR_IP=192.168.100.20

   # HTTP port of SemafoR
   SEMAFOR_PORT=4000
   ```
   Mapping file `apps/server/data/semafor.json` (written by hand, signals only):
   ```json
   {
     "signals": {
       "A": { "semaphore": "Sm1", "aspects": { "stop": "S1", "proceed": "S2", "substitute": "SZ" } },
       "Tm1": { "semaphore": "Tm1", "aspects": { "stop": "MS1", "shunting": "MS2" } }
     }
   }
   ```
   Keys = SRK signal names; aspects = `stop` + `SrkCommand` (`proceed` | `shunting` | `substitute`).
3. Server `apps/server/src/web.ts`: `GET /api/semafor` returns `{ url: 'http://SEMAFOR_IP:SEMAFOR_PORT', signals }`
   (`signals` read from the file like `GET /api/layout`; 404 when the file is missing). File path in `config.ts` as
   `SEMAFOR_FILE` (also in `.env.example`, like `LAYOUT_FILE`).
4. Desk app: fetch `/api/semafor` at start (404 = no signals sent). Subscribe to `srk.subscribe`; when a signal's
   value in `srk.getState().shown` changes (missing = `stop`), send `fetch(`${url}/${semaphore}/${code}`)` and only log
   errors.
5. Test: pure helper "previous `shown` → next `shown` → list of changes"; `web.test.ts` for `/api/semafor`.
6. Docs (PL): set `SEMAFOR_IP` in `.env`, fill `semafor.json`, open TCP 4000 in the firewall on PC2, fixed IP for PC2.
7. `npm run format`, tests, `code-critic`.

## Verification

- `npm test`.
- From PC1 in the browser: `http://192.168.100.20:4000/Sm1/S2` works (IP and firewall OK).
- `npm start` + `npm run dev`, set a signal on the desk → after 1 s the signal on the layout changes; stop → red.
