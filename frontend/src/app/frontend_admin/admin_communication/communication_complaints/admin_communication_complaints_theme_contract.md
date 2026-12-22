# Admin Communication Complaints — Theme Contract

- **Tailwind Version:** v3.4 (`frontend/tailwind.config.js`).
- **Approved Surface & Border Tokens:** `bg-page`, `bg-card`, `bg-overlay`, `bg-input`, `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `bg-primary`, `hover:bg-primary-hover`, `bg-primary-subtle`, `bg-danger-bg`, `bg-warning-bg`, `bg-success-bg`, `bg-info-bg`, `bg-purple-bg`, `border-border`, `border-border-focus`, `border-danger`, `border-warning`, `border-success`, `border-info`, `border-purple-text`.
- **Approved Text & Focus Tokens:** `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-danger-text`, `text-warning-text`, `text-success-text`, `text-info-text`, `text-purple-text`, `focus-visible:ring-border-focus`.
- **Approved Typography Scale:** `text-xs`, `text-sm`, `text-base`, `text-2xl`, `text-3xl`.
- **Documented Hex Exception:** Standalone printable complaints audit report & Excel `.xls` export (`utils/adminCommunicationComplaintsFiles.ts`) contain inline hex colors solely because detached print windows and exported `.xls` files do not load app theme CSS variables.
- **Motion & Touch Targets:** All interactive controls maintain `min-h-11` (≥ 44px) and wrap animations/transitions with `motion-safe:`.
