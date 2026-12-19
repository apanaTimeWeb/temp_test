# Members Coupons — Theme Contract

## Ownership

The global web design system (`frontend/tailwind.config.js` and `globals.css`) defines semantic design tokens for **Tailwind CSS v3.4**. This submodule consumes those tokens without local palette overrides.

## Verified Tailwind v3 Semantic Tokens Used

- Surfaces: `bg-card`, `bg-surface-highlight`, `bg-surface-hover`, `bg-skeleton-base`, `bg-primary`, `bg-primary-subtle`, `bg-success-bg`, `bg-warning-bg`, `bg-danger-bg`
- Borders & focus: `border-border`, `border-primary`, `border-border-focus`, `focus-visible:ring-focus-ring`
- Typography colors: `text-text-primary`, `text-text-secondary`, `text-on-primary`, `text-primary-text`, `text-purple-text`, `text-success-text`, `text-warning-text`, `text-danger-text`
- Typography sizes: `text-xs`, `text-sm`, `text-base`, `tabular-nums`, `break-words`
- Elevation & motion: `shadow-card`, `motion-safe:transition-colors`, `motion-safe:animate-pulse`

## Disallowed Missing Classes (Removed)

`text-micro`, `text-purple`, `text-primary` (use `text-primary-text`), `text-section-title`, `text-body`, `focus-visible:ring-primary`.

## Print / Export Document Exception

Detached print HTML and `.xls` templates in `utils/adminMembersCouponsCsvExcel.ts` and `utils/adminMembersCouponsPrintHtml.ts` use inline document CSS hex colors because external Tailwind stylesheets are not loaded inside detached print/Excel documents.
