# Admin Assets Register — Theme Contract

- **Tailwind Version:** v3.4 (`frontend/tailwind.config.js`).
- **Approved Surface & Border Tokens:** `bg-card`, `bg-overlay`, `bg-input`, `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `bg-primary`, `hover:bg-primary-hover`, `bg-primary-subtle`, `bg-success-bg`, `bg-warning-bg`, `bg-danger-bg`, `border-border`, `border-border-focus`, `border-success`, `border-warning`, `border-danger`.
- **Approved Text & Focus Tokens:** `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-success-text`, `text-warning-text`, `text-danger-text`, `text-info-text`, `focus-visible:ring-border-focus`.
- **Approved Typography Scale:** `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-2xl`, `text-3xl`.
- **Documented Hex Exception:** Standalone printable A5 asset specification card (`utils/adminAssetsRegisterPrintCard.ts`) and Excel `.xls` export (`utils/adminAssetsRegisterSpreadsheet.ts`) contain inline hex colors solely because detached print windows and exported `.xls` files do not load app theme CSS variables.
- **Motion & Touch Targets:** All interactive controls maintain `min-h-11` (≥ 44px) and wrap animations/transitions with `motion-safe:`.
