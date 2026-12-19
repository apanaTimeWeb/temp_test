# Members Directory — Theme Contract

## Ownership

The global web design system (`frontend/tailwind.config.js` and `globals.css`) defines semantic design tokens for **Tailwind CSS v3.4**. This submodule consumes those tokens and does not define local replacement palettes.

## Verified Tailwind v3 Semantic Tokens Used

- Surfaces: `bg-card`, `bg-surface-highlight`, `bg-surface-hover`, `bg-surface-zebra`, `bg-skeleton-base`, `bg-input`, `bg-primary`, `bg-primary-subtle`, `bg-success-bg`, `bg-danger-bg`, `bg-warning-bg`, `bg-info-bg`
- Borders & focus: `border-border`, `border-primary`, `border-success`, `border-danger`, `border-border-focus`, `focus-visible:ring-focus-ring`
- Typography colors: `text-text-primary`, `text-text-secondary`, `text-on-primary`, `text-primary-text`, `text-purple-text`, `text-success-text`, `text-danger-text`, `text-warning-text`, `text-info-text`
- Typography sizes: `text-xs`, `text-sm`, `text-base`, `tabular-nums`, `break-words`
- Elevation & motion: `shadow-card`, `shadow-dialog`, `motion-safe:transition-colors`, `motion-safe:transition-opacity`, `motion-safe:animate-pulse`, native `<progress>` with `accent-success`

## Disallowed Missing Classes (Removed)

`admin-dynamic-width-*`, `text-micro`, `text-purple`, `text-primary` (use `text-primary-text`), `text-section-title`, `text-body`, `focus-visible:ring-primary`.

## Print / Export Document Exception

Standalone HTML templates generated for browser printing or `.xls` download (`adminMembersDirectoryDetailHtml.ts`, `adminMembersDirectoryRosterPrint.ts`, `adminMembersDirectorySpreadsheet.ts`) use inline document CSS hex colors because external Tailwind stylesheets are not loaded inside detached print/Excel documents.
