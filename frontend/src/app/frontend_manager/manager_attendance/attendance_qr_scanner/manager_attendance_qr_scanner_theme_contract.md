# manager_attendance_qr_scanner — Theme Portability Contract

- Uses host semantic Tailwind v3 tokens (`bg-card`, `bg-page`, `bg-surface`, `bg-surface-highlight`, `bg-surface-hover`, `border-border`, `border-border-focus`, `text-primary`, `text-on-primary`, `text-text-primary`, `text-text-secondary`, `bg-primary`, `bg-success`, `bg-success-bg`, `text-success-text`, `bg-warning-bg`, `text-warning-text`, `bg-danger`, `bg-danger-bg`, `text-danger-text`, `bg-overlay`, `shadow-card`, `shadow-dialog`).
- Layering: `z-30` for full-screen kiosk overlay, `z-40` for nested kiosk unlock dialog.
- Scoped stylesheet `components/manager_attendance_qr_scanner_styles/ManagerAttendanceQrScannerManager_qr_scanner.css` uses Tailwind v3-safe CSS custom properties only, with zero hardcoded color literals and full `prefers-reduced-motion` support.
