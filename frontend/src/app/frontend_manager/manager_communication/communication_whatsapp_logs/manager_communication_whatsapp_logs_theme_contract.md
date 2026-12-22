# manager_communication_whatsapp_logs — Theme Contract

## Governing Source

- Visual source of truth: `WEB_FRONTEND_UI_UX_DESIGN.md`
- Architecture source of truth: `WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md`
- Repository styling engine: Tailwind CSS `^3.4.14`

## Module Styling

- Standalone CSS removed (`ManagerCommunicationWhatsappLogsManager_whatsapp_logs.css` deleted on 2026-12-21); all views consume native Tailwind CSS v3.4.14 semantic classes directly.

## Semantic Tokens Consumed

- Surfaces & Borders: `bg-card`, `bg-surface`, `bg-surface-hover`, `bg-overlay`, `border-border`, `border-border-focus`
- Text: `text-text-primary`, `text-text-secondary`, `text-on-primary`
- Status Pairs: `bg-success-bg`/`text-success-text`, `bg-info-bg`/`text-info-text`, `bg-warning-bg`/`text-warning-text`, `bg-danger-bg`/`text-danger-text`
- WhatsApp Bubble: `bg-surface`, `bg-success-bg`, `border-success`, `text-text-primary`, `text-text-secondary`, `text-info-text`
- Elevation, Motion, Touch & Z-index: `shadow-card`, `shadow-dialog`, `motion-safe:transition-colors`, `min-h-11`, sticky `thead z-10`, dialog `z-30`

## Invariants

- Zero raw hex/rgb/rgba literals, zero Tailwind v4 functions, zero opacity hacks (`bg-danger-bg/60`).
- Responsive mobile card stack (`md:hidden`) and sticky desktop table (`hidden md:block`).
- Visual/browser runtime check across viewports and themes remains `DEFERRED_TO_HOST_RUNTIME`.
