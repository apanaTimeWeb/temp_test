# manager_members_enquiries — Theme Contract

## Governing Source
- Host tokens: `frontend/src/app/globals.css` & `frontend/tailwind.config.js` (Tailwind CSS `^3.4.14`).
- Visual authority: `WEB_FRONTEND_UI_UX_DESIGN.md`.

## Stylesheet Inventory
- `components/manager_members_enquiries_styles/ManagerMembersEnquiriesManager_enquiries.css`

## Compliance Invariants
- All `theme(--...)`, `color-mix()`, and `rgba()` converted to host `var(--color-*)` tokens.
- Zero `z-index: 50` / `z-50` modal shells; Elevation Layer 3 (`z-30`, `bg-page/80`, `bg-overlay`) applied across `AddPage`, `BulkWhatsAppModal`, `LostReasonModal`, and `useManagerMembersEnquiriesConfirm`.
- Undefined `accent-*` & `text-destructive` replaced with `primary-*` & `text-danger-text`.
- Live visual/browser theme regression: `DEFERRED_TO_HOST_RUNTIME`.
