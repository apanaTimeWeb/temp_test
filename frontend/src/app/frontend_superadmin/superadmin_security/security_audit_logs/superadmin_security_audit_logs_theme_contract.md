# security_audit_logs — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminSecurityAuditLogsMain.tsx:42`, `components/SuperadminSecurityAuditLogsMain.tsx:84`, `components/SuperadminSecurityAuditLogsMain.tsx:135`, `components/SuperadminSecurityAuditLogsMain.tsx:141`, `components/SuperadminSecurityAuditLogsMain.tsx:150`, `components/SuperadminSecurityAuditLogsMain.tsx:211` (+4 more) |
| `bg-danger` | `components/SuperadminSecurityAuditLogsMain.tsx:121`, `components/SuperadminSecurityAuditLogsMain.tsx:126`, `components/SuperadminSecurityAuditLogsSectionBoundary.tsx:40`, `error.tsx:15`, `error.tsx:17`, `error.tsx:27` |
| `bg-info` | `components/SuperadminSecurityAuditLogsMain.tsx:44`, `components/SuperadminSecurityAuditLogsMain.tsx:171`, `components/SuperadminSecurityAuditLogsMain.tsx:187` |
| `bg-input` | `components/SuperadminSecurityAuditLogsMain.tsx:94`, `components/SuperadminSecurityAuditLogsMain.tsx:106` |
| `bg-primary` | `components/SuperadminSecurityAuditLogsMain.tsx:76`, `not-found.tsx:8`, `not-found.tsx:19` |
| `bg-skeleton-base` | `components/SuperadminSecurityAuditLogsListSkeleton.tsx:18`, `components/SuperadminSecurityAuditLogsListSkeleton.tsx:19`, `components/SuperadminSecurityAuditLogsListSkeleton.tsx:22` |
| `bg-surface` | `components/SuperadminSecurityAuditLogsMain.tsx:58`, `components/SuperadminSecurityAuditLogsMain.tsx:67`, `components/SuperadminSecurityAuditLogsMain.tsx:113`, `components/SuperadminSecurityAuditLogsMain.tsx:136`, `components/SuperadminSecurityAuditLogsMain.tsx:137`, `components/SuperadminSecurityAuditLogsMain.tsx:138` (+6 more) |
| `border-border` | `components/SuperadminSecurityAuditLogsMain.tsx:42`, `components/SuperadminSecurityAuditLogsMain.tsx:44`, `components/SuperadminSecurityAuditLogsMain.tsx:58`, `components/SuperadminSecurityAuditLogsMain.tsx:67`, `components/SuperadminSecurityAuditLogsMain.tsx:84`, `components/SuperadminSecurityAuditLogsMain.tsx:94` (+15 more) |
| `border-danger` | `components/SuperadminSecurityAuditLogsMain.tsx:121`, `components/SuperadminSecurityAuditLogsSectionBoundary.tsx:40`, `components/SuperadminSecurityAuditLogsSectionBoundary.tsx:48`, `error.tsx:15` |
| `ring-focus-ring` | `components/SuperadminSecurityAuditLogsMain.tsx:94`, `components/SuperadminSecurityAuditLogsMain.tsx:106` |
| `shadow-card` | `components/SuperadminSecurityAuditLogsMain.tsx:42`, `components/SuperadminSecurityAuditLogsMain.tsx:76`, `components/SuperadminSecurityAuditLogsMain.tsx:84`, `components/SuperadminSecurityAuditLogsMain.tsx:141`, `components/SuperadminSecurityAuditLogsMain.tsx:150`, `error.tsx:15` (+3 more) |
| `text-danger-text` | `components/SuperadminSecurityAuditLogsMain.tsx:121`, `components/SuperadminSecurityAuditLogsSectionBoundary.tsx:40`, `components/SuperadminSecurityAuditLogsSectionBoundary.tsx:48`, `error.tsx:17`, `error.tsx:21` |
| `text-info-text` | `components/SuperadminSecurityAuditLogsMain.tsx:44`, `components/SuperadminSecurityAuditLogsMain.tsx:171`, `components/SuperadminSecurityAuditLogsMain.tsx:187` |
| `text-on-danger` | `components/SuperadminSecurityAuditLogsMain.tsx:126`, `error.tsx:27` |
| `text-on-primary` | `components/SuperadminSecurityAuditLogsMain.tsx:76`, `not-found.tsx:19` |
| `text-primary-text` | `not-found.tsx:8` |
| `text-text-primary` | `components/SuperadminSecurityAuditLogsMain.tsx:48`, `components/SuperadminSecurityAuditLogsMain.tsx:58`, `components/SuperadminSecurityAuditLogsMain.tsx:67`, `components/SuperadminSecurityAuditLogsMain.tsx:94`, `components/SuperadminSecurityAuditLogsMain.tsx:106`, `components/SuperadminSecurityAuditLogsMain.tsx:113` (+10 more) |
| `text-text-secondary` | `components/SuperadminSecurityAuditLogsMain.tsx:49`, `components/SuperadminSecurityAuditLogsMain.tsx:113`, `components/SuperadminSecurityAuditLogsMain.tsx:144`, `components/SuperadminSecurityAuditLogsMain.tsx:154`, `components/SuperadminSecurityAuditLogsMain.tsx:165`, `components/SuperadminSecurityAuditLogsMain.tsx:175` (+6 more) |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
