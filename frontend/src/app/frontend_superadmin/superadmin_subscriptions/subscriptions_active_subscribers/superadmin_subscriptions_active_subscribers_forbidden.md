# subscriptions_active_subscribers — Forbidden Patterns

- Do **not** import from sibling submodules or role-level shared buckets (`@/app/frontend_superadmin/lib/*`, `@/app/frontend_superadmin/components/*`). Keep `Envelope.ts`, `Pagination.tsx`, `SectionBoundary.tsx`, and skeletons leaf-local (Strict WET).
- Do **not** add a 3rd export (such as `SUPERADMIN_NAVIGATION_ROUTES`) to `config/superadmin_subscriptions_active_subscribers.url_config.ts`. Only `SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTES` and `SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API` are allowed (Rule 11).
- Do **not** add cross-domain or sibling backend endpoints (e.g., `/plans`, `/users`, `/subscriptions/overview`) to `_API`.
- Do **not** hardcode business plan options (`Enterprise`, `Pro`, `Starter`), fake KPI progress widths (`sa-w-82`, `sa-w-75`), or dynamic interpolated Tailwind classes (`sa-w-${percent}`).
- Do **not** re-export utilities from another file (zero barrel files / re-export facades). Import `printSuperadminSubscriptionsRoster` directly from `PrintUtils.ts`.
- Do **not** generate HTML Excel or Print markup without `escapeHtml()`, or CSV cells without formula-injection escaping (`=`, `+`, `-`, `@`, `\t`, `\r`).
- Do **not** send state-changing `POST` requests without `Idempotency-Key: UUIDv4` or bypass `useSuperadminSubscriptionsActiveSubscribersConfirm()` for batch dispatch logging.
- Do **not** use `window.alert()`, `window.confirm()`, `z-50` modals, `bg-card` modal overlays, raw `fetch`/`axios`, or `any`/`@ts-ignore`.
- Do **not** hardcode user-facing English copy in JSX/toasts or edit submodule locales without syncing `src/lib/locales/superadmin_merged_{en,hi}.json`.
- Do **not** claim host browser/E2E checks passed without actual runtime output; mark them `DEFERRED_TO_HOST_RUNTIME`.
