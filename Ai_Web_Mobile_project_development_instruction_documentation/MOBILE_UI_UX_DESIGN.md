# React Native Global Design System — Usage and Token Catalogue

## Master Cross-Document Precedence Order

When instructions conflict across documents, apply this exact order of authority:

1. Security, privacy, legal, authorization, tenant isolation, and data-protection rules
2. Accessibility and platform-native safety requirements
3. Explicit user-approved scope and verified API contracts
4. `MOBILE_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md`
5. `MOBILE_UI_UX_DESIGN.md` for visual/token decisions
6. Explicitly supplied mobile execution workflow within authorized scope, otherwise Architecture §67 for audit and repair
7. Sub-module documentation trio (`[role]_[submodule]_features.md`, `[role]_[submodule]_forbidden.md`, `[role]_[submodule]_theme_contract.md`)
8. Existing implementation conventions

A lower-priority rule MUST NOT override a higher-priority rule.
Classify internal contradictions as `SOURCE_CONFLICT`. Use Architecture Rule 7 for evidence, external gaps and execution status. Never settle conflicts by guessing. Only explicitly supplied mobile execution instructions apply. Web/backend rulebooks do not govern mobile work.

## Canonical Rule Reference Policy

When a rule is repeated for convenience:
- The first named canonical section is authoritative;
- Repeated copies must link to or reference the canonical rule;
- Repeated copies must not redefine, weaken, or conflict with the canonical wording;
- Any conflicting duplicate wording is obsolete and must be removed during the next document revision.

---

> ⛔⛔⛔ **AI AGENT — MANDATORY DESIGN ENFORCEMENT & INTEGRITY DIRECTIVE — READ FIRST** ⛔⛔⛔
>
> **COMPLIANCE FAILURE HANDLING (EVIDENCE-BASED REPAIR):**
> Apply Architecture execution modes to visual work. In review, report findings only. In authorized write modes repair and recheck only the affected scope. This document governs visual usage and accessibility. Section 19 defines value ownership. No design exception permits inline styles, unsafe data handling or fabricated evidence.
>
> | Word | Meaning |
> |------|---------|
> | **MUST** | Absolute requirement — no exception, no omission, no interpretation |
> | **MUST NOT** | Absolute prohibition — no exception under any circumstance |
> | **FORBIDDEN** | Same as MUST NOT — harder emphasis |
> | **REQUIRED** | Same as MUST — mandatory deliverable |
> | **encouraged** / **preferred** | Still a **default requirement** — deviations require explicit documented justification |
> | **Optional** | Only optional when the feature **genuinely has no such visual artifact** |
> | **except** / **unless** | Only a valid escape when ALL stated conditions for the exception are explicitly met and documented |
>
> **Before work** read all sections, plan named tokens, layout, accessible controls, touch targets, type scaling, reduced motion, safe areas and haptic eligibility.
>
> **After work** record file-level evidence and executed checks for those behaviors under Section 22. Fix only within authorized scope. Missing runtime verification stays deferred. Never report a design or runtime PASS before checking the result.

### Non-Negotiable Visual Red-Lines Quick-Recall Index (Canonical Sections Govern)

| # | Red-Line Invariant | Canonical Section |
|---|---|---|
| 1 | **Single-Brand Theme Source:** `src/core/theme/tokenDefinitions.ts` is the sole human-edited value source (Luxury Premium Gold, Light/Dark only — no per-client/domain/sub-module overrides). | §§1, 19 |
| 2 | **Zero Inline Style Objects:** No `style={{ ... }}` objects anywhere in feature UI (even `flex: 1` or dynamic insets) — named `StyleSheet.create` or memoized factory + AST lint only. | Global Token Enforcement |
| 3 | **Contrast Policy:** `>= 4.5:1` for ALL text (incl. large, disabled, masked, pending) and `>= 3:1` for required non-text boundaries (dark `border-input` `#80808A` on `#2E2E2E`). Social labels (`FB`/`YT`/`IG`) use `foreground` on `card` beside native brand mark. | §§1A, 1, 8b, 11, 12 |
| 4 | **Adaptive Layout & Continuity:** Usable width (`<600` / `600–839` / `>=840`), `11` logical test widths, preserve selection/draft/scroll/intent on resize; never drop desktop fields silently. | §5D |
| 5 | **Native Safety & A11y:** `react-native-safe-area-context` only; `44pt` iOS / `48dp` Android via `getMinTouchTarget()`; `useReducedMotion()`; `DateTimePickerAndroid.open()`; `Modal` `onRequestClose`; single keyboard offset owner; haptics optional on committed transitions only. | §§1C, 6, 7, 14, 17, 20, 21 |
| 6 | **All-Surface Masking:** Sensitive data (phone, Aadhaar, bank, card) masked on list AND detail + tablet panes + a11y labels; server-authorized deliberate reveal + auto re-mask. | §16, Arch Rule 30 |

Spacing / radius / icon / touch-target values → dp-equivalent React Native layout units.
Typography → React Native text scale / fontSize.
Animation durations → milliseconds.
Opacity → normalized 0–1.
Layering is controlled by named `zIndex` tokens.
Android elevation is defined separately by the shadow/elevation token system.

> Visual use is governed here. Section 19 defines the sole editable value source and the regeneration workflow. Tables show the approved baseline until the host generates its versioned value catalogue. No feature may create a private palette.
>
> “No magic values” applies to visual design decisions: colors, spacing, typography,
> radius, icon sizes, touch-target dimensions, shadows, opacity, elevation, z-index,
> and animation durations.
>
> React Native structural values are allowed when they are not design decisions,
> including Flexbox control values, semantic native component props, Boolean values,
> `StyleSheet.hairlineWidth`, and documented native-library/runtime requirements.

---

## PLATFORM APPLICABILITY MATRIX

This document governs the **React Native mobile application only**. Rules reference mobile-specific technologies such as `AccessibilityInfo`, `SafeAreaView`, `Platform.OS`, and React Native's Flexbox layout model.

| Rule Area | Mobile (React Native) | Web (Next.js) | Shared / Both |
|---|---|---|---|
| React Native Flexbox, `StyleSheet`, dp units | ✅ | ❌ | — |
| Color tokens and semantic naming | ✅ | ✅ (see WEB_FRONTEND_UI_UX_DESIGN.md) | ✅ |
| Accessibility (via `AccessibilityInfo`, roles, hints) | ✅ | ❌ (uses ARIA/WCAG) | — |
| Safe area handling (`useSafeAreaInsets`) | ✅ | ❌ | — |
| Platform conventions (iOS / Android back navigation) | ✅ | ❌ | — |
| Touch targets (44pt iOS / 48dp Android) | ✅ | ❌ (web uses 44×44px) | — |
| `prefers-reduced-motion` via `AccessibilityInfo.isReduceMotionEnabled()` | ✅ | ❌ (web uses CSS media query) | — |
| Dynamic Type / Android font scaling | ✅ | ❌ | — |
| Status/payment/chart token palette | ✅ | ✅ | ✅ |
| Feature isolation, module naming, AI repair boundary | ✅ | ✅ | ✅ |
| Security principles (auth, permissions, PII masking) | ✅ | ✅ | ✅ |
| CTA gradient restriction (ERP dashboard) | ✅ | ✅ | ✅ |

Use only the Master Cross-Document Precedence Order above. A visual preference cannot weaken security, accessibility or approved scope. Record unresolved conflicts in the owning feature document.

---

## Global Token Enforcement Rule

No feature/screen/component may contain:
- raw hex/RGB colors
- arbitrary spacing values
- arbitrary font sizes
- arbitrary radius values
- arbitrary icon sizes
- arbitrary animation durations
- arbitrary shadow/elevation values
- arbitrary z-index/elevation values

Every visual value must resolve through a documented global token.

> ⛔ **REACT NATIVE TOKEN CONTRACT (NO WEB CSS VARIABLES):**
> In React Native bare-metal (New Architecture), web CSS custom properties (`--primary-color`, `var(...)`) do NOT exist.
> All visual design decisions MUST be accessed via the typed `useThemeTokens()` hook (`tokens.color.primary`, `tokens.space[4]`, `tokens.typography.body`, `tokens.radius.md`).
> Named styles and resolved semantic values are mandatory for both static and dynamic surfaces. A token inside a JSX object literal still violates the no-inline rule.

### Design-Magic-Value Boundary

“Zero magic values” applies to visual design decisions that could diverge across
screens: colors, spacing, typography scale, radius, icon size, touch dimensions,
shadows, opacity, motion durations, z-index, and elevation.

The following React Native structural or platform API values are permitted and do
not require design tokens when they are not visual design choices:

- Flexbox control values: `flex: 1`, `flexDirection`, `alignItems`, `justifyContent`,
  `flexGrow`, `flexShrink`, `flexWrap`
- Boolean component props: `disabled`, `accessible`, `scrollEnabled`
- React Native semantic props: `numberOfLines`, `ellipsizeMode`, `keyboardType`,
  `autoCapitalize`, `returnKeyType`
- Accessibility states and role strings
- List configuration values required by a native component, when documented
- Runtime values explicitly covered by the design-exception process

A numeric visual value is permitted only when:
1. it is read from a global token,
2. it is a documented runtime-derived exception, or
3. it is mandated by a React Native/native library API and is documented with
   `// design-exception: native API requirement`.

**Exception Process — Controlled Runtime Values:**
Locally derived layout values are permitted ONLY when the value cannot be expressed as a static token AND an explicit `// design-exception: <reason>` comment documents why. Permitted exception categories:
- Safe-area insets (from `useSafeAreaInsets()`) — device-dependent at runtime
- Device screen dimensions (from `useWindowDimensions()` hook — static `Dimensions.get()` is FORBIDDEN due to orientation and foldable device failure)
- Keyboard offset height — varies per device and input type
- Image aspect ratios computed from API-provided dimensions
- Animation interpolation output ranges — runtime-derived from gesture values
- Platform-native component sizing requirements where the system component dictates a specific size

Feature UI must contain no inline style object or style-producing literal inside JSX, including style, contentContainerStyle, textStyle, headerStyle, tabBarStyle, custom style props, nested arrays, conditionals, spreads and Pressable callbacks. Moving a literal into an untyped variable to bypass lint is forbidden.

Use named StyleSheet.create entries for static structure. Use a memoized typed style factory for tokens, insets, measured layout and platform values. Include all reactive dependencies. Use named animated styles for animation and named approved native configuration objects for platform props. JSX may compose named references and conditional references. Scalar color, tint, ripple, fill, stroke and placeholder props must use resolved semantic tokens or approved named configurations. No raw visual literals in feature code.

Enforce with an AST-based lint check and type checks. Scan style aliases, spreads, nested objects, color props and direct static imports. Structural values and measured dimensions belong in the style factory. A documented runtime measurement never waives the no-inline rule. No exceptions for hardcoded brand colors.

Share reusable measurement logic via verified core adapters. A measured inset or window width remains dynamic. A StyleSheet factory may use runtime data only for an evidenced layout requirement.

