# plans_promotions — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminPlansPromotionsCampaignList.tsx:54`, `components/SuperadminPlansPromotionsErrorFallback.tsx:23`, `components/SuperadminPlansPromotionsKpiGrid.tsx:42`, `components/SuperadminPlansPromotionsKpiGrid.tsx:61`, `components/SuperadminPlansPromotionsKpiGrid.tsx:77`, `components/SuperadminPlansPromotionsKpiGrid.tsx:97` (+6 more) |
| `bg-danger` | `components/SuperadminPlansPromotionsCampaignList.tsx:98`, `components/SuperadminPlansPromotionsCampaignList.tsx:158`, `components/SuperadminPlansPromotionsCampaignList.tsx:183`, `components/SuperadminPlansPromotionsErrorFallback.tsx:25`, `components/SuperadminPlansPromotionsErrorFallback.tsx:33`, `components/SuperadminPlansPromotionsKpiGrid.tsx:103` (+4 more) |
| `bg-info` | `components/SuperadminPlansPromotionsKpiGrid.tsx:80`, `components/SuperadminPlansPromotionsKpiGrid.tsx:86`, `not-found.tsx:16` |
| `bg-input` | `components/SuperadminPlansPromotionsCampaignList.tsx:72`, `components/SuperadminPlansPromotionsCreateModal.tsx:25` |
| `bg-overlay` | `components/SuperadminPlansPromotionsCreateModal.tsx:46`, `components/SuperadminPlansPromotionsCreateModal.tsx:53`, `hooks/useSuperadminPlansPromotionsConfirm.ts:42`, `hooks/useSuperadminPlansPromotionsConfirm.ts:48`, `hooks/useSuperadminPlansPromotionsConfirm.ts:101` |
| `bg-primary` | `components/SuperadminPlansPromotionsCampaignList.tsx:83`, `components/SuperadminPlansPromotionsCampaignList.tsx:170`, `components/SuperadminPlansPromotionsCreateModal.tsx:183`, `components/SuperadminPlansPromotionsEmptyState.tsx:17`, `components/SuperadminPlansPromotionsKpiGrid.tsx:64`, `components/SuperadminPlansPromotionsKpiGrid.tsx:70` (+5 more) |
| `bg-skeleton-base` | `components/SuperadminPlansPromotionsListSkeleton.tsx:19`, `components/SuperadminPlansPromotionsListSkeleton.tsx:21`, `components/SuperadminPlansPromotionsListSkeleton.tsx:23`, `components/SuperadminPlansPromotionsListSkeleton.tsx:25` |
| `bg-success` | `components/SuperadminPlansPromotionsCampaignList.tsx:57`, `components/SuperadminPlansPromotionsCampaignList.tsx:124`, `components/SuperadminPlansPromotionsCampaignList.tsx:158`, `components/SuperadminPlansPromotionsCampaignList.tsx:183`, `components/SuperadminPlansPromotionsKpiGrid.tsx:48`, `components/SuperadminPlansPromotionsKpiGrid.tsx:54` (+2 more) |
| `bg-surface` | `components/SuperadminPlansPromotionsCampaignList.tsx:84`, `components/SuperadminPlansPromotionsCampaignList.tsx:98`, `components/SuperadminPlansPromotionsCampaignList.tsx:121`, `components/SuperadminPlansPromotionsCampaignList.tsx:183`, `components/SuperadminPlansPromotionsCampaignList.tsx:210`, `components/SuperadminPlansPromotionsCampaignList.tsx:218` (+11 more) |
| `border-border` | `components/SuperadminPlansPromotionsCampaignList.tsx:54`, `components/SuperadminPlansPromotionsCampaignList.tsx:55`, `components/SuperadminPlansPromotionsCampaignList.tsx:57`, `components/SuperadminPlansPromotionsCampaignList.tsx:72`, `components/SuperadminPlansPromotionsCampaignList.tsx:83`, `components/SuperadminPlansPromotionsCampaignList.tsx:84` (+44 more) |
| `border-danger` | `components/SuperadminPlansPromotionsCampaignList.tsx:98`, `components/SuperadminPlansPromotionsKpiGrid.tsx:98`, `components/SuperadminPlansPromotionsPageClient.tsx:56`, `components/SuperadminPlansPromotionsPageClient.tsx:64`, `components/SuperadminPlansPromotionsSectionBoundary.tsx:49`, `components/SuperadminPlansPromotionsSectionBoundary.tsx:61` |
| `border-success` | `components/SuperadminPlansPromotionsKpiGrid.tsx:43`, `components/SuperadminPlansPromotionsPageClient.tsx:83` |
| `ring-focus-ring` | `components/SuperadminPlansPromotionsCampaignList.tsx:72`, `components/SuperadminPlansPromotionsCampaignList.tsx:81`, `components/SuperadminPlansPromotionsCampaignList.tsx:98`, `components/SuperadminPlansPromotionsCampaignList.tsx:170`, `components/SuperadminPlansPromotionsCampaignList.tsx:182`, `components/SuperadminPlansPromotionsCampaignList.tsx:210` (+15 more) |
| `shadow-card` | `components/SuperadminPlansPromotionsCampaignList.tsx:54`, `components/SuperadminPlansPromotionsCreateModal.tsx:183`, `components/SuperadminPlansPromotionsErrorFallback.tsx:23`, `components/SuperadminPlansPromotionsErrorFallback.tsx:33`, `components/SuperadminPlansPromotionsKpiGrid.tsx:42`, `components/SuperadminPlansPromotionsKpiGrid.tsx:61` (+7 more) |
| `shadow-dialog` | `components/SuperadminPlansPromotionsCreateModal.tsx:53`, `hooks/useSuperadminPlansPromotionsConfirm.ts:42`, `hooks/useSuperadminPlansPromotionsConfirm.ts:48` |
| `text-danger-text` | `components/SuperadminPlansPromotionsCampaignList.tsx:98`, `components/SuperadminPlansPromotionsCampaignList.tsx:158`, `components/SuperadminPlansPromotionsCampaignList.tsx:183`, `components/SuperadminPlansPromotionsCreateModal.tsx:27`, `components/SuperadminPlansPromotionsErrorFallback.tsx:25`, `components/SuperadminPlansPromotionsKpiGrid.tsx:102` (+8 more) |
| `text-info-text` | `components/SuperadminPlansPromotionsKpiGrid.tsx:79`, `components/SuperadminPlansPromotionsKpiGrid.tsx:80`, `components/SuperadminPlansPromotionsKpiGrid.tsx:86`, `not-found.tsx:16` |
| `text-on-danger` | `components/SuperadminPlansPromotionsErrorFallback.tsx:33`, `hooks/useSuperadminPlansPromotionsConfirm.ts:75` |
| `text-on-primary` | `components/SuperadminPlansPromotionsCampaignList.tsx:83`, `components/SuperadminPlansPromotionsCampaignList.tsx:170`, `components/SuperadminPlansPromotionsCreateModal.tsx:183`, `components/SuperadminPlansPromotionsPageClient.tsx:108`, `hooks/useSuperadminPlansPromotionsConfirm.ts:76`, `not-found.tsx:23` |
| `text-primary-text` | `components/SuperadminPlansPromotionsCampaignList.tsx:170`, `components/SuperadminPlansPromotionsEmptyState.tsx:17`, `components/SuperadminPlansPromotionsKpiGrid.tsx:63`, `components/SuperadminPlansPromotionsKpiGrid.tsx:64`, `components/SuperadminPlansPromotionsKpiGrid.tsx:70`, `components/SuperadminPlansPromotionsPageClient.tsx:75` (+1 more) |
| `text-secondary` | `components/SuperadminPlansPromotionsErrorFallback.tsx:30`, `hooks/useSuperadminPlansPromotionsConfirm.ts:64`, `not-found.tsx:21` |
| `text-success-text` | `components/SuperadminPlansPromotionsCampaignList.tsx:57`, `components/SuperadminPlansPromotionsCampaignList.tsx:124`, `components/SuperadminPlansPromotionsCampaignList.tsx:131`, `components/SuperadminPlansPromotionsCampaignList.tsx:158`, `components/SuperadminPlansPromotionsCampaignList.tsx:183`, `components/SuperadminPlansPromotionsCreateModal.tsx:62` (+6 more) |
| `text-text-primary` | `components/SuperadminPlansPromotionsCampaignList.tsx:60`, `components/SuperadminPlansPromotionsCampaignList.tsx:72`, `components/SuperadminPlansPromotionsCampaignList.tsx:84`, `components/SuperadminPlansPromotionsCampaignList.tsx:128`, `components/SuperadminPlansPromotionsCampaignList.tsx:136`, `components/SuperadminPlansPromotionsCampaignList.tsx:143` (+24 more) |
| `text-text-secondary` | `components/SuperadminPlansPromotionsCampaignList.tsx:64`, `components/SuperadminPlansPromotionsCampaignList.tsx:72`, `components/SuperadminPlansPromotionsCampaignList.tsx:84`, `components/SuperadminPlansPromotionsCampaignList.tsx:103`, `components/SuperadminPlansPromotionsCampaignList.tsx:129`, `components/SuperadminPlansPromotionsCampaignList.tsx:145` (+17 more) |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
