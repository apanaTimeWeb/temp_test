# billing_revenue_reports — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminBillingOutstandingRevenueReports.tsx:96`, `components/SuperadminBillingOutstandingRevenueReports.tsx:126`, `components/SuperadminBillingOutstandingRevenueReports.tsx:131`, `components/SuperadminBillingOutstandingRevenueReports.tsx:136`, `components/SuperadminBillingOutstandingRevenueReports.tsx:141`, `components/SuperadminBillingOutstandingRevenueReports.tsx:148` (+5 more) |
| `bg-danger` | `components/SuperadminBillingOutstandingRevenueReports.tsx:101`, `components/SuperadminBillingOutstandingRevenueReports.tsx:119`, `components/SuperadminBillingOutstandingRevenueReports.tsx:203`, `components/SuperadminBillingRevenueReportsSectionBoundary.tsx:37`, `error.tsx:12`, `hooks/useSuperadminBillingRevenueReportsConfirm.ts:51` |
| `bg-input` | `components/SuperadminBillingOutstandingRevenueReports.tsx:108`, `components/SuperadminBillingOutstandingRevenueReports.tsx:149`, `components/SuperadminBillingOutstandingRevenueReports.tsx:156`, `components/SuperadminBillingRevenueReportsEmptyState.tsx:24`, `components/SuperadminBillingRevenueReportsPagination.tsx:33`, `components/SuperadminBillingRevenueReportsPagination.tsx:41` (+2 more) |
| `bg-overlay` | `hooks/useSuperadminBillingRevenueReportsConfirm.ts:27` |
| `bg-popover` | `components/SuperadminBillingOutstandingRevenueReports.tsx:150`, `components/SuperadminBillingOutstandingRevenueReports.tsx:151`, `components/SuperadminBillingOutstandingRevenueReports.tsx:152`, `components/SuperadminBillingOutstandingRevenueReports.tsx:153`, `components/SuperadminBillingOutstandingRevenueReports.tsx:154`, `components/SuperadminBillingOutstandingRevenueReports.tsx:157` (+4 more) |
| `bg-primary` | `components/SuperadminBillingOutstandingRevenueReports.tsx:91`, `components/SuperadminBillingOutstandingRevenueReports.tsx:112`, `components/SuperadminBillingOutstandingRevenueReports.tsx:214`, `components/SuperadminBillingRevenueReportsEmptyState.tsx:18`, `error.tsx:18`, `hooks/useSuperadminBillingRevenueReportsConfirm.ts:52` (+1 more) |
| `bg-skeleton-base` | `components/SuperadminBillingRevenueReportsSkeleton.tsx:10`, `components/SuperadminBillingRevenueReportsSkeleton.tsx:11`, `components/SuperadminBillingRevenueReportsSkeleton.tsx:14`, `components/SuperadminBillingRevenueReportsSkeleton.tsx:19` |
| `bg-surface` | `components/SuperadminBillingOutstandingRevenueReports.tsx:85`, `components/SuperadminBillingOutstandingRevenueReports.tsx:88`, `components/SuperadminBillingOutstandingRevenueReports.tsx:108`, `components/SuperadminBillingOutstandingRevenueReports.tsx:112`, `components/SuperadminBillingOutstandingRevenueReports.tsx:163`, `components/SuperadminBillingOutstandingRevenueReports.tsx:171` (+9 more) |
| `bg-warning` | `components/SuperadminBillingOutstandingRevenueReports.tsx:203`, `components/SuperadminBillingOutstandingRevenueReports.tsx:217` |
| `border-border` | `components/SuperadminBillingOutstandingRevenueReports.tsx:84`, `components/SuperadminBillingOutstandingRevenueReports.tsx:96`, `components/SuperadminBillingOutstandingRevenueReports.tsx:101`, `components/SuperadminBillingOutstandingRevenueReports.tsx:108`, `components/SuperadminBillingOutstandingRevenueReports.tsx:112`, `components/SuperadminBillingOutstandingRevenueReports.tsx:119` (+27 more) |
| `border-danger` | `components/SuperadminBillingRevenueReportsSectionBoundary.tsx:37`, `components/SuperadminBillingRevenueReportsSectionBoundary.tsx:45`, `error.tsx:12` |
| `ring-focus-ring` | `components/SuperadminBillingOutstandingRevenueReports.tsx:149`, `components/SuperadminBillingOutstandingRevenueReports.tsx:156`, `components/SuperadminBillingRevenueReportsPagination.tsx:33` |
| `shadow-card` | `components/SuperadminBillingOutstandingRevenueReports.tsx:91`, `components/SuperadminBillingOutstandingRevenueReports.tsx:96`, `components/SuperadminBillingOutstandingRevenueReports.tsx:126`, `components/SuperadminBillingOutstandingRevenueReports.tsx:131`, `components/SuperadminBillingOutstandingRevenueReports.tsx:136`, `components/SuperadminBillingOutstandingRevenueReports.tsx:141` (+2 more) |
| `shadow-dialog` | `hooks/useSuperadminBillingRevenueReportsConfirm.ts:27` |
| `text-danger-text` | `components/SuperadminBillingOutstandingRevenueReports.tsx:101`, `components/SuperadminBillingOutstandingRevenueReports.tsx:119`, `components/SuperadminBillingOutstandingRevenueReports.tsx:143`, `components/SuperadminBillingOutstandingRevenueReports.tsx:144`, `components/SuperadminBillingOutstandingRevenueReports.tsx:173`, `components/SuperadminBillingOutstandingRevenueReports.tsx:203` (+5 more) |
| `text-on-danger` | `hooks/useSuperadminBillingRevenueReportsConfirm.ts:51` |
| `text-on-primary` | `components/SuperadminBillingOutstandingRevenueReports.tsx:91`, `error.tsx:18`, `hooks/useSuperadminBillingRevenueReportsConfirm.ts:52`, `not-found.tsx:11` |
| `text-primary-text` | `components/SuperadminBillingOutstandingRevenueReports.tsx:99`, `components/SuperadminBillingOutstandingRevenueReports.tsx:109`, `components/SuperadminBillingOutstandingRevenueReports.tsx:112`, `components/SuperadminBillingOutstandingRevenueReports.tsx:133`, `components/SuperadminBillingOutstandingRevenueReports.tsx:201`, `components/SuperadminBillingOutstandingRevenueReports.tsx:214` (+1 more) |
| `text-success-text` | `components/SuperadminBillingOutstandingRevenueReports.tsx:128`, `components/SuperadminBillingOutstandingRevenueReports.tsx:129` |
| `text-text-primary` | `components/SuperadminBillingOutstandingRevenueReports.tsx:85`, `components/SuperadminBillingOutstandingRevenueReports.tsx:88`, `components/SuperadminBillingOutstandingRevenueReports.tsx:100`, `components/SuperadminBillingOutstandingRevenueReports.tsx:108`, `components/SuperadminBillingOutstandingRevenueReports.tsx:149`, `components/SuperadminBillingOutstandingRevenueReports.tsx:150` (+27 more) |
| `text-text-secondary` | `components/SuperadminBillingOutstandingRevenueReports.tsx:85`, `components/SuperadminBillingOutstandingRevenueReports.tsx:88`, `components/SuperadminBillingOutstandingRevenueReports.tsx:105`, `components/SuperadminBillingOutstandingRevenueReports.tsx:127`, `components/SuperadminBillingOutstandingRevenueReports.tsx:129`, `components/SuperadminBillingOutstandingRevenueReports.tsx:132` (+15 more) |
| `text-warning-text` | `components/SuperadminBillingOutstandingRevenueReports.tsx:138`, `components/SuperadminBillingOutstandingRevenueReports.tsx:203`, `components/SuperadminBillingOutstandingRevenueReports.tsx:217` |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