```tsx
// Example fragment inside a component when this container owns the bottom edge.
const tokens = useThemeTokens()
const { bottom } = useSafeAreaInsets()
// design-exception: measured device inset
const styles = useMemo(() => StyleSheet.create({
  root: { flex: 1 },
  content: { paddingBottom: bottom + tokens.space[4] },
}), [bottom, tokens])
return <View style={styles.content} />
```

## Token Architecture Chain

Use §19 for authority. Typed central definitions → verified light/dark resolver → named component styles. A local theme contract records only consumed names.

> **CRITICAL WARNING TO AI AGENTS (COMPONENT ISOLATION & SUB-MODULE WET PRINCIPLE):**
> 1. **Zero Global Business UI:** Do NOT attempt to "DRY up" business-aware components (e.g., Date Filters with presets, Status Badges with hardcoded text, Metric Cards) by moving them to global folders like `widgets/common/` or `ui/`. Global UI folders are STRICTLY for zero-business, dumb primitives.
> 2. **Zero Cross-Sub-Module Styling Imports (Strict WET Law):** Sibling sub-modules (e.g., `attendance_dashboard`, `attendance_history`, `attendance_analytics`, `attendance_biometrics`) MUST NOT import UI components, cards, badges, or styled views from each other.
> 3. **Parent Shared UI Banned:** Creating shared parent folders (e.g., `attendance/common/` or `attendance/components/`) is **STRICTLY PROHIBITED**. Every sub-module MUST duplicate its required UI components locally inside `{submodule}/components/` (Strict WET Principle).
> 4. **Consequence:** An AI modifying a shared business component to fix Submodule A will silently break Submodule B, triggering cross-submodule regression cascades and violating the Sub-Module ZIP Guarantee.

---

## DESIGN SYSTEM OWNERSHIP BOUNDARY

### GLOBAL DESIGN SYSTEM owns:
- Semantic color tokens, surface/elevation tokens, typography, radius scale
- Spacing scale, touch-target tokens, motion tokens
- Button/card/list-item/form/bottom-sheet visual patterns
- Global async state patterns (skeleton, empty, error, offline)
- Approved visual treatment for charts, haptics, toasts, loading, empty and error states

### FEATURE & SUB-MODULE owns:
- Business statuses and status-to-semantic-color mapping
- Feature-specific icons, static UI constants, labels and configuration
- Local presentational components (`[Role][Submodule][Name].tsx`) inside `{submodule}/components/`
- API/server data, module state, tests, MSW fixtures/handlers, feature behavior

### SUB-MODULE THEME CONTRACT owns:
- The exact list of global semantic tokens required by the specific sub-module (`[role]_[submodule]_theme_contract.md`)
- Names and usage of approved shared semantic tokens only. A runtime exception may explain a measurement. It cannot create a local brand token, inline object or palette.

### GLOBAL DESIGN MUST NOT own:
- Business navigation configuration
- Business status registry (like `Active`, `Paid`, `Pending`)
- Feature-specific business data (member/plan/payment/etc.)
- Feature API behavior, specific constants, or business feature logic

## 1A. Contrast Validation (WCAG AA)

The project target is at least 4.5:1 for all text, including large, disabled, masked and pending labels. Required non-text controls, focus indicators and informative icons need at least 3:1 against adjacent colors. Verify the effective composited foreground and background for every supported state and light/dark mode. Compare raw ratios before rounding. A brand mark may keep its native colors beside a readable neutral label. Do not rely on low-contrast color alone. Any policy exception must be explicitly reviewed and adopted before the affected variant can pass.

## 1B. React Native Accessibility Interaction Tokens

React Native does not use web CSS `:focus-visible`. The design system must support
native accessibility interaction through:

- `focusRing` (focus ring color)
- `focusRingWidth` (`2dp` / `2pt`)
- `focusRingOffset` (`2dp` / `2pt`)
- `opacity.disabled` (disabled element opacity)
- semantic selected/checked/expanded/busy states
- accessibility announcement patterns
- focus restoration after modal, sheet, and error-state dismissal

Focus-ring visuals are required only where the component supports hardware keyboard,
switch control, TV focus, or a custom focusable implementation. Native controls
should preserve their platform-native focus behavior.

Do not add web-only ARIA or CSS terminology to React Native implementation rules.

## 1C. Mobile Accessibility Requirements (Comprehensive)

All screens and components MUST meet these mobile accessibility standards:

### Screen Reader (VoiceOver / TalkBack)
- Every interactive element MUST expose a meaningful accessible name.
  - Icon-only, visually ambiguous, abbreviated, dynamic, or contextual controls
    MUST provide an explicit localized `accessibilityLabel`.
  - A text-labelled native control may use its visible localized text as its
    accessible name when that text fully and unambiguously describes the action.
  - Never rely on visible text alone for icon-only controls.
- Use `accessibilityHint` to describe the outcome of an action where the label alone is insufficient (e.g., `accessibilityLabel="Delete member"` + `accessibilityHint="Permanently removes the member and all their data"`).
- Use `accessibilityRole` to communicate the semantic role: `button`, `link`, `header`, `checkbox`, `switch`, `image`, `text`, `none`, etc.
- Use `accessibilityState` to communicate dynamic states: `{ disabled, selected, checked, busy, expanded }`.
- Use `accessibilityValue` for progress, sliders, and stepped controls.
- Use `accessible={false}` on purely decorative elements to exclude them from the screen reader traversal order.
- Use `importantForAccessibility="no-hide-descendants"` only to hide an entire intentionally inactive or decorative subtree. Preserve informative children and interactive descendants of ordinary wrappers. Verify on both platforms.
- Match the logical task order and active reading direction. Use a meaningful start-to-end sequence for LTR and RTL. Test focus order after resize, pane changes and overlay dismissal.

### Touch Targets
- Every tappable element MUST meet the platform minimum: **44pt on iOS, 48dp on Android**.
- Use `hitSlop` to extend the touch area without changing the visual size for smaller controls.
- Never rely only on visual size — small icons can pass visually but fail accessibility without `hitSlop`.

### Dynamic Type / Font Scaling
- All `<Text>` components MUST support `allowFontScaling={true}` (the RN default).
- Do not cap font scaling for general content. `maxFontSizeMultiplier` is permitted
  only for tightly measured secondary UI where full text remains accessible through
  an alternate layout or accessible label. Every cap requires a documented
  `// design-exception:` and an entry in the owning sub-module's `[role]_[submodule]_features.md`.
  See Section 3 for the complete Dynamic Type policy.
- Test all screens at the largest accessibility text size on both platforms.

### High Contrast Support
- Where the platform supports high-contrast mode, verify token pairs maintain sufficient contrast at high-contrast settings.
- Never use low-contrast muted text for critical information (errors, warnings, primary actions).

### Async Status Announcement Rule

For asynchronous success, validation, warning, and error updates:
- **Android:** Use `accessibilityLiveRegion="polite"` (non-critical) or `"assertive"` (critical errors).
- **iOS:** Use `AccessibilityInfo.announceForAccessibility(localizedMessage)`.
- Cross-platform critical announcements may use both mechanisms where supported.
- Announcements MUST use localized, user-safe text.
- Raw server errors, stack traces, and unvalidated response text MUST NOT be announced.
- Never rely only on color to communicate an error (pair with icon + text).

### Reduced Motion
- Non-essential animations MUST respect `AccessibilityInfo.isReduceMotionEnabled()`.
- See Section 7 for full reduced-motion rules.

## Accessibility Test Requirement

For every interactive component, tests MUST verify as applicable:
- accessible name / localized `accessibilityLabel` presence on icon-only and ambiguous controls;
- `accessibilityRole` (`button`, `link`, `header`, `checkbox`, `switch`, etc.);
- `accessibilityState` for disabled, selected, checked, expanded, or busy states;
- `accessibilityHint` where an action outcome is non-obvious;
- focus containment and focus restoration after modal or bottom-sheet dismissal;
- readable behavior at increased system font scaling (Dynamic Type);
- reduced-motion fallback for all non-essential animation.

Critical user journeys must include Maestro accessibility-oriented assertions where supported by the runner environment.

## 1. Color Tokens — "Luxury Premium Gold" Theme

Luxury Premium Gold is the single-brand theme defined in §19. Preserve semantic distinctions between brand, info, success, warning and danger. Restrict decorative gradients to approved landing hero actions. Never use them inside authenticated ERP dashboards.

| Token | Light | Dark | Usage |
|---|---|---|---|
| `background` | `#F4F4F5` | `#050505` | Screen root background |
| `foreground` | `#000000` | `#FFFFFF` | Primary text, headings |
| `card` | `#FFFFFF` | `#111111` | Card / surface / bottom sheet background |
| `card-elevated` | `#FAFAFA` | `#1A1A1A` | Elevated card, floating surfaces, inputs |
| `overlay` | `#FFFFFF` | `#242424` | Modals, dialogs |
| `popover` | `#F4F4F5` | `#2E2E2E` | Dropdowns, tooltips |
| `primary` | `#EAB308` | `#FACC15` | Primary buttons, active nav item, FAB (light-mode fills on white require shadow/border — 1.92:1 fill edge; use `primary-text` for standalone accents) |
| `primary-pressed` | `#CA8A04` | `#EAB308` | Primary button pressed state |
| `primary-subtle` | `rgba(234,179,8,0.15)` | `rgba(250,204,21,0.15)` | Soft badge backgrounds, selected row highlight |
| `primary-text` | `#854D0E` | `#FACC15` | Text links, primary text buttons & light-mode >=3:1 nav/icon accents (>=4.5:1 text on white/surface/subtle) |
| `destructive` | `#B91C1C` | `#DC2626` | Solid destructive fill with `on-destructive`. Use tested error text, icon and border pairings per surface. |
| `border` | `#E4E4E7` | `#27272A` | Decorative card strokes, dividers |
| `border-input` | `#71717A` | `#80808A` | Interactive boundaries. Test input, overlay, popover and both sides of each required edge. |
| `border-focus` | `#A16207` | `#FACC15` | Input border on focus (>=3:1 Light & Dark; synced with Web) |
| `muted` | `#52525B` | `#A1A1AA` | Secondary/disabled text, placeholders |
| `on-primary` | `#111111` | `#111111` | Text/icon on primary fill |
| `on-destructive` | `#FFFFFF` | `#FFFFFF` | Text/icon on destructive fill |
| `success` | `#15803D` | `#15803D` | Solid success fill (pairs with `on-success` `#FFFFFF` — 5.02:1; matches Web Dark; `#16A34A` forbidden with white text at 3.30:1) |
| `info` | `#1D4ED8` | `#2563EB` | Solid info fill (pairs with `on-info`) |
| `warning` | `#F59E0B` | `#F59E0B` | Solid amber warning fill (pairs with `on-warning`) |
| `on-success` | `#FFFFFF` | `#FFFFFF` | Text/icon on `success` fill |
| `on-info` | `#FFFFFF` | `#FFFFFF` | Text/icon on `info` fill |
| `on-warning` | `#111111` | `#111111` | Text/icon on `warning` fill |
| `focus-ring` | `#A16207` | `#FACC15` | Input focus and keyboard focus ring (synced with Web) |
| `skeleton-base` | `#D4D4D8` | `#27272A` | Skeleton shimmer base (perceptible in both Light & Dark) |
| `skeleton-highlight` | `#E4E4E7` | `#3F3F46` | Skeleton shimmer highlight (shimmer step) |
| `surface-pressed` | `rgba(234,179,8,0.08)` | `rgba(250,204,21,0.08)` | List item pressed-state highlight |
| `overlay-backdrop` | `rgba(0,0,0,0.6)` | `rgba(0,0,0,0.6)` | Modal/sheet background dim |

