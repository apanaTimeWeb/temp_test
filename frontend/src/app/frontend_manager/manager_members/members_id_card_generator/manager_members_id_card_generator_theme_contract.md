# manager_members_id_card_generator — Theme Contract

## Governing source

Use `WEB_FRONTEND_UI_UX_DESIGN.md` as the visual source of truth and `WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md` as the architecture source. Do not invent token names or colors.

## Current module stylesheet inventory

- `components/manager_members_id_card_generator_styles/ManagerMembersIdCardGeneratorManager_id_card_generator.css` (converted to Tailwind v3 `var(--color-*)` tokens, `z-index: 30`, native `.mgr-idcard-progress`)
- `components/manager_members_id_card_generator_styles/ManagerMembersIdCardGeneratorThemeMonthly.css` *(print artwork palette)*
- `components/manager_members_id_card_generator_styles/ManagerMembersIdCardGeneratorThemeQuarterly.css` *(print artwork palette)*
- `components/manager_members_id_card_generator_styles/ManagerMembersIdCardGeneratorThemeHalfYearly.css` *(print artwork palette)*
- `components/manager_members_id_card_generator_styles/ManagerMembersIdCardGeneratorThemeFullYear.css` *(print artwork palette)*

## Semantic token references found in module CSS

- `--animate-duration-base`
- `--animate-duration-fast`
- `--animate-duration-slow`
- `--bg-card`
- `--bg-input`
- `--bg-page`
- `--border`
- `--danger`
- `--danger-bg`
- `--info`
- `--info-text`
- `--overlay-backdrop`
- `--primary`
- `--primary-subtle`
- `--purple-text`
- `--radius-lg`
- `--success`
- `--success-bg`
- `--success-text`
- `--surface-highlight`
- `--text-disabled`
- `--text-on-primary`
- `--text-primary`
- `--text-secondary`
- `--warning-text`

## Required invariants

- Colors, spacing, radius, shadow, typography, focus, elevation and motion must use tokens defined by the supplied design system or approved Tailwind utilities.
- Do not use inline `style={{...}}`, arbitrary palette values, or locally invented CSS variables.
- Keep responsive behavior, visible focus, keyboard operability and reduced-motion behavior intact.
- Preserve official third-party brand colors only where the integration explicitly requires the brand treatment; document the exact selector and source evidence before allowing an exception.
- Keep module CSS inside `components/manager_members_id_card_generator_styles/`; do not import feature styles from role-wide business buckets. This is a module-local placement rule; naming, isolation and token semantics follow the canonical architecture and design-system documents.
- A static token scan is not visual proof. Browser checks across supported viewport sizes and themes remain `DEFERRED_TO_HOST_RUNTIME` until executed.

## Verification status

- CSS file location: checked by the source inventory.
- Token names: listed from CSS `var()` references only; names are not asserted as valid unless defined in the supplied design system/host tokens.
- Visual/runtime compliance: `DEFERRED_TO_HOST_RUNTIME`.


## Autonomous Submodule Boundary

- Owning terminal submodule: `members_id_card_generator/`.
- This document is scoped to the `members_id_card_generator` primary route and its current supplied behavior.
- Sibling submodules must not be imported or used as shared runtime dependencies. Duplicate small helpers locally when needed.
- API operations not supported by the supplied contract remain disabled or explicitly blocked; no endpoint is inferred.


## V2.11 Theme Consumption Audit

- Canonical visual/token requirements are defined by `WEB_FRONTEND_UI_UX_DESIGN.md` (Color Palette, Theme Implementation Architecture, Exact Semantic Token Mapping, Typography, and Accessibility); architectural ownership follows `WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md`. This module contract records only its current token consumption and stylesheet ownership.
- Do not invent or redefine global tokens in this file. Preserve responsive geometry and reduced-motion behavior while consuming existing tokens.
- Source token inventory is not proof of browser rendering; visual, contrast and viewport verification remain `DEFERRED_TO_HOST_RUNTIME` until executed.

## Approved print-artwork & brand-color exceptions

- The 4 plan-tier physical PVC CR-80 theme stylesheets (`ThemeMonthly.css`, `ThemeQuarterly.css`, `ThemeHalfYearly.css`, `ThemeFullYear.css`) and inline QR/barcode SVG palettes (`ManagerMembersIdCardGeneratorQrSvgs.tsx`, card front/back SVG props) intentionally retain fixed print-safe ink/metallic gradient values (`#05080F`, `#0F172A`, `#FFFFFF`, gold/rose-gold/amber metallic stops) so physical laminated cards remain scannable and visually distinct across light/dark app themes. Do not reuse these values for general app chrome UI.
- Main UI layout/modal/control chrome uses Tailwind v3 semantic host tokens (`var(--color-*)`, `z-30`, `bg-page/80`, `bg-overlay`, `text-primary-text`, `text-warning-text`, `text-success-text`, `text-danger-text`).
