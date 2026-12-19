# admin_staff_attendance — Theme Contract

## Verified Tailwind v3.4 semantic tokens (`frontend/tailwind.config.js`)
- Surfaces & cards: `bg-card`, `bg-surface`, `bg-surface-hover`, `bg-surface-highlight`, `bg-skeleton-base`
- Borders & focus: `border-border`, `border-primary`, `border-danger`, `ring-border-focus`
- Text: `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-success-text`, `text-warning-text`, `text-danger-text`, `text-info-text`
- Status backgrounds: `bg-primary`, `bg-success-bg`, `bg-warning-bg`, `bg-danger-bg`, `bg-info-bg`
- Typography scale: `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl`, `text-2xl`, `text-3xl`

## Removed invalid token aliases (fixed)
- `focus-visible:ring-primary` / `focus:ring-primary` -> `focus-visible:ring-border-focus` / `focus:ring-border-focus`
- `text-primary` (used as text) -> `text-primary-text`
- `text-micro` -> `text-xs`

## Documented print/export exceptions
- Standalone Excel and print-roster HTML templates in `utils/adminStaffAttendanceExports.ts` contain 4 inline CSS hex color lines (no runtime UI styling impact).

## Responsive & Accessibility contract
- Responsive KPI grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`), flexible date navigator, and scoped table overflow.
- Controls preserve `min-h-11` touch targets and `focus-visible:ring-2 focus-visible:ring-border-focus`.
- Animations and transitions are gated with `motion-safe:`.