### Opacity Tokens
| Token | Value | Usage |
|---|---|---|
| `opacity-disabled` | 0.5 | Decorative inactive areas only. Keep labels independently legible. Do not dim the whole subtree. |
| `opacity-loading` | 0.7 | Non-text loading overlays/tracks only — never fade solid button fill+label text below 4.5:1 (see §18) |
| `opacity-masked` | 0.9 | Test actual composited muted text on each approved surface before use. |

## 2. Spacing Scale
Feature UI must use these named spacing tokens and may not invent arbitrary spacing:
`space-1 = 4`
`space-2 = 8`
`space-3 = 12`
`space-4 = 16`
`space-5 = 20`
`space-6 = 24`
`space-7 = 32`
`space-8 = 40`
`space-9 = 48`

## 3. Typography Scale

### React Native Typography Contract

All typography values MUST be expressed as explicit React Native unit properties. "Platform-independent units" are not sufficient — specify the exact numeric values below:

| Token | `fontSize` | `lineHeight` | `letterSpacing` | `fontWeight` | Usage |
|---|---|---|---|---|---|
| `caption` | 12 | 18 | 0.5 | `'400'` | Captions, timestamps, badge text |
| `body-sm` | 14 | 21 | 0 | `'400'` | Body secondary, helper text |
| `body` | 16 | 24 | 0 | `'400'` | Body primary, input text |
| `heading-sm` | 18 | 22 | -0.5 | `'600'` | Section headers, card titles |
| `heading-lg` | 22 | 28 | -0.5 | `'700'` | Screen titles |
| `kpi` | 28 | 34 | -1 | `'700'` | KPI / stat numbers on dashboard cards |
| `label-uppercase` | 11 | 16 | 1 | `'600'` | UPPERCASED stat card labels, table headers |

**Font family contract:**
- Default: System UI font stack (`System` — resolves to San Francisco on iOS, Roboto on Android).
- Custom fonts use only the host-approved, installed and pinned build workflow under the Architecture registry and native project boundary. Verify actual linked fonts on both platforms. Without it, use the system fallback and report the gap. Do not run an unpinned CLI, use Expo or edit native files in leaf-only work.
- Fallback: If a custom font fails to load, always fall back to the system default.

**Truncation behavior:**
- Single-line truncation: `numberOfLines={1}` + `ellipsizeMode='tail'`
- Multi-line truncation: `numberOfLines={N}` + `ellipsizeMode='tail'`
- Never clip text without a visible indicator that content was truncated.

**Font Scaling — Dynamic Type (iOS) and Font Size (Android):**
- The theme MUST handle Dynamic Type and Android font scaling properly.
- Keep allowFontScaling enabled on Text and TextInput. Only the limited secondary-content cap below may be considered under §1C. Never disable scaling.
- Do not apply `maxFontSizeMultiplier` to general body content, form labels,
  validation messages, legal text, or primary action labels by default.
- A cap may be used only for tightly measured secondary UI such as a compact badge,
  tab label, or decorative KPI label where the full text remains available through
  an accessible label or alternate layout.
- Any cap requires a `// design-exception:` comment and must be listed in the
  owning sub-module's `[role]_[submodule]_features.md`.
- The application must remain usable at the platform's largest accessibility text size.
- Developers MUST test all screens at the largest accessibility text size on both iOS and Android.
- NEVER hardcode pixel-specific layout dimensions that assume a fixed font size — use `flexShrink`, `flexWrap`, and `minHeight` to accommodate text growth.

### Text Resilience Rules

Every text-bearing layout must be tested with:
- longest translated string (Hindi/other languages can be 40-100% longer than English),
- long user-entered name/address,
- Dynamic Type / Android largest font setting,
- RTL locale when supported,
- null/undefined display fallback.

Rules:
- Use `flexShrink: 1` for text sharing a row with icons or actions.
- Use `minWidth: 0` in horizontal containers when required for truncation to work.
- Never truncate primary legal, financial, validation, or destructive-action text.
- For essential content that cannot fit, allow wrapping or navigate to a detail view.
- Numeric data must use locale-aware formatting and tabular alignment where comparison matters.

## 4. Radius Scale
`radius-sm (4)`, `radius-md (8)`, `radius-lg (12)`, `radius-xl (16)`, `radius-full (9999)`
— cards default to `radius-lg`, buttons/inputs to `radius-md`, pills/avatars/FABs to `radius-full`.

## 5A. Layout Tokens

| Token | Value | Usage |
|---|---|---|
| `button-min-width` | 120 | Minimum button width to prevent layout shift on loading |
| `min-touch-target-ios` | 44 | Minimum interactive target on iOS |
| `min-touch-target-android` | 48 | Minimum interactive target on Android |
| `min-touch-target` | platform-resolved | Use through `getMinTouchTarget()` only |
| `header-height` | 56 | Minimum top bar height before insets |
| `bottom-tab-height` | 60 | Minimum bottom tab height before insets |
| `content-padding` | 16 | Standard screen horizontal padding |
| `card-padding` | 16 | Standard card internal padding |
| `fab-size` | 56 | Floating action button size |

## 5B. Icon Sizes

`icon-sm (16)`, `icon-md (20)`, `icon-lg (24)` — default stroke/weight `1.75`.

Use named `icon-*` size tokens. Introduce a new token when a supported icon library or specific platform convention strictly requires a new standard size.
**Note:** Icon visual size and interactive hit area are separate concepts. No arbitrary icon sizes without justification. Touch targets remain governed by the 44 iOS pt / 48 Android dp rule.

---

## 5C. Mobile Navigation Shell Architecture & Navigation Token Contract (Bottom Tabs, Drawer, Segmented Tabs, and Action Bottom Sheets)

Primary business destinations map to Tier 3 domain containers. Secondary navigation exposes Tier 4 leaves. Actions stay in the owning leaf. Select an approved native sheet, child screen or fitted pane under §5D. The drawing below illustrates a single phone, and all baseline sizes yield to safe-area, text and accessibility requirements.

```text
┌────────────────────────────────────────────────────────────────────────┐
│  STATUS BAR (Style: light-content in Dark Mode / dark-content in Light)│
├────────────────────────────────────────────────────────────────────────┤
│  TOP HEADER (height: 56pt, SafeAreaView top)                           │
│  [☰ Drawer]   [CRM: Enquiries]                     [🔔 (3)] [👤 Profile]│
├────────────────────────────────────────────────────────────────────────┤
│  SUB-MODULE SEGMENTED TOP BAR (minHeight: 44pt iOS / 48dp Android — A) │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ [📌 Enquiries (Active)]    [🎯 Leads]    [📈 Pipeline]            │  │
│  └──────────────────────────────────────────────────────────────────┘  │
├────────────────────────────────────────────────────────────────────────┤
│  MAIN SCREEN AREA (Virtualized List: FlashList / FlatList)             │
│                                                                        │
│  [🔍 Search Enquiries input field ────────────────────────────────────]│
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │  CARD 1: Rahul Sharma — Gold Annual Plan (Trial)                 │  │
│  │  Status: [New] · Source: Instagram · Date: Today 10:30 AM        │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │  CARD 2: Priya Patel — Personal Training Inquiry                 │  │
│  │  Status: [Follow-up] · Source: Walk-in · Date: Yesterday         │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                        │
│                                                ┌─────────────────────┐ │
│                                                │ [+] FAB: Add Enquiry│ │
│                                                │ (56x56pt, Gold Fill)│ │
│                                                └─────────────────────┘ │
├────────────────────────────────────────────────────────────────────────┤
│  BOTTOM TAB BAR (height: 60pt + safeArea.bottom)                       │
│  [📊 Dashboard]   [👥 Members]   [🎯 CRM (Active)]   [⏱️ Attendance] [⋯] │
└────────────────────────────────────────────────────────────────────────┘
```

### 5C.1 Canonical Mobile Domain Navigation Architecture (Zero Flat Submodule Dumping — No Arbitrary Count Locks)

Primary mobile navigation destinations (Bottom Tab Bar items and Role Drawer items) MUST represent cohesive, high-level Business Domains (Tier 3 Domain Containers):
- **NO RIGID FIXED COUNT OR ARTIFICIAL CEILINGS:** Roles are **NOT** locked to any rigid count (neither 5, nor 6–10, nor any fixed count). A role contains as few or as many business domains as its authentic business aggregate roots require.
- **Physical Layout Distribution:** On mobile devices, the physical Bottom Tab Bar comfortably accommodates core primary domains (with additional domains accessible via the Role Drawer or a "More" domain hub), while all granular sub-modules reside inside domains and are accessed via Secondary Navigation.
- Use descriptive navigation names and a localized accessible label. When controls cannot fit, use an approved shell overflow, drawer or hub without changing the domain identity. Never invent a business group just to fit more tabs.
- **Extensibility:** New genuine business domains (e.g., `manager_pos`, `manager_nutrition`, `admin_seat_shift_locker`, `manager_marketing`) CAN be added whenever new business requirements emerge, provided they satisfy the Bounded Context Affinity rule and avoid generic junk-drawer names.
- **Sub-Module Granularity:** Inside each domain, there is no restriction on the number of autonomous sub-modules (mounted via secondary segmented tabs or stack screens).

#### Canonical Baseline Domain Matrix by Role (Illustrative Multi-Domain Example — Extensible):
> **Note:** Adapt domain names and capabilities strictly to the target product (e.g., Study Library / Co-working / SaaS ERP). Never copy gym-specific sample labels (`Personal Training`, `Supplements`, `Trainers`, `Gym Chains`) into unrelated domains.
1. **Manager Role (`frontend_manager`):**
   - 📊 **Dashboard** (`manager_dashboard`) — KPIs, Branch Snapshot, Quick Actions
   - 👥 **Members** (`manager_members`) — Directory, Subscriptions, Renewals
   - 🎯 **CRM** (`manager_crm`) — Enquiries, Leads, Sales Pipeline
   - ⏱️ **Attendance** (`manager_attendance`) — Daily Logs, Biometrics, History
   - 💰 **Accounting** (`manager_accounting`) — Assets, Ledgers, Maintenance
   - 📦 **Inventory** (`manager_inventory`) — Equipment, Supplements, Lockers
   - 👔 **Staff** (`manager_staff`) — Trainers, Roster, Payroll Summary
   - ⚙️ **Settings** (`manager_settings`) — Branch Profile, Operating Hours, Tax/GST

