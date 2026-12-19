# plans_promotions — Forbidden Patterns

- Do **not** send `discountPercent` as a string (e.g. `"20.0000"`) or `maxUses` as `null` in `POST`/`PUT` payloads. Backend `PromotionCreateRequestSchema` strictly enforces integer `discountPercent` (1–100 or `null`) and non-null integer `maxUses` (1–1,000,000).
- Do **not** import from sibling submodules or role-level shared buckets (`@/app/frontend_superadmin/lib/*`, `@/app/frontend_superadmin/components/*`).
- Do **not** add a 3rd export (`SUPERADMIN_NAVIGATION_ROUTES`) to `config/superadmin_plans_promotions.url_config.ts`. Only `_ROUTES` and `_API` are allowed (Rule 11).
- Do **not** toggle promo active/inactive state without `useSuperadminPlansPromotionsConfirm()`.
- Do **not** use fake KPI widths (`sa-w-85`, `sa-w-60`) or dynamic interpolated Tailwind classes (`sa-w-${percent}`). Use semantic `<progress>`.
- Do **not** use `z-50`, `bg-card` modal overlays, unguarded `animate-spin`/`active:scale-95`, `window.alert()`, `window.confirm()`, or hardcoded English JSX strings.
- Do **not** claim host browser/E2E checks passed without actual runtime output; mark them `DEFERRED_TO_HOST_RUNTIME`.
