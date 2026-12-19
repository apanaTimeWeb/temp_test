# security_ip_firewall — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:145`, `components/SuperadminSecurityIpFirewallPageClient.tsx:71`, `components/SuperadminSecurityIpFirewallPageClient.tsx:115`, `components/SuperadminSecurityIpFirewallPageClient.tsx:126`, `components/SuperadminSecurityIpFirewallPageClient.tsx:137`, `components/SuperadminSecurityIpFirewallPageClient.tsx:148` (+7 more) |
| `bg-danger` | `components/SuperadminSecurityIpFirewallErrorFallback.tsx:25`, `components/SuperadminSecurityIpFirewallErrorFallback.tsx:29`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:104`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:171`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:175`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:188` (+8 more) |
| `bg-input` | `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:74`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:83`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:93`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:140`, `components/SuperadminSecurityIpFirewallPagination.tsx:46`, `not-found.tsx:16` |
| `bg-overlay` | `hooks/useSuperadminSecurityIpFirewallConfirm.ts:42`, `hooks/useSuperadminSecurityIpFirewallConfirm.ts:48`, `hooks/useSuperadminSecurityIpFirewallConfirm.ts:101` |
| `bg-primary` | `components/SuperadminSecurityIpFirewallErrorFallback.tsx:37`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:124`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:163`, `components/SuperadminSecurityIpFirewallPageClient.tsx:96`, `hooks/useSuperadminSecurityIpFirewallConfirm.ts:76`, `not-found.tsx:23` |
| `bg-purple-bg` | `components/SuperadminSecurityIpFirewallPageClient.tsx:118` |
| `bg-skeleton-base` | `components/SuperadminSecurityIpFirewallListSkeleton.tsx:19`, `components/SuperadminSecurityIpFirewallListSkeleton.tsx:21`, `components/SuperadminSecurityIpFirewallListSkeleton.tsx:23`, `components/SuperadminSecurityIpFirewallListSkeleton.tsx:25` |
| `bg-success` | `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:103`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:172`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:175`, `components/SuperadminSecurityIpFirewallPageClient.tsx:140` |
| `bg-surface` | `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:61`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:116`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:148`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:161`, `components/SuperadminSecurityIpFirewallPageClient.tsx:104`, `components/SuperadminSecurityIpFirewallPagination.tsx:34` (+4 more) |
| `bg-warning` | `components/SuperadminSecurityIpFirewallPageClient.tsx:151` |
| `border-border` | `components/SuperadminSecurityIpFirewallErrorFallback.tsx:25`, `components/SuperadminSecurityIpFirewallErrorFallback.tsx:29`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:46`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:61`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:74`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:83` (+25 more) |
| `border-danger` | `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:104`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:171`, `components/SuperadminSecurityIpFirewallPageClient.tsx:56`, `components/SuperadminSecurityIpFirewallPageClient.tsx:75`, `components/SuperadminSecurityIpFirewallPageClient.tsx:81`, `components/SuperadminSecurityIpFirewallPageClient.tsx:92` (+3 more) |
| `border-success` | `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:103`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:172`, `components/SuperadminSecurityIpFirewallPageClient.tsx:140` |
| `border-warning` | `components/SuperadminSecurityIpFirewallPageClient.tsx:151` |
| `ring-focus-ring` | `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:74`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:83`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:93`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:140` |
| `shadow-card` | `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:145`, `components/SuperadminSecurityIpFirewallPageClient.tsx:71`, `components/SuperadminSecurityIpFirewallPageClient.tsx:115`, `components/SuperadminSecurityIpFirewallPageClient.tsx:126`, `components/SuperadminSecurityIpFirewallPageClient.tsx:137`, `components/SuperadminSecurityIpFirewallPageClient.tsx:148` (+1 more) |
| `shadow-dialog` | `hooks/useSuperadminSecurityIpFirewallConfirm.ts:42`, `hooks/useSuperadminSecurityIpFirewallConfirm.ts:48` |
| `text-danger-text` | `components/SuperadminSecurityIpFirewallErrorFallback.tsx:29`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:50`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:104`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:171`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:188`, `components/SuperadminSecurityIpFirewallPageClient.tsx:56` (+8 more) |
| `text-on-danger` | `hooks/useSuperadminSecurityIpFirewallConfirm.ts:75` |
| `text-on-primary` | `components/SuperadminSecurityIpFirewallErrorFallback.tsx:37`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:124`, `hooks/useSuperadminSecurityIpFirewallConfirm.ts:76`, `not-found.tsx:23` |
| `text-primary-text` | `components/SuperadminSecurityIpFirewallEmptyState.tsx:17`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:163`, `components/SuperadminSecurityIpFirewallPageClient.tsx:96` |
| `text-purple-text` | `components/SuperadminSecurityIpFirewallPageClient.tsx:118`, `components/SuperadminSecurityIpFirewallPageClient.tsx:122` |
| `text-secondary` | `components/SuperadminSecurityIpFirewallEmptyState.tsx:16`, `page.tsx:19` |
| `text-success-text` | `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:103`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:172`, `components/SuperadminSecurityIpFirewallPageClient.tsx:140`, `components/SuperadminSecurityIpFirewallPageClient.tsx:144` |
| `text-text-primary` | `components/SuperadminSecurityIpFirewallErrorFallback.tsx:32`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:49`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:61`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:74`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:83`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:93` (+15 more) |
| `text-text-secondary` | `components/SuperadminSecurityIpFirewallErrorFallback.tsx:33`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:53`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:74`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:93`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:125`, `components/SuperadminSecurityIpFirewallOperationsPanels.tsx:133` (+18 more) |
| `text-warning-text` | `components/SuperadminSecurityIpFirewallPageClient.tsx:151`, `components/SuperadminSecurityIpFirewallPageClient.tsx:155` |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
