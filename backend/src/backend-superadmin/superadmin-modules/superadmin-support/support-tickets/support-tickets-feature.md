# support-tickets Feature Spec

## 1. Module Identity
- Role: `superadmin` | Domain: `superadmin-support` | Submodule: `support-tickets`
- Path: `backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets`

## 2. Purpose
Provides SaaS support ticket listing, filtering, KPI summary, PII-safe RAG context, creation, and status/assignment/escalation/resolution transitions.

## 3. Actors & Roles
- `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`

## 4. Permissions
- Role-guard enforced (`SUPERADMIN`, `PLATFORM_ADMIN`); no granular permission codes invented beyond baseline contract.

## 5. Public Routes (3)
- `GET /api/v1/superadmin/support/tickets`
- `POST /api/v1/superadmin/support/tickets`
- `PATCH /api/v1/superadmin/support/tickets/:ticketId/transition`

## 6. Request / Response Contracts
- `SuperadminSupportTicketListQuerySchema` / `Dto`
- `SuperadminSupportTicketCreateSchema` / `Dto`
- `SuperadminSupportTicketTransitionSchema` / `Dto`

## 7. Domain Rules
- Tickets start in `Open` status; `Urgent` priority sets `slaBreach: true`.
- Safe `parseTicketJson` prevents read failures on corrupted JSONB text.

## 8. Persistence & Tables
- Active: `public.superadmin_support_tickets_records` (`4` rows).
- Conditional normalized entities (`0` rows): `superadmin_support_tickets`, `messages`, `attachments`, `escalations`, `support_access_grants`.

## 9. P0-OWN Ownership Notes
- Zero sibling TS imports, zero sibling table reads or writes.

## 10. Transactions & Atomicity
- `saveAsync()` atomically executes ticket insert/update (no soft-delete resurrection), `audit_logs` (`$5::text`), and `outbox_events` (`$3::text`) inside one DB transaction.

## 11. Idempotency
- Class-level `SuperadminIdempotencyInterceptor` on `CommandController` (matches FE `Idempotency-Key` header).

## 12. Events (Rule 50)
- `SUPPORT.TICKET.CREATED`, `SUPPORT.TICKET.TRANSITIONED` (pending registration in `src/core/event-registry.constants.ts`).

## 13. Security & Privacy
- `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `resolveVerifiedSuperadminActor`.
- Parameterized SQL with `escapeLikePattern` + `ESCAPE '\\'`.
- RAG mapper omits `phone`/`email`/`contact`.
- Safe Zod field-name error codes + `mapSupportTicketsPgError`.

## 14. Error Handling & Envelope
- `SuperadminResponseInterceptor` on both controllers; typed `Forbidden`, `Validation`, `NotFound`, `Conflict`, `Internal` exceptions.

## 15. External Integrations
- None inside this submodule.

## 16. Performance & Pagination
- `findPageAsync()` runs `COUNT(*)`, summary aggregate, and `LIMIT/OFFSET` page via `Promise.all` with `ORDER BY updated_at DESC, id DESC`. `page` `1..10000`, `limit` `1..100`.

## 17. Observability
- `audit_logs` & `outbox_events` persisted per mutation with `request_id`, `actor_id`, `actor_role`, `ip_address`.

## 18. Localization
- Roman Hinglish EN/HI JSON files under `tickets-locales/{en,hi}/` with exact key parity and zero Devanagari.

## 19. Frontend Read-Only Parity
- Matches `frontend/src/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets_overview.api.ts`.

## 20. Offline Fixtures & Testing
- `tickets-tests/fixtures/core-contracts.stub.ts`
- `tickets-tests/fixtures/superadmin-support-tickets-mock-scenarios.ts` (8-state catalog)
- `tickets-tests/unit/superadmin-support-tickets-{use-cases,conditional,metadata}.test.ts`
- `tickets-tests/integration/superadmin-support-tickets-postgres.read-only.test.ts`

## 21. Known Follow-Ups
- Dual tables alignment (`superadmin_support_tickets_records` vs normalized `superadmin_support_tickets` tables).
- Granular permission codes decision (currently role-guard enforced).
- Host gaps: register `SUPPORT.TICKET.*` in `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter` sub-code passthrough, `SuperadminIdempotencyInterceptor` RAM fallback, `bullmq`, CI scanners, 3 pre-existing `src/core/database/` TS errors.

## 22. Out-of-Scope Boundaries
- Frontend edits, sibling modules, `src/core/`, `superadmin-core/`, applied migrations (`Rule 19`), DDL on existing user DB, and unapproved package installs.