2. **Superadmin Role (`frontend_superadmin`):**
   - 📊 **Dashboard** (`superadmin_dashboard`) — Platform MRR, System Health
   - 🏢 **Tenants** (`superadmin_tenants`) — Gym Chains, Branch Onboarding
   - 💳 **Plans** (`superadmin_plans`) — SaaS Tiers, Feature Modules, Pricing
   - 💵 **Billing** (`superadmin_billing`) — Tenant Invoices, Payouts, Gateways
   - 📈 **Analytics** (`superadmin_analytics`) — Global Revenue, Churn, Retention
   - 🛡️ **Audit Logs** (`superadmin_audit`) — Security Trails, Admin Activity
   - ⚙️ **Settings** (`superadmin_settings`) — Platform Gateways, Master Admins

---

### 5C.2 Sub-Navigation Hierarchy: Two Approved Mobile Patterns

When a user taps a Domain Container from the Bottom Tab or Drawer (e.g. `CRM`), its autonomous sub-modules (`crm_enquiries`, `crm_leads`, `crm_pipeline`) MUST be accessed via one of these two approved patterns:

#### Pattern A: The Native Top Segmented Bar / Material Top Tabs (Canonical)
- **Mount Point:** Rendered by `[Role][Domain]Navigator.tsx` across the top of the screen directly beneath the safe-area header.
- **Visual Design:**
  - Container: `minHeight: getMinTouchTarget()` (44pt iOS / 48dp Android), `backgroundColor: tokens.color.background`, `flexDirection: 'row'`, `paddingHorizontal: tokens.space[4]`, `borderBottomWidth: StyleSheet.hairlineWidth`, `borderBottomColor: tokens.color.border`.
  - Active Segment: Pill background `tokens.color.primary`, label text `tokens.color.onPrimary` (`tokens.typography.labelUppercase` from theme typography tokens — never reference an undefined bold `bodySm` variant), active slide spring animation (`tokens.spring.medium`).
  - Inactive Segment: Transparent background, label text `tokens.color.muted` (`tokens.typography.bodySm`).
  - Badge Count: Pill indicator with `backgroundColor: tokens.color.primarySubtle`, text `tokens.color.primaryText`, typography `tokens.typography.labelUppercase` (`11pt`).
- **Benefit:** Keeps the mobile bottom tabs focused while providing a swipeable, instant secondary workspace for the active business domain.

#### Pattern B: Domain Hub & Stack Screen Drilldown
- Mount the navigation-only domain shell defined by the architecture. Expose verified accessible destinations from local registration descriptors. Never mount an extra business screen or fetch KPI data in the domain root. If a business overview is approved, its own autonomous leaf owns its data and controller contract. Follow the active motion and authorization policy.

---

### 5C.3 Action Presentation Layer (The Anti-Action Ban & Bottom Sheet Contract)

> ⛔ **STRICT BAN ON ACTION NANO-MODULES:**
> Forms, creation workflows, edit sheets, and filter modals MUST NEVER be made into sub-modules or primary navigation items (e.g., `crm_enquiry_add/`, `member_add/` are STRICTLY FORBIDDEN).
> Put a form or sheet in the owning leaf’s components. Place its thin child stack entry in screens where appropriate. A single action never becomes an independent business leaf.

#### Canonical Action Bottom Sheet Specification (`@gorhom/bottom-sheet`):
- Snap points are defaults only. Use supported dynamic sizing or approved fixed presets, never conflicting configurations. Use a scrollable screen for long forms or when measured content and keyboard cannot fit. See §5D.
- **Surface Token:** `backgroundColor: tokens.color.card` (`#111111` dark / `#FFFFFF` light), `borderTopLeftRadius: tokens.radius.xl`, `borderTopRightRadius: tokens.radius.xl`.
- **Handle Indicator:** Centered pill, `width: tokens.space[8]` (40pt) / `tokens.space[7]` (32pt), `height: tokens.space[1]` (4pt), `borderRadius: tokens.radius.sm`, `backgroundColor: tokens.color.border`.
- **Backdrop:** `tokens.color.overlayBackdrop` (`rgba(0,0,0,0.6)`), tap outside dismisses sheet unless uncommitted dirty form state exists.
- **Header:** Title in `tokens.typography.headingSm`, right close icon button `lucide-react-native` (`X`, `size={tokens.icon.md}`, `tokens.color.muted`, hitSlop `tokens.space[3]`).
- **Primary CTA:** Full-width button, `backgroundColor: tokens.color.primary`, text `tokens.color.onPrimary`, `minHeight: getMinTouchTarget()` (44pt iOS / 48dp Android WCAG touch-target compliant).

---

### 5C.4 Mobile Navigation Visual Token Contract & States

To maintain the Luxury Premium Gold aesthetic across all mobile screens, navigation elements adhere to these exact token bindings:

| Navigation Element | State | Background Token | Border / Accent | Label / Text Token | Icon Token | Touch Feedback |
|---|---|---|---|---|---|---|
| **Bottom Tab Item** | Default / Inactive | `transparent` | `none` | `tokens.color.muted` | `tokens.color.muted` | `tokens.pressScale` |
| **Bottom Tab Item** | Active / Selected | `transparent` | Top accent dot / pill in `tokens.color.primaryText` (auto-resolves to `#854D0E` Light >=3:1 / `#FACC15` Dark) | `tokens.color.primaryText` | `tokens.color.primaryText` | None by default (§20 — no nav haptics) |
| **Drawer Nav Item** | Default / Inactive | `transparent` | `none` | `tokens.color.muted` | `tokens.color.muted` | `tokens.color.surfacePressed` |
| **Drawer Nav Item** | Active / Selected | `tokens.color.primarySubtle` | logical start edge using `tokens.space[1]` in both LTR and RTL, `tokens.color.primaryText` | `tokens.color.primaryText` | `tokens.color.primaryText` | None by default (§20 — no nav haptics) |
| **Top Tab Segment** | Default / Inactive | `transparent` | `none` | `tokens.color.muted` | `tokens.color.muted` | `tokens.pressScale` (`0.96`) |
| **Top Tab Segment** | Active / Selected | `tokens.color.primary` | `borderRadius: tokens.radius.full` | `tokens.color.onPrimary` | `tokens.color.onPrimary` | Spring slide animation |
| **Floating Action Button** | Default | `tokens.color.primary` | `getShadowStyle('xl')` | — | `tokens.color.onPrimary` | `tokens.pressScale` (`0.96`; haptics only on committed actions per §20) |

## 5D. Adaptive layout and web parity

Use the current application window, font scale and the actual usable content container. Subscribe to useWindowDimensions() and measure nested containers with onLayout where needed. Account for navigation chrome, safe areas, gutters, keyboard and any verified hinge exclusion exactly once. Do not use device names, physical pixels, a cached screen width, or an isTablet flag as the layout decision.

Define the following thresholds once in the host layout tokens. Use the available width of the parent content region before splitting it. Do not recalculate the whole screen class from a child pane.

Compact (<600) — one primary pane, prioritized virtualized list, pushed detail, visible filter/sort entry, reachable secondary actions, single-column long forms.
Medium (600 to <840) — wider rows, accessible inline controls and constrained content. Group fields only if labels, errors and touch targets fit. Prefer one primary pane when space is limited.
Expanded (>=840) — prefer a list–detail layout for suitable workflows only when both measured minimum pane widths plus gutter fit. Limit form and text width. Preserve a single navigation history and accessible reading order. Use extra space for relevant context, not stretched controls.

If height is short, text grows, the keyboard obscures actions, a hinge blocks the content or a pane cannot fit, fall back to a scrollable single-pane path without losing any permitted actions or data. Do not assume a hinge position from width. Use a verified host posture API where available and record unverified hardware support.

Keep selection by stable ID, visible detail, route, list position, filters, sort, pagination, multi-select scope, dirty form values, errors, focus and in-flight intent through rotation, resizing, folding and split-screen changes within the same session. When collapsing, preserve the active detail and back path. Do not remount the data owner, submit again or initiate duplicate requests due solely to a layout change. Security scope changes override state preservation.

Map every authorized field and control to an accessible placement in each layout. No hover-only, swipe-only, long-press-only or color-only action. Do not shrink a desktop table, hide critical values, reduce font scaling or shrink hit targets to fit. Never add speculative business fields to fill a tablet.

Keep an authorized summary of a dense table, with every remaining field accessible at the correct permission level. For real comparison tasks provide an accessible comparison view or bounded horizontal region with row identity. Preserve the meaning of current-page versus all-results selection. Supply an accessible data alternative to charts. Use bounded form and reading widths. Keep navigation reachable in split windows without adding duplicate routes.

Define layout thresholds and approved minimum pane and maximum content widths in the host layout policy. Re-evaluate the measured container on relevant layout and font changes. Use stable parent dimensions to avoid breakpoint oscillation. Never depend on screen model. A missing host measurement or posture API requires a safe fallback and a documented verification gap.

Required layout tests use logical widths 320, 360, 390, 430, 599, 600, 768, 839, 840, 1024 and 1280. Test both resize directions, short landscape height, iPad split view, supported fold postures, safe areas, hardware keyboard, English/Hindi expansion, maximum supported font, RTL, reduced motion, VoiceOver and TalkBack. Distinguish simulated widths from actual devices. When interrupted by process death, restore only explicitly approved safe data and revalidate the session.

---

## 6. Touch Targets
`min-touch-target = 44` (iOS pt) / `48` (Android dp) — every tappable element
must meet this via minimum height/width or padding.

Do not use `tokens.layout.minTouchTargetIos` or `tokens.layout.minTouchTargetAndroid` directly inside feature UI.
Feature UI MUST use the central helper:
`src/core/theme/getMinTouchTarget.ts`

This helper returns the correct platform target (`44` on iOS, `48` on Android). This avoids repeated `Platform.OS` checks inside feature components. Verify the effective hit area. Parent bounds and competing targets can limit hitSlop. Test adjacent controls and resized panes. Do not count clipped hit areas.

## 7. Motion
- **Press configuration:** 
  - `press-scale = 0.96`
- Spring parameters come from the single source under §19. The host animation configuration consumes or derives them. No second hand-edited value source.
- Standard screen-transition fade/slide: `duration-slow` (300ms) duration, ease-out curve.
- All presets centralized in one shared animation-config module — never
  redefined inline per screen.
- **`prefers-reduced-motion` compliance (mandatory):** Always check the OS
  reduced-motion setting before playing non-essential animations. Users with
  vestibular disorders or motion sensitivity configure this at the OS level.
