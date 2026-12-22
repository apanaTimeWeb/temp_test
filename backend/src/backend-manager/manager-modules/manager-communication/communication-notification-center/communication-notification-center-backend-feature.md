---
feature: "manager-communication-notification-center"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "communication-notification-center-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_SOURCE_AND_LIVE_READONLY_PG"
portability_score: "NOT_CERTIFIED (host runtime & CI scanners outside unit scope)"
---

# Manager communication-notification-center Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 7 HTTP routes under `/api/v1/manager/communication/notifications`: `GET /`, `GET /member-options`, `GET /quick-templates`, `POST /`, `PATCH /:id/read`, `POST /clear-all`, `DELETE /:id`.
- **In-Scope**: `ManagerCommunicationNotificationCenterService`, `ManagerCommunicationNotificationCenterReadRepository`, `ManagerCommunicationNotificationCenterRepository`, `audit.helper.ts`, pure/RAG mappers, DTOs, types, constants, exceptions, EN/HI Roman Hinglish locales.
- **Non-Scope / Delegated**: JWT verification/RBAC (`JwtAuthGuard`, `RolesGuard`), idempotency interceptor (`manager-core`), global exception filter, outbox relay worker, external WhatsApp/SMS/Email delivery providers, and sibling modules (`communication-complaints`, `communication-whatsapp-logs`, `communication-whatsapp-templates`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `communication-notification-center.module.ts` | module | Autonomous NestJS module wiring query/command controllers, read/write repos, and service |
| `notification-center-constants/manager-communication-notification-center.constants.ts` | constants | Rate tiers, channels, priorities, limits, registered event names, error & message keys |
| `notification-center-types/manager-communication-notification-center.types.ts` | types | Actor context, filter, row, member option, quick template, audit/outbox input types |
| `notification-center-domain/manager-communication-notification-center.domain.ts` | domain | `ManagerNotificationDomain` contract |
| `notification-center-dto/manager-communication-notification-center.dto.ts` | dto | Validated & sanitized `ManagerNotificationCenterQueryDto`, `CreateManagerNotificationDto` |
| `notification-center-exceptions/manager-communication-notification-center.exceptions.ts` | exception | Typed 400/403/404/409/500/503 exceptions |
| `notification-center-mappers/manager-communication-notification-center.mapper.ts` | mapper | Pure `toDomain` / `toEntity` mapper preserving FE `'Delivered'` status compatibility |
| `notification-center-mappers/manager-communication-notification-center-rag.mapper.ts` | mapper | Envelope-preserving `?format=rag` projection stripping PII |
| `notification-center-repositories/manager-communication-notification-center-audit.helper.ts` | helper | Shared SELECT projection, `unwrapReturningRows`, `audit_logs` + `outbox_events` writer |
| `notification-center-repositories/manager-communication-notification-center-read.repository.ts` | repository | Read-only SQL for notifications (with COUNT), member options, quick templates, branch checks |
| `notification-center-repositories/manager-communication-notification-center.repository.ts` | repository | Write SQL (`sendNotification`, `markRead`, `clearAll`, `dismissNotification`) with `FOR UPDATE` & `revision` |
| `notification-center-services/manager-communication-notification-center-guard.helper.ts` | helper | Pure UUID, DB, branch-scope, text-bounds, and error-envelope helpers |
| `notification-center-services/manager-communication-notification-center.service.ts` | service | Tenant/branch guard, validation, pagination meta, transaction orchestration |
| `notification-center-controllers/manager-communication-notification-center-query.controller.ts` | controller | 3 GET routes with actor extraction, Swagger docs, and envelope-wrapped `?format=rag` |
| `notification-center-controllers/manager-communication-notification-center-command.controller.ts` | controller | 4 command routes with `IdempotencyInterceptor`, `ParseUUIDPipe`, actor extraction, Swagger docs |
| `notification-center-locales/{en,hi}/*.json` | locales | 1:1 EN and Roman Hinglish error/message bundles |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Auth | Idempotency |
|---|---|---|---|---|
| `QueryController.listNotifications` | GET | `/api/v1/manager/communication/notifications` | `JwtAuthGuard`, `RolesGuard` | — |
| `QueryController.listMemberOptions` | GET | `/api/v1/manager/communication/notifications/member-options` | `JwtAuthGuard`, `RolesGuard` | — |
| `QueryController.listQuickTemplates` | GET | `/api/v1/manager/communication/notifications/quick-templates` | `JwtAuthGuard`, `RolesGuard` | — |
| `CommandController.sendNotification` | POST | `/api/v1/manager/communication/notifications` | `JwtAuthGuard`, `RolesGuard` | `IdempotencyInterceptor` |
| `CommandController.markRead` | PATCH | `/api/v1/manager/communication/notifications/:id/read` | `JwtAuthGuard`, `RolesGuard` | `IdempotencyInterceptor` |
| `CommandController.clearAll` | POST | `/api/v1/manager/communication/notifications/clear-all` | `JwtAuthGuard`, `RolesGuard` | `IdempotencyInterceptor` |
| `CommandController.dismissNotification` | DELETE | `/api/v1/manager/communication/notifications/:id` | `JwtAuthGuard`, `RolesGuard` | `IdempotencyInterceptor` |

## 4. Frozen API Contract
See `communication-notification-center-backend-contract.md` for full request/response shapes across all 7 routes and 4 registered events.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_manager/manager_communication/communication_notification_center/{config/*url_config.ts, api/*.api.ts, schemas/*ApiSchema.ts, constants/*Constants.ts}`.
- All 7 FE routes match 1:1. `listNotifications` returns `data: ManagerNotificationDomain[]` + `meta: PaginationMeta` (compatible with FE `ManagerNotificationsListSchema`).
- Known gap (`⚠️`): FE `HistoryColumns`/`HistoryInspectModal` check `row.status === 'Delivered'`, while `admin_notifications` has no `delivery_status` column (only `is_read`). Backend preserves `status: 'Delivered'` for backward FE compatibility until provider delivery logs are integrated.

## 6. Query & Mutation Flow / Key Sequences
- Read flow: `QueryController` (extracts JWT actor) → `Service` (`assertUuid`, `resolveScopedBranch`, `branchBelongsToLibrary`) → `ReadRepository` (parameterized SQL, `deleted_at IS NULL`, tie-breakers) → `ApiSuccess` envelope (or envelope-wrapped RAG projection).
- Write flow: `CommandController` (idempotency + actor extraction) → `Service` (`ds.transaction`) → `Repository` (`FOR UPDATE`, cross-branch `403`, `::public.admin_notifications_priority_enum` cast, `revision = revision + 1`, `audit_logs` + `outbox_events`) → `ApiSuccess` envelope.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Guards: `JwtAuthGuard`, `RolesGuard`; Roles: `MANAGER`, `BRANCH_MANAGER`, `ADMIN`.
- Branch-scoped JWT (`actorBranchId`) strictly enforced on `listNotifications`, `listMemberOptions`, `sendNotification`, `markRead`, `clearAll`, and `dismissNotification`; cross-branch attempts throw `403 Forbidden`.
- Explicit `branchId` verified via `public.branches` (`id`, `library_id`, `deleted_at IS NULL`).

## 8. Data and State Architecture
- Owned write table: `public.admin_notifications` (`priority`: `admin_notifications_priority_enum` `LOW|MEDIUM|HIGH|URGENT`, `title` `varchar(160)`, `category` `varchar(64)`, `icon` `varchar(16)`, `is_read` `bool`, `revision` `int4`, `deleted_at` `timestamptz`).
- Shared infra writes: `public.audit_logs` (`resource_id` cast `::text`), `public.outbox_events` (`aggregate_id` `uuid`).
- Authorized same-DB reads: `public.branches`, `public.admin_members`, `public.admin_seats`, `public.admin_whatsapp_templates` (`deleted_at IS NULL`).
- Host registry note (`⚠️`): `admin_notifications` is in `database-architecture/data-architecture-registry.json`; `admin_whatsapp_templates` is currently absent from that host registry file.

## 9. Repository Layer & Query Methods
- `ReadRepository`: `branchBelongsToLibrary`, `resolveBranchId`, `listNotifications` (`COUNT(*)` + `ORDER BY created_at DESC, id DESC`), `listMemberOptions` (`ORDER BY m.name ASC, m.id ASC`), `listQuickTemplates` (`ORDER BY t.updated_at DESC, t.id DESC`).
- `Repository`: `sendNotification`, `markRead` (`FOR UPDATE`), `clearAll` (`returning id`, `affectedCount`), `dismissNotification` (`FOR UPDATE`, soft-delete).
- Zero in-memory `Map` fallbacks; DB errors propagate as typed HTTP exceptions.

## 10. Caching Strategy & Redis Key Registry
- No Redis caching inside this submodule (Rule 106 N/A).

## 11. Event Emitter & Consumer Registry
- Emitted (all registered in `src/core/event-registry.constants.ts`): `COMMUNICATION.NOTIFICATION.CREATED`, `COMMUNICATION.NOTIFICATION.READ`, `COMMUNICATION.NOTIFICATION.ALL_READ`, `COMMUNICATION.NOTIFICATION.DISMISSED`.
- Consumed: none. Host outbox relay worker wiring remains pending (`⚠️`).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queues or `@Cron` jobs inside this submodule (Rules 23/42/61 N/A).

## 13. Concurrency, Locks & Idempotency Rules
- `markRead` and `dismissNotification` lock target rows with `SELECT ... FOR UPDATE` and increment `revision = revision + 1`.
- `clearAll` atomically updates `is_read = false` rows with `revision = revision + 1`.
- All 4 mutating routes apply `IdempotencyInterceptor` (`manager-core` interceptor still has known host limitations: inline DDL / RAM fallback / non-UUID key check / skips `DELETE`, tracked as `⚠️`).

## 14. Error & Exception Registry
- `MANAGER.NOTIF.VALIDATION_FAILED` (400)
- `MANAGER.NOTIF.FORBIDDEN` (403)
- `MANAGER.NOTIF.NOT_FOUND` (404)
- `MANAGER.NOTIF.CONFLICT` (409)
- `MANAGER.NOTIF.DATABASE_UNAVAILABLE` (503)
- `MANAGER.NOTIF.TRANSACTION_FAILED` (500)

## 15. Security, PII & Audit Logging Requirements
- All mutations persist `public.audit_logs` (with `actor_id`, `actor_role`, `request_id`, `old_value`, `new_value`) and `public.outbox_events` in the same DB transaction.
- DTOs sanitize control characters and HTML tags via `@Transform`.
- `?format=rag` strips `email`, `phone`, `mobile`, `parentPhone`, `parentEmail`, `recipient`, `title`, `name`, `memberCode`, `libraryId`, `library_id`, `token`, `secret`, `otp`, `aadhaar`, `pan`, `address`.

## 16. Approved External & Infrastructure Dependencies
- 7 / 7 host contracts declared in `contracts/required-core-contracts.json`: `JwtAuthGuard`, `RolesGuard`, `Roles`, `ManagerTenantId`, `IdempotencyInterceptor`, `PaginationQueryDto`, `buildPaginationMeta`.
- Zero sibling sub-module imports.

## 17. File Responsibility Map & Architecture Exceptions
- Every non-test `.ts` file starts with `// RESPONSIBILITY:` and `// FLOW:` headers.
- Architecture exceptions: `contracts/` unprefixed folder per Rule 0H exception.

## 18. ADR & Known Contract Gaps
- **ADR-001**: Split repository into read repo, audit/outbox helper, and write repo to stay modular and under Rule 75 limits.
- **Known Gaps (`⚠️`)**: `admin_notifications` lacks a provider `delivery_status` column (FE expects `'Delivered'`); `admin_whatsapp_templates` absent from host `data-architecture-registry.json`; `manager-core` `IdempotencyInterceptor` & `JwtAuthGuard` host gaps; host `outbox_events` relay worker pending; CI SAST/SCA/eslint scanners not installed.

## 19. Rule Compliance Checklist
| Rule | Check | Status |
|---|---|---|
| 0A.2 | 4-tier hierarchy & zero sibling imports | COMPLIANT |
| 0I | Autonomous submodule file count (15 non-test `.ts` source files excluding tests/stubs) | COMPLIANT |
| 0G / 83 | JWT tenant + branch scope enforced across reads and writes | COMPLIANT |
| 7 / 89 | No SQL in services; pure domain mapper | COMPLIANT |
| 28 / 117 | Canonical envelope + envelope-wrapped PII-stripped `?format=rag` on all 3 GET routes | COMPLIANT |
| 29 / 41 | `deleted_at IS NULL`, `FOR UPDATE`, `revision = revision + 1` | COMPLIANT |
| 49 | Registered `COMMUNICATION.NOTIFICATION.*` outbox events + `audit_logs` | COMPLIANT |
| 103 | `IdempotencyInterceptor` on all 4 command routes (`manager-core` caveats noted) | PARTIALLY_COMPLIANT |
| 82A | All 7 FE routes match 1:1; `delivery_status` column absent in DB (`'Delivered'` preserved) | PARTIALLY_COMPLIANT |
| Host | `JwtAuthGuard` alg/iss/aud, outbox relay, `admin_whatsapp_templates` registry, CI scanners | NOT_VERIFIED / PARTIALLY_COMPLIANT |

## 20. Standalone Run, Mock & Test Harness
- Unit tests: `notification-center-tests/unit/manager-communication-notification-center.spec.ts`
- Live read-only PG test: `notification-center-tests/unit/manager-communication-notification-center-live-readonly.integration.test.mjs`
- 8-state fixture & mock catalog: `notification-center-tests/fixtures/`
- Harness & seed: `notification-center-tests/harness/`

## 21. Module Portability & Host Integration Guide
1. Copy `communication-notification-center/` into `src/backend-manager/manager-modules/manager-communication/`.
2. Import `CommunicationNotificationCenterModule` inside `manager-communication.module.ts`.
3. Ensure live PG tables (`admin_notifications`, `branches`, `admin_members`, `admin_seats`, `admin_whatsapp_templates`, `audit_logs`, `outbox_events`) and `admin_notifications_priority_enum` exist.
4. Provide the 7 host contracts declared in `contracts/required-core-contracts.json`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.1 | 2026-12-21 | Backend Audit | Re-audit verified live PG schema parity (`admin_notifications` 14 cols, `admin_whatsapp_templates` 13 cols) and 7-assertion live PG TX rollback (`library_os_test`, `BEGIN ... ROLLBACK`, all 4 `COMMUNICATION.NOTIFICATION.*` outbox events emitted). |
| 1.1.0 | 2026-12-21 | Backend Audit | Split read/write/audit repos, JWT branch isolation, `FOR UPDATE` + `revision`, explicit priority enum cast, `PaginationMeta`, tie-breakers, `audit_logs` + registered `COMMUNICATION.NOTIFICATION.*` outbox events, DTO sanitization, RAG PII scrubbing & envelope on all 3 GET routes, EN/HI Roman Hinglish locales, 7/7 contracts manifest, live PG read-only test. |
| 1.0.0 | 2026-12-10 | AI Architect | Initial static source scan documentation. |
