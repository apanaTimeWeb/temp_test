# Members Enquiries — Theme Contract

## Ownership

The global web design system (`frontend/tailwind.config.js` and `globals.css`) defines semantic design tokens for **Tailwind CSS v3.4**. This submodule consumes those tokens without local palette overrides.

## Verified Tailwind v3 Semantic Tokens Used

- Surfaces: `bg-card`, `bg-surface-highlight`, `bg-surface-hover`, `bg-surface-zebra`, `bg-skeleton-base`, `bg-primary`, `bg-primary-subtle`, `bg-success-bg`, `bg-warning-bg`, `bg-info-bg`
- Borders & focus: `border-border`, `border-primary`, `border-success`, `border-warning`, `border-info`, `border-danger`, `focus-visible:ring-focus-ring`
- Typography colors: `text-text-primary`, `text-text-secondary`, `text-on-primary`, `text-primary-text`, `text-success-text`, `text-warning-text`, `text-info-text`, `text-danger-text`
- Typography sizes: `text-xs`, `text-sm`, `text-base`, `tabular-nums`, `break-words`
- Elevation & motion: `shadow-card`, `motion-safe:transition-colors`, `motion-safe:animate-pulse`, native `<progress>` with `accent-success`

## Disallowed Missing Classes (Removed)

`admin-dynamic-width-*`, `text-micro`, `text-primary` (use `text-primary-text`), `text-section-title`, `text-body`, `focus-visible:ring-primary`.

## Print / Export Document Exception

Detached print HTML and `.xls` templates in `utils/AdminMembersEnquiriesExportHelpers.ts` use inline document CSS hex colors because external Tailwind stylesheets are not loaded inside detached print/Excel documents.
