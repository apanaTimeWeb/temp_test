# Theme Contract — `finance_payment_promises`

- Tailwind CSS version: **v3.4.14** (host invariant).
- All colors, surfaces, borders, radii, shadows, and animation durations reference host CSS variables from `src/app/globals.css`:
  - Surfaces: `--color-page`, `--color-card`, `--color-input`, `--color-surface-hover`, `--color-surface-highlight`.
  - Borders/Text: `--color-border`, `--color-text-primary`, `--color-text-secondary`, `--color-on-primary`, `--color-on-danger`, `--color-on-success`.
  - Brand/Focus: `--color-primary`, `--color-primary-hover`, `--color-primary-subtle`, `--color-primary-text`, `--color-focus-ring`.
  - Status pairs: `--color-{success,warning,danger,info,purple}{-bg,-text}`.
  - WhatsApp brand alias preserved: `--receipt-wa-green: var(--color-success)`.
  - Motion duration token: `var(--animate-duration-fast)` with `prefers-reduced-motion: reduce` fallback.
- Modal layer ceiling: `z-30` with `bg-page/80` scrim.
- No hardcoded hex colors, `rgba()` literals, `theme(--...)`, or `color-mix()` in module stylesheet.
