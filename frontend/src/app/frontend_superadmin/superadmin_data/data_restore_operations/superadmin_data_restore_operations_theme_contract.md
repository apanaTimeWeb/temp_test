# data_restore_operations — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminDataRestoreOperationsEmptyState.tsx:18`, `components/SuperadminDataRestoreOperationsMain.tsx:102`, `components/SuperadminDataRestoreOperationsMain.tsx:111`, `components/SuperadminDataRestoreOperationsMain.tsx:120`, `components/SuperadminDataRestoreOperationsPagination.tsx:64`, `components/SuperadminDataRestoreOperationsPagination.tsx:77` (+10 more) |
| `bg-danger` | `components/SuperadminDataRestoreOperationsMain.tsx:57`, `components/SuperadminDataRestoreOperationsMain.tsx:68`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:101`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:208`, `components/SuperadminDataRestoreOperationsSectionBoundary.tsx:40`, `components/SuperadminDataRestoreOperationsSnapshotsTable.tsx:244` (+2 more) |
| `bg-info` | `components/SuperadminDataRestoreOperationsEmptyState.tsx:19`, `components/SuperadminDataRestoreOperationsSandboxDrillCard.tsx:34`, `components/SuperadminDataRestoreOperationsSnapshotsTable.tsx:235` |
| `bg-input` | `components/SuperadminDataRestoreOperationsPagination.tsx:46`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:166`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:181`, `components/SuperadminDataRestoreOperationsSnapshotsTable.tsx:128`, `not-found.tsx:9` |
| `bg-overlay` | `components/SuperadminDataRestoreOperationsRestoreModal.tsx:94`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:99` |
| `bg-primary` | `components/SuperadminDataRestoreOperationsSandboxDrillCard.tsx:51`, `error.tsx:30`, `not-found.tsx:20` |
| `bg-skeleton-base` | `components/SuperadminDataRestoreOperationsSkeleton.tsx:19`, `components/SuperadminDataRestoreOperationsSkeleton.tsx:25`, `components/SuperadminDataRestoreOperationsSkeleton.tsx:26`, `components/SuperadminDataRestoreOperationsSkeleton.tsx:28`, `components/SuperadminDataRestoreOperationsSkeleton.tsx:32`, `components/SuperadminDataRestoreOperationsSkeleton.tsx:40` (+2 more) |
| `bg-success` | `components/SuperadminDataRestoreOperationsRestoreModal.tsx:191`, `components/SuperadminDataRestoreOperationsSnapshotsTable.tsx:171`, `components/SuperadminDataRestoreOperationsSnapshotsTable.tsx:216`, `components/SuperadminDataRestoreOperationsTenantIsolationBanner.tsx:23` |
| `bg-surface` | `components/SuperadminDataRestoreOperationsEmptyState.tsx:31`, `components/SuperadminDataRestoreOperationsMain.tsx:93`, `components/SuperadminDataRestoreOperationsPagination.tsx:34`, `components/SuperadminDataRestoreOperationsPagination.tsx:64`, `components/SuperadminDataRestoreOperationsPagination.tsx:77`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:119` (+12 more) |
| `bg-warning` | `components/SuperadminDataRestoreOperationsSnapshotsTable.tsx:221` |
| `border-border` | `components/SuperadminDataRestoreOperationsEmptyState.tsx:18`, `components/SuperadminDataRestoreOperationsEmptyState.tsx:31`, `components/SuperadminDataRestoreOperationsMain.tsx:57`, `components/SuperadminDataRestoreOperationsMain.tsx:93`, `components/SuperadminDataRestoreOperationsMain.tsx:102`, `components/SuperadminDataRestoreOperationsMain.tsx:111` (+37 more) |
| `border-danger` | `components/SuperadminDataRestoreOperationsSectionBoundary.tsx:40`, `components/SuperadminDataRestoreOperationsSectionBoundary.tsx:48` |
| `ring-focus-ring` | `components/SuperadminDataRestoreOperationsEmptyState.tsx:31`, `components/SuperadminDataRestoreOperationsMain.tsx:68`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:119`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:166`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:181`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:201` (+3 more) |
| `shadow-card` | `components/SuperadminDataRestoreOperationsMain.tsx:102`, `components/SuperadminDataRestoreOperationsMain.tsx:111`, `components/SuperadminDataRestoreOperationsMain.tsx:120`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:208`, `components/SuperadminDataRestoreOperationsSandboxDrillCard.tsx:31`, `components/SuperadminDataRestoreOperationsSandboxDrillCard.tsx:51` (+2 more) |
| `shadow-dialog` | `components/SuperadminDataRestoreOperationsRestoreModal.tsx:99` |
| `text-danger-text` | `components/SuperadminDataRestoreOperationsMain.tsx:57`, `components/SuperadminDataRestoreOperationsMain.tsx:60`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:103`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:107`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:110`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:169` (+7 more) |
| `text-info-text` | `components/SuperadminDataRestoreOperationsEmptyState.tsx:19`, `components/SuperadminDataRestoreOperationsMain.tsx:105`, `components/SuperadminDataRestoreOperationsSandboxDrillCard.tsx:34`, `components/SuperadminDataRestoreOperationsSnapshotsTable.tsx:156`, `components/SuperadminDataRestoreOperationsSnapshotsTable.tsx:235` |
| `text-on-danger` | `components/SuperadminDataRestoreOperationsMain.tsx:68`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:208` |
| `text-on-primary` | `components/SuperadminDataRestoreOperationsSandboxDrillCard.tsx:51`, `error.tsx:30`, `not-found.tsx:20` |
| `text-success-text` | `components/SuperadminDataRestoreOperationsMain.tsx:114`, `components/SuperadminDataRestoreOperationsMain.tsx:123`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:191`, `components/SuperadminDataRestoreOperationsRestoreModal.tsx:192`, `components/SuperadminDataRestoreOperationsSandboxDrillCard.tsx:66`, `components/SuperadminDataRestoreOperationsSandboxDrillCard.tsx:95` (+8 more) |
| `text-text-primary` | `components/SuperadminDataRestoreOperationsEmptyState.tsx:22`, `components/SuperadminDataRestoreOperationsEmptyState.tsx:31`, `components/SuperadminDataRestoreOperationsMain.tsx:84`, `components/SuperadminDataRestoreOperationsMain.tsx:93`, `components/SuperadminDataRestoreOperationsMain.tsx:107`, `components/SuperadminDataRestoreOperationsMain.tsx:116` (+31 more) |
| `text-text-secondary` | `components/SuperadminDataRestoreOperationsEmptyState.tsx:25`, `components/SuperadminDataRestoreOperationsMain.tsx:85`, `components/SuperadminDataRestoreOperationsMain.tsx:103`, `components/SuperadminDataRestoreOperationsMain.tsx:112`, `components/SuperadminDataRestoreOperationsMain.tsx:121`, `components/SuperadminDataRestoreOperationsPagination.tsx:34` (+32 more) |
| `text-warning-text` | `components/SuperadminDataRestoreOperationsSandboxDrillCard.tsx:71`, `components/SuperadminDataRestoreOperationsSandboxDrillCard.tsx:109`, `components/SuperadminDataRestoreOperationsSnapshotsTable.tsx:221` |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