- Read reduced motion through the verified host adapter using AccessibilityInfo.isReduceMotionEnabled() and observe reduceMotionChanged when available. A compatible Reanimated hook is named useReducedMotion(). Verify live changes. Use a safe reduced default until the setting is known.

  - **Rule:** Any animation that is purely decorative (card press / active / focus lift, skeleton
    shimmer, screen transition) MUST be skipped or reduced to an instant
    state-change when reduced-motion is enabled. Functional animations (e.g.
    a spinner indicating in-progress work) may remain.

  - **Non-animated equivalents required:** Every animated state change MUST have a
    non-animated equivalent that communicates the same information without motion.
    Motion must NEVER be the sole indicator of a state change. Examples:
    - Loading: spinner → static "Loading..." label fallback when reduced-motion enabled
    - Success: checkmark flash → instant checkmark display (no animation)
    - Screen transition: slide → instant cross-fade or direct render
    - Bottom sheet: slide-up → instant appear
    - Skeleton shimmer: animated shimmer → static muted placeholder

  - **Test requirement:** Every animated component MUST be tested with `AccessibilityInfo.isReduceMotionEnabled()` returning `true` to confirm non-animated behavior works correctly.

### Motion Token Scale
All animation durations MUST use these named tokens — never arbitrary inline values:

| Token | Duration | Usage |
|---|---|---|
| `duration-fast` | 150ms | Micro-interactions: button press, checkbox toggle |
| `duration-base` | 200ms | Standard transitions: press / active / focus/press states, dropdown open |
| `duration-slow` | 300ms | Screen-level transitions: bottom sheet open, modal appear |
| `duration-xslow` | 500ms | Complex layout shifts: skeleton → content swap |

## 8. Status & Semantic Colors

Every status badge, label, and icon color MUST use these tokens — never raw hex
values inline. Global design defines only semantic visual meaning such as success, warning, danger, info, neutral, and purple.

| Token | Light | Dark |
|---|---|---|
| `status-success-text` | `#064E3B` | `#86EFAC` |
| `status-success-bg` | `#D1FAE5` | `#064E3B` |
| `status-warning-text` | `#92400E` | `#F59E0B` |
| `status-warning-bg` | `#FEF3C7` | `#451A03` |
| `status-danger-text` | `#7F1D1D` | `#FCA5A5` |
| `status-danger-bg` | `#FEE2E2` | `#450A0A` |
| `status-info-text` | `#1E3A8A` | `#93C5FD` |
| `status-info-bg` | `#DBEAFE` | `#1E3A5F` |
| `status-neutral-text` | `#3F3F46` | `#A1A1AA` |
| `status-neutral-bg` | `#F4F4F5` | `#27272A` |
| `status-purple-text` | `#581C87` | `#C084FC` |
| `status-purple-bg` | `#F3E8FF` | `#3B0764` |

**Rule.** Follow Architecture Rule 34. Keep wire enums or const definitions in the owning leaf’s types file. Put static status-to-semantic-token and translation-key lookup maps, when used, only in `config/[role]_[submodule].constants.ts`. Resolve semantic names through the active theme. No raw colors, duplicated maps or global business statuses.

## 8a. Payment Mode Color Tokens

Payment mode colors are separated from status colors to avoid visual collision. Keep payment visual tokens global, but do not put payment business logic or feature mappings in this file.

| Token | Light | Dark |
|---|---|---|
| `pay-cash-text` | `#0F766E` | `#5EEAD4` |
| `pay-cash-bg` | `#CCFBF1` | `#134E4A` |
| `pay-upi-text` | `#0E7490` | `#67E8F9` |
| `pay-upi-bg` | `#CFFAFE` | `#164E63` |
| `pay-card-text` | `#334155` | `#CBD5E1` |
| `pay-card-bg` | `#F1F5F9` | `#1E293B` |
| `pay-bank-text` | `#0369A1` | `#7DD3FC` |
| `pay-bank-bg` | `#E0F2FE` | `#0C4A6E` |

## 8b. Social Integration Brand Tokens (Web Parity)

Official brand colors for external social integrations MUST be preserved in their native hues and never tinted to match the ERP theme.

| Token | Light | Dark | Contrast Pairing & Usage |
|---|---|---|---|
| `social-whatsapp` | `#16A34A` | `#25D366` | Pair with `on-primary` (`#111111`) — 5.73:1 Light / 9.52:1 Dark (never `#FFFFFF`) |
| `social-facebook` | `#1877F2` | `#1877F2` | Keep the brand mark. Place the accessible label in `foreground` on `card`. Use a verified control boundary. |
| `social-youtube` | `#DC2626` | `#FF0000` | Keep the brand mark. Place the accessible label in `foreground` on `card`. Use a verified control boundary. |
| `social-instagram` | `#DB2777` | `#E4405F` | Keep the brand mark. Place the accessible label in `foreground` on `card`. Use a verified control boundary. |

## 9. Chart Palette
Series color order (applied consistently across every chart in the app). Charts in feature UI must consume only these semantic tokens.

| Token | Light | Dark | Usage |
|---|---|---|---|
| `chart-primary` | `#854D0E` | `#FACC15` | Primary series (WCAG >=3:1 gold accent in Light, bright yellow in Dark) |
| `chart-success` | `#15803D` | `#4ADE80` | Positive series (Green) |
| `chart-warning` | `#B45309` | `#FBBF24` | Warning series (Amber, >=3:1 on Light) |
| `chart-danger` | `#B91C1C` | `#F87171` | Negative series (Red, >=3:1 on Light) |
| `chart-info` | `#2563EB` | `#60A5FA` | Info series (Blue) |
| `chart-secondary` | `#7C3AED` | `#D8B4FE` | Secondary breakdown (Purple) |
| `chart-grid` | `rgba(0,0,0,0.06)` | `rgba(255,255,255,0.05)` | Gridlines |
| `chart-tooltip-bg` | `#FFFFFF` | `#111111` | Tooltip backgrounds |

## 10. Elevation / Shadow

| Level | Effect (iOS-style shadow) | Effect (Android-style elevation) | Usage |
|---|---|---|---|
| `shadow-sm` | shadowColor `#000000`, offset `(0,1)`, opacity 0.05, radius 2 | elevation 1 | Subtle card elevation |
| `shadow-md` | shadowColor `#000000`, offset `(0,2)`, opacity 0.1, radius 6 | elevation 3 | Standard card, list item |
| `shadow-lg` | shadowColor `#000000`, offset `(0,4)`, opacity 0.15, radius 12 | elevation 8 | Bottom sheet, modal |
| `shadow-xl` | shadowColor `#000000`, offset `(0,8)`, opacity 0.2, radius 20 | elevation 16 | FAB, prominent overlays |

Shadow tokens must be implemented through a central `getShadowStyle(level: keyof Tokens['shadow']): ViewStyle` helper (`src/core/theme/getShadowStyle.ts`, paired with `getMinTouchTarget(): number` in `src/core/theme/getMinTouchTarget.ts`).
Feature UI MUST NOT manually compose `shadowColor`, `shadowOpacity`, `shadowRadius`, `shadowOffset`, or `elevation`.

The helper resolves:
- iOS: complete native shadow style (`shadowColor`, `shadowOffset`, `shadowOpacity`, `shadowRadius`)
- Android: `elevation` and any supported visual treatment

## 11. Core Semantic Color Usage (How to Apply Tokens — No Guessing)

Every color token has ONE canonical usage. Never apply a token outside its role.

| Token | Foreground (text/icon) | Background | Border |
|---|---|---|---|
| `primary` | Use `primary-text` for standalone accents | Primary fill with `on-primary` | Use a tested boundary where needed |
| `destructive` | Tested icon contrast only | Destructive fill with `on-destructive` | Only if the edge passes §1A |
| `muted` | Tested secondary labels | — | Follow §12 |
| `foreground` | All body text | — | — |
| `background` | — | Screen root background | — |
| `card` | — | Card / surface / bottom sheet | — |
| `border` | — | — | Dividers, card hairlines |
| `border-input` | — | — | Interactive input & control borders (WCAG 1.4.11 >=3:1) |
| `on-*` | Text/icon over corresponding fill | — | — |
| `focus-ring` | — | — | Input/keyboard focus ring |
| `skeleton-*` | — | Skeleton shimmer effects | — |
| `status-*-text` | Status badge text | — | — |
| `status-*-bg` | — | Status badge background | — |
| `pay-*-text` | Payment badge text | — | — |
| `pay-*-bg` | — | Payment badge background | — |
| `chart-*` | Chart series data | Chart fill | Chart border |

**Rules:**
- Never use `primary` for body text.
- Never use `destructive` for error text (use `status-danger-text` instead).
- Never use `foreground` as a background.
- Token names describe intent, not appearance — they resolve differently in light vs dark mode.
- **CRITICAL: Solid Background Contrast** — If you use a solid background token (e.g., `primary`, `destructive`), you MUST pair it with the appropriate `on-*` contrasting text token. `on-primary` is `#111111` (dark text on gold), NOT white.

## 12. Form Interaction States (All 9 States — No Invented Colors)

Every input field (text, select, date picker) MUST support all applicable states.
Token values below are used for the input **border and label color** only.

| State | Border color token | Label color token | Notes |
|---|---|---|---|
| `default` | `border-input` | `muted` | Resting state |
| `focused` | `focus-ring` | `primary-text` | Active input — platform focus ring |
| `filled` | `border-input` | `foreground` | Has a value, not focused |
| `error` | `status-danger-text` | `status-danger-text` | Test on the actual surface. Include visible error and accessible description. |
| `success` | `status-success-text` | `status-success-text` | After successful validation |
| `disabled` | `border` | `muted` at tested opacity | Use disabled state and non-color cues. Preserve text contrast. |
| `read-only` | `border-input` (dashed) | `muted` | Displayed but not editable |
| `loading` | `border-input` | `muted` | Async options loading (e.g. remote select) |
| `warning` | `status-warning-text` | `status-warning-text` | Soft advisory — not a hard error |

Inline validation error messages appear **below** the field in `caption` typography, `status-danger-text` color.

> **Validation.** Apply Architecture Rule 5. Show validation on attempted submit, reveal the correct step and focus the first mounted invalid control. Match verified field units, formats and bounds. A pending, unauthorized, offline-restricted or unresolved operation must not send a request.

## 13. Applicable asynchronous and content states per operation

Every screen section that loads data MUST implement all applicable states.
No component may ship without its loading, empty, and error states.
Every state MUST be deterministically testable via the module's `mocks/scenarios/[role]_[submodule].scenarios.ts` presets.

