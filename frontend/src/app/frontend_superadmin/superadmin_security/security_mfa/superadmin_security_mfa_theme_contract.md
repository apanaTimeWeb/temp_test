# security_mfa — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminSecurityMfaAccountsTable.tsx:77`, `components/SuperadminSecurityMfaPageClient.tsx:61`, `components/SuperadminSecurityMfaPageClient.tsx:105`, `components/SuperadminSecurityMfaPageClient.tsx:118`, `components/SuperadminSecurityMfaPageClient.tsx:131`, `components/SuperadminSecurityMfaPageClient.tsx:144` (+12 more) |
| `bg-danger` | `components/SuperadminSecurityMfaAccountsTable.tsx:103`, `components/SuperadminSecurityMfaErrorFallback.tsx:25`, `components/SuperadminSecurityMfaErrorFallback.tsx:29`, `components/SuperadminSecurityMfaPageClient.tsx:52`, `components/SuperadminSecurityMfaPageClient.tsx:82`, `components/SuperadminSecurityMfaRecoveryModal.tsx:108` (+2 more) |
| `bg-info` | `components/SuperadminSecurityMfaAccountsTable.tsx:119`, `components/SuperadminSecurityMfaPageClient.tsx:121`, `components/SuperadminSecurityMfaPolicyPanels.tsx:54`, `components/SuperadminSecurityMfaPolicyPanels.tsx:63` |
| `bg-input` | `components/SuperadminSecurityMfaAccountsTable.tsx:59`, `components/SuperadminSecurityMfaAccountsTable.tsx:66`, `components/SuperadminSecurityMfaPagination.tsx:46`, `not-found.tsx:16` |
| `bg-overlay` | `components/SuperadminSecurityMfaRecoveryModal.tsx:76`, `components/SuperadminSecurityMfaRecoveryModal.tsx:83`, `hooks/useSuperadminSecurityMfaConfirm.ts:42`, `hooks/useSuperadminSecurityMfaConfirm.ts:48`, `hooks/useSuperadminSecurityMfaConfirm.ts:101` |
| `bg-primary` | `components/SuperadminSecurityMfaAccountsTable.tsx:104`, `components/SuperadminSecurityMfaAccountsTable.tsx:132`, `components/SuperadminSecurityMfaErrorFallback.tsx:37`, `components/SuperadminSecurityMfaPolicyPanels.tsx:186`, `components/SuperadminSecurityMfaRecoveryModal.tsx:130`, `components/SuperadminSecurityMfaRecoveryModal.tsx:148` (+2 more) |
| `bg-purple-bg` | `components/SuperadminSecurityMfaPageClient.tsx:134` |
| `bg-skeleton-base` | `components/SuperadminSecurityMfaListSkeleton.tsx:19`, `components/SuperadminSecurityMfaListSkeleton.tsx:21`, `components/SuperadminSecurityMfaListSkeleton.tsx:23`, `components/SuperadminSecurityMfaListSkeleton.tsx:25` |
| `bg-success` | `components/SuperadminSecurityMfaAccountsTable.tsx:117`, `components/SuperadminSecurityMfaPageClient.tsx:65`, `components/SuperadminSecurityMfaPageClient.tsx:71`, `components/SuperadminSecurityMfaPageClient.tsx:72`, `components/SuperadminSecurityMfaPageClient.tsx:86`, `components/SuperadminSecurityMfaPageClient.tsx:108` (+4 more) |
| `bg-surface` | `components/SuperadminSecurityMfaAccountsTable.tsx:37`, `components/SuperadminSecurityMfaAccountsTable.tsx:94`, `components/SuperadminSecurityMfaPageClient.tsx:94`, `components/SuperadminSecurityMfaPagination.tsx:64`, `components/SuperadminSecurityMfaPagination.tsx:77`, `components/SuperadminSecurityMfaPolicyPanels.tsx:81` (+9 more) |
| `bg-warning` | `components/SuperadminSecurityMfaAccountsTable.tsx:120`, `components/SuperadminSecurityMfaPageClient.tsx:147`, `components/SuperadminSecurityMfaPolicyPanels.tsx:72`, `components/SuperadminSecurityMfaRecoveryCard.tsx:25`, `components/SuperadminSecurityMfaRecoveryCard.tsx:43`, `components/SuperadminSecurityMfaRecoveryModal.tsx:88` |
| `border-border` | `components/SuperadminSecurityMfaAccountsTable.tsx:37`, `components/SuperadminSecurityMfaAccountsTable.tsx:38`, `components/SuperadminSecurityMfaAccountsTable.tsx:59`, `components/SuperadminSecurityMfaAccountsTable.tsx:66`, `components/SuperadminSecurityMfaAccountsTable.tsx:77`, `components/SuperadminSecurityMfaAccountsTable.tsx:104` (+36 more) |
| `border-danger` | `components/SuperadminSecurityMfaAccountsTable.tsx:103`, `components/SuperadminSecurityMfaPageClient.tsx:52`, `components/SuperadminSecurityMfaPageClient.tsx:82`, `components/SuperadminSecurityMfaRecoveryModal.tsx:108`, `components/SuperadminSecurityMfaSectionBoundary.tsx:40`, `components/SuperadminSecurityMfaSectionBoundary.tsx:48` |
| `border-success` | `components/SuperadminSecurityMfaAccountsTable.tsx:117`, `components/SuperadminSecurityMfaPageClient.tsx:65`, `components/SuperadminSecurityMfaPageClient.tsx:71`, `components/SuperadminSecurityMfaPageClient.tsx:86`, `components/SuperadminSecurityMfaPageClient.tsx:108`, `components/SuperadminSecurityMfaPolicyPanels.tsx:45` (+7 more) |
| `border-warning` | `components/SuperadminSecurityMfaAccountsTable.tsx:120`, `components/SuperadminSecurityMfaPageClient.tsx:147`, `components/SuperadminSecurityMfaPolicyPanels.tsx:72`, `components/SuperadminSecurityMfaRecoveryCard.tsx:22`, `components/SuperadminSecurityMfaRecoveryCard.tsx:25`, `components/SuperadminSecurityMfaRecoveryCard.tsx:43` (+2 more) |
| `ring-focus-ring` | `components/SuperadminSecurityMfaAccountsTable.tsx:59` |
| `shadow-card` | `components/SuperadminSecurityMfaPageClient.tsx:61`, `components/SuperadminSecurityMfaPageClient.tsx:105`, `components/SuperadminSecurityMfaPageClient.tsx:118`, `components/SuperadminSecurityMfaPageClient.tsx:131`, `components/SuperadminSecurityMfaPageClient.tsx:144`, `components/SuperadminSecurityMfaPageClient.tsx:160` (+6 more) |
| `shadow-dialog` | `components/SuperadminSecurityMfaRecoveryModal.tsx:83`, `hooks/useSuperadminSecurityMfaConfirm.ts:42`, `hooks/useSuperadminSecurityMfaConfirm.ts:48` |
| `text-danger-text` | `components/SuperadminSecurityMfaAccountsTable.tsx:103`, `components/SuperadminSecurityMfaErrorFallback.tsx:29`, `components/SuperadminSecurityMfaPageClient.tsx:52`, `components/SuperadminSecurityMfaPageClient.tsx:82`, `components/SuperadminSecurityMfaRecoveryModal.tsx:108`, `components/SuperadminSecurityMfaSectionBoundary.tsx:40` (+2 more) |
| `text-info-text` | `components/SuperadminSecurityMfaAccountsTable.tsx:119`, `components/SuperadminSecurityMfaPageClient.tsx:121`, `components/SuperadminSecurityMfaPageClient.tsx:125`, `components/SuperadminSecurityMfaPolicyPanels.tsx:52`, `components/SuperadminSecurityMfaPolicyPanels.tsx:54`, `components/SuperadminSecurityMfaPolicyPanels.tsx:61` (+1 more) |
| `text-on-danger` | `hooks/useSuperadminSecurityMfaConfirm.ts:75` |
| `text-on-primary` | `components/SuperadminSecurityMfaAccountsTable.tsx:132`, `components/SuperadminSecurityMfaErrorFallback.tsx:37`, `components/SuperadminSecurityMfaRecoveryModal.tsx:148`, `hooks/useSuperadminSecurityMfaConfirm.ts:76`, `not-found.tsx:23` |
| `text-on-success` | `components/SuperadminSecurityMfaPolicyPanels.tsx:251` |
| `text-primary-text` | `components/SuperadminSecurityMfaAccountsTable.tsx:104`, `components/SuperadminSecurityMfaAccountsTable.tsx:132`, `components/SuperadminSecurityMfaPolicyPanels.tsx:43`, `components/SuperadminSecurityMfaPolicyPanels.tsx:170`, `components/SuperadminSecurityMfaRecoveryModal.tsx:130` |
| `text-purple-text` | `components/SuperadminSecurityMfaPageClient.tsx:134`, `components/SuperadminSecurityMfaPageClient.tsx:138` |
| `text-secondary` | `page.tsx:19` |
| `text-success-text` | `components/SuperadminSecurityMfaAccountsTable.tsx:41`, `components/SuperadminSecurityMfaAccountsTable.tsx:117`, `components/SuperadminSecurityMfaPageClient.tsx:65`, `components/SuperadminSecurityMfaPageClient.tsx:71`, `components/SuperadminSecurityMfaPageClient.tsx:86`, `components/SuperadminSecurityMfaPageClient.tsx:108` (+6 more) |
| `text-text-primary` | `components/SuperadminSecurityMfaAccountsTable.tsx:40`, `components/SuperadminSecurityMfaAccountsTable.tsx:59`, `components/SuperadminSecurityMfaAccountsTable.tsx:66`, `components/SuperadminSecurityMfaAccountsTable.tsx:76`, `components/SuperadminSecurityMfaAccountsTable.tsx:96`, `components/SuperadminSecurityMfaAccountsTable.tsx:110` (+23 more) |
| `text-text-secondary` | `components/SuperadminSecurityMfaAccountsTable.tsx:44`, `components/SuperadminSecurityMfaAccountsTable.tsx:51`, `components/SuperadminSecurityMfaAccountsTable.tsx:59`, `components/SuperadminSecurityMfaAccountsTable.tsx:77`, `components/SuperadminSecurityMfaAccountsTable.tsx:97`, `components/SuperadminSecurityMfaAccountsTable.tsx:111` (+27 more) |
| `text-warning-text` | `components/SuperadminSecurityMfaAccountsTable.tsx:120`, `components/SuperadminSecurityMfaPageClient.tsx:147`, `components/SuperadminSecurityMfaPageClient.tsx:151`, `components/SuperadminSecurityMfaPolicyPanels.tsx:70`, `components/SuperadminSecurityMfaPolicyPanels.tsx:72`, `components/SuperadminSecurityMfaRecoveryCard.tsx:25` (+2 more) |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
