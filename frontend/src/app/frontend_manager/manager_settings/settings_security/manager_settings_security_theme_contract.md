# Settings Security — Theme Contract

- All colors must use host semantic design tokens (`var(--color-border)`, `var(--color-card)`, `var(--color-info-bg)`, `bg-surface`, `bg-card`, `bg-overlay`, `bg-page/80`, `text-text-primary`, `text-text-secondary`, `bg-success-bg`, `text-success`, `border-success`, `bg-warning-bg`, `text-warning`, `border-warning`, `bg-danger-bg`, `text-danger`, `border-danger`).
- QR code rendering uses semantic `fill-current text-text-primary` with crisp edges for high contrast across light and dark themes.
- Modal elevation follows the Elevation Law (`z-30 / bg-page/80 / backdrop-blur-sm` with `role="dialog" aria-modal="true"`).
- Static CSS audit (2026-12-19): replaced all `rgba()` border literals in `ManagerSettingsSecurityStyles.css` with `var(--color-border)`; replaced `text-micro`, `shadow-xs`, `backdrop-blur-xs`, `z-50`, and `bg-overlay-backdrop` across all 8 flagged components.
- Visual/runtime compliance across viewports and themes remains `DEFERRED_TO_HOST_RUNTIME`.
