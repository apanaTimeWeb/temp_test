# Admin Navigation — Sidebar (`admin_navigation_sidebar`) Theme Contract

## Token Mapping (Tailwind v3.4 `frontend/tailwind.config.js`)
| Semantic Role | Approved Token(s) | Forbidden Legacy Token(s) |
|---|---|---|
| Text | `text-text-primary`, `text-primary-text`, `text-on-primary` | `text-primary` |
| Focus Rings | `focus-visible:ring-focus-ring` (verified in `frontend/tailwind.config.js`) | `focus-visible:ring-primary` |
| Typography | `text-xs` | `text-micro` |
| Motion | `motion-safe:transition-transform`, `motion-safe:duration-slow`, `motion-safe:group-hover:scale-110` | unguarded transitions/animations |
| Nav Tints | `admin-nav-tint-*` semantic classes in `admin_navigation_sidebar_colors.ts` | raw hex colors |

## Accessibility & Contrast
- All interactive buttons, links, search input, clear button, and collapsed toggles enforce `min-h-11` (and `min-w-11` for icon buttons) with `cursor-pointer`.
- Mobile drawer implements `role="dialog"`, `aria-modal="true"`, keyboard focus trap, Escape dismiss, and connected focus restore.
