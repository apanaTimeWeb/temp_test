# Public Auth Sign In — Theme Contract

Canonical source: `WEB_FRONTEND_UI_UX_DESIGN.md` and host `frontend/tailwind.config.js` / `frontend/src/app/globals.css`.

Note: The repository runs Tailwind CSS v3.4.14 (`tailwind.config.js`). Semantic classes resolve to host CSS custom properties without custom feature `.css` files.

## Consumed Semantic Tokens
- **Surfaces:** `bg-page`, `bg-card`, `bg-input`, `bg-overlay-backdrop`, `bg-primary`, `bg-primary-hover`, `bg-primary-subtle`, `bg-info-bg`, `bg-success-bg`, `bg-danger-bg`, `bg-skeleton-base`, `bg-social-whatsapp`.
- **Text:** `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-info-text`, `text-success-text`, `text-danger-text`.
- **Borders & Focus:** `border-border`, `border-border-input`, `border-info`, `border-success`, `border-danger`, `ring-focus-ring`.
- **Elevation & Z-Index:** `shadow-card`, `shadow-dialog`, `z-10` (content panels), `z-30` (`PublicAuthSignInBlockerOverlay`).
- **Motion:** `motion-safe:transition-colors`, `motion-safe:transition-opacity`, `motion-safe:duration-fast`, `motion-safe:animate-pulse`, `motion-safe:animate-spin`, `motion-reduce:hidden`, `motion-reduce:animate-none`.
- **Icons:** `lucide-react` (`BookOpen`, `Lock`, `Shield`, `Zap`, `Users`, `Eye`, `EyeOff`, `AlertTriangle`, `MessageCircle`, `Loader2`).

## Rules
- Zero hardcoded hex/RGB colors, zero raw Tailwind palette classes (`bg-white`, `text-black`, `bg-red-500`), zero arbitrary CSS vars (`bg-[var(--...)]`), zero inline style overrides.
- All interactive controls keep `min-h-11` (`44px`) touch targets and visible keyboard focus (`focus-visible:ring-2 focus-visible:ring-focus-ring`).
