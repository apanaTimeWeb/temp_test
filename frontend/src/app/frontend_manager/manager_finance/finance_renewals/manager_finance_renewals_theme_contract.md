# Theme Contract — `finance_renewals`

- Tailwind CSS version: **v3.4.14** (host invariant).
- All colors, surfaces, borders, radii, shadows, and animation durations reference host CSS variables from `src/app/globals.css`:
  - Surfaces: `--color-page`, `--color-card`, `--color-overlay`, `--color-input`, `--color-surface-hover`, `--color-surface-highlight`.
  - Borders/Text: `--color-border`, `--color-text-primary`, `--color-text-secondary`, `--color-on-primary`, `--color-on-danger`, `--color-on-success`.
  - Brand/Focus: `--color-primary`, `--color-primary-hover`, `--color-focus-ring`.
  - Status pairs: `--color-{success,warning,danger,info}{-bg,-text}`.
  - WhatsApp brand alias preserved: `--receipt-wa-green: var(--color-success)`.
  - Motion duration token: `var(--animate-duration-fast)` with `prefers-reduced-motion: reduce` fallback.
- Modal layer ceiling: `z-30` with `bg-page/80` scrim and `bg-overlay` Elevation Layer 3 shell.
- Progress indicator uses native semantic `<progress className="fin-renewals-progress">`.
