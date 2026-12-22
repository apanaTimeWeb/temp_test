# manager_attendance_qr_scanner — Forbidden Rules

- Do not import runtime components, hooks, stores, fixtures, or utilities from sibling attendance submodules (`attendance_daily`, `attendance_absentee_report`, `attendance_monthly_history`).
- Do not nest sub-submodules inside `attendance_qr_scanner/`.
- Do not hardcode kiosk unlock PINs (such as `'1234'`) or expose default PIN hints in UI/placeholders.
- Do not add fake demo quick-test member buttons (`LIB-001`, `LIB-005`) or simulate camera QR decoding in production UI.
- Do not fabricate clock times (`new Date().toLocaleTimeString`) or default names/seats when backend omits fields.
- Do not send `POST /scan` or `POST /verify` without a UUIDv4 `Idempotency-Key`.
- Do not expose raw backend error strings in toasts or banners (except structured `[EARLY_SHIFT]|...` parsing into localized alert copy).
- Do not use Tailwind v4 `theme(--color-*)` syntax, `color-mix()`, hardcoded color literals, `z-50` on standard overlays, or emoji icons in UI.
