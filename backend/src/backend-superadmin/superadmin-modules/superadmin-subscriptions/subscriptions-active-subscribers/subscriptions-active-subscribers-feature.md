# subscriptions-active-subscribers Feature Spec

## 1. Module Identity
- Role: `superadmin`
- Domain: `superadmin-subscriptions`
- Submodule: `subscriptions-active-subscribers`
- Path: `backend/src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers`

## 2. Purpose
Provides the superadmin active-subscribers directory, KPI summary (`Paid`, `Due Soon`, `Overdue`, `totalMrr`, `overdueMrr`, `whatsappReachableCount`), PII-safe RAG view, and idempotent bulk WhatsApp dispatch metadata batch logging.

## 3. Actors & Roles
- `UserRole.SUPERADMIN`
- `UserRole.PLATFORM_ADMIN`

## 4. Permissions
- `superadmin.subscriptions.active_subscribers.view` (`GET /`)
- `superadmin.subscriptions.active_subscribers.whatsapp_dispatch` (`POST /whatsapp-dispatch`)

## 5. Public Routes
- `GET /api/v1/superadmin/subscriptions/active-subscribers`
- `POST /api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch`

## 6. Request / Response Contracts
- `SuperadminActiveSubscribersFilterSchema` / `SuperadminSubscriptionsActiveSubscribersFilterDto`
- `SuperadminActiveSubscribersBulkWhatsappDispatchSchema` / `SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchRequestDto`
- `SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto`

## 7. Domain Rules
- `computeActiveSubscribersKpiSummary` calculates counts, MRR sums (rounded to 2 decimals), and WhatsApp-reachable counts across all non-deleted records.
- Bulk WhatsApp dispatch deduplicates `subscriberIds`, skips records without a non-empty `phone`, and honors `includeOverdueOnly`.

## 8. Persistence & Tables
- Reads `public.superadmin_subscriptions_overview_records` (`deleted_at IS NULL`) with parameterized SQL, `ESCAPE '\\'`, and deterministic `ORDER BY updated_at DESC, id DESC`.
- Writes `public.audit_logs` (`resource_id` cast `$4::text`) and `public.outbox_events` (`SUBSCRIPTIONS.ACTIVE_SUBSCRIBER.WHATSAPP_DISPATCHED`, schema v1) in a single DB transaction.

## 9. P0-OWN Ownership Notes
- Zero sibling TS imports.
- Cross-submodule table read debt: queries `public.superadmin_subscriptions_overview_records` (preserved for live FE/PG parity; `superadmin_saas_subscriptions` currently has `0` rows).

## 10. Transactions & Atomicity
- `sendBulk()` executes `resolveAuditableActorId`, `audit_logs` insert, and `outbox_events` insert inside a single `dataSource.transaction`.

## 11. Idempotency
- `POST /whatsapp-dispatch` applies `SuperadminIdempotencyInterceptor`.
- Host caveat: shared interceptor uses RAM fallback when actor UUID is absent from `public.users`.

## 12. Events (Rule 50)
- Emits `SUBSCRIPTIONS.ACTIVE_SUBSCRIBER.WHATSAPP_DISPATCHED` (v1). Pending host registration in `src/core/event-registry.constants.ts`.

## 13. Security & Privacy
- Fail-closed actor verification via `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, and `resolveVerifiedSuperadminActor`.
- Zero `'system'` actor fallback in repository.
- RAG output masks `billingContact` and omits raw `phone` / `email`.
- Safe Zod validation error codes (no raw schema/input echo) and mapped PG error codes (`22P02`, `23505`, `23503`).

## 14. Error Handling & Envelope
- Typed exceptions: `Forbidden`, `Validation` (`400`), `Conflict` (`409`), `Internal` (`500`).
- Responses wrapped via `SuperadminResponseInterceptor` (skipped for `?format=rag`).
- Host caveat: `CoreApiExceptionFilter` strips `validationErrors` / `errorCode` sub-codes.

## 15. External Integrations
- Metadata-only WhatsApp dispatch batch recording; no direct WhatsApp/Twilio/Meta provider call or `admin_whatsapp_logs` write.

## 16. Performance & Pagination
- `list()` runs `items` (`LIMIT/OFFSET`), `COUNT(*)`, and summary query via `Promise.all`.
- `page` bounded `1..10000`, `limit` bounded `1..100`.
- `findOverdueWithPhoneAsync()` filters in PostgreSQL.

## 17. Observability
- Audit trail persisted to `public.audit_logs` with `request_id`, `actor_id`, `actor_role`, `ip_address`.

## 18. Localization
- EN/HI Roman Hinglish locale JSON files under `active-subscribers-locales/{en,hi}/` with exact key parity and zero Devanagari.

## 19. Frontend Read-Only Parity
- Matches `frontend/src/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/api/superadmin_subscriptions_active_subscribers.api.ts` and `SuperadminSubscriptionsActiveSubscribersSchema.ts`.

## 20. Offline Fixtures & Testing
- `active-subscribers-tests/fixtures/core-contracts.stub.ts`
- `active-subscribers-tests/fixtures/superadmin-subscriptions-active-subscribers-mock-scenarios.ts` (8-state catalog)
- `active-subscribers-tests/unit/superadmin-subscriptions-active-subscribers-use-cases.test.ts`
- `active-subscribers-tests/integration/superadmin-subscriptions-active-subscribers-postgres.read-only.test.ts`

## 21. Known Follow-Ups
- Register `SUBSCRIPTIONS.ACTIVE_SUBSCRIBER.WHATSAPP_DISPATCHED` in `src/core/event-registry.constants.ts`.
- Product decision on canonical table (`superadmin_subscriptions_overview_records` vs `superadmin_saas_subscriptions` / read view).
- Real async WhatsApp delivery via BullMQ/provider (currently metadata batch only; `bullmq` not installed).
- Zod vs `class-validator` harmonization at controller boundary.

## 22. Out-of-Scope Boundaries
- Frontend edits, sibling modules, `src/core/`, `superadmin-core/`, DDL on existing DB, and unauthorized package installs are forbidden.
