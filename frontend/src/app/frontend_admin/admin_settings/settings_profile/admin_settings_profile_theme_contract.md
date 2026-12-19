# Admin Settings — Profile (`settings_profile`) Theme Contract

## Token Mapping (Tailwind v3.4 `frontend/tailwind.config.js`)
| Semantic Role | Approved Token(s) | Forbidden Legacy Token(s) |
|---|---|---|
| Surfaces | `bg-card`, `bg-surface-highlight`, `bg-surface-hover`, `bg-surface-zebra`, `bg-input`, `bg-primary-subtle` | raw hex, arbitrary bg colors |
| Borders | `border-border`, `border-border-focus`, `border-success`, `border-danger`, `border-warning`, `border-info` | `border-border-input` |
| Text | `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-success-text`, `text-danger-text`, `text-warning-text`, `text-info-text`, `text-on-primary` | `text-primary` |
| Focus Rings | `focus:ring-border-focus`, `focus-visible:ring-border-focus` | `focus:ring-focus-ring`, `focus-visible:ring-primary`, `focus-visible:ring-focus-ring` |
| Typography | `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl`, `text-2xl`, `text-3xl` | `text-micro`, `text-caption`, `text-body`, `text-section-title` |
| Motion | `motion-safe:transition-colors`, `motion-safe:transition-opacity`, `motion-safe:animate-pulse`, `motion-safe:animate-spin` | unguarded transitions/animations |

## Accessibility & Contrast
- Interactive controls use `min-h-11` (44px) and `cursor-pointer`.
- Password visibility toggles expose localized `aria-label` and `aria-controls`.
- Focus rings use visible `ring-2 ring-border-focus` with `focus-visible:outline-none`.
- Error banners use `role="alert"`; loading skeletons use `role="status"` and `aria-busy="true"`.
