# data_archive_retention — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:55`, `components/SuperadminDataArchiveRetentionEmptyState.tsx:18`, `components/SuperadminDataArchiveRetentionMain.tsx:77`, `components/SuperadminDataArchiveRetentionPagination.tsx:64`, `components/SuperadminDataArchiveRetentionPagination.tsx:77`, `components/SuperadminDataArchiveRetentionRuleModal.tsx:199` (+6 more) |
| `bg-danger` | `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:163`, `components/SuperadminDataArchiveRetentionMain.tsx:55`, `components/SuperadminDataArchiveRetentionMain.tsx:65`, `components/SuperadminDataArchiveRetentionMain.tsx:107`, `components/SuperadminDataArchiveRetentionRulesTable.tsx:142`, `components/SuperadminDataArchiveRetentionSectionBoundary.tsx:40` (+2 more) |
| `bg-info` | `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:190`, `components/SuperadminDataArchiveRetentionEmptyState.tsx:19`, `components/SuperadminDataArchiveRetentionMain.tsx:80`, `components/SuperadminDataArchiveRetentionRuleModal.tsx:99` |
| `bg-input` | `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:72`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:85`, `components/SuperadminDataArchiveRetentionPagination.tsx:46`, `components/SuperadminDataArchiveRetentionRuleModal.tsx:132`, `components/SuperadminDataArchiveRetentionRuleModal.tsx:152`, `components/SuperadminDataArchiveRetentionRuleModal.tsx:167` (+2 more) |
| `bg-overlay` | `components/SuperadminDataArchiveRetentionRuleModal.tsx:90`, `components/SuperadminDataArchiveRetentionRuleModal.tsx:95` |
| `bg-primary` | `components/SuperadminDataArchiveRetentionMain.tsx:89`, `components/SuperadminDataArchiveRetentionRuleModal.tsx:222`, `error.tsx:30`, `not-found.tsx:20` |
| `bg-skeleton-base` | `components/SuperadminDataArchiveRetentionSkeleton.tsx:21`, `components/SuperadminDataArchiveRetentionSkeleton.tsx:22`, `components/SuperadminDataArchiveRetentionSkeleton.tsx:26`, `components/SuperadminDataArchiveRetentionSkeleton.tsx:34`, `components/SuperadminDataArchiveRetentionSkeleton.tsx:35`, `components/SuperadminDataArchiveRetentionSkeleton.tsx:39` |
| `bg-success` | `components/SuperadminDataArchiveRetentionMain.tsx:98`, `components/SuperadminDataArchiveRetentionRuleModal.tsx:193`, `components/SuperadminDataArchiveRetentionRulesTable.tsx:123` |
| `bg-surface` | `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:97`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:112`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:129`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:168`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:180`, `components/SuperadminDataArchiveRetentionEmptyState.tsx:31` (+11 more) |
| `bg-warning` | `components/SuperadminDataArchiveRetentionRulesTable.tsx:130` |
| `border-border` | `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:55`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:56`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:72`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:85`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:97`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:129` (+42 more) |
| `border-danger` | `components/SuperadminDataArchiveRetentionSectionBoundary.tsx:40`, `components/SuperadminDataArchiveRetentionSectionBoundary.tsx:48` |
| `ring-focus-ring` | `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:72`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:85`, `components/SuperadminDataArchiveRetentionRuleModal.tsx:132`, `components/SuperadminDataArchiveRetentionRuleModal.tsx:152`, `components/SuperadminDataArchiveRetentionRuleModal.tsx:167`, `components/SuperadminDataArchiveRetentionRuleModal.tsx:191` |
| `shadow-card` | `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:55`, `components/SuperadminDataArchiveRetentionMain.tsx:77`, `components/SuperadminDataArchiveRetentionRulesTable.tsx:34` |
| `shadow-dialog` | `components/SuperadminDataArchiveRetentionRuleModal.tsx:95` |
| `text-danger-text` | `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:163`, `components/SuperadminDataArchiveRetentionMain.tsx:55`, `components/SuperadminDataArchiveRetentionMain.tsx:57`, `components/SuperadminDataArchiveRetentionMain.tsx:107`, `components/SuperadminDataArchiveRetentionRuleModal.tsx:139`, `components/SuperadminDataArchiveRetentionRulesTable.tsx:98` (+6 more) |
| `text-info-text` | `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:116`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:130`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:190`, `components/SuperadminDataArchiveRetentionEmptyState.tsx:19`, `components/SuperadminDataArchiveRetentionMain.tsx:80`, `components/SuperadminDataArchiveRetentionRuleModal.tsx:99` (+3 more) |
| `text-on-danger` | `components/SuperadminDataArchiveRetentionMain.tsx:65`, `components/SuperadminDataArchiveRetentionRulesTable.tsx:142` |
| `text-on-primary` | `components/SuperadminDataArchiveRetentionRuleModal.tsx:222`, `error.tsx:30`, `not-found.tsx:20` |
| `text-primary-text` | `components/SuperadminDataArchiveRetentionMain.tsx:89` |
| `text-success-text` | `components/SuperadminDataArchiveRetentionMain.tsx:98`, `components/SuperadminDataArchiveRetentionRuleModal.tsx:201`, `components/SuperadminDataArchiveRetentionRulesTable.tsx:123` |
| `text-text-primary` | `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:58`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:72`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:85`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:118`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:129`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:137` (+24 more) |
| `text-text-secondary` | `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:61`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:97`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:121`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:140`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:146`, `components/SuperadminDataArchiveRetentionArchiveCatalog.tsx:148` (+29 more) |
| `text-warning-text` | `components/SuperadminDataArchiveRetentionRulesTable.tsx:130` |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