| State | Canonical Scenario Key | When to show | Implementation |
|---|---|---|---|
| **Sunny Day / Populated** | `ACTIVE_RECORDS` | Normal list/detail render | Real fixture/backend response rendered via semantic tokens. |
| Initial loading | Active first fetch | No usable data | Use an accessible skeleton. A disabled pending query is not a fetch. |
| Empty | EMPTY_DATA | Successful zero records | Offer permitted Create or Clear Filters where appropriate. |
| Server failure | SERVER_500_ERROR | Terminal failure | Localized safe fallback. Retry only when safe. |
| Timeout | NETWORK_TIMEOUT or HTTP_504 | Client deadline or gateway response | Separate tests. Reconcile ambiguous writes. |
| Session | UNAUTHORIZED_401 | Eligible auth failure | Core handles one permitted recovery under Architecture Rule 54. |
| Authorization | FORBIDDEN_403 | Access denied | No auth retry or OS Settings. Remove protected content. |
| Device permission | Native permission test | Denied or blocked | Offer Settings only when appropriate to OS policy. |
| Disconnected | OFFLINE_DISCONNECTED | Valid cached result, including empty | Banner, staleness and restricted writes under Architecture Rule 16. |
| Unavailable | Offline with no usable cache | Connectivity required | Block affected functionality with recovery. |
| Refresh | Existing usable data | Refresh running or failed | Keep permitted data with a non-destructive indicator. |

## 14. Safe Area & Notch Handling

Mobile screens have physical obstructions (notch, Dynamic Island, home indicator, status bar).
Every screen MUST account for safe areas — never let interactive content sit under them.

- Screen roots MUST use `SafeAreaView` (with explicit `edges`) or `useSafeAreaInsets()` from `react-native-safe-area-context`. Core `SafeAreaView` from `'react-native'` is **DEPRECATED** and strictly forbidden (especially under Android 15/16 enforced edge-to-edge).
- Bottom tab bars and FABs MUST account for bottom safe-area insets.
- Full-screen modals and bottom sheets MUST account for top safe-area insets.
- Never hardcode inset values.
- `useSafeAreaInsets()` MUST be used wherever explicit inset handling is required.
- Safe-area handling belongs at screen/container level, not inside reusable business components.

## 15. Z-Index / Elevation Stack

Define a named z-index scale so overlapping elements are never resolved with arbitrary numbers.

| Token | Value | Usage |
|---|---|---|
| `z-base` | 0 | Default screen content |
| `z-sticky` | 10 | Sticky list section headers |
| `z-fab` | 20 | Floating action button |
| `z-bottom-tab` | 30 | Bottom tab navigation bar |
| `z-bottom-sheet` | 40 | Bottom sheet / action sheet |
| `z-modal` | 50 | Modal dialogs |
| `z-toast` | 60 | Toast / snackbar notifications |
| `z-overlay` | 70 | Full-screen loading overlay |

**Rule:** Never use a raw z-index / elevation number outside this table.
If a new layer type is needed, extend this table — don't invent an arbitrary value inline.

## 16. Sensitive Data Masking — Visual Specification

Use Architecture Rule 30 everywhere. Keep sensitive values masked on list, detail, tablet panes, search, exports and assistive labels. A route transition never reveals data. Show at most the authorized representation. Server-authorized temporary reveal requires deliberate interaction and re-masking on timeout, background and context change. Never require a full national ID, bank account or payment card by default. No Copy action for sensitive identifiers. Use the tested masked text token pair on the actual surface.

---

## 17. Confirmation Bottom Sheet — Visual Specification

### Layout
```
┌─────────────────────────────────────┐
│  ████  [Warning icon — destructive] │  ← icon color: `destructive` token
│  [Action Title — heading-sm, bold]  │
│  [Description — body-sm, muted]     │  ← must state if irreversible
│  [Detail context if needed]         │
├─────────────────────────────────────┤
│  [Cancel — outlined, full width]    │
│  [Confirm — destructive fill, fw]   │  ← disabled + spinner while in-flight
└─────────────────────────────────────┘
```

### Token Mapping
| Element | Token |
|---|---|
| Sheet background | `card` |
| Warning icon | `destructive` (non-text icon only — never use for error text per §11) |
| Title | `foreground`, `heading-sm` |
| Description | `muted`, `body-sm` |
| Cancel button | `border-input` outline, `foreground` text |
| Confirm button | `destructive` fill, `on-destructive` text |
| Confirm (loading) | `destructive` fill, `<ActivityIndicator size="small" color={tokens.color.onDestructive} />`, `minWidth: tokens.layout.buttonMinWidth`, `disabled` |

**Z-index:** `z-bottom-sheet` (40) from Section 15.

### Bottom Sheet Accessibility and Interaction Rules

Every bottom sheet must:
- Expose a meaningful accessible title via `accessibilityLabel` and `accessibilityRole="header"`.
- Provide an explicit accessible close/cancel action unless closure is intentionally blocked during in-flight mutations.
- Move focus into the modal or sheet, announce the title when needed and avoid duplicate announcements. A backdrop only blocks touch. Also isolate obscured content from keyboard and screen-reader traversal until dismissal.
- Restore focus to the triggering control after dismissal where supported.
- Follow Architecture Rule 10A. Give the sheet or screen one keyboard offset owner. Test the last field, keyboard and submit with maximum supported text scaling.
- Avoid nested bottom sheets: close the parent before opening a replacement sheet.
- Apply the full Architecture Rule 53 intent lock to confirm and re-entry paths. Closing or reopening a sheet cannot reset an unresolved operation.
- Distinguish swipe-to-dismiss from confirmed destructive action (swipe dismiss = cancel).

---

## 18. Button Visual Hierarchy & Loading State

### General Button Visual Hierarchy

| Button Type | Visual Contract |
|---|---|
| Primary | `primary` fill + `on-primary` text |
| Secondary / Outlined | `border-input` outline + `foreground` text |
| Ghost | transparent fill + `foreground` text |
| Destructive | `destructive` fill + `on-destructive` text |
| Icon button | icon token + `min-touch-target` |
| Text button / link | `primary-text` |

### Loading Button State
When any button triggers an async action it MUST transition to a loading state immediately on tap. The button width MUST remain unchanged. The accessible label MUST remain available. Prefer showing the label with a spinner rather than removing the label. Prevent double submission.

| State | Visual |
|---|---|
| Default | Label text, `primary` fill |
| Loading | Reserve spinner and translated label space in both states. Preserve accessible name, busy state, opaque fill and correct on-color. Use token minimum width with wrapping or stacking. |
| Success | **Conditional — context-sensitive only:** Brief checkmark flash (`duration-fast`) is used ONLY when ALL of the following are true: (1) the user remains on the same screen, (2) a visible completion state is meaningful to the user, (3) the operation has confirmed final completion (not eventual consistency), (4) the action is NOT destructive, (5) navigation does NOT immediately follow. Skip the checkmark for: immediate navigation after submit, destructive operations (deletion, suspension), background/long-running operations, and operations with eventual consistency where the server response doesn't confirm final state. |
| Definitive rejection or proven no dispatch | Restore only permitted actions. Show a localized error or inline correction. |
| Accepted or uncertain write | Preserve the intent lock. Show accessible pending or unresolved feedback and a verified recovery path under Architecture Rule 53. Never offer blind resubmission. |

**Token:** `<ActivityIndicator size="small" color={tokens.color.onPrimary} />` (or `tokens.color.onDestructive` on destructive fill buttons).

---

## 19. Theme values and single-brand ownership

The sole human-edited theme value source is src/core/theme/tokenDefinitions.ts. It owns typed semantic names, stable scales, layout thresholds, and the single-brand Luxury Premium Gold light and dark palettes. lightTheme.ts, darkTheme.ts, the token value tables in this document and literal examples are derived views or generated outputs. CI verifies parity and rejects manual drift. The UI document governs usage and accessibility.

Keep all semantic tokens unified under one active light/dark resolution without per-client, per-domain or per-sub-module brand override layers. Do not import feature code, business statuses, routes, tenant credentials or server decisions into the token source. Preserve distinct semantics for brand, status, destructive, payment, third-party brand and chart tokens.

Expose the resolved immutable theme through useThemeTokens(). Mount the provider at the host root and propagate it to headers, sheet/modal portals, menus, toasts, loading states and native UI adapters where supported. Do not edit core in a leaf-only task.

A theme change must require one human edit in tokenDefinitions.ts and no screen edits. Regenerate derived outputs and verify both light and dark modes against §1A contrast rules. Adding a new token or changing a semantic meaning still requires design review.

During first host setup bootstrap the reviewed base values from the catalogue. After adoption, generate or derive variant exports, the public token shape and all numeric catalogue values from that single source. Until a verified theme host and generation workflow exist, document this as proposed and unverified. Do not execute dynamic remote code, arbitrary CSS or unsanitized remote palettes.

Feature UI MUST consume tokens through the theme resolver. It must not directly
branch on `isDarkMode` to choose colors.

Recommended structure under `src/core/theme/`:
```text
src/core/theme/
  tokenDefinitions.ts
  lightTheme.ts
  darkTheme.ts
  ThemeProvider.tsx
  useThemeTokens.ts
  getMinTouchTarget.ts
  getShadowStyle.ts
  animationConfig.ts
```

### Generated active token reference

Use exactly the verified active host shape. The catalogue below is the baseline illustration, never an independent source. Unknown tokens are integration gaps.

The following is a baseline example of generated values. It is not a manually maintained literal type contract. The actual public types must reflect the host, allow approved theme changes and include responsive layout tokens. Verify the exposed names and typed scales before use.

