# superadmin_subscriptions_overview — Forbidden Dependencies and Behaviors

- No imports from sibling sub-modules, including their components, hooks, stores, types, schemas, mocks, or utilities.
- No imports from role-level business buckets (`@/app/frontend_superadmin/lib/*`, `@/app/frontend_superadmin/components/*`). Use leaf-local WET helpers (`utils/SuperadminSubscriptionsOverviewEnvelope.ts`, `components/SuperadminSubscriptionsOverviewPagination.tsx`, `components/SuperadminSubscriptionsOverviewListSkeleton.tsx`).
- No shared parent `common/` or `shared/` folders.
- No third export from `config/superadmin_subscriptions_overview.url_config.ts` (Rule 11: strictly `_ROUTES` and `_API` only) and zero sibling backend submodule API URLs.
- No invented endpoints, fields, permissions, feature flags, or response shapes.
- No fake business fallbacks (`'Starter'`, `'Central Library Account'`, `'Library Account'`) in runtime normalization, UI cells, or payloads — use `displayValue()`.
- No semantic background/border opacity modifiers (`bg-primary/10`, `border-border/60`, etc.) or `z-50` modals covering `z-40` popovers (`z-30` for modals).
- The sub-module root contains only route entries and this documentation trio.
- No barrel files or re-export facades (including re-exports between utility files).
- No direct inline mutations in JSX; use named feature-local mutation hooks with UUIDv4 `Idempotency-Key` lifecycle.
- No claim of host authorization, runtime test, build, or accessibility success without execution evidence.
## Module-Specific Guardrails

- Preserve the public route keys and query-parameter behavior documented for `subscriptions_overview`; route changes require an explicit host integration decision.
- Keep every source, mock, test, schema, and fixture owned by `subscriptions_overview` inside this leaf; do not import business code from sibling leaves.
- Use only endpoint paths, request fields, response shapes, and permissions evidenced by this leaf's existing source contracts.
- For actions marked preview-only or unavailable, do not show success feedback that implies a server write or durable persistence.
- Preserve the module's observed UI fields, accessible names, loading/empty/error states, and responsive behavior when refactoring.
- Update this feature map, forbidden list, and theme contract together whenever the module's routes, API contract, or state ownership changes.

## Host and Backend Boundaries

- Do not invent API endpoints, write schemas, permission grants, or persistence behavior absent a verified host contract.
- Keep preview/local state visibly distinct from durable server success.
- Do not log secrets or unnecessary personal data.
