# manager_communication_notification_center — Theme Contract

## Governing Source

- Visual source of truth: `WEB_FRONTEND_UI_UX_DESIGN.md`
- Architecture source of truth: `WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md`
- Repository styling engine: Tailwind CSS `^3.4.14`

## Module Stylesheet

- Standalone stylesheet `components/manager_communication_notification_center_styles/ManagerCommunicationNotificationCenterManager_notification_center.css` **removed** (zero `.css` files, zero broken `--bg-card`/`--border` CSS vars, zero `.mnc-*`/`.mgr-*` custom class references).
- All 10 UI components and `useManagerCommunicationNotificationCenterData.ts` migrated directly to native Tailwind v3 semantic token utilities (`bg-card`, `bg-surface`, `bg-input`, `border-border`, `text-text-primary`, `bg-primary`, `text-on-primary`, `print:hidden`).

## Semantic Tokens Consumed

- Surfaces & Borders: `bg-card`, `bg-surface`, `bg-surface-hover`, `bg-overlay`, `border-border`, `border-border-focus`
- Text: `text-text-primary`, `text-text-secondary`, `text-on-primary`
- Status Pairs: `bg-success-bg`/`text-success-text`, `bg-warning-bg`/`text-warning-text`, `bg-danger-bg`/`text-danger-text`, `bg-info-bg`/`text-info-text`
- Elevation & Motion: `shadow-card`, `shadow-dialog`, `motion-safe:transition-colors`, `motion-safe:animate-pulse`
- Touch & Z-index: `min-h-11` (44px), sticky table header `z-10`, modals `z-30`

## Invariants

- Zero raw hex/rgb/rgba literals, zero Tailwind v4 functions, zero opacity hacks (`bg-danger-bg/60`).
- Mobile card stack (`md:hidden`) and sticky desktop table (`hidden md:block`).
- Visual/browser runtime check across viewports and themes remains `DEFERRED_TO_HOST_RUNTIME`.
