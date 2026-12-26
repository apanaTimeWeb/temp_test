# Admin Navigation — Shell (`navigation_shell`) Theme Contract

## Token Mapping (Tailwind v3.4 `frontend/tailwind.config.js`)
| Semantic Role | Approved Token(s) | Forbidden Legacy Token(s) |
|---|---|---|
| Surfaces | `bg-card`, `bg-overlay`, `bg-surface-highlight`, `bg-surface-hover`, `bg-input`, `bg-primary-subtle` | raw hex colors |
| Borders | `border-border`, `border-border-focus`, `border-danger`, `border-warning` | `border-border-input` |
| Text | `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-danger-text`, `text-warning-text`, `text-on-primary`, `text-on-danger` | `text-primary` |
| Focus Rings | `focus-visible:ring-focus-ring` (verified in `frontend/tailwind.config.js`) | `focus-visible:ring-primary` |
| Typography | `text-xs`, `text-sm`, `text-lg` | `text-micro`, `text-caption`, `text-body` |
| Motion | `motion-safe:transition-colors`, `motion-safe:transition-opacity`, `motion-safe:duration-base` | unguarded transitions |

## Accessibility & Contrast
- Interactive shell buttons, links, and dropdown triggers enforce `min-h-11` and `cursor-pointer`.
- Logout modal renders in a portal (`role="dialog"`, `aria-modal="true"`) with connected focus restoration.
