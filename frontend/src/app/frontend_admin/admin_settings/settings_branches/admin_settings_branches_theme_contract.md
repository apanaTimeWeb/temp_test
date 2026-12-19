# Admin Settings — Branches (`settings_branches`) Theme Contract

## Token Mapping (Tailwind v3.4 `frontend/tailwind.config.js`)
| Semantic Role | Approved Token(s) | Forbidden Legacy Token(s) |
|---|---|---|
| Surfaces | `bg-card`, `bg-surface-highlight`, `bg-surface-hover`, `bg-overlay`, `bg-input` | raw hex, arbitrary bg colors |
| Borders | `border-border`, `border-border-focus`, `border-success`, `border-danger` | `border-border-input` |
| Text | `text-text-primary`, `text-text-secondary`, `text-text-disabled`, `text-primary-text`, `text-success-text`, `text-danger-text`, `text-on-primary` | `text-primary` |
| Focus Rings | `focus:ring-border-focus`, `focus-visible:ring-border-focus` | `focus:ring-primary`, `focus-visible:ring-primary`, `focus-visible:ring-focus-ring` |
| Typography | `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-2xl`, `sm:text-3xl` | `text-micro`, `text-caption`, `text-body`, `text-section-title` |
| Primary Actions | `bg-primary`, `hover:bg-primary-hover`, `text-on-primary`, `bg-primary-subtle` | raw hex |
| Motion | `motion-safe:transition-colors`, `motion-safe:transition-opacity`, `motion-safe:animate-pulse` | unguarded transitions/pulse |

## Accessibility & Contrast
- Interactive controls use `min-h-11` (44px) and `cursor-pointer` where clickable.
- Focus rings use visible `ring-2 ring-border-focus` with `focus-visible:outline-none`.
- Error banners use `role="alert"`; loading skeletons use `role="status"` and `aria-busy="true"`; empty/not-found states provide accessible landmarks and localized copy.
