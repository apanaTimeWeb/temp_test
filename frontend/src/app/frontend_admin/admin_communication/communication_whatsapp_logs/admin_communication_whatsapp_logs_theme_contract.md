# admin_communication_whatsapp_logs — Theme Contract

## Verified Tailwind v3.4 semantic tokens (`frontend/tailwind.config.js`)
- Surfaces & cards: `bg-card`, `bg-surface`, `bg-surface-hover`, `bg-input`, `bg-overlay`, `bg-skeleton-base`
- Borders & focus: `border-border`, `border-primary`, `border-info`, `border-success`, `border-warning`, `border-danger`, `ring-border-focus`
- Text: `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-on-success`, `text-info-text`, `text-success-text`, `text-warning-text`, `text-danger-text`
- Status backgrounds: `bg-primary`, `bg-info-bg`, `bg-success`, `bg-success-bg`, `bg-warning-bg`, `bg-danger-bg`
- Typography scale: `text-xs`, `text-sm`, `text-base`, `text-2xl`, `text-4xl`
- Elevation: `shadow-card`, `shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-xl`, `shadow-inner`, `shadow-dialog`, `shadow-toast`

## Removed invalid token aliases (fixed)
- `border-border-input` -> `border-border`
- `focus-visible:ring-focus-ring` / `focus-visible:ring-primary` -> `focus-visible:ring-border-focus`
- `text-body` -> `text-sm`
- `text-section-title` -> `text-base`

## Documented export exception
- Standalone Excel HTML header in `utils/adminCommunicationWhatsappLogsExports.ts:51` uses inline `background:#075e54;color:#fff;` for spreadsheet export styling (no runtime UI impact).

## Responsive & Accessibility contract
- Desktop `DataGrid` inside `hidden md:block overflow-x-auto` paired with mobile card stack (`AdminCommunicationWhatsappLogsMobileCards`).
- Controls keep `min-h-11` touch targets and `focus-visible:ring-2 focus-visible:ring-border-focus`.
- Animations and transitions are gated with `motion-safe:`.
