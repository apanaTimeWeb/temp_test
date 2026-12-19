# Admin Communication Notices — Theme Contract

- **Tailwind Version:** v3.4 (`frontend/tailwind.config.js`).
- **Approved Surface & Border Tokens:** `bg-page`, `bg-card`, `bg-overlay`, `bg-input`, `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `bg-primary`, `hover:bg-primary-hover`, `bg-primary-subtle`, `bg-danger`, `bg-danger-bg`, `bg-success-bg`, `bg-warning-bg`, `border-border`, `border-border-focus`, `border-danger`.
- **Approved Text & Focus Tokens:** `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-on-danger`, `text-danger-text`, `text-success-text`, `text-warning-text`, `focus-visible:ring-border-focus`, `focus:ring-border-focus`.
- **Approved Typography Scale:** `text-xs`, `text-sm`, `text-base`, `text-2xl`, `text-3xl`.
- **Zero Hardcoded Hex Colors & Zero `document.write`:** Verified clean by static audit.
- **Motion & Touch Targets:** All interactive controls maintain `min-h-11` (≥ 44px) and wrap animations/transitions with `motion-safe:`.
