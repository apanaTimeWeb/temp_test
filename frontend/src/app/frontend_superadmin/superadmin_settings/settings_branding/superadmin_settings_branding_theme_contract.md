# settings_branding — Theme Contract

Mechanically reconciled from live source files on 2026-12-19. Every token listed below resolves through host `globals.css` (`:root`/`.dark`) and `tailwind.config.js` (Tailwind v3, per `package.json` precedence).

## Constraints
- Zero hardcoded hex/RGB colors, arbitrary `[var(--*)]` brackets, or semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) in runtime TS/TSX.
- Modals use Layer 3 elevation `bg-overlay` at `z-30` (below `z-40` popovers); focus outlines use `ring-focus-ring`; body text uses `text-text-primary`.
- Animations and scale transforms use `motion-safe:` guards (WCAG 2.2 AA reduced motion).
- Solid backgrounds pair with their contrasting `text-on-*` token.

## Module Semantic Token Inventory (mechanically verified 2026-12-19)

| Semantic Tailwind token | Exact local source evidence |
|---|---|
| `bg-card` | `components/SuperadminSettingsBrandingCard.tsx:15`, `components/SuperadminSettingsBrandingHeaderBanner.tsx:14`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:43`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:97`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:105`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:111` (+7 more) |
| `bg-danger` | `components/SuperadminSettingsBrandingErrorFallback.tsx:22`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:100`, `components/SuperadminSettingsBrandingLogoUpload.tsx:98`, `components/SuperadminSettingsBrandingPageClient.tsx:56`, `components/SuperadminSettingsBrandingSectionBoundary.tsx:22`, `constants/SuperadminSettingsBrandingStaticConstants.ts:22` (+2 more) |
| `bg-input` | `components/SuperadminSettingsBrandingInput.tsx:40`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:124`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:127`, `components/SuperadminSettingsBrandingPageClient.tsx:149`, `components/SuperadminSettingsBrandingPageClient.tsx:182` |
| `bg-overlay` | `components/SuperadminSettingsBrandingLivePreviewCards.tsx:161`, `hooks/useSuperadminSettingsBrandingConfirm.ts:42`, `hooks/useSuperadminSettingsBrandingConfirm.ts:48`, `hooks/useSuperadminSettingsBrandingConfirm.ts:101` |
| `bg-primary` | `components/SuperadminSettingsBrandingLivePreviewSection.tsx:47`, `constants/SuperadminSettingsBrandingStaticConstants.ts:20`, `constants/SuperadminSettingsBrandingStaticConstants.ts:21`, `constants/SuperadminSettingsBrandingStaticConstants.ts:36`, `hooks/useSuperadminSettingsBrandingConfirm.ts:76` |
| `bg-purple-bg` | `components/SuperadminSettingsBrandingHeaderBanner.tsx:16`, `components/SuperadminSettingsBrandingLogoUpload.tsx:63`, `components/SuperadminSettingsBrandingThemePresets.tsx:35` |
| `bg-skeleton-base` | `components/SuperadminSettingsBrandingListSkeleton.tsx:19`, `components/SuperadminSettingsBrandingListSkeleton.tsx:21`, `components/SuperadminSettingsBrandingListSkeleton.tsx:23`, `components/SuperadminSettingsBrandingListSkeleton.tsx:25` |
| `bg-success` | `components/SuperadminSettingsBrandingHeaderBanner.tsx:27`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:38`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:78`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:102`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:182`, `constants/SuperadminSettingsBrandingStaticConstants.ts:37` |
| `bg-surface` | `components/SuperadminSettingsBrandingHeaderBanner.tsx:26`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:35`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:65`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:72`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:76`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:89` (+13 more) |
| `bg-warning` | `components/SuperadminSettingsBrandingLivePreviewCards.tsx:101`, `components/SuperadminSettingsBrandingPageClient.tsx:206`, `constants/SuperadminSettingsBrandingStaticConstants.ts:35` |
| `border-border` | `components/SuperadminSettingsBrandingCard.tsx:15`, `components/SuperadminSettingsBrandingCardFooter.tsx:13`, `components/SuperadminSettingsBrandingCardHeader.tsx:13`, `components/SuperadminSettingsBrandingErrorFallback.tsx:22`, `components/SuperadminSettingsBrandingHeaderBanner.tsx:14`, `components/SuperadminSettingsBrandingHeaderBanner.tsx:16` (+35 more) |
| `border-danger` | `components/SuperadminSettingsBrandingLogoUpload.tsx:98`, `components/SuperadminSettingsBrandingPageClient.tsx:56`, `components/SuperadminSettingsBrandingSectionBoundary.tsx:22`, `components/SuperadminSettingsBrandingSectionBoundary.tsx:30` |
| `border-warning` | `components/SuperadminSettingsBrandingPageClient.tsx:206` |
| `ring-focus-ring` | `components/SuperadminSettingsBrandingInput.tsx:40` |
| `shadow-card` | `components/SuperadminSettingsBrandingCard.tsx:15`, `components/SuperadminSettingsBrandingHeaderBanner.tsx:14`, `components/SuperadminSettingsBrandingHeaderBanner.tsx:26`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:35`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:43`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:45` (+8 more) |
| `shadow-dialog` | `hooks/useSuperadminSettingsBrandingConfirm.ts:42`, `hooks/useSuperadminSettingsBrandingConfirm.ts:48` |
| `text-danger-text` | `components/SuperadminSettingsBrandingLogoUpload.tsx:98`, `components/SuperadminSettingsBrandingPageClient.tsx:56`, `components/SuperadminSettingsBrandingPageClient.tsx:110`, `components/SuperadminSettingsBrandingPageClient.tsx:130`, `components/SuperadminSettingsBrandingPageClient.tsx:165`, `components/SuperadminSettingsBrandingPageClient.tsx:198` (+3 more) |
| `text-on-danger` | `constants/SuperadminSettingsBrandingStaticConstants.ts:22`, `hooks/useSuperadminSettingsBrandingConfirm.ts:75` |
| `text-on-primary` | `components/SuperadminSettingsBrandingLivePreviewCards.tsx:182`, `constants/SuperadminSettingsBrandingStaticConstants.ts:20`, `constants/SuperadminSettingsBrandingStaticConstants.ts:21`, `hooks/useSuperadminSettingsBrandingConfirm.ts:76` |
| `text-primary-text` | `components/SuperadminSettingsBrandingHeaderBanner.tsx:28`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:105`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:129`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:200`, `components/SuperadminSettingsBrandingLivePreviewSection.tsx:47`, `constants/SuperadminSettingsBrandingStaticConstants.ts:21` |
| `text-purple-text` | `components/SuperadminSettingsBrandingHeaderBanner.tsx:16`, `components/SuperadminSettingsBrandingHeaderBanner.tsx:21`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:92`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:150`, `components/SuperadminSettingsBrandingLogoUpload.tsx:63`, `components/SuperadminSettingsBrandingLogoUpload.tsx:87` (+3 more) |
| `text-text-primary` | `components/SuperadminSettingsBrandingCardTitle.tsx:13`, `components/SuperadminSettingsBrandingHeaderBanner.tsx:20`, `components/SuperadminSettingsBrandingHeaderBanner.tsx:26`, `components/SuperadminSettingsBrandingInput.tsx:40`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:54`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:65` (+9 more) |
| `text-text-secondary` | `components/SuperadminSettingsBrandingCardDescription.tsx:13`, `components/SuperadminSettingsBrandingHeaderBanner.tsx:24`, `components/SuperadminSettingsBrandingInput.tsx:40`, `components/SuperadminSettingsBrandingLabel.tsx:19`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:37`, `components/SuperadminSettingsBrandingLivePreviewCards.tsx:41` (+23 more) |
| `text-warning-text` | `components/SuperadminSettingsBrandingLivePreviewCards.tsx:201`, `components/SuperadminSettingsBrandingPageClient.tsx:206` |

## Runtime Verification Status
- Static token scan: **0 hazards** (`verify_submodule.js`).
- Browser contrast, Dark/Light switching, 200% zoom, and 7-viewport visual layout: `DEFERRED_TO_HOST_RUNTIME`.
