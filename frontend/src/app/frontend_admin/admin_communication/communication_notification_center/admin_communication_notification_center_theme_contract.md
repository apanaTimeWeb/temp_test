# admin_communication_notification_center — Theme Contract

## Verified Tailwind v3.4 semantic tokens (`frontend/tailwind.config.js`)
- Surfaces & cards: `bg-card`, `bg-surface`, `bg-surface-hover`, `bg-input`, `bg-overlay`
- Borders & focus: `border-border`, `border-primary`, `border-info`, `border-success`, `border-warning`, `border-danger`, `border-purple-text`, `ring-border-focus`
- Text: `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-on-danger`, `text-info-text`, `text-success-text`, `text-warning-text`, `text-danger-text`, `text-purple-text`
- Status backgrounds: `bg-primary`, `bg-info-bg`, `bg-success-bg`, `bg-warning-bg`, `bg-danger-bg`, `bg-danger`, `bg-purple-bg`
- Skeletons: `bg-skeleton-base`
- Typography scale: `text-xs`, `text-sm`, `text-base`, `text-2xl`, `text-3xl`, `tabular-nums`
- Elevation: `shadow-card`, `shadow-sm`, `shadow-md`, `shadow-xl`, `shadow-dialog`

## Removed invalid token aliases (fixed)
- `border-border-input` -> `border-border`
- `focus-visible:ring-focus-ring` / `focus-visible:ring-primary` -> `focus-visible:ring-border-focus`
- `text-body` -> `text-sm`
- `text-section-title` -> `text-base`
- `text-primary` (used as text) -> `text-primary-text`

## Responsive & Accessibility contract
- Flexible `sm:flex-row` / `flex-wrap` headers, filters, cards, and 1→3 column KPI grid (`grid-cols-1 sm:grid-cols-3`) prevent horizontal overflow on narrow viewports.
- All interactive controls keep `min-h-11` touch targets and `focus-visible:ring-2 focus-visible:ring-border-focus`.
- Animations (`animate-pulse`, `animate-spin`, `animate-ping`, scale/transitions) are gated with `motion-safe:`.
- State and priority indicators pair icons/text labels with semantic colors (color is never the sole indicator).
- Zero raw hex colors in source code.
