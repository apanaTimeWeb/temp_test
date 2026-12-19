# Finance Security Deposits — Theme & Token Contract

- Consumes canonical Tailwind v3 semantic tokens from `frontend/tailwind.config.js`:
  - Surfaces: `bg-page`, `bg-card`, `bg-overlay`, `bg-input`, `bg-surface-hover`, `bg-skeleton-base`, `bg-primary`.
  - Borders & focus: `border-border`, `border-border-focus`, `focus:ring-border-focus`, `focus-visible:ring-border-focus`, `focus-visible:ring-focus-ring`.
  - Text: `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`.
  - Semantic statuses: `bg-success-bg` / `text-success-text`, `bg-warning-bg` / `text-warning-text`, `bg-danger-bg` / `text-danger-text`, `bg-info-bg` / `text-info-text`.
  - Typography: `text-xs`, `text-sm`, `text-base`, `text-2xl`, `text-3xl`.
- Replaced all invalid Tailwind v3 tokens across components and boundary files (`error.tsx`, `layout.tsx`, `not-found.tsx`). Zero hex color hits and zero `document.write` calls.
- Motion: `motion-safe:animate-pulse`, `motion-safe:transition-all`, `motion-safe:transition-colors`, `motion-safe:active:scale-95`.
