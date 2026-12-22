# settings_library_configuration — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminSettingsGeneralSettingsLibraryConfigurationNotificationsSettingsPanel.tsx:43`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationRouteSkeleton.tsx:26`, `components/SuperadminSettingsLibraryConfigRulesPanel.tsx:40`, `components/SuperadminSettingsLibraryConfigRulesPanel.tsx:80`, `components/SuperadminSettingsLibraryConfigRulesPanel.tsx:87`, `components/SuperadminSettingsLibraryConfigSectionBoundary.tsx:30` (+4 more) |
| `bg-danger` | `components/SuperadminSettingsGeneralSettingsLibraryConfigurationErrorFallback.tsx:15`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationPageClient.tsx:73`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationPageClient.tsx:79`, `components/SuperadminSettingsLibraryConfigSectionBoundary.tsx:22`, `hooks/useSuperadminSettingsGeneralSettingsLibraryConfigurationConfirm.ts:60` |
| `bg-floating` | `components/SuperadminSettingsGeneralSettingsLibraryConfigurationNavigation.tsx:23` |
| `bg-input` | `components/SuperadminSettingsGeneralSettingsLibraryConfigurationNotificationsSettingsPanel.tsx:67` |
| `bg-overlay` | `hooks/useSuperadminSettingsGeneralSettingsLibraryConfigurationConfirm.ts:27`, `hooks/useSuperadminSettingsGeneralSettingsLibraryConfigurationConfirm.ts:33`, `hooks/useSuperadminSettingsGeneralSettingsLibraryConfigurationConfirm.ts:85` |
| `bg-primary` | `components/SuperadminSettingsGeneralSettingsLibraryConfigurationNavigation.tsx:23`, `hooks/useSuperadminSettingsGeneralSettingsLibraryConfigurationConfirm.ts:61` |
| `bg-skeleton-base` | `components/SuperadminSettingsGeneralSettingsLibraryConfigurationRouteSkeleton.tsx:16`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationRouteSkeleton.tsx:17`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationRouteSkeleton.tsx:20`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationRouteSkeleton.tsx:23`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationRouteSkeleton.tsx:24`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationRouteSkeleton.tsx:29` (+1 more) |
| `bg-surface` | `components/SuperadminSettingsGeneralSettingsLibraryConfigurationRouteSkeleton.tsx:28`, `components/SuperadminSettingsLibraryConfigSectionBoundary.tsx:30`, `hooks/useSuperadminSettingsGeneralSettingsLibraryConfigurationConfirm.ts:55` |
| `bg-warning` | `components/SuperadminSettingsGeneralSettingsLibraryConfigurationPageClient.tsx:78` |
| `border-border` | `components/SuperadminSettingsGeneralSettingsLibraryConfigurationErrorFallback.tsx:15`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationNotificationsSettingsPanel.tsx:43`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationNotificationsSettingsPanel.tsx:67`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationPageClient.tsx:78`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationPageClient.tsx:79`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationRouteSkeleton.tsx:20` (+17 more) |
| `border-danger` | `components/SuperadminSettingsGeneralSettingsLibraryConfigurationPageClient.tsx:73`, `components/SuperadminSettingsLibraryConfigSectionBoundary.tsx:22`, `components/SuperadminSettingsLibraryConfigSectionBoundary.tsx:30` |
| `shadow-dialog` | `hooks/useSuperadminSettingsGeneralSettingsLibraryConfigurationConfirm.ts:27`, `hooks/useSuperadminSettingsGeneralSettingsLibraryConfigurationConfirm.ts:33` |
| `text-danger-text` | `components/SuperadminSettingsGeneralSettingsLibraryConfigurationErrorFallback.tsx:15`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationPageClient.tsx:73`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationPageClient.tsx:79`, `components/SuperadminSettingsLibraryConfigSectionBoundary.tsx:22`, `components/SuperadminSettingsLibraryConfigSectionBoundary.tsx:27`, `components/SuperadminSettingsLibraryConfigSectionBoundary.tsx:30` (+1 more) |
| `text-on-danger` | `hooks/useSuperadminSettingsGeneralSettingsLibraryConfigurationConfirm.ts:60` |
| `text-on-primary` | `hooks/useSuperadminSettingsGeneralSettingsLibraryConfigurationConfirm.ts:61` |
| `text-primary-text` | `components/SuperadminSettingsLibraryConfigBrandingPanel.tsx:47` |
| `text-text-primary` | `components/SuperadminSettingsGeneralSettingsLibraryConfigurationNotificationsSettingsPanel.tsx:67`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationPageClient.tsx:61`, `components/SuperadminSettingsLibraryConfigRulesPanel.tsx:42`, `components/SuperadminSettingsLibraryConfigRulesPanel.tsx:82`, `components/SuperadminSettingsLibraryConfigRulesPanel.tsx:89`, `components/SuperadminSettingsLibraryConfigSectionBoundary.tsx:26` (+1 more) |
| `text-text-secondary` | `components/SuperadminSettingsGeneralSettingsLibraryConfigurationNavigation.tsx:21`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationNavigation.tsx:23`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationNotificationsSettingsPanel.tsx:48`, `components/SuperadminSettingsGeneralSettingsLibraryConfigurationPageClient.tsx:62`, `components/SuperadminSettingsLibraryConfigBrandingPanel.tsx:47`, `components/SuperadminSettingsLibraryConfigRulesPanel.tsx:43` (+9 more) |
| `text-warning-text` | `components/SuperadminSettingsGeneralSettingsLibraryConfigurationPageClient.tsx:78` |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
