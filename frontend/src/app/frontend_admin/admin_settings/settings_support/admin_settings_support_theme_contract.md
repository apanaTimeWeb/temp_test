# Admin Settings — Support (`settings_support`) Theme Contract

## Token Mapping (Tailwind v3.4 `frontend/tailwind.config.js`)
| Semantic Role | Approved Token(s) | Forbidden Legacy Token(s) |
|---|---|---|
| Surfaces | `bg-card`, `bg-surface-highlight`, `bg-surface-hover`, `bg-input`, `bg-overlay`, `bg-primary-subtle` | raw hex, arbitrary bg colors |
| Borders | `border-border`, `border-border-focus`, `border-success`, `border-danger`, `border-warning`, `border-info` | `border-border-input` |
| Text | `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-success-text`, `text-danger-text`, `text-warning-text`, `text-info-text`, `text-on-primary`, `text-on-danger` | `text-primary` |
| Focus Rings | `focus:ring-focus-ring`, `focus-visible:ring-focus-ring` | `focus:ring-primary`, `focus-visible:ring-primary`, `focus-visible:ring-border-focus` |
| Typography | `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-2xl`, `sm:text-3xl` | `text-micro`, `text-body`, `text-section-title` |
| Motion | `motion-safe:transition-colors`, `motion-safe:transition-opacity`, `motion-safe:transition-shadow`, `motion-safe:transition-transform`, `motion-safe:animate-pulse` | unguarded transitions/animations |

## Accessibility & Contrast
- Interactive controls use `min-h-11` (44px) and `cursor-pointer`.
- Error banners use `role="alert"`; loading skeletons use `role="status"` and `aria-busy="true"`.
