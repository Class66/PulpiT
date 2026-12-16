---
paths:
  - "apps/panel/**"
  - "apps/designer/**"
  - "packages/layout/**"
---

# PulpiT frontend

These override the rules in `ecc/` when they conflict.

- Vite + React, client-side only. Ignore Next.js and Server Component guidance.
- Format with oxfmt, lint with oxlint. Do not add Prettier or ESLint.
- Where `ecc/` mentions `eslint-plugin-react-hooks`, use oxlint's `react/rules-of-hooks` and `react/exhaustive-deps`.
- Style with CSS modules (`*.module.css`).
- Do not add new dependencies (e.g. Zod) without asking.
- Layout files are untrusted input: validate them before use.
- Do not use barrel files (e.g. `index.ts`).
- For file naming use kebab-case always. Also for React components.
- Use `type` instead of `interface`.
- Build UI from the reusable components in `packages/layout/src/ui/` (one folder per component). Do not use raw
  `button`, `input`, `select`, `textarea`, `dialog` or message lists in apps and features: if no component fits,
  add or extend one in `ui/` first. Do not duplicate markup or styles; a repeated piece becomes a component.
  Exception: a few lines of style shared between components inside `ui/` are fine; extract a common base on the
  third use.
- No hard-coded design values in CSS: colours, spacing, borders, radii, font sizes and weights, shadows, z-indexes
  and fixed sizes come from the tokens in `packages/layout/src/ui/tokens.css` (`var(--...)`). Use the semantic
  tokens, not the palette; if none fits, add one there. Plain layout values (`0`, `100%`, `auto`) are fine.

# Format rules

1. Use brackets for one-liner conditions

```tsx
// WRONG (one-liner condition without brackets)
if (enabled) return null

// CORRECT (one-liner condition with brackets)
if (enabled) {
  return null
}
```
