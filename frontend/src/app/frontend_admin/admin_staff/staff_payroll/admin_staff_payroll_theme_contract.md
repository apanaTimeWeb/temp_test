# admin_staff_payroll — Theme Contract

## Verified Tailwind v3.4 semantic tokens (`frontend/tailwind.config.js`)
- Surfaces & cards: `bg-card`, `bg-surface`, `bg-surface-hover`, `bg-overlay`, `bg-skeleton-base`
- Borders & focus: `border-border`, `border-primary`, `border-danger`, `ring-border-focus`
- Text: `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-success-text`, `text-warning-text`, `text-danger-text`, `text-info-text`
- Status backgrounds: `bg-primary`, `bg-success-bg`, `bg-warning-bg`, `bg-danger-bg`, `bg-info-bg`
- Typography scale: `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl`, `text-2xl`

## Removed invalid token aliases (fixed)
- `text-micro` -> `text-xs`
- `text-primary` (used as text) -> `text-primary-text`
- `focus-visible:ring-primary` / `focus:ring-primary` -> `focus-visible:ring-border-focus` / `focus:ring-border-focus`

## Documented export exceptions
- Standalone Excel HTML template in `utils/adminStaffPayrollExports.ts` contains 18 inline CSS hex color lines for spreadsheet styling (no runtime UI styling impact).

## Responsive & Accessibility contract
- Responsive KPI grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`) and scoped table overflow.
- Controls preserve `min-h-11` touch targets and `focus-visible:ring-2 focus-visible:ring-border-focus`.
- Animations and transitions are gated with `motion-safe:`.