```typescript
// Generated catalogue illustration for the default theme. Use the active hook in UI.

export interface Tokens {
  color: {
    // Core surfaces (Section 1)
    background:          string,
    foreground:          string,
    card:                string,
    cardElevated:        string,  // 'card-elevated'
    overlay:             string,
    popover:             string,
    primary:             string,
    primaryPressed:      string,  // 'primary-pressed'
    primarySubtle:       string,  // 'primary-subtle'
    primaryText:         string,  // 'primary-text'
    destructive:         string,
    border:              string,
    borderInput: string, // use tested active border token for each mode
    borderFocus:         string,  // 'border-focus'
    muted:               string,
    onPrimary:           string,  // 'on-primary' = #111111 (dark text on gold)
    onDestructive:       string,
    success:             string,
    info:                string,
    warning:             string,
    onSuccess:           string,
    onInfo:              string,
    onWarning:           string,  // 'on-warning' = #111111
    focusRing:           string,
    skeletonBase:        string,
    skeletonHighlight:   string,
    surfacePressed:      string,  // 'surface-pressed'
    overlayBackdrop:     string,  // 'overlay-backdrop'
    // Status tokens (Section 8)
    statusSuccessText:   string,
    statusSuccessBg:     string,
    statusWarningText:   string,
    statusWarningBg:     string,
    statusDangerText:    string,
    statusDangerBg:      string,
    statusInfoText:      string,
    statusInfoBg:        string,
    statusNeutralText:   string,
    statusNeutralBg:     string,
    statusPurpleText:    string,
    statusPurpleBg:      string,
    // Payment tokens (Section 8a)
    payCashText:         string,
    payCashBg:           string,
    payUpiText:          string,
    payUpiBg:            string,
    payCardText:         string,
    payCardBg:           string,
    payBankText:         string,
    payBankBg:           string,
    // Social integration brand tokens (Section 8b)
    socialWhatsapp:      string,
    socialFacebook:      string,
    socialYoutube:       string,
    socialInstagram:     string,
    // Chart tokens (Section 9)
    chartPrimary:        string,
    chartSuccess:        string,
    chartWarning:        string,
    chartDanger:         string,
    chartInfo:           string,
    chartSecondary:      string,
    chartGrid:           string,
    chartTooltipBg:      string,
  },
  opacity: {
    disabled:  number,  // 0.5
    loading:   number,  // 0.7 (non-text overlays/tracks only — never fade solid button fill+label)
    masked: number, // composited contrast varies by surface
  },
  space: {
    1: number,  // 4
    2: number,  // 8
    3: number,  // 12
    4: number,  // 16
    5: number,  // 20
    6: number,  // 24
    7: number,  // 32
    8: number,  // 40
    9: number,  // 48
  },
  focusRingWidth: number,  // 2
  focusRingOffset: number, // 2
  typography: {
    caption:        { fontSize: 12, lineHeight: 18, letterSpacing: 0.5,  fontWeight: '400' },
    bodySm:         { fontSize: 14, lineHeight: 21, letterSpacing: 0,    fontWeight: '400' },
    body:           { fontSize: 16, lineHeight: 24, letterSpacing: 0,    fontWeight: '400' },
    headingSm:      { fontSize: 18, lineHeight: 22, letterSpacing: -0.5, fontWeight: '600' },
    headingLg:      { fontSize: 22, lineHeight: 28, letterSpacing: -0.5, fontWeight: '700' },
    kpi:            { fontSize: 28, lineHeight: 34, letterSpacing: -1,   fontWeight: '700' },
    labelUppercase: { fontSize: 11, lineHeight: 16, letterSpacing: 1,    fontWeight: '600' },
  },
  radius: {
    sm:   4,
    md:   8,
    lg:   12,
    xl:   16,
    full: 9999,
  },
  icon: {
    sm:     16,
    md:     20,
    lg:     24,
    stroke: 1.75,
  },
  layout: {
    buttonMinWidth:        120,
    mediumMinWidth: number,    // baseline 600
    expandedMinWidth: number,  // baseline 840
    minTouchTargetIos:      44,
    minTouchTargetAndroid:  48,
    headerHeight:           56,
    bottomTabHeight:        60,
    contentPadding:         16,
    cardPadding:            16,
    fabSize:                56,
  },
  duration: {
    fast:   150,
    base:   200,
    slow:   300,
    xslow:  500,
  },
  spring: {
    medium: { damping: 18, stiffness: 180, mass: 1 },
  },
  pressScale: 0.96,
  shadow: {
    sm: { shadowColor: '#000000', offset: { width: 0, height: 1 }, opacity: 0.05, radius: 2,  elevation: 1 },
    md: { shadowColor: '#000000', offset: { width: 0, height: 2 }, opacity: 0.1,  radius: 6,  elevation: 3 },
    lg: { shadowColor: '#000000', offset: { width: 0, height: 4 }, opacity: 0.15, radius: 12, elevation: 8 },
    xl: { shadowColor: '#000000', offset: { width: 0, height: 8 }, opacity: 0.2,  radius: 20, elevation: 16 },
  },
  zIndex: {
    base:        0,
    sticky:      10,
    fab:         20,
    bottomTab:   30,
    bottomSheet: 40,
    modal:       50,
    toast:       60,
    overlay:     70,
  },
}

// Usage in components:
// tokens.color.primary          ✅
// tokens.space[4]               ✅
// tokens.typography.headingSm   ✅
// tokens.zIndex.bottomSheet     ✅
// tokens.icon.sm                ✅
// tokens.layout.buttonMinWidth  ✅
// tokens.layout.headerHeight     ✅
// getShadowStyle('xl')             ✅
// tokens.color.onPrimary         ✅  (= #111111 — dark text on gold)
```

Feature UI MUST access the active token value only through:

```ts
const tokens = useThemeTokens();
```

Feature UI MUST NOT import `lightTheme`, `darkTheme`, `tokenDefinitions`, or a
static `tokens` object directly. Those imports are restricted to `src/core/theme/`.

### Machine-Readable Token Authority & Sync

The host generates its value catalogue from `src/core/theme/tokenDefinitions.ts`. Review changes in one source and regenerate the documented outputs. The host must also expose the verified active theme API.

A CI token-sync script compares:
- token property names and hierarchy;
- light and dark value pairs;
- deprecated token aliases;
- WCAG AA contrast compliance (4.5:1 minimum for all text including large text; 3:1 for non-text icons/UI components).

### Theme Consumption Performance Rule

Feature UI MUST obtain tokens through `useThemeTokens()`.

For render-heavy components:
- Memoize token-dependent named styles on every reactive input used by the factory, including the resolved token object and any measured values.
- list item components (e.g. inside `FlashList`) MUST avoid recreating style objects on every render;
- memoization MUST NOT bypass dynamic theme switching;
- static token imports remain strictly forbidden outside `src/core/theme/`.

**Workflow rule (when a new token is needed):**
1. Verify the semantic need and request the scoped design and host change if outside write authority.
2. Update the single editable source, both light/dark modes and validation in the approved host scope.
3. Regenerate derivative artifacts and documentation. Record names only in the leaf theme contract.
4. Validate both light/dark modes, accessibility, navigation chrome and overlays. Never guess a key.


**Token categories that MUST be explicitly declared in the React Native theme module:**
- Color tokens (Section 1)
- Status text/background tokens (Section 8)
- Payment text/background tokens (Section 8a)
- Spacing tokens (Section 2)
- Typography line-height tokens (Section 3)
- Typography letter-spacing tokens (Section 3)
- Border radius tokens (Section 4)
- Layout tokens (Section 5A)
- Icon size tokens (Section 5B)
- Touch target tokens (Section 6)
- Motion duration tokens (Section 7)
- Press-scale/spring tokens (Section 7)
- Opacity tokens (Section 1)
- Skeleton tokens (Section 1)
- Elevation/shadow tokens (Section 10)
- Z-index/elevation stack (Section 15)

**CI Check Requirements (Mandatory Sync & Enforcements):**
CI MUST fail when:
- the React Native theme implementation references an unknown token;
- a required Light/Dark token pair is incomplete;
- token values are out of sync with the theme module;
- deprecated tokens are used;
- defined text/background semantic pairs fail WCAG AA contrast requirements;
- interactive controls fail the required minimum touch-target size (44pt/48dp);
- any screen component introduces a raw visual design value for color, spacing,
  typography, radius, icon size, touch target, shadow, opacity, duration,
  z-index, or elevation without using an approved token or a documented
  `// design-exception:`.

Structural React Native values are permitted where they are not visual design
choices, including Flexbox control values, Boolean props, semantic native props,
`StyleSheet.hairlineWidth`, and documented runtime/native-library requirements.

**Token Validation Tooling (Required):**
A token-sync script MUST be included in the CI pipeline that:
1. Derives the catalogue from the typed source and verifies exported token names, generated values, light/dark parity, portal coverage and active usage. Fail on stale output.
2. Verifies every Light/Dark token pair is complete (no orphaned light-only or dark-only tokens).
3. Verifies no deprecated token names appear anywhere in the codebase.
4. Tests actual semantic pairs, composite opacity and light/dark modes against §1A. Include all text states and required non-text boundaries.
5. Verifies all interactive control sizes meet the minimum 44pt/48dp touch target.

This script runs on every PR and blocks merge on failure.

---

## 20. Premium Native Micro-Interactions (The WOW Factor)

To ensure the application feels like a world-class, premium native app, **every developer and AI agent MUST adhere to these interaction details:**

1. Use semantic motion only when permitted by the current OS setting and §7. Keep the hit area stable. Reduced motion overrides scale, spring and stagger examples.
2. Provide visual and accessible feedback first. Approved haptics are optional.

Haptic feedback is a progressive enhancement, not a mandatory response to every
tap or navigation event.

Use haptics only for meaningful state transitions such as:
- successful submit, confirmation, or completion;
- destructive action confirmation;
- validation failure or blocked action;
- selection/toggle state change where tactile confirmation adds value.

Do NOT use haptics for:
- ordinary navigation;
- list scrolling;
- passive card presses;
- automatic refreshes;
- repeated rendering;
- background sync;
- automatic retries.

Haptic failure or unsupported-device behavior MUST safely no-op and MUST NOT
delay, block, or change the user action.

   - **Light Impact:** Minor UI changes (switches, dropdown toggles).
   - **Success Notification:** Completing a wizard, saving a form, processing payment.
   - **Error Notification:** Destructive actions, or when validation fails.
3. **Pull-to-refresh.** Use the native control with an appropriate tested foreground accent on its actual surface. Keep an accessible equivalent action for refresh.

### Haptic Failure Safety & Progressive Enhancement

Haptic feedback is a progressive enhancement:
- A haptic failure MUST NOT block navigation, submit, mutation, or UI state changes.
- Haptics must be triggered through one central adapter (`src/core/interaction/haptics.ts`).
- The adapter must safely no-op when unsupported, disabled by user preference, or unavailable.
- Haptics must not fire repeatedly during rapid re-renders, list scrolling, or automatic retries.

Haptic priority follows the resolved host preference. A successful committed action may fire one approved cue. A meaningful selection or validation outcome may use an approved distinct cue. Never fire on pending submit, passive press, routine navigation, background updates or automatic retries. Do not repeat success feedback on rotation or render.

---

## 21. Platform Convention Guidance (iOS & Android)

Mobile users expect familiar native behavior. UI that ignores platform conventions feels foreign and reduces trust. The following platform-specific behaviors MUST be respected:

### Navigation
| Convention | iOS | Android |
|---|---|---|
| Back | Native stack default, accessible back control | System Back and supported predictive behavior |
| Navigation | Preserve native stack interactions | Respect default navigation and modal onRequestClose |
| Unsaved changes | Apply the shared Architecture Rule 41 guard for applicable exits | Same policy, with the correct sheet, modal or navigator callback |

### Android Back Interception Safety

When a custom Android `BackHandler` is required:

- It MUST be registered only while the interception state is active.
- It MUST be removed during cleanup/unmount.
- First back press behavior, repeated back press, sheet/modal dismissal, and
  app-root behavior MUST be tested.
- A custom handler MUST NOT block React Navigation's normal stack pop unless a
  documented unsaved-change or critical-flow reason exists.

### Bottom Sheets & Action Sheets
- Use bottom sheets (slide-up panels) for contextual actions, not full modals. Bottom sheets feel native on both platforms.
- Use `@gorhom/bottom-sheet` or the project-approved equivalent — never build a custom bottom-sheet from scratch without documented approval.
- iOS: Action sheets for simple choices (3 or fewer options). Bottom sheet for richer content.
- Android: Bottom sheets for all contextual selection.

