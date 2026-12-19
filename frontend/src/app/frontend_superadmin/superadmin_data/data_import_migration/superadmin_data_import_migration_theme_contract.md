# data_import_migration — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminDataImportMigrationEmptyState.tsx:18`, `components/SuperadminDataImportMigrationHistoryTable.tsx:69`, `components/SuperadminDataImportMigrationMain.tsx:128`, `components/SuperadminDataImportMigrationMain.tsx:137`, `components/SuperadminDataImportMigrationMain.tsx:146`, `components/SuperadminDataImportMigrationMain.tsx:155` (+8 more) |
| `bg-danger` | `components/SuperadminDataImportMigrationHistoryTable.tsx:193`, `components/SuperadminDataImportMigrationHistoryTable.tsx:236`, `components/SuperadminDataImportMigrationMain.tsx:71`, `components/SuperadminDataImportMigrationMain.tsx:82`, `components/SuperadminDataImportMigrationMain.tsx:170`, `components/SuperadminDataImportMigrationSectionBoundary.tsx:40` (+3 more) |
| `bg-info` | `components/SuperadminDataImportMigrationHistoryTable.tsx:187` |
| `bg-input` | `components/SuperadminDataImportMigrationHistoryTable.tsx:88`, `components/SuperadminDataImportMigrationHistoryTable.tsx:105`, `components/SuperadminDataImportMigrationPagination.tsx:46`, `components/SuperadminDataImportMigrationUploadWizard.tsx:102`, `components/SuperadminDataImportMigrationUploadWizard.tsx:125`, `components/SuperadminDataImportMigrationUploadWizard.tsx:143` (+1 more) |
| `bg-primary` | `components/SuperadminDataImportMigrationUploadWizard.tsx:219`, `components/SuperadminDataImportMigrationValidationCard.tsx:160`, `error.tsx:30`, `not-found.tsx:20` |
| `bg-skeleton-base` | `components/SuperadminDataImportMigrationSkeleton.tsx:20`, `components/SuperadminDataImportMigrationSkeleton.tsx:22`, `components/SuperadminDataImportMigrationSkeleton.tsx:23`, `components/SuperadminDataImportMigrationSkeleton.tsx:24`, `components/SuperadminDataImportMigrationSkeleton.tsx:26`, `components/SuperadminDataImportMigrationSkeleton.tsx:32` (+2 more) |
| `bg-success` | `components/SuperadminDataImportMigrationHistoryTable.tsx:181`, `components/SuperadminDataImportMigrationValidationCard.tsx:42`, `components/SuperadminDataImportMigrationValidationCard.tsx:73` |
| `bg-surface` | `components/SuperadminDataImportMigrationEmptyState.tsx:31`, `components/SuperadminDataImportMigrationHistoryTable.tsx:119`, `components/SuperadminDataImportMigrationHistoryTable.tsx:134`, `components/SuperadminDataImportMigrationHistoryTable.tsx:151`, `components/SuperadminDataImportMigrationHistoryTable.tsx:224`, `components/SuperadminDataImportMigrationMain.tsx:108` (+13 more) |
| `bg-warning` | `components/SuperadminDataImportMigrationEmptyState.tsx:19`, `components/SuperadminDataImportMigrationHistoryTable.tsx:199`, `components/SuperadminDataImportMigrationUploadWizard.tsx:78`, `components/SuperadminDataImportMigrationValidationCard.tsx:87` |
| `border-border` | `components/SuperadminDataImportMigrationEmptyState.tsx:18`, `components/SuperadminDataImportMigrationEmptyState.tsx:31`, `components/SuperadminDataImportMigrationHistoryTable.tsx:69`, `components/SuperadminDataImportMigrationHistoryTable.tsx:70`, `components/SuperadminDataImportMigrationHistoryTable.tsx:88`, `components/SuperadminDataImportMigrationHistoryTable.tsx:105` (+39 more) |
| `border-danger` | `components/SuperadminDataImportMigrationSectionBoundary.tsx:40`, `components/SuperadminDataImportMigrationSectionBoundary.tsx:48` |
| `ring-focus-ring` | `components/SuperadminDataImportMigrationEmptyState.tsx:31`, `components/SuperadminDataImportMigrationHistoryTable.tsx:88`, `components/SuperadminDataImportMigrationHistoryTable.tsx:105`, `components/SuperadminDataImportMigrationMain.tsx:82`, `components/SuperadminDataImportMigrationUploadWizard.tsx:102`, `components/SuperadminDataImportMigrationUploadWizard.tsx:125` (+6 more) |
| `shadow-card` | `components/SuperadminDataImportMigrationHistoryTable.tsx:69`, `components/SuperadminDataImportMigrationMain.tsx:128`, `components/SuperadminDataImportMigrationMain.tsx:137`, `components/SuperadminDataImportMigrationMain.tsx:146`, `components/SuperadminDataImportMigrationMain.tsx:155`, `components/SuperadminDataImportMigrationUploadWizard.tsx:76` (+3 more) |
| `text-danger-text` | `components/SuperadminDataImportMigrationHistoryTable.tsx:193`, `components/SuperadminDataImportMigrationHistoryTable.tsx:236`, `components/SuperadminDataImportMigrationMain.tsx:71`, `components/SuperadminDataImportMigrationMain.tsx:74`, `components/SuperadminDataImportMigrationMain.tsx:170`, `components/SuperadminDataImportMigrationSectionBoundary.tsx:40` (+8 more) |
| `text-info-text` | `components/SuperadminDataImportMigrationHistoryTable.tsx:187`, `components/SuperadminDataImportMigrationMain.tsx:149`, `components/SuperadminDataImportMigrationValidationCard.tsx:112` |
| `text-on-danger` | `components/SuperadminDataImportMigrationMain.tsx:82` |
| `text-on-primary` | `components/SuperadminDataImportMigrationUploadWizard.tsx:219`, `components/SuperadminDataImportMigrationValidationCard.tsx:160`, `error.tsx:30`, `not-found.tsx:20` |
| `text-success-text` | `components/SuperadminDataImportMigrationHistoryTable.tsx:181`, `components/SuperadminDataImportMigrationMain.tsx:140`, `components/SuperadminDataImportMigrationValidationCard.tsx:42`, `components/SuperadminDataImportMigrationValidationCard.tsx:74`, `components/SuperadminDataImportMigrationValidationCard.tsx:75`, `components/SuperadminDataImportMigrationValidationCard.tsx:140` (+1 more) |
| `text-text-primary` | `components/SuperadminDataImportMigrationEmptyState.tsx:22`, `components/SuperadminDataImportMigrationEmptyState.tsx:31`, `components/SuperadminDataImportMigrationHistoryTable.tsx:72`, `components/SuperadminDataImportMigrationHistoryTable.tsx:88`, `components/SuperadminDataImportMigrationHistoryTable.tsx:105`, `components/SuperadminDataImportMigrationHistoryTable.tsx:140` (+35 more) |
| `text-text-secondary` | `components/SuperadminDataImportMigrationEmptyState.tsx:25`, `components/SuperadminDataImportMigrationHistoryTable.tsx:75`, `components/SuperadminDataImportMigrationHistoryTable.tsx:119`, `components/SuperadminDataImportMigrationHistoryTable.tsx:143`, `components/SuperadminDataImportMigrationHistoryTable.tsx:158`, `components/SuperadminDataImportMigrationHistoryTable.tsx:159` (+25 more) |
| `text-warning-text` | `components/SuperadminDataImportMigrationEmptyState.tsx:19`, `components/SuperadminDataImportMigrationHistoryTable.tsx:138`, `components/SuperadminDataImportMigrationHistoryTable.tsx:152`, `components/SuperadminDataImportMigrationHistoryTable.tsx:199`, `components/SuperadminDataImportMigrationMain.tsx:131`, `components/SuperadminDataImportMigrationUploadWizard.tsx:78` (+5 more) |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
