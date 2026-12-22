# Password Recovery — Theme and Accessibility Contract

Global design system (`globals.css` + `tailwind.config.js`) is the source of truth. This submodule consumes semantic Tailwind utility classes only (zero standalone CSS, zero `!important`, zero hardcoded hex/RGB, zero opacity modifiers on semantic fills):

- **Surfaces:** `bg-page`, `bg-card`, `bg-input`, `bg-skeleton-base`
- **Brand & Actions:** `bg-primary`, `bg-primary-hover`, `bg-primary-subtle`, `text-primary-text`, `text-on-primary`
- **Typography:** `text-text-primary`, `text-text-secondary`
- **Status (Accessible Text & Fills):** `text-danger-text`, `bg-danger-bg`, `border-danger`, `bg-warning-bg`, `border-warning`, `text-success-text`, `bg-success-bg`, `border-success`
- **Borders, Focus & Elevation:** `border-border`, `border-border-input`, `border-border-focus`, `ring-focus-ring`, `shadow-card`, `shadow-popover`, `shadow-dialog`
- **Motion:** `motion-safe:animate-pulse`, `motion-safe:animate-spin`, `motion-reduce:hidden`, `motion-reduce:animate-none`, `motion-safe:transition-colors`, `motion-safe:transition-all`, `motion-safe:duration-fast`, `motion-safe:duration-base`, `motion-safe:active:scale-95`
