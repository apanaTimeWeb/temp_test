# manager_members_directory — Theme Contract

## Governing Source
- Host tokens: `frontend/src/app/globals.css` & `frontend/tailwind.config.js` (Tailwind CSS `^3.4.14`).
- Visual authority: `WEB_FRONTEND_UI_UX_DESIGN.md`.

## Stylesheet Inventory
- `components/manager_members_directory_styles/ManagerMembersDirectoryStyles.css`

## Compliance Invariants
- Zero hardcoded `rgba()` / hex literals; zero `z-index: 9999` or `z-60`.
- Modal elevation Layer 3: `z-30`, `bg-page/80`, `bg-overlay`; floating bulk toolbar: `z-20`.
- Light-mode KPI gradients use semantic `--color-card` / `--color-primary-subtle` / `--color-info-bg` (never `--color-text-primary`).
- Native `<progress class="md-wa-progress">` replaces undefined `mgr-dynamic-width-*`.
- Reduced-motion rules respected via `@media (prefers-reduced-motion: reduce)`.
- Live visual/browser theme regression: `DEFERRED_TO_HOST_RUNTIME`.
