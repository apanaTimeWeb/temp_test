# data_backup_operations — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminDataBackupOperationsEmptyState.tsx:17`, `components/SuperadminDataBackupOperationsFullSnapshotCard.tsx:17`, `components/SuperadminDataBackupOperationsMain.tsx:106`, `components/SuperadminDataBackupOperationsPagination.tsx:64`, `components/SuperadminDataBackupOperationsPagination.tsx:77`, `components/SuperadminDataBackupOperationsScheduleModal.tsx:230` (+6 more) |
| `bg-danger` | `components/SuperadminDataBackupOperationsMain.tsx:50`, `components/SuperadminDataBackupOperationsMain.tsx:59`, `components/SuperadminDataBackupOperationsSchedulesTable.tsx:109`, `components/SuperadminDataBackupOperationsSchedulesTable.tsx:110`, `components/SuperadminDataBackupOperationsSectionBoundary.tsx:40`, `error.tsx:21` (+1 more) |
| `bg-input` | `components/SuperadminDataBackupOperationsFullBackupModal.tsx:106`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:118`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:151`, `components/SuperadminDataBackupOperationsPagination.tsx:46`, `components/SuperadminDataBackupOperationsScheduleModal.tsx:72`, `components/SuperadminDataBackupOperationsScheduleModal.tsx:143` (+6 more) |
| `bg-overlay` | `components/SuperadminDataBackupOperationsFullBackupModal.tsx:69`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:78`, `components/SuperadminDataBackupOperationsScheduleModal.tsx:107`, `components/SuperadminDataBackupOperationsScheduleModal.tsx:116` |
| `bg-primary` | `components/SuperadminDataBackupOperationsEmptyState.tsx:20`, `components/SuperadminDataBackupOperationsEmptyState.tsx:32`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:81`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:169`, `components/SuperadminDataBackupOperationsFullSnapshotCard.tsx:22`, `components/SuperadminDataBackupOperationsFullSnapshotCard.tsx:49` (+5 more) |
| `bg-purple-bg` | `not-found.tsx:9` |
| `bg-skeleton-base` | `components/SuperadminDataBackupOperationsSkeleton.tsx:11`, `components/SuperadminDataBackupOperationsSkeleton.tsx:13`, `components/SuperadminDataBackupOperationsSkeleton.tsx:14` |
| `bg-success` | `components/SuperadminDataBackupOperationsFullSnapshotCard.tsx:26`, `components/SuperadminDataBackupOperationsMain.tsx:103`, `components/SuperadminDataBackupOperationsScheduleModal.tsx:224`, `components/SuperadminDataBackupOperationsSchedulesTable.tsx:104`, `components/SuperadminDataBackupOperationsSchedulesTable.tsx:105`, `components/SuperadminDataBackupOperationsSchedulesTable.tsx:137` |
| `bg-surface` | `components/SuperadminDataBackupOperationsFullBackupModal.tsx:79`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:90`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:126`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:162`, `components/SuperadminDataBackupOperationsFullSnapshotCard.tsx:52`, `components/SuperadminDataBackupOperationsMain.tsx:94` (+14 more) |
| `bg-warning` | `components/SuperadminDataBackupOperationsMain.tsx:73`, `components/SuperadminDataBackupOperationsMain.tsx:79` |
| `border-border` | `components/SuperadminDataBackupOperationsEmptyState.tsx:17`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:78`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:79`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:106`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:118`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:126` (+43 more) |
| `border-danger` | `components/SuperadminDataBackupOperationsSectionBoundary.tsx:40`, `components/SuperadminDataBackupOperationsSectionBoundary.tsx:48` |
| `ring-focus-ring` | `components/SuperadminDataBackupOperationsScheduleModal.tsx:222`, `components/SuperadminDataBackupOperationsSchedulesTable.tsx:135` |
| `shadow-card` | `components/SuperadminDataBackupOperationsFullSnapshotCard.tsx:17`, `components/SuperadminDataBackupOperationsSchedulesTable.tsx:38` |
| `shadow-dialog` | `components/SuperadminDataBackupOperationsFullBackupModal.tsx:78`, `components/SuperadminDataBackupOperationsScheduleModal.tsx:116` |
| `text-danger-text` | `components/SuperadminDataBackupOperationsFullBackupModal.tsx:109`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:154`, `components/SuperadminDataBackupOperationsMain.tsx:50`, `components/SuperadminDataBackupOperationsMain.tsx:55`, `components/SuperadminDataBackupOperationsScheduleModal.tsx:145`, `components/SuperadminDataBackupOperationsScheduleModal.tsx:158` (+5 more) |
| `text-info-text` | `components/SuperadminDataBackupOperationsFullSnapshotCard.tsx:41` |
| `text-on-danger` | `components/SuperadminDataBackupOperationsMain.tsx:59` |
| `text-on-primary` | `components/SuperadminDataBackupOperationsEmptyState.tsx:32`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:169`, `components/SuperadminDataBackupOperationsFullSnapshotCard.tsx:49`, `components/SuperadminDataBackupOperationsMain.tsx:115`, `components/SuperadminDataBackupOperationsScheduleModal.tsx:253`, `error.tsx:37` (+1 more) |
| `text-primary-text` | `components/SuperadminDataBackupOperationsEmptyState.tsx:20`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:81`, `components/SuperadminDataBackupOperationsFullSnapshotCard.tsx:22`, `components/SuperadminDataBackupOperationsFullSnapshotCard.tsx:35`, `components/SuperadminDataBackupOperationsFullSnapshotCard.tsx:52`, `components/SuperadminDataBackupOperationsMain.tsx:118` (+4 more) |
| `text-purple-text` | `not-found.tsx:9` |
| `text-success-text` | `components/SuperadminDataBackupOperationsFullSnapshotCard.tsx:26`, `components/SuperadminDataBackupOperationsFullSnapshotCard.tsx:38`, `components/SuperadminDataBackupOperationsMain.tsx:103`, `components/SuperadminDataBackupOperationsMain.tsx:106`, `components/SuperadminDataBackupOperationsScheduleModal.tsx:232`, `components/SuperadminDataBackupOperationsSchedulesTable.tsx:104` (+1 more) |
| `text-text-primary` | `components/SuperadminDataBackupOperationsEmptyState.tsx:24`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:80`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:90`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:106`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:118`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:129` (+24 more) |
| `text-text-secondary` | `components/SuperadminDataBackupOperationsEmptyState.tsx:25`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:90`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:99`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:114`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:130`, `components/SuperadminDataBackupOperationsFullBackupModal.tsx:138` (+28 more) |
| `text-warning-text` | `components/SuperadminDataBackupOperationsMain.tsx:73`, `components/SuperadminDataBackupOperationsMain.tsx:79` |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
