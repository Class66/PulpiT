# Changelog

Add new changes as bullet points under `## Unreleased`. The `prepare-release.yml` workflow moves them
under the new version number, and they become the description of the GitHub release.

## Unreleased

## 1.0.3 — 2026-12-11

- Project restructured into an npm monorepo: server, control desk, designer and a shared layout package.
- Server rewritten in TypeScript and covered with tests.
- Desk layout API (`GET /api/layout`).
- Desk tile graphics.
- Automated releases with GitHub Actions.
