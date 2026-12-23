# superadmin_subscriptions — Domain Theme Contract

## Authority

Use `WEB_FRONTEND_UI_UX_DESIGN.md` for the global visual language and `WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md` for implementation constraints. Security/privacy and WCAG 2.2 AA take precedence over visual preference.

## Domain boundary

This domain root is a route shell and does not declare new business-specific visual tokens. Its single autonomous leaf (`subscriptions_overview`) maintains its co-located `superadmin_subscriptions_overview_theme_contract.md` enumerating the exact global semantic tokens it consumes. *(Legacy duplicate `subscriptions_active_subscribers` was merged into `subscriptions_overview` and retired.)*

## Consumption rules

- Use approved semantic Tailwind utilities mapped through the canonical global CSS theme (`bg-card`, `bg-surface`, `bg-overlay`, `bg-input`, `bg-primary`, `bg-primary-subtle`, `bg-success-bg`, `bg-warning-bg`, `bg-danger-bg`, `bg-info-bg`, `text-text-primary`, `text-text-secondary`, `text-primary-text`, `text-on-primary`, `text-success-text`, `text-warning-text`, `text-danger-text`, `text-info-text`, `border-border`, `border-border-focus`, `border-success-border`, `border-warning-border`, `border-danger-border`, `border-info-border`, `focus-visible:ring-focus-ring`).
- Do not add inline styles, arbitrary CSS-variable utility classes, or raw hex values in business UI when semantic tokens exist.
- Do not use opacity modifiers on semantic status/background classes when an explicit `-bg` or `-subtle` token exists.
- Pair solid semantic backgrounds with their corresponding `text-on-*` contrast token.
- Respect WCAG 2.2 AA, keyboard/focus requirements, responsive behavior, `min-h-11` touch targets, and `motion-safe:` reduced-motion behavior.

## Leaf contracts

- `subscriptions_overview/superadmin_subscriptions_overview_theme_contract.md`
