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
