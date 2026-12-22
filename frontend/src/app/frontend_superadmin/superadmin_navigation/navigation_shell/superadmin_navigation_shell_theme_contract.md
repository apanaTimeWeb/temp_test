# navigation_shell — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminNavigationShellAlertsDropdown.tsx:44`, `components/SuperadminNavigationShellSidebarHeader.tsx:28` |
| `bg-danger` | `components/SuperadminNavigationShellAlertsDropdown.tsx:100`, `components/SuperadminNavigationShellSignoutModal.tsx:58`, `components/SuperadminNavigationShellSignoutModal.tsx:94` |
| `bg-input` | `components/SuperadminNavigationShellSidebarHeader.tsx:68` |
| `bg-overlay` | `components/SuperadminNavigationShellSignoutModal.tsx:38`, `components/SuperadminNavigationShellSignoutModal.tsx:43` |
| `bg-primary` | `components/SuperadminNavigationShellAccountMenu.tsx:57`, `components/SuperadminNavigationShellAccountMenu.tsx:76`, `components/SuperadminNavigationShellAlertsDropdown.tsx:48`, `components/SuperadminNavigationShellAlertsDropdown.tsx:101`, `components/SuperadminNavigationShellAlertsDropdown.tsx:110`, `components/SuperadminNavigationShellAlertsDropdown.tsx:131` (+6 more) |
| `bg-sidebar` | `components/SuperadminNavigationShellSidebarHeader.tsx:21` |
| `bg-success` | `components/SuperadminNavigationShellAccountMenu.tsx:93`, `components/SuperadminNavigationShellAlertsDropdown.tsx:99`, `components/SuperadminNavigationShellSidebar.tsx:233` |
| `bg-surface` | `components/SuperadminNavigationShellAccountMenu.tsx:102`, `components/SuperadminNavigationShellAlertsDropdown.tsx:52`, `components/SuperadminNavigationShellAlertsDropdown.tsx:65`, `components/SuperadminNavigationShellAlertsDropdown.tsx:109`, `components/SuperadminNavigationShellAlertsDropdown.tsx:141`, `components/SuperadminNavigationShellHeader.tsx:197` (+11 more) |
| `bg-warning` | `components/SuperadminNavigationShellAlertsDropdown.tsx:102`, `components/SuperadminNavigationShellSidebar.tsx:198`, `components/SuperadminNavigationShellSidebar.tsx:205`, `components/SuperadminNavigationShellSignoutModal.tsx:77` |
| `border-border` | `components/SuperadminNavigationShellAccountMenu.tsx:75`, `components/SuperadminNavigationShellAccountMenu.tsx:85`, `components/SuperadminNavigationShellAccountMenu.tsx:102`, `components/SuperadminNavigationShellAlertsDropdown.tsx:44`, `components/SuperadminNavigationShellAlertsDropdown.tsx:48`, `components/SuperadminNavigationShellAlertsDropdown.tsx:52` (+21 more) |
| `ring-focus-ring` | `components/SuperadminNavigationShellHeader.tsx:221`, `components/SuperadminNavigationShellSignoutModal.tsx:94` |
| `shadow-card` | `components/SuperadminNavigationShellAccountMenu.tsx:57`, `components/SuperadminNavigationShellHeader.tsx:221`, `components/SuperadminNavigationShellSidebar.tsx:224`, `components/SuperadminNavigationShellSidebarHeader.tsx:27` |
| `shadow-dialog` | `components/SuperadminNavigationShellSignoutModal.tsx:43` |
| `text-danger-text` | `components/SuperadminNavigationShellAlertsDropdown.tsx:88`, `components/SuperadminNavigationShellAlertsDropdown.tsx:100`, `components/SuperadminNavigationShellSignoutModal.tsx:58` |
| `text-on-danger` | `components/SuperadminNavigationShellSignoutModal.tsx:94` |
| `text-on-primary` | `components/SuperadminNavigationShellAccountMenu.tsx:57`, `components/SuperadminNavigationShellAccountMenu.tsx:76`, `components/SuperadminNavigationShellHeader.tsx:221`, `components/SuperadminNavigationShellSidebar.tsx:224`, `components/SuperadminNavigationShellSignoutModal.tsx:70` |
| `text-primary-text` | `components/SuperadminNavigationShellAccountMenu.tsx:102`, `components/SuperadminNavigationShellAlertsDropdown.tsx:48`, `components/SuperadminNavigationShellAlertsDropdown.tsx:75`, `components/SuperadminNavigationShellAlertsDropdown.tsx:101`, `components/SuperadminNavigationShellAlertsDropdown.tsx:145`, `components/SuperadminNavigationShellHeader.tsx:195` (+4 more) |
| `text-secondary` | `components/SuperadminNavigationShellCommandPalette.tsx:19`, `components/SuperadminNavigationShellSidebar.tsx:206`, `constants/SuperadminNavigationShellItemsSecondary.ts:143` |
| `text-success-text` | `components/SuperadminNavigationShellAccountMenu.tsx:92`, `components/SuperadminNavigationShellAlertsDropdown.tsx:99`, `components/SuperadminNavigationShellSidebar.tsx:232` |
| `text-text-primary` | `components/SuperadminNavigationShellAccountMenu.tsx:80`, `components/SuperadminNavigationShellAlertsDropdown.tsx:46`, `components/SuperadminNavigationShellAlertsDropdown.tsx:65`, `components/SuperadminNavigationShellAlertsDropdown.tsx:118`, `components/SuperadminNavigationShellSidebar.tsx:156`, `components/SuperadminNavigationShellSidebar.tsx:157` (+10 more) |
| `text-text-secondary` | `components/SuperadminNavigationShellAccountMenu.tsx:81`, `components/SuperadminNavigationShellAccountMenu.tsx:86`, `components/SuperadminNavigationShellAccountMenu.tsx:90`, `components/SuperadminNavigationShellAccountMenu.tsx:97`, `components/SuperadminNavigationShellAlertsDropdown.tsx:52`, `components/SuperadminNavigationShellAlertsDropdown.tsx:65` (+16 more) |
| `text-warning-text` | `components/SuperadminNavigationShellAccountMenu.tsx:88`, `components/SuperadminNavigationShellAlertsDropdown.tsx:102`, `components/SuperadminNavigationShellSidebar.tsx:174`, `components/SuperadminNavigationShellSidebar.tsx:198`, `components/SuperadminNavigationShellSidebar.tsx:230`, `components/SuperadminNavigationShellSignoutModal.tsx:77` |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
