# Public Auth Theme Contract

## Global ownership
The `frontend_public_auth` domain consumes the host application's canonical semantic Tailwind v3.4.14 tokens mapped from `frontend/src/app/globals.css` (`:root` / `.dark`) via `frontend/tailwind.config.js`. It defines zero local palettes, zero standalone CSS files, zero `!important` overrides, zero hardcoded hex/RGB values, and zero opacity modifiers on semantic fills.

## Exact tokens consumed

| Token family | Exact class tokens | Purpose |
|---|---|---|
| Surface backgrounds | `bg-page`, `bg-card`, `bg-input`, `bg-header-translucent`, `bg-primary`, `bg-primary-subtle`, `bg-social-whatsapp`, `bg-danger-bg`, `bg-warning-bg`, `bg-success-bg`, `bg-surface-hover`, `bg-surface-highlight`, `bg-skeleton-base` | Page, card, inputs, sticky theme toggle, CTAs, status banners, loading skeletons |
| Text | `text-text-primary`, `text-text-secondary`, `text-text-disabled`, `text-on-primary`, `text-primary-text`, `text-danger-text`, `text-warning-text`, `text-info-text`, `text-success-text` | WCAG AA foreground copy and accessible `-text` status variants |
| Borders & Focus | `border-border`, `border-border-input`, `border-border-focus`, `border-danger`, `border-warning`, `border-success`, `ring-focus-ring` | 3:1+ input boundaries (`--color-border-input: #71717A`), validation states, and visible focus rings |
| Elevation & Layering | `shadow-card`, `shadow-popover`, `shadow-dialog`, `z-20` (top-right theme toggle) | Depth separation and z-index layering |
| Interaction & Motion | `hover:bg-primary-hover`, `motion-safe:animate-pulse`, `motion-safe:animate-spin`, `motion-safe:transition-colors`, `motion-safe:transition-all`, `motion-safe:duration-fast`, `motion-safe:duration-base`, `motion-safe:active:scale-95`, `motion-reduce:hidden` | Accessible hover, pressed, and reduced-motion-safe feedback |

## Behavioral visual contract
- Solid semantic CTAs (`bg-primary text-on-primary`, WhatsApp `bg-social-whatsapp text-on-primary`); no CTA gradients.
- Logical CSS properties (`ms-`, `pe-`, `end-`, `text-start`) across layout, inputs, and controls.
- Minimum `44×44px` (`min-h-11` / `h-11 w-11`) interactive targets on buttons, links, toggles, and OTP digit slots.
- Status feedback pairs semantic `-text` color with icon and text — never color alone.
- Fonts load via `next/font/google` (`Inter`, plus `Noto_Sans_Devanagari` for Hindi) in `layout.tsx`.

## Runtime verification note
Static token parity and contrast-token usage are verified in source. Live dark/light visual inspection across `320–1920px`, `200%` zoom, and `2×` text expansion remains deferred to host runtime when `:3000` is running.
