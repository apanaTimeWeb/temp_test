# subscriptions-overview Feature Spec

## 1. Module Identity
- Role: `superadmin` | Domain: `superadmin-subscriptions` | Submodule: `subscriptions-overview`
- Path: `backend/src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview`

## 2. Purpose
Manages SaaS subscription overview listing, KPI summaries, plan catalog lookup, promotion code validation, detail/history queries, creation, optimistic-locked updates, lifecycle status actions, and internal draft runtime commands.

## 3. Actors & Roles
- `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`

## 4. Permissions
- `view`, `detail`, `create`, `update`, `action`, `history` under `superadmin.subscriptions.overview.*`

## 5. Public Routes (9)
- `POST /`, `PATCH /:subscriptionId`, `POST /actions`
- `GET /`, `GET /summary`, `GET /plans`, `GET /promotions/validate`, `GET /:subscriptionId`, `GET /:subscriptionId/history`

## 6. Request / Response Contracts
- Filter, Create, Update, Action, History schemas (Zod `.strict()`) + `class-validator` DTOs + Swagger metadata.

## 7. Domain Rules
- `read-model.domain.ts`: display/lifecycle status mapping, billing cycle mapping, KPI calculation (`totalMrr`, `totalArr`, counts, `autoRenewalEnabledCount`, `averageDiscountPercent`).
- `subscription.domain.ts`: strict draft input validation and immutable snapshot mapping.

## 8. Persistence & Tables
- Owned tables: `superadmin_subscriptions_overview_records` (`3` rows), `superadmin_subscriptions_overview_history` (`4` rows), `superadmin_saas_subscriptions` (`0` rows).
- Read-only lookups: `superadmin_saas_plans` (`5` rows), `superadmin_saas_promotions` (`4` rows), `superadmin_plans_promotion_redemptions` (`0` rows, append-only).

## 9. P0-OWN Ownership Notes
- Zero sibling TS imports; no sibling writes; read-only same-DB plan/promo lookups documented in `required-core-contracts.json`.

## 10. Transactions & Atomicity
- `commitMutationWithHistoryAsync` atomically writes record (`ON CONFLICT DO NOTHING` on create; CAS `WHERE deleted_at IS NULL AND revision = $21` on update/action), history, `audit_logs` (`$5::text`), and `outbox_events` (`$3::text`).

## 11. Idempotency
- Class-level `SuperadminIdempotencyInterceptor` on command controller + optional `CoreIdempotencyPort` inside services.

## 12. Events (Rule 50)
- `CREATED` & `UPDATED` registered in `src/core/event-registry.constants.ts`.
- `ACTION_APPLIED`, `RENEWED`, `SUSPENDED`, `CANCELLED` pending host registration.

## 13. Security & Privacy
- Verified actor via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `resolveVerifiedSuperadminActor`.
- Parameterized SQL with `escapeLikePattern` + `ESCAPE '\\'`.
- Safe Zod field codes and `mapOverviewPgError` (zero raw SQL / schema leaks).

## 14. Error Handling & Envelope
- `SuperadminResponseInterceptor` on both controllers (direct RAG output without double-wrap; pre-enveloped `{ success: true }` responses pass through).
- Typed exceptions: Forbidden, NotFound, Validation (`400`), Conflict (`409`), Internal (`500`).

## 15. External Integrations
- None inside this submodule.

## 16. Performance & Pagination
- `list()` runs `items`, `COUNT(*)`, and summary query via `Promise.all`; `page` `1..10000`, `limit` `1..100`; tie-breaker `, id DESC`.

## 17. Observability
- `audit_logs` & `outbox_events` committed per mutation with `request_id`, `actor_id`, `actor_role`, `ip_address`.

## 18. Localization
- Roman Hinglish EN/HI JSON files under `overview-locales/{en,hi}/` with exact key parity and zero Devanagari.

## 19. Frontend Read-Only Parity
- Matches `frontend/src/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api.ts`.

## 20. Offline Fixtures & Testing
- `overview-tests/fixtures/core-contracts.stub.ts`
- `overview-tests/fixtures/superadmin-subscriptions-overview-mock-scenarios.ts` (8-state catalog)
- `overview-tests/unit/superadmin-subscriptions-overview-use-cases.test.ts`
- `overview-tests/integration/superadmin-subscriptions-overview-postgres.read-only.test.ts`

## 21. Known Follow-Ups
- `Rule 0I`: `nonTestNonMigTs > 25` (`37` source files across overview CRUD + internal draft runtime; 1 primary `Subscription` aggregate + history; candidate future split if lifecycles diverge).
- `Rule 25`: `superadmin_subscriptions_overview_records.mrr` is `numeric` while `superadmin_saas_subscriptions.recurring_amount_minor` is `bigint`.
- Host gaps: register remaining 4 Rule 50 events, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners, 3 pre-existing `src/core/database/` TS errors.

## 22. Out-of-Scope Boundaries
- Frontend edits, sibling modules, `src/core/`, `superadmin-core/`, applied migrations (`Rule 19`), DDL on existing user DB, and unapproved package installs.
