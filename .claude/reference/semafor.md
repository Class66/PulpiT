# SemafoR: real signals follow the desk

SemafoR (https://github.com/Class66/SemafoR) drives the model signals and usually runs on another computer on the
LAN, wired to the signal electronics. Its HTTP API (port 4000, CORS `*`) sets one signal per request:
`GET http://<host>:4000/<semaphore>/<code>`, e.g. `/Sm1/S2`; 200 on success, 404 for an unknown semaphore or code.

## Flow

```
desk app: SRK aspect or route changes --fetch--> http://SEMAFOR_IP:SEMAFOR_PORT/<semaphore>/<code> --> SemafoR
              ^
              └-- GET /api/semafor (server): { url, signals } from SEMAFOR_IP, SEMAFOR_PORT and SEMAFOR_FILE
```

- The browser calls SemafoR directly; the server only serves the address and the mapping. No WebSocket.
- `apps/desk/src/semafor.ts`: `connectSemafor(srk)` (started by `ControlDesk`) loads `/api/semafor`; on a failing
  status, a missing `url`/`signals` or no answer nothing is sent. It then sends every mapped signal (all at stop on a
  fresh desk) and, after that, each signal whose SemafoR URL changed.
- Real signals follow locking, not the desk: a signal gets its shown proceed or shunting aspect (`SrkState.shown`)
  only while it is one of the `signals` of a locked route (`SrkState.lockedRoutes`); otherwise it gets `stop`. So all
  signals of a route change together when it locks, even if the desk showed one earlier ("D before A"). Stop and
  substitute (which never locks a route) follow `shown` directly.
- An unmapped signal or aspect is skipped. Failed requests are only logged (`console.error`); there is no retry.
- Each open desk tab sends its own requests (the SRK state lives per tab).
- The substitute aspect is sent once (`SZ` flashes in SemafoR); `isFlashWhite` toggling is not sent.

## Settings (`apps/server/.env`)

| Variable | Default | Meaning |
|---|---|---|
| `SEMAFOR_IP` | `192.168.100.21` | IP address of the computer running SemafoR |
| `SEMAFOR_PORT` | `4000` | SemafoR's HTTP port |
| `SEMAFOR_FILE` | `data/semafor.json` | mapping file, relative to `apps/server`; read on every request |

## Mapping file (`apps/server/data/semafor.json`)

```json
{
  "signals": {
    "F": {
      "semaphore": "Sm1",
      "aspects": { "stop": "S1", "proceed": "S13", "shunting": "MS2", "substitute": "SZ" },
      "routes": {
        "<F -> E -> C -> A>": { "proceed": "S2" },
        "<F -> D -> B -> A>": { "proceed": "S10" }
      }
    },
    "Tm1": { "semaphore": "Tm1", "aspects": { "stop": "MS1", "shunting": "MS2" } }
  }
}
```

- Keys are SRK signal names (`SrkSignal.name`): the symbol of the green button beside a main signal, the own symbol
  of a shunting signal.
- `semaphore` is the SemafoR name (`${type}${number}`, case-sensitive); aspect codes are SemafoR codes (`S1`, `S2`,
  `SZ`, `MS1`, `MS2`, …).
- Aspects: `stop` and the `SrkCommand` values `proceed`, `shunting`, `substitute`.
- `routes` (optional): by route name (as recorded in the designer), the codes that differ on that route. The code is
  `routes[<route>][aspect] ?? aspects[aspect]`, where `<route>` is the locked route the signal is one of the `signals`
  of. With no locked route the defaults apply.
- A route's override applies only if that route locks. On a multi-signal route the operator gives all its signals
  their aspects within `ROUTE_LOCK_DELAY_MS` or from the end; a start signal set earlier locks the shorter route (e.g.
  `<F -> E -> C)` instead of `<F -> E -> C -> A>`) and gets the defaults. Documented for the operator in `README_tech.md`.
- The file is written by hand and not validated beyond the JSON syntax and the shape checks above (user's decision).

## Repeaters

A real repeater signal (SemafoR type `Sp`, codes `SP1`–`SP4`) follows the code of a main signal. SemafoR does not link
the two, so the desk does; the desk's own repeater tile (`Sp` + S, `srk.md`) is not involved. A repeater is written under
`repeaters` of the main signal it follows (user's decision):

```json
"F": {
  "semaphore": "Sm1",
  "aspects": { "stop": "S1", "proceed": "S13", "shunting": "MS2", "substitute": "SZ" },
  "repeaters": { "Sp1": { "default": "SP1", "codes": { "S2": "SP2", "S13": "SP3" } } }
}
```

- The key is the SemafoR semaphore name of the repeater.
- Its code is `codes[<main code>]`, or `default` when that is not a string; `<main code>` is the code the main signal
  is sent (route locking and `routes` included), matched exactly. Stop (`S1`), any unlisted code and a main signal with
  no code for its aspect give `default` (user's decision). A repeater with no string code is skipped.
- `semaforUrls` keys repeaters as `<signal>><repeater>` (e.g. `F>Sp1`), so `connectSemafor` sends a repeater only
  when its own code changes. The server passes `signals` through unchanged.
