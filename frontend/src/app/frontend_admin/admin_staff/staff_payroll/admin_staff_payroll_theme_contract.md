# admin_staff_payroll — Theme Contract

## Verified Tailwind v3.4 semantic tokens (`frontend/tailwind.config.js`)
- Surfaces & cards: `bg-card`, `bg-surface`, `bg-surface-hover`, `bg-overlay`, `bg-skeleton-base`
- Borders & focus: `border-border`, `border-primary`, `border-danger`, `ring-focus-ring`
- Text: `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-success-text`, `text-warning-text`, `text-danger-text`, `text-info-text`
- Status backgrounds: `bg-primary`, `bg-success-bg`, `bg-warning-bg`, `bg-danger-bg`, `bg-info-bg`
- Typography scale: `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl`, `text-2xl`

## Removed invalid token aliases (fixed)
- `text-micro` -> `text-xs`
- `text-primary` (used as text) -> `text-primary-text`
- `focus-visible:ring-primary` / `focus:ring-primary` / `ring-border-focus` -> `focus-visible:ring-focus-ring` / `focus:ring-focus-ring`
- Physical RTL utilities (`ml-`, `mr-`, `pl-`, `pr-`, `left-`, `text-left`, `text-right`, `border-l`) -> logical equivalents (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `text-start`, `text-end`, `border-s`)

## Documented export exceptions
- `utils/adminStaffPayrollExports.ts` exports genuine UTF-8 BOM CSV for both CSV and Excel-compatible downloads (no fake-HTML `.xls` inline CSS hex colors remain).

## Responsive & Accessibility contract
- Responsive KPI grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`) and scoped table overflow.
- Controls preserve `min-h-11` touch targets and `focus-visible:ring-2 focus-visible:ring-focus-ring`.
- Animations and transitions are gated with `motion-safe:`.
