# plans_pricing_catalog — Forbidden Patterns

- Do **not** emit uppercase enum strings (`DAILY`, `WEEKLY`, `REALTIME`, `STANDARD`, `PRIORITY`, `DEDICATED`, `STARTER`, `PROFESSIONAL`, `ENTERPRISE`, `CUSTOM`) in `POST`/`PUT` payloads. Backend `PlanCreateRequestSchema` requires exact title-case enums.
- Do **not** import from sibling submodules or role-level shared buckets (`@/app/frontend_superadmin/lib/*`, `@/app/frontend_superadmin/components/*`).
- Do **not** add a 3rd export (`SUPERADMIN_NAVIGATION_ROUTES`) to `config/superadmin_plans_pricing_catalog.url_config.ts`. Only `_ROUTES` and `_API` are allowed (Rule 11).
- Do **not** pass `valueAsNumber: true` on optional numeric inputs (converts empty string to `NaN` and breaks Zod `.optional()`). Use `setValueAs` returning `undefined` for empty strings.
- Do **not** invent fake fallback values for missing backend quotas (`smsCredits ?? 500`, `storage ?? '5 GB'`, `'Standard'`). Use `displayValue()`.
- Do **not** use `z-50`, `bg-card` modal overlays, unguarded `animate-spin`/`active:scale-95`/`hover:scale-*`, `window.alert()`, `window.confirm()`, or hardcoded English JSX strings.
- Do **not** claim host browser/E2E checks passed without actual runtime output; mark them `DEFERRED_TO_HOST_RUNTIME`.
