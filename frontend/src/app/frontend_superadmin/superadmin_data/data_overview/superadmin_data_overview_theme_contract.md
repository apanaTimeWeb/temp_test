# data_overview — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminDataOverviewActivityFeed.tsx:61`, `components/SuperadminDataOverviewEmptyState.tsx:15`, `components/SuperadminDataOverviewKpis.tsx:33`, `components/SuperadminDataOverviewKpis.tsx:63`, `components/SuperadminDataOverviewKpis.tsx:92`, `components/SuperadminDataOverviewKpis.tsx:128` (+12 more) |
| `bg-danger` | `components/SuperadminDataOverviewKpis.tsx:116`, `components/SuperadminDataOverviewMain.tsx:46`, `components/SuperadminDataOverviewMain.tsx:57`, `components/SuperadminDataOverviewRpoRtoGauges.tsx:44`, `components/SuperadminDataOverviewRpoRtoGauges.tsx:93`, `components/SuperadminDataOverviewSectionBoundary.tsx:40` (+3 more) |
| `bg-info` | `components/SuperadminDataOverviewKpis.tsx:69`, `components/SuperadminDataOverviewKpis.tsx:77`, `utils/superadmin_data_overview_formatters.ts:59`, `utils/superadmin_data_overview_formatters.ts:68` |
| `bg-input` | `components/SuperadminDataOverviewPagination.tsx:46`, `components/SuperadminDataOverviewQuickBackupModal.tsx:113`, `components/SuperadminDataOverviewQuickBackupModal.tsx:128`, `components/SuperadminDataOverviewQuickBackupModal.tsx:158` |
| `bg-overlay` | `components/SuperadminDataOverviewQuickBackupModal.tsx:71`, `components/SuperadminDataOverviewQuickBackupModal.tsx:82` |
| `bg-primary` | `components/SuperadminDataOverviewActivityFeed.tsx:80`, `components/SuperadminDataOverviewEmptyState.tsx:30`, `components/SuperadminDataOverviewKpis.tsx:116`, `components/SuperadminDataOverviewMain.tsx:109`, `components/SuperadminDataOverviewQuickBackupModal.tsx:183`, `components/SuperadminDataOverviewRpoRtoGauges.tsx:127` (+4 more) |
| `bg-purple-bg` | `components/SuperadminDataOverviewEmptyState.tsx:18`, `components/SuperadminDataOverviewKpis.tsx:134`, `components/SuperadminDataOverviewMain.tsx:75`, `components/SuperadminDataOverviewMain.tsx:81`, `components/SuperadminDataOverviewQuickBackupModal.tsx:86`, `components/SuperadminDataOverviewRpoRtoGauges.tsx:32` (+2 more) |
| `bg-skeleton-base` | `components/SuperadminDataOverviewSkeleton.tsx:13`, `components/SuperadminDataOverviewSkeleton.tsx:14`, `components/SuperadminDataOverviewSkeleton.tsx:17`, `components/SuperadminDataOverviewSkeleton.tsx:18`, `components/SuperadminDataOverviewSkeleton.tsx:26`, `components/SuperadminDataOverviewSkeleton.tsx:27` (+6 more) |
| `bg-success` | `components/SuperadminDataOverviewKpis.tsx:39`, `components/SuperadminDataOverviewKpis.tsx:47`, `components/SuperadminDataOverviewKpis.tsx:55`, `components/SuperadminDataOverviewKpis.tsx:139`, `components/SuperadminDataOverviewRpoRtoGauges.tsx:43`, `components/SuperadminDataOverviewRpoRtoGauges.tsx:81` (+4 more) |
| `bg-surface` | `components/SuperadminDataOverviewActivityFeed.tsx:81`, `components/SuperadminDataOverviewActivityFeed.tsx:101`, `components/SuperadminDataOverviewActivityFeed.tsx:114`, `components/SuperadminDataOverviewActivityFeed.tsx:117`, `components/SuperadminDataOverviewActivityFeed.tsx:125`, `components/SuperadminDataOverviewKpis.tsx:113` (+16 more) |
| `bg-warning` | `components/SuperadminDataOverviewKpis.tsx:98`, `utils/superadmin_data_overview_formatters.ts:44`, `utils/superadmin_data_overview_formatters.ts:47`, `utils/superadmin_data_overview_formatters.ts:61`, `utils/superadmin_data_overview_formatters.ts:68` |
| `border-border` | `components/SuperadminDataOverviewActivityFeed.tsx:61`, `components/SuperadminDataOverviewActivityFeed.tsx:63`, `components/SuperadminDataOverviewActivityFeed.tsx:101`, `components/SuperadminDataOverviewActivityFeed.tsx:125`, `components/SuperadminDataOverviewEmptyState.tsx:15`, `components/SuperadminDataOverviewKpis.tsx:33` (+48 more) |
| `border-danger` | `components/SuperadminDataOverviewSectionBoundary.tsx:40`, `components/SuperadminDataOverviewSectionBoundary.tsx:48` |
| `ring-focus-ring` | `components/SuperadminDataOverviewActivityFeed.tsx:78`, `components/SuperadminDataOverviewEmptyState.tsx:30`, `components/SuperadminDataOverviewMain.tsx:57`, `components/SuperadminDataOverviewMain.tsx:96`, `components/SuperadminDataOverviewMain.tsx:109`, `components/SuperadminDataOverviewQuickBackupModal.tsx:95` (+7 more) |
| `shadow-card` | `components/SuperadminDataOverviewKpis.tsx:33`, `components/SuperadminDataOverviewKpis.tsx:63`, `components/SuperadminDataOverviewKpis.tsx:92`, `components/SuperadminDataOverviewKpis.tsx:128`, `components/SuperadminDataOverviewMain.tsx:96`, `components/SuperadminDataOverviewMain.tsx:109` (+4 more) |
| `shadow-dialog` | `components/SuperadminDataOverviewQuickBackupModal.tsx:82` |
| `text-danger-text` | `components/SuperadminDataOverviewMain.tsx:46`, `components/SuperadminDataOverviewMain.tsx:53`, `components/SuperadminDataOverviewQuickBackupModal.tsx:117`, `components/SuperadminDataOverviewQuickBackupModal.tsx:162`, `components/SuperadminDataOverviewRpoRtoGauges.tsx:44`, `components/SuperadminDataOverviewRpoRtoGauges.tsx:93` (+4 more) |
| `text-info-text` | `components/SuperadminDataOverviewActivityFeed.tsx:50`, `components/SuperadminDataOverviewKpis.tsx:66`, `components/SuperadminDataOverviewKpis.tsx:69`, `components/SuperadminDataOverviewKpis.tsx:77`, `components/SuperadminDataOverviewKpis.tsx:87` |
| `text-on-danger` | `components/SuperadminDataOverviewMain.tsx:57` |
| `text-on-primary` | `components/SuperadminDataOverviewActivityFeed.tsx:80`, `components/SuperadminDataOverviewEmptyState.tsx:30`, `components/SuperadminDataOverviewMain.tsx:109`, `components/SuperadminDataOverviewQuickBackupModal.tsx:183`, `components/SuperadminDataOverviewRpoRtoGauges.tsx:127`, `components/SuperadminDataOverviewRpoRtoGauges.tsx:132` (+2 more) |
| `text-primary-text` | `components/SuperadminDataOverviewActivityFeed.tsx:52`, `components/SuperadminDataOverviewQuickBackupModal.tsx:145` |
| `text-purple-text` | `components/SuperadminDataOverviewActivityFeed.tsx:46`, `components/SuperadminDataOverviewActivityFeed.tsx:65`, `components/SuperadminDataOverviewEmptyState.tsx:18`, `components/SuperadminDataOverviewKpis.tsx:131`, `components/SuperadminDataOverviewKpis.tsx:134`, `components/SuperadminDataOverviewKpis.tsx:148` (+8 more) |
| `text-success-text` | `components/SuperadminDataOverviewActivityFeed.tsx:48`, `components/SuperadminDataOverviewKpis.tsx:36`, `components/SuperadminDataOverviewKpis.tsx:39`, `components/SuperadminDataOverviewKpis.tsx:47`, `components/SuperadminDataOverviewKpis.tsx:58`, `components/SuperadminDataOverviewKpis.tsx:139` (+9 more) |
| `text-text-primary` | `components/SuperadminDataOverviewActivityFeed.tsx:66`, `components/SuperadminDataOverviewActivityFeed.tsx:81`, `components/SuperadminDataOverviewActivityFeed.tsx:119`, `components/SuperadminDataOverviewActivityFeed.tsx:125`, `components/SuperadminDataOverviewActivityFeed.tsx:132`, `components/SuperadminDataOverviewEmptyState.tsx:22` (+32 more) |
| `text-text-secondary` | `components/SuperadminDataOverviewActivityFeed.tsx:56`, `components/SuperadminDataOverviewActivityFeed.tsx:81`, `components/SuperadminDataOverviewActivityFeed.tsx:93`, `components/SuperadminDataOverviewActivityFeed.tsx:101`, `components/SuperadminDataOverviewActivityFeed.tsx:120`, `components/SuperadminDataOverviewActivityFeed.tsx:129` (+29 more) |
| `text-warning-text` | `components/SuperadminDataOverviewActivityFeed.tsx:54`, `components/SuperadminDataOverviewKpis.tsx:95`, `components/SuperadminDataOverviewKpis.tsx:98`, `components/SuperadminDataOverviewKpis.tsx:122`, `utils/superadmin_data_overview_formatters.ts:44`, `utils/superadmin_data_overview_formatters.ts:47` |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
