# manager_members_referral_bonus — Theme Contract

# manager_members_referral_bonus — Theme Contract

# manager_referral_bonus — Theme Portability Contract

## Governing source

Use `WEB_FRONTEND_UI_UX_DESIGN.md` as the visual source of truth and `WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md` as the architecture source. Do not invent token names or colors.

## Current module stylesheet inventory

- `components/manager_members_referral_bonus_styles/ManagerMembersReferralBonusManager_referral_bonus.css`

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
- Keep module CSS inside `{n}_components/{n}_styles/`; do not import feature styles from role-wide business buckets.
- A static token scan is not visual proof. Browser checks across supported viewport sizes and themes remain `DEFERRED_TO_HOST_RUNTIME` until executed.

## Verification status

- CSS file location: checked by the source inventory.
- Token names: listed from CSS `var()` references only; names are not asserted as valid unless defined in the supplied design system/host tokens.
- Visual/runtime compliance: `DEFERRED_TO_HOST_RUNTIME`.


## Autonomous Submodule Boundary

- Owning terminal submodule: `manager_members_referral_bonus/`.
- This document is scoped to the `manager_referral_bonus` primary route and its current supplied behavior.
- Sibling submodules must not be imported or used as shared runtime dependencies. Duplicate small helpers locally when needed.
- API operations not supported by the supplied contract remain disabled or explicitly blocked; no endpoint is inferred.


## V2.11 Theme Consumption Audit

- `ManagerMembersReferralBonusManager_referral_bonus.css` uses pure Tailwind v3 semantic host tokens (`var(--color-*)`, `var(--shadow-card)`, `var(--shadow-dialog)`) with zero hardcoded hex or `rgba()` literals.
- All 3 modals (`AddModal`, `ApplyRenewalModal`, `DeleteModal`) use Layer 3 (`z-30`, `bg-page/80`, `bg-overlay`) with Escape dismissal, opener focus restoration, and `min-h-11` targets.
- Undefined classes (`border-warning-border`, `border-success-border`, `shadow-xs`, `text-micro`) replaced with defined host tokens.
- Theme compliance is source-audited; browser visual regression is `DEFERRED_TO_HOST_RUNTIME`.


## V2.11 Theme Consumption Audit

- `ManagerMembersReferralBonusManager_referral_bonus.css` uses pure Tailwind v3 semantic host tokens (`var(--color-*)`, `var(--shadow-card)`, `var(--shadow-dialog)`) with zero hardcoded hex or `rgba()` literals.
- All 3 modals (`AddModal`, `ApplyRenewalModal`, `DeleteModal`) use Layer 3 (`z-30`, `bg-page/80`, `bg-overlay`) with Escape dismissal, opener focus restoration, and `min-h-11` targets.
- Undefined classes (`border-warning-border`, `border-success-border`, `shadow-xs`, `text-micro`) replaced with defined host tokens.
- Theme compliance is source-audited; browser visual regression is `DEFERRED_TO_HOST_RUNTIME`.
