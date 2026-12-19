# Admin Accounts Seat Gap Report — Theme Contract

- **Tailwind Version:** v3.4 (`frontend/tailwind.config.js`).
- **Approved Surface & Border Tokens:** `bg-card`, `bg-input`, `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `bg-primary`, `hover:bg-primary-hover`, `bg-primary-subtle`, `border-border`, `border-border-focus`, `border-danger`, `border-warning`, `border-info`, `border-purple-text`.
- **Approved Text & Focus Tokens:** `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-danger-text`, `text-warning-text`, `text-info-text`, `text-purple-text`, `focus-visible:ring-border-focus`.
- **Approved Typography Scale:** `text-xs`, `text-sm`, `text-base`, `text-2xl`, `text-3xl`, `text-4xl`.
- **Chart CSS Variables:** `var(--chart-info)`, `var(--chart-danger)`, `var(--chart-warning)`, `var(--chart-primary)`.
- **Zero Hardcoded Hex Colors & Zero `document.write`:** Verified clean by static audit.
- **Motion & Touch Targets:** All interactive controls maintain `min-h-11` (≥ 44px) and wrap animations/transitions with `motion-safe:`.
