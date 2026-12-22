# billing_transactions — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminBillingTransactionsLedger.tsx:103`, `components/SuperadminBillingTransactionsLedger.tsx:134`, `components/SuperadminBillingTransactionsLedger.tsx:168`, `components/SuperadminBillingTransactionsSectionBoundary.tsx:48`, `components/SuperadminBillingTransactionsSkeleton.tsx:12`, `not-found.tsx:8` (+1 more) |
| `bg-danger` | `components/SuperadminBillingTransactionsLedger.tsx:126`, `components/SuperadminBillingTransactionsLedger.tsx:202`, `components/SuperadminBillingTransactionsLedger.tsx:209`, `components/SuperadminBillingTransactionsSectionBoundary.tsx:37`, `error.tsx:12` |
| `bg-input` | `components/SuperadminBillingTransactionsEmptyState.tsx:27`, `components/SuperadminBillingTransactionsLedger.tsx:115`, `components/SuperadminBillingTransactionsLedger.tsx:137`, `components/SuperadminBillingTransactionsLedger.tsx:139`, `components/SuperadminBillingTransactionsLedger.tsx:146`, `components/SuperadminBillingTransactionsLedger.tsx:153` (+3 more) |
| `bg-popover` | `components/SuperadminBillingTransactionsLedger.tsx:140`, `components/SuperadminBillingTransactionsLedger.tsx:141`, `components/SuperadminBillingTransactionsLedger.tsx:142`, `components/SuperadminBillingTransactionsLedger.tsx:143`, `components/SuperadminBillingTransactionsLedger.tsx:144`, `components/SuperadminBillingTransactionsLedger.tsx:147` (+10 more) |
| `bg-primary` | `components/SuperadminBillingTransactionsEmptyState.tsx:18`, `components/SuperadminBillingTransactionsLedger.tsx:95`, `components/SuperadminBillingTransactionsLedger.tsx:119`, `error.tsx:21`, `not-found.tsx:12` |
| `bg-skeleton-base` | `components/SuperadminBillingTransactionsSkeleton.tsx:9`, `components/SuperadminBillingTransactionsSkeleton.tsx:10`, `components/SuperadminBillingTransactionsSkeleton.tsx:11`, `components/SuperadminBillingTransactionsSkeleton.tsx:14` |
| `bg-success` | `components/SuperadminBillingTransactionsLedger.tsx:108`, `components/SuperadminBillingTransactionsLedger.tsx:109`, `components/SuperadminBillingTransactionsLedger.tsx:202` |
| `bg-surface` | `components/SuperadminBillingTransactionsEmptyState.tsx:27`, `components/SuperadminBillingTransactionsLedger.tsx:92`, `components/SuperadminBillingTransactionsLedger.tsx:98`, `components/SuperadminBillingTransactionsLedger.tsx:115`, `components/SuperadminBillingTransactionsLedger.tsx:119`, `components/SuperadminBillingTransactionsLedger.tsx:161` (+7 more) |
| `bg-warning` | `components/SuperadminBillingTransactionsLedger.tsx:202` |
| `border-border` | `components/SuperadminBillingTransactionsEmptyState.tsx:18`, `components/SuperadminBillingTransactionsEmptyState.tsx:27`, `components/SuperadminBillingTransactionsLedger.tsx:91`, `components/SuperadminBillingTransactionsLedger.tsx:103`, `components/SuperadminBillingTransactionsLedger.tsx:108`, `components/SuperadminBillingTransactionsLedger.tsx:115` (+21 more) |
| `border-danger` | `components/SuperadminBillingTransactionsSectionBoundary.tsx:37`, `components/SuperadminBillingTransactionsSectionBoundary.tsx:48`, `error.tsx:12` |
| `ring-focus-ring` | `components/SuperadminBillingTransactionsLedger.tsx:137`, `components/SuperadminBillingTransactionsLedger.tsx:139`, `components/SuperadminBillingTransactionsLedger.tsx:146`, `components/SuperadminBillingTransactionsLedger.tsx:153`, `components/SuperadminBillingTransactionsPagination.tsx:36` |
| `shadow-card` | `components/SuperadminBillingTransactionsLedger.tsx:95`, `components/SuperadminBillingTransactionsLedger.tsx:103`, `components/SuperadminBillingTransactionsLedger.tsx:134`, `components/SuperadminBillingTransactionsLedger.tsx:168` |
| `text-danger-text` | `components/SuperadminBillingTransactionsLedger.tsx:126`, `components/SuperadminBillingTransactionsLedger.tsx:202`, `components/SuperadminBillingTransactionsLedger.tsx:209`, `components/SuperadminBillingTransactionsSectionBoundary.tsx:37`, `components/SuperadminBillingTransactionsSectionBoundary.tsx:42`, `components/SuperadminBillingTransactionsSectionBoundary.tsx:48` (+1 more) |
| `text-on-primary` | `components/SuperadminBillingTransactionsLedger.tsx:95`, `error.tsx:21`, `not-found.tsx:12` |
| `text-primary-text` | `components/SuperadminBillingTransactionsEmptyState.tsx:18`, `components/SuperadminBillingTransactionsLedger.tsx:106`, `components/SuperadminBillingTransactionsLedger.tsx:116`, `components/SuperadminBillingTransactionsLedger.tsx:119`, `components/SuperadminBillingTransactionsLedger.tsx:193`, `components/SuperadminBillingTransactionsLedger.tsx:213` |
| `text-success-text` | `components/SuperadminBillingTransactionsLedger.tsx:108`, `components/SuperadminBillingTransactionsLedger.tsx:200`, `components/SuperadminBillingTransactionsLedger.tsx:202` |
| `text-text-primary` | `components/SuperadminBillingTransactionsEmptyState.tsx:21`, `components/SuperadminBillingTransactionsEmptyState.tsx:27`, `components/SuperadminBillingTransactionsLedger.tsx:92`, `components/SuperadminBillingTransactionsLedger.tsx:98`, `components/SuperadminBillingTransactionsLedger.tsx:107`, `components/SuperadminBillingTransactionsLedger.tsx:115` (+32 more) |
| `text-text-secondary` | `components/SuperadminBillingTransactionsEmptyState.tsx:22`, `components/SuperadminBillingTransactionsLedger.tsx:92`, `components/SuperadminBillingTransactionsLedger.tsx:98`, `components/SuperadminBillingTransactionsLedger.tsx:112`, `components/SuperadminBillingTransactionsLedger.tsx:136`, `components/SuperadminBillingTransactionsLedger.tsx:137` (+12 more) |
| `text-warning-text` | `components/SuperadminBillingTransactionsLedger.tsx:202` |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
