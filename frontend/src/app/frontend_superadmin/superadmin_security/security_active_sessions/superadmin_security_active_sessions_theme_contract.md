# security_active_sessions — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:61`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:64`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:57`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:101`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:112`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:123` (+10 more) |
| `bg-danger` | `components/SuperadminSecurityActiveSessionsErrorFallback.tsx:25`, `components/SuperadminSecurityActiveSessionsErrorFallback.tsx:29`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:37`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:83`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:44`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:78` (+2 more) |
| `bg-info` | `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:54`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:66`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:137` |
| `bg-input` | `not-found.tsx:16` |
| `bg-overlay` | `hooks/useSuperadminSecurityActiveSessionsConfirm.ts:42`, `hooks/useSuperadminSecurityActiveSessionsConfirm.ts:48`, `hooks/useSuperadminSecurityActiveSessionsConfirm.ts:101` |
| `bg-primary` | `components/SuperadminSecurityActiveSessionsErrorFallback.tsx:37`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:61`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:82`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:104`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:162`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:173` (+4 more) |
| `bg-purple-bg` | `components/SuperadminSecurityActiveSessionsPageClient.tsx:126` |
| `bg-skeleton-base` | `components/SuperadminSecurityActiveSessionsListSkeleton.tsx:19`, `components/SuperadminSecurityActiveSessionsListSkeleton.tsx:21`, `components/SuperadminSecurityActiveSessionsListSkeleton.tsx:23`, `components/SuperadminSecurityActiveSessionsListSkeleton.tsx:25` |
| `bg-success` | `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:75`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:67`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:68`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:115` |
| `bg-surface` | `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:51`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:94`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:90`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:153`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:223`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:232` (+3 more) |
| `border-border` | `components/SuperadminSecurityActiveSessionsErrorFallback.tsx:25`, `components/SuperadminSecurityActiveSessionsErrorFallback.tsx:29`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:25`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:37`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:51`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:54` (+35 more) |
| `border-danger` | `components/SuperadminSecurityActiveSessionsSectionBoundary.tsx:40`, `components/SuperadminSecurityActiveSessionsSectionBoundary.tsx:48` |
| `shadow-card` | `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:51`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:57`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:101`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:112`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:123`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:134` (+1 more) |
| `shadow-dialog` | `hooks/useSuperadminSecurityActiveSessionsConfirm.ts:42`, `hooks/useSuperadminSecurityActiveSessionsConfirm.ts:48` |
| `text-danger-text` | `components/SuperadminSecurityActiveSessionsErrorFallback.tsx:29`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:37`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:40`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:83`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:86`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:44` (+6 more) |
| `text-info-text` | `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:54`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:66`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:67`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:137`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:141` |
| `text-on-danger` | `hooks/useSuperadminSecurityActiveSessionsConfirm.ts:75` |
| `text-on-primary` | `components/SuperadminSecurityActiveSessionsErrorFallback.tsx:37`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:162`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:173`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:184`, `hooks/useSuperadminSecurityActiveSessionsConfirm.ts:76`, `not-found.tsx:23` |
| `text-primary-text` | `components/SuperadminSecurityActiveSessionsEmptyState.tsx:17`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:28`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:59`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:61`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:61`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:82` (+3 more) |
| `text-purple-text` | `components/SuperadminSecurityActiveSessionsPageClient.tsx:126`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:130` |
| `text-secondary` | `components/SuperadminSecurityActiveSessionsEmptyState.tsx:16`, `page.tsx:19` |
| `text-success-text` | `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:75`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:76`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:67`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:115`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:119` |
| `text-text-primary` | `components/SuperadminSecurityActiveSessionsErrorFallback.tsx:32`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:27`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:58`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:59`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:64`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:64` (+13 more) |
| `text-text-secondary` | `components/SuperadminSecurityActiveSessionsErrorFallback.tsx:33`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:31`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:60`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:63`, `components/SuperadminSecurityActiveSessionsOperationsPanels.tsx:94`, `components/SuperadminSecurityActiveSessionsPageClient.tsx:72` (+18 more) |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
