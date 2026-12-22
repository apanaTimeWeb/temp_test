# admin_staff_directory — Theme Contract

## Verified Tailwind v3.4 semantic tokens (`frontend/tailwind.config.js`)
- Surfaces & cards: `bg-card`, `bg-surface`, `bg-surface-hover`, `bg-input`, `bg-overlay`, `bg-skeleton-base`
- Borders & focus: `border-border`, `border-primary`, `border-danger-text`, `ring-border-focus`
- Text: `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-success-text`, `text-warning-text`, `text-danger-text`
- Status backgrounds: `bg-primary`, `bg-info-bg`, `bg-success-bg`, `bg-warning-bg`, `bg-danger-bg`
- Typography scale: `text-xs`, `text-sm`, `text-base`, `text-xl`

## Removed invalid token aliases (fixed)
- `focus-visible:ring-primary` / `focus:ring-primary` -> `focus-visible:ring-border-focus` / `focus:ring-border-focus`
- `text-primary` (used as text) -> `text-primary-text`
- `text-micro` -> `text-xs`
- `text-body` -> `text-sm`
- `text-section-title` -> `text-base`

## Documented print/export exceptions
- Standalone appointment-letter, Excel, and print-roster HTML templates in `utils/adminStaffDirectoryExports.ts` contain 15 inline CSS hex color lines (no runtime UI styling impact).

## Responsive & Accessibility contract
- Desktop manager/audit tables paired with responsive mobile card stacks (`article` roles).
- Interactive controls preserve `min-h-11` touch targets and `focus-visible:ring-2 focus-visible:ring-border-focus`.
- Animations and transitions are gated with `motion-safe:`.
