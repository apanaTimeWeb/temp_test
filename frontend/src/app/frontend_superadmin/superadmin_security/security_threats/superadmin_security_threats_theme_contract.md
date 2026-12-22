# security_threats — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminSecurityThreatsOperationsPanels.tsx:95`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:106`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:115`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:132`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:200`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:216` (+17 more) |
| `bg-danger` | `components/SuperadminSecurityThreatsErrorFallback.tsx:25`, `components/SuperadminSecurityThreatsErrorFallback.tsx:29`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:177`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:185`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:201`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:213` (+6 more) |
| `bg-input` | `components/SuperadminSecurityThreatsOperationsPanels.tsx:145`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:153`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:166`, `components/SuperadminSecurityThreatsPagination.tsx:46`, `components/SuperadminSecurityThreatsReportForm.tsx:59`, `components/SuperadminSecurityThreatsReportForm.tsx:67` (+3 more) |
| `bg-overlay` | `hooks/useSuperadminSecurityThreatsConfirm.ts:42`, `hooks/useSuperadminSecurityThreatsConfirm.ts:48`, `hooks/useSuperadminSecurityThreatsConfirm.ts:101` |
| `bg-primary` | `components/SuperadminSecurityThreatsErrorFallback.tsx:37`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:86`, `components/SuperadminSecurityThreatsReportForm.tsx:110`, `hooks/useSuperadminSecurityThreatsConfirm.ts:76`, `not-found.tsx:23` |
| `bg-skeleton-base` | `components/SuperadminSecurityThreatsListSkeleton.tsx:19`, `components/SuperadminSecurityThreatsListSkeleton.tsx:21`, `components/SuperadminSecurityThreatsListSkeleton.tsx:23`, `components/SuperadminSecurityThreatsListSkeleton.tsx:25` |
| `bg-surface` | `components/SuperadminSecurityThreatsOperationsPanels.tsx:95`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:106`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:115`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:194`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:241`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:251` (+12 more) |
| `border-border` | `components/SuperadminSecurityThreatsErrorFallback.tsx:25`, `components/SuperadminSecurityThreatsErrorFallback.tsx:29`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:71`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:95`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:106`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:115` (+36 more) |
| `border-danger` | `components/SuperadminSecurityThreatsOperationsPanels.tsx:177`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:185`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:201`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:213`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:228`, `components/SuperadminSecurityThreatsPageClient.tsx:76` (+4 more) |
| `border-primary` | `components/SuperadminSecurityThreatsOperationsPanels.tsx:86` |
| `shadow-card` | `components/SuperadminSecurityThreatsOperationsPanels.tsx:194`, `components/SuperadminSecurityThreatsPageClient.tsx:73`, `components/SuperadminSecurityThreatsPageClient.tsx:171` |
| `shadow-dialog` | `hooks/useSuperadminSecurityThreatsConfirm.ts:42`, `hooks/useSuperadminSecurityThreatsConfirm.ts:48` |
| `text-danger-text` | `components/SuperadminSecurityThreatsErrorFallback.tsx:29`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:74`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:177`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:185`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:201`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:213` (+8 more) |
| `text-on-danger` | `hooks/useSuperadminSecurityThreatsConfirm.ts:75` |
| `text-on-primary` | `components/SuperadminSecurityThreatsErrorFallback.tsx:37`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:86`, `components/SuperadminSecurityThreatsReportForm.tsx:110`, `hooks/useSuperadminSecurityThreatsConfirm.ts:76`, `not-found.tsx:23` |
| `text-primary-text` | `components/SuperadminSecurityThreatsEmptyState.tsx:17` |
| `text-secondary` | `components/SuperadminSecurityThreatsEmptyState.tsx:16`, `page.tsx:19` |
| `text-text-primary` | `components/SuperadminSecurityThreatsErrorFallback.tsx:32`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:73`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:95`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:106`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:115`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:145` (+31 more) |
| `text-text-secondary` | `components/SuperadminSecurityThreatsErrorFallback.tsx:33`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:77`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:95`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:106`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:115`, `components/SuperadminSecurityThreatsOperationsPanels.tsx:136` (+23 more) |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
