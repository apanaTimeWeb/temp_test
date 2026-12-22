# manager_communication_complaints — Theme Contract

## Governing Source

- Visual source of truth: `WEB_FRONTEND_UI_UX_DESIGN.md`
- Architecture source of truth: `WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md`
- Repository styling engine: Tailwind CSS `^3.4.14`

## Module Stylesheet

- Standalone stylesheet `components/manager_communication_complaints_styles/ManagerCommunicationComplaintsManager_complaints.css` **removed** (zero `.css` files, zero `.communication-theme` / `.mc-*` references).
- All 7 view components migrated directly to native Tailwind v3 semantic token utilities.

## Semantic Tokens Consumed

- Surfaces & Borders: `bg-card`, `bg-surface`, `bg-surface-hover`, `bg-overlay`, `border-border`, `border-border-focus`
- Text: `text-text-primary`, `text-text-secondary`, `text-on-primary`
- Brand & Status: `bg-primary`, `bg-success-bg`/`text-success-text`, `bg-danger-bg`/`text-danger-text`, `bg-warning-bg`/`text-warning-text`
- Elevation & Focus: `shadow-card`, `shadow-dialog`, `focus:border-border-focus`
- Motion & Touch: `motion-safe:transition-colors`, `motion-safe:animate-spin`, `min-h-11` (44px)
- Z-index Scale: sticky table header `z-10`, modals `z-30`

## Invariants

- Zero raw hex/rgb/rgba literals, zero Tailwind v4 functions (`theme(--...)`, `@theme inline`, `color-mix()`), zero `z-50` modals.
- Responsive mobile card stack (`md:hidden`) and sticky desktop table (`hidden md:block`).
- Visual/browser runtime check across viewports and themes remains `DEFERRED_TO_HOST_RUNTIME`.
