# Changelog

Add new changes as bullet points under `## Unreleased`. The `prepare-release.yml` workflow moves them
under the new version number, and they become the description of the GitHub release.

## Unreleased

- Desk designer: start screen, new desk of up to 75 x 25 tiles, grid with sticky row and column headers,
  automatic saving in the browser, saving to and loading from a JSON file. The tile gallery moved to the Options menu.
- Desk designer: tile drawer; tiles are placed, moved, replaced and removed by dragging (mouse, pen and touch).

## 1.0.3 — 2026-12-11

- Project restructured into an npm monorepo: server, control desk, designer and a shared layout package.
- Server rewritten in TypeScript and covered with tests.
- Desk layout API (`GET /api/layout`).
- Desk tile graphics.
- Automated releases with GitHub Actions.
