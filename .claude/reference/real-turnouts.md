# Real turnouts: the z21 follows the desk

The desk app throws the turnouts on the layout. The lamp of a turnout tile and its simulated 1 s move are the SRK
module's (`srk.md`) and do not depend on this. Nothing can tell where the points physically lie: the z21 only knows
the last command.

## Flow

```
desk: click / route locked / button --WebSocket /ws { type:'set', number, position }--> server queue --> z21
      ^-- GET /api/turnouts, GET /api/turnout-routes, GET /api/config (z21 numbers the server drives)
```

`position`: `A` straight, `B` diverging. Nothing is sent when the server or the desk starts; a loaded desk shows the
default positions.

## Files (`apps/server/data/`)

Paths: `TURNOUT_FILE`, `TURNOUT_ROUTES_FILE`. The server reads them on every request and checks only the JSON syntax;
the desk app reads them when it loads and validates them against the desk.

`turnout.json`: by the symbol of a desk turnout, its z21 number; `throwsOnClick` defaults to `true`, `default` (the
position the loaded desk shows and the button sets, `straight` or `diverging`) to `straight`.

```json
{
  "turnouts": {
    "2": { "z21": 4 },
    "3": { "z21": 2, "throwsOnClick": false, "default": "diverging" }
  }
}
```

`turnout-routes.json`: by route name (as recorded in the designer), the position, `straight` or `diverging`, of
turnouts that lie on the route. It may differ from the points recorded in the route.

```json
{
  "routes": {
    "<F -> E -> C -> A>": { "3": "straight", "4": "diverging" }
  }
}
```

An invalid entry is left out and listed with the desk's problems; the rest works. Checked: file shape, a symbol that
no turnout tile or more than one has, a z21 number the server does not drive, one number used twice (all its entries
are left out), `throwsOnClick` not a boolean, an unknown `default`, a route the desk cannot lock, a turnout that is
not mapped or does not lie on the route (another locked route may hold it), an unknown position. No `turnout.json`:
the turnouts are only simulated and there is no button. No `turnout-routes.json`: no route moves a turnout.

## What moves a drive

| Event | Sent |
|---|---|
| click that changes a desk turnout with `throwsOnClick` | its new position |
| a route locks (also a longer one replacing a shorter one) | the positions listed for that route |
| button `Set default turnouts` | its default position to every mapped turnout, also those already shown so |
| release of a route, refused or ignored press, page load | nothing |

The button also sets every desk turnout to its default (straight for one that is not mapped). It is disabled, and the
SRK module refuses it, while a route is locked, or a signal has a command or shows an aspect (its route could lock
while the drives still move). The server drives one turnout at a time (`PULSE_MS` + `GAP_MS` each) and ignores a
repeat of the move being driven.

## Connection

A move made while the WebSocket is not open is dropped, never sent later (a late move could hit a train). The top bar
then says `No connection to the server: real turnouts are not thrown` (a notice of a refused press comes first), the
button is disabled and the desk reconnects every 1.5 s.

## Known limits

- Each tab has its own desk state: the button and the locking do not see routes locked in another tab or before a
  reload.
- A route set within a few seconds after the button locks while drives may still move.
- A route that locks with no connection stays locked with its drives unmoved; SemafoR still shows proceed (signals do
  not wait for the drives). Release it and set it again.
- A network cut without a TCP close (desk opened over the LAN) is not noticed and may deliver a move late. A fix would
  need a heartbeat between the server and the desk.

## Code (`apps/desk/src/turnouts/`)

| File | Role |
|---|---|
| `turnout-config.ts` | loads and validates the two files: drives by cell key, moves by route name, problems |
| `turnout-link.ts` | the WebSocket: reconnects, drops moves while not open |
| `turnout-driver.ts` | `connectTurnouts` (clicks, locked routes), `showDefaultTurnouts` (on load) and `setDefaultTurnouts` (the button) |
| `use-turnouts.ts` | React adapter: problems, connection, the defaults on load, the button's action |
