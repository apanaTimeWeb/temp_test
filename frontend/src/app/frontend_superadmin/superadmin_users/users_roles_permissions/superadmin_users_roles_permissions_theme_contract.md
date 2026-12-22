# users_roles_permissions — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminRolePermissionEditorModal.tsx:164`, `components/SuperadminRolesKpiCards.tsx:41`, `components/SuperadminRolesKpiCards.tsx:56`, `components/SuperadminRolesKpiCards.tsx:71`, `components/SuperadminRolesKpiCards.tsx:86`, `components/SuperadminRolesKpiCards.tsx:101` (+10 more) |
| `bg-danger` | `components/SuperadminRoleCreateModal.tsx:90`, `components/SuperadminRolesKpiCards.tsx:102`, `components/SuperadminRolesKpiCards.tsx:105`, `components/SuperadminRolesListTable.tsx:217`, `components/SuperadminUserSecurityAccountsTable.tsx:156`, `components/SuperadminUserSecurityAccountsTable.tsx:204` (+10 more) |
| `bg-info` | `components/SuperadminRolePermissionEditorModal.tsx:103`, `components/SuperadminRolesKpiCards.tsx:72`, `components/SuperadminRolesKpiCards.tsx:75`, `components/SuperadminRolesListTable.tsx:59`, `components/SuperadminRolesListTable.tsx:206`, `components/SuperadminRolesOverviewHeader.tsx:42` (+1 more) |
| `bg-input` | `components/SuperadminRoleCreateModal.tsx:105`, `components/SuperadminRoleCreateModal.tsx:115`, `components/SuperadminRoleCreateModal.tsx:128`, `components/SuperadminRoleCreateModal.tsx:165`, `components/SuperadminRolesListTable.tsx:92`, `components/SuperadminUserSecurityAccountsTable.tsx:76` (+4 more) |
| `bg-overlay` | `components/SuperadminRoleCreateModal.tsx:73`, `components/SuperadminRoleCreateModal.tsx:74`, `components/SuperadminRolePermissionEditorModal.tsx:67`, `components/SuperadminRolePermissionEditorModal.tsx:68`, `components/SuperadminUserSecurityAuditModal.tsx:42`, `components/SuperadminUserSecurityAuditModal.tsx:43` (+5 more) |
| `bg-page` | `components/SuperadminRolePermissionEditorModal.tsx:118` |
| `bg-primary` | `components/SuperadminRoleCreateModal.tsx:80`, `components/SuperadminRoleCreateModal.tsx:179`, `components/SuperadminRolePermissionEditorModal.tsx:76`, `components/SuperadminRolePermissionEditorModal.tsx:82`, `components/SuperadminRolePermissionEditorModal.tsx:96`, `components/SuperadminRolePermissionEditorModal.tsx:195` (+27 more) |
| `bg-skeleton-base` | `components/SuperadminUsersRolesPermissionsListSkeleton.tsx:19`, `components/SuperadminUsersRolesPermissionsListSkeleton.tsx:21`, `components/SuperadminUsersRolesPermissionsListSkeleton.tsx:23`, `components/SuperadminUsersRolesPermissionsListSkeleton.tsx:25` |
| `bg-success` | `components/SuperadminRolePermissionEditorModal.tsx:163`, `components/SuperadminRolesKpiCards.tsx:87`, `components/SuperadminRolesKpiCards.tsx:90`, `components/SuperadminRolesListTable.tsx:61`, `components/SuperadminRolesOverviewHeader.tsx:38`, `components/SuperadminRolesOverviewHeader.tsx:39` (+7 more) |
| `bg-surface` | `components/SuperadminRoleCreateModal.tsx:173`, `components/SuperadminRolePermissionEditorModal.tsx:96`, `components/SuperadminRolePermissionEditorModal.tsx:103`, `components/SuperadminRolePermissionEditorModal.tsx:110`, `components/SuperadminRolePermissionEditorModal.tsx:120`, `components/SuperadminRolePermissionEditorModal.tsx:134` (+29 more) |
| `bg-warning` | `components/SuperadminRolesListTable.tsx:156`, `components/SuperadminUserSecurityControlsTab.tsx:111`, `components/SuperadminUserSecurityControlsTab.tsx:121` |
| `border-border` | `components/SuperadminRoleCreateModal.tsx:74`, `components/SuperadminRoleCreateModal.tsx:79`, `components/SuperadminRoleCreateModal.tsx:80`, `components/SuperadminRoleCreateModal.tsx:105`, `components/SuperadminRoleCreateModal.tsx:115`, `components/SuperadminRoleCreateModal.tsx:128` (+64 more) |
| `border-danger` | `components/SuperadminRoleCreateModal.tsx:90`, `components/SuperadminRolesKpiCards.tsx:101`, `components/SuperadminRolesKpiCards.tsx:105`, `components/SuperadminRolesListTable.tsx:217`, `components/SuperadminUserSecurityAccountsTable.tsx:156`, `components/SuperadminUserSecurityAccountsTable.tsx:204` (+9 more) |
| `border-info` | `components/SuperadminRolePermissionEditorModal.tsx:103`, `components/SuperadminRolesKpiCards.tsx:71`, `components/SuperadminRolesKpiCards.tsx:75`, `components/SuperadminRolesListTable.tsx:59`, `components/SuperadminRolesListTable.tsx:206`, `components/SuperadminRolesOverviewHeader.tsx:42` (+1 more) |
| `border-primary` | `components/SuperadminRolesKpiCards.tsx:41`, `components/SuperadminRolesKpiCards.tsx:56`, `components/SuperadminRolesListTable.tsx:57`, `components/SuperadminRolesOverviewHeader.tsx:34`, `not-found.tsx:15` |
| `border-success` | `components/SuperadminRolePermissionEditorModal.tsx:163`, `components/SuperadminRolesKpiCards.tsx:86`, `components/SuperadminRolesKpiCards.tsx:90`, `components/SuperadminRolesListTable.tsx:61`, `components/SuperadminRolesOverviewHeader.tsx:38`, `components/SuperadminUserSecurityAccountsTable.tsx:157` (+4 more) |
| `border-warning` | `components/SuperadminRolesListTable.tsx:156`, `components/SuperadminUserSecurityControlsTab.tsx:121` |
| `ring-focus-ring` | `components/SuperadminRolesListTable.tsx:92`, `hooks/useSuperadminUsersRolesPermissionsConfirm.ts:70` |
| `shadow-card` | `components/SuperadminRoleCreateModal.tsx:179`, `components/SuperadminRolePermissionEditorModal.tsx:195`, `components/SuperadminRolesKpiCards.tsx:41`, `components/SuperadminRolesKpiCards.tsx:56`, `components/SuperadminRolesKpiCards.tsx:71`, `components/SuperadminRolesKpiCards.tsx:86` (+6 more) |
| `shadow-dialog` | `components/SuperadminRoleCreateModal.tsx:74`, `components/SuperadminRolePermissionEditorModal.tsx:68`, `components/SuperadminUserSecurityAuditModal.tsx:43`, `components/SuperadminUsersRolesPermissionsPageClient.tsx:238`, `hooks/useSuperadminUsersRolesPermissionsConfirm.ts:42`, `hooks/useSuperadminUsersRolesPermissionsConfirm.ts:48` |
| `text-danger-text` | `components/SuperadminRoleCreateModal.tsx:90`, `components/SuperadminRolesKpiCards.tsx:104`, `components/SuperadminRolesKpiCards.tsx:105`, `components/SuperadminRolesKpiCards.tsx:110`, `components/SuperadminRolesListTable.tsx:217`, `components/SuperadminUserSecurityAccountsTable.tsx:156` (+12 more) |
| `text-info-text` | `components/SuperadminRolePermissionEditorModal.tsx:103`, `components/SuperadminRolesKpiCards.tsx:74`, `components/SuperadminRolesKpiCards.tsx:75`, `components/SuperadminRolesKpiCards.tsx:80`, `components/SuperadminRolesListTable.tsx:206`, `components/SuperadminRolesOverviewHeader.tsx:42` (+1 more) |
| `text-on-danger` | `components/SuperadminUserSecurityControlsTab.tsx:65`, `components/SuperadminUsersRolesPermissionsPageClient.tsx:254`, `hooks/useSuperadminUsersRolesPermissionsConfirm.ts:75` |
| `text-on-primary` | `components/SuperadminRoleCreateModal.tsx:179`, `components/SuperadminRolePermissionEditorModal.tsx:195`, `components/SuperadminRolesListTable.tsx:112`, `components/SuperadminRolesOverviewHeader.tsx:68`, `components/SuperadminRolesOverviewHeader.tsx:80`, `components/SuperadminRolesOverviewHeader.tsx:106` (+7 more) |
| `text-on-success` | `components/SuperadminUserSecurityControlsTab.tsx:65` |
| `text-on-warning` | `components/SuperadminUserSecurityControlsTab.tsx:111` |
| `text-primary-text` | `components/SuperadminRoleCreateModal.tsx:80`, `components/SuperadminRolePermissionEditorModal.tsx:76`, `components/SuperadminRolePermissionEditorModal.tsx:82`, `components/SuperadminRolePermissionEditorModal.tsx:96`, `components/SuperadminRolePermissionEditorModal.tsx:145`, `components/SuperadminRolesKpiCards.tsx:44` (+16 more) |
| `text-success-text` | `components/SuperadminRolePermissionEditorModal.tsx:163`, `components/SuperadminRolesKpiCards.tsx:89`, `components/SuperadminRolesKpiCards.tsx:90`, `components/SuperadminRolesKpiCards.tsx:95`, `components/SuperadminRolesListTable.tsx:181`, `components/SuperadminUserSecurityAccountsTable.tsx:157` (+5 more) |
| `text-text-primary` | `components/SuperadminRoleCreateModal.tsx:74`, `components/SuperadminRoleCreateModal.tsx:75`, `components/SuperadminRoleCreateModal.tsx:84`, `components/SuperadminRoleCreateModal.tsx:98`, `components/SuperadminRoleCreateModal.tsx:105`, `components/SuperadminRoleCreateModal.tsx:111` (+65 more) |
| `text-text-secondary` | `components/SuperadminRoleCreateModal.tsx:75`, `components/SuperadminRoleCreateModal.tsx:85`, `components/SuperadminRoleCreateModal.tsx:173`, `components/SuperadminRolePermissionEditorModal.tsx:70`, `components/SuperadminRolePermissionEditorModal.tsx:86`, `components/SuperadminRolePermissionEditorModal.tsx:92` (+49 more) |
| `text-warning-text` | `components/SuperadminRolesListTable.tsx:156`, `components/SuperadminUserSecurityAccountsTable.tsx:136`, `components/SuperadminUserSecurityAccountsTable.tsx:168`, `components/SuperadminUserSecurityControlsTab.tsx:96`, `components/SuperadminUserSecurityControlsTab.tsx:121` |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
