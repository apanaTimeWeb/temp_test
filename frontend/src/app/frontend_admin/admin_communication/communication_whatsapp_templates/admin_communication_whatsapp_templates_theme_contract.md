# admin_communication_whatsapp_templates — Theme Contract

## Verified Tailwind v3.4 semantic tokens (`frontend/tailwind.config.js`)
- Surfaces & cards: `bg-card`, `bg-surface`, `bg-surface-hover`, `bg-input`, `bg-overlay`, `bg-skeleton-base`
- Borders & focus: `border-border`, `border-primary`, `border-info`, `border-success`, `border-warning`, `border-danger`, `ring-primary`, `ring-border-focus`
- Text: `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-on-success`, `text-info-text`, `text-success-text`, `text-danger-text`
- Status backgrounds: `bg-primary`, `bg-info-bg`, `bg-success`, `bg-success-bg`, `bg-danger-bg`
- Typography scale: `text-xs`, `text-sm`, `text-base`, `text-xl`, `text-2xl`
- Elevation: `shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-xl`, `shadow-inner`, `shadow-dialog`, `shadow-toast`

## Removed invalid token aliases (fixed)
- `border-border-input` -> `border-border`
- `focus-visible:ring-focus-ring` / `focus-visible:ring-primary` -> `focus-visible:ring-border-focus`
- `text-body` -> `text-sm`
- `text-section-title` -> `text-base`

## Responsive & Accessibility contract
- Responsive 1→2 column template card grid (`grid-cols-1 md:grid-cols-2`), 1→3 KPI grid (`grid-cols-1 sm:grid-cols-3`), flexible toolbars/headers prevent horizontal overflow on small viewports.
- Controls keep `min-h-11` touch targets and `focus-visible:ring-2 focus-visible:ring-border-focus`.
- Animations and transitions are gated with `motion-safe:`.
- Zero raw hex colors in source code.