### Date & Time Pickers
- Use platform-native date/time pickers via `@react-native-community/datetimepicker`.
- Never use a custom HTML-style date picker in a native mobile context.
- Android uses the native picker dialog, preferably DateTimePickerAndroid.open when supported by the installed version. Select an appropriate iOS display mode. Preserve cancel, timezone, locale, date-only semantics and validation boundaries.

### Haptics
- Progressive enhancement only via `src/core/interaction/haptics.ts` (`react-native-haptic-feedback`, NOT `expo-haptics`). Unsupported devices or disabled settings safely no-op without blocking the action (authoritative rule: §20).
  - Light impact — meaningful selection/toggle state changes (NOT ordinary navigation or tab switches)
  - Success notification — committed form submit, confirmation, payment success
  - Error notification — validation failure, destructive action confirmation
- Never trigger haptics for navigation, tab switches, scrolling, passive card taps, auto-refresh, or decorative events.

### Permissions Prompts
- Always request permissions with `react-native-permissions` at the time of use, never at app launch.
- Always provide a clear in-app explanation of WHY the permission is needed before the system dialog appears.
- Handle denied permissions gracefully: show an informational UI with a link to Settings — never crash or show a blank screen.

### Icons
- Use `lucide-react-native` as the canonical icon library — 100% symmetry with the Web app's `lucide-react`. Never mix icon families within the same screen.
- Follow iOS (share, chevron) and Android (share, overflow menu) visual metaphors strictly **using `lucide-react-native` icons only** (never install `react-native-vector-icons` or separate native icon packs).
- Always pair icon-only controls with `accessibilityLabel`.

### Status Bar
- Define barStyle per focused screen through one approved StatusBar owner. If the host already owns it, use its verified configuration path and avoid duplicate declarations. On Android 15/16 enforced edge-to-edge, `StatusBar`'s `backgroundColor` prop is deprecated/ignored — paint system-bar backgrounds via safe-area inset views (or `react-native-edge-to-edge` if approved in host `package.json`). Never hardcode a single global style.
- Full-screen modals MUST account for top safe area inset.
- Bottom tab bars MUST account for home indicator safe area.
- Use `react-native-safe-area-context` `<SafeAreaView>` / `useSafeAreaInsets()` at screen roots (never core `SafeAreaView` from `'react-native'`). Never hardcode inset values.

---

## 22. DEFINITION OF DONE — Mobile UI/UX Release Checklist

> Architecture execution modes and the Delivery Freeze Gate apply. A review reports issues without edits. Authorized work may deliver clearly labeled partial source with evidence. Any unverified mandatory runtime, security or accessibility check prevents release readiness. Do not claim a ZIP or device test without direct proof.

### 1. Functional Completeness Gate
- [ ] **End-to-End User Flows:** All documented user flows work end-to-end with verified navigation transitions. — *STOP if broken navigation or orphaned screen.*
- [ ] Verify field-specific limits, authorized defaults, visible and accessible validation, hidden-step focus, denied operations, draft retention, conflict and duplicate-submit guards under Architecture Rule 5.
- [ ] **Authoritative Data Rendering:** All API-driven data renders from real fixture or backend response. — *STOP if hardcoded mock data remains in production paths.*
- [ ] **Mutation Feedback:** All mutations show correct success/error feedback via non-blocking `showToast()` / inline banners with stable `dedupKey` (`Alert.alert()` strictly forbidden). — *STOP if mutation completes without visual feedback or duplicate toasts stack.*
- [ ] Validate nullable, absent, denied and zero values separately. Use Rule 38 for eligible text, Rule 63 for money and Rule 59 for restricted fields.
- [ ] **Debounced Search Inputs:** All search and rapid filter inputs debounced by ≥ 300ms. — *STOP if API triggers on every keystroke.*

### 2. State Coverage Gate (Section 13)
- [ ] **Loading / Skeleton State:** Mimics exact layout of real content (`[Role][Submodule]Skeleton.tsx`); never a full-screen spinner. — *STOP if full-screen spinner used.*
- [ ] **Empty State:** `[Role][Submodule]EmptyState.tsx` rendered with icon, message, and CTA where applicable. — *STOP if blank screen shown on empty list.*
- [ ] Provide safe localized recovery, with a retry only for a permitted operation and a reconciliation path for uncertain writes.
- [ ] **Large List Virtualization:** Use tuned `FlatList` or approved compatible `@shopify/flash-list` (verify installed major; measure representative release-build scrolling/memory per Architecture Rule 8A). — *STOP if plain `ScrollView` wraps dynamic `.map()`.*
- [ ] Distinguish session recovery, server denial and device permission. Show Settings only for appropriate blocked OS permissions.
- [ ] Verify cached empty, valid stale, disconnected without cache and prohibited offline writes.
- [ ] Test all applicable scenario families under Architecture Rule 7A.1, including distinct timeout and gateway cases. Keep seeds minimal and private test data synthetic.

### 3. Accessibility Gate (Section 1C)
- [ ] **Interactive Labels (§1C):** Icon-only and ambiguous controls expose explicit localized `accessibilityLabel`; text-labelled native controls use clear visible localized text as their accessible name. — *STOP if icon-only or ambiguous control lacks accessible name.*
- [ ] **Accessibility Roles:** `accessibilityRole` set correctly on all interactive controls (button, header, link, search). — *STOP if generic view used for interactive element.*
- [ ] **Accessibility States:** `accessibilityState` reflects current state (disabled, selected, busy, checked). — *STOP if disabled button fails to declare disabled state.*
- [ ] **Reading Order:** Logical traversal order matches visual reading order across all screen sizes. — *STOP if screen reader navigates elements out of logical order.*
- [ ] Confirm effective minimum hit areas of 44pt iOS and 48dp Android. Check parent clipping, overlap, adjacent targets and accessible alternatives.
- [ ] **Dynamic Type Scaling:** Dynamic Type tested at largest accessibility size without text truncation. — *STOP if text clips or overflows container.*
- [ ] Apply the complete §5D matrix. Check localized expansion, RTL, maximum text, no inaccessible clipping, responsive pane transitions and unchanged dirty state. Track simulated, device and deferred results separately.
- [ ] **Reduced Motion:** Reduced-motion behavior verified; non-animated transitions work when enabled. — *STOP if animation triggers despite reduced-motion preference.*
- [ ] **Async Announcements:** Error and success states are announced using the appropriate platform mechanism—`accessibilityLiveRegion` on Android and `AccessibilityInfo.announceForAccessibility` on iOS. — *STOP if critical alert omitted from screen reader.*
- [ ] **Non-Color State Differentiation:** Color is never the sole state differentiator; paired with text or icon. — *STOP if state distinguished only by red/green color.*

### 4. Design System Compliance Gate
- [ ] **Zero Magic Values:** No raw hex/RGB/arbitrary values in any component (Section 1 — Global Token Rule). — *STOP if raw color string or arbitrary number in StyleSheet.*
- [ ] **Documented Exceptions:** All runtime-derived exceptions documented with `// design-exception: <reason>`. — *STOP if undocumented raw value found.*
- [ ] **Typography Tokens:** Typography uses token values from Section 3 (exact numeric `fontSize`, `lineHeight`). — *STOP if ad-hoc font size declared.*
- [ ] **Motion Tokens:** All animations use motion token durations from Section 7. — *STOP if hardcoded millisecond duration used.*
- [ ] **Named Z-Index:** Z-index uses named tokens from Section 15. — *STOP if arbitrary zIndex value used.*

### 5. Platform Conventions Gate (Section 21)
- [ ] **Back Navigation:** Back navigation works correctly on both iOS (native swipe) and Android (hardware back). — *STOP if Android back button exits app unexpectedly.*
- [ ] **Safe Area Handling:** Screen roots use `<SafeAreaView>` / `useSafeAreaInsets()` from `react-native-safe-area-context` (never deprecated core `SafeAreaView` from `'react-native'`). — *STOP if content clips notch, dynamic island, or home bar.*
- [ ] **Status Bar Styling:** Status bar style set per-screen (`barStyle` only — Android 15/16 edge-to-edge ignores `backgroundColor` prop) matching background contrast. — *STOP if white status icons on white background.*
- [ ] **Native Pickers & Sheets:** Platform-native date/time pickers and bottom sheets (`@gorhom/bottom-sheet`) used. — *STOP if custom web select dropdown used.*
- [ ] **Haptic Feedback (Progressive Enhancement, §20):** Where supported and enabled, optional haptics fire only on approved high-value state transitions via `src/core/interaction/haptics.ts` (never on ordinary navigation/passive taps) and safely no-op on failure. — *STOP if haptic failure blocks an action or fires on navigation/scrolling.*
- [ ] **Just-In-Time Permissions:** Permission prompts requested at time of use with clear in-app rationale. — *STOP if permission requested on app launch.*

### 6. Security & Token Sync Gate
- [ ] **Sensitive Data Masking:** Sensitive data masked per Section 16 rules in all list and card views. — *STOP if unmasked PII displayed.*
- [ ] **Zero PII in Telemetry:** No PII in error monitoring or analytics payloads. — *STOP if user emails or tokens logged.*
- [ ] **Server-Enforced Auth, Keychain & Tenant Cache Purge:** Frontend permission checks are UX controls only; tokens reside strictly in `react-native-keychain` (zero `AsyncStorage`); and logout/tenant switch executes `queryClient.clear()` + MMKV/store reset. — *STOP if insecure token storage or cross-tenant cache leak exists.*
- [ ] **Token Sync CI Check:** Token-sync CI script passes (no unknown tokens, no missing dark/light pairs). — *STOP if orphan token found.*
- [ ] Verify the project contrast policy in §1A across both modes, interaction states, masked and disabled text, overlays and large text. Informative boundaries must pass on their actual surfaces.
- [ ] **UTF-8 & Mojibake Cleanliness (Mobile Rule 22 #16):** Source `.ts`/`.tsx`/`.json` and `_locales/` files pass UTF-8 no-BOM and zero mojibake scan (`npm run i18n:encoding`). — *STOP if BOM or corrupted characters exist.*

### 7. Documentation & Testing Gate
- [ ] **Sub-Module Theme Contract Artifact:** `[role]_[submodule]_theme_contract.md` lists all consumed tokens for this sub-module. — *STOP if theme contract missing or empty.*
- [ ] **Sub-Module Feature Spec Sync:** `[role]_[submodule]_features.md` updated with all 22 canonical sections (including Section 20 Standalone Harness). — *STOP if features doc out of sync.*
- [ ] **Sub-Module Forbidden Patterns:** `[role]_[submodule]_forbidden.md` present with zero cross-submodule imports and parent shared folder ban. — *STOP if forbidden patterns missing or generic.*
- [ ] **Behavioral Tests:** Component and hook tests verify real user actions (tap -> submit -> visible state update). — *STOP if tests only check shallow renders.*
- [ ] **Maestro E2E Flows:** E2E tests verify critical mobile flows (login, CRUD, permissions). — *STOP if critical user journey lacks E2E coverage.*
