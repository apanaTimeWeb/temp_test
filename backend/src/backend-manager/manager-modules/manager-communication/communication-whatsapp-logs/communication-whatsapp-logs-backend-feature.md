---
feature: "manager-communication-whatsapp-logs"
owner_role: "manager"
module_version: "1.1.1"
api_contract_source: "communication-whatsapp-logs-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_SOURCE_AND_LIVE_READONLY_PG"
portability_score: "NOT_CERTIFIED (host runtime & CI scanners outside unit scope)"
---

# Manager communication-whatsapp-logs Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 3 HTTP routes under `/api/v1/manager/communication/whatsapp-logs`: `GET /`, `GET /export-csv`, `POST /:id/resend`.
- **Non-Scope**: JWT verification/RBAC, global exception filter, idempotency interceptor (`manager-core`), outbox relay worker, external WhatsApp Cloud API provider, and sibling communication sub-modules.

## 2. Sub-Module Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `communication-whatsapp-logs.module.ts` | module | NestJS registration for controllers, read/write repos, service |
| `whatsapp-logs-constants/manager-communication-whatsapp-logs.constants.ts` | constants | Rate tiers, status enum/aliases, limits, registered event, error/message keys |
| `whatsapp-logs-types/manager-communication-whatsapp-logs.types.ts` | types | Actor context, filters, DB row, CSV result, source row types |
| `whatsapp-logs-domain/manager-communication-whatsapp-logs.domain.ts` | domain | `ManagerWhatsappLogDomain` contract |
| `whatsapp-logs-dto/manager-communication-whatsapp-logs.dto.ts` | dto | Validated & sanitized `ManagerWhatsappLogsQueryDto` |
| `whatsapp-logs-exceptions/manager-communication-whatsapp-logs.exceptions.ts` | exception | Typed 400/403/404/409/500/503 exceptions |
| `whatsapp-logs-mappers/manager-communication-whatsapp-logs.mapper.ts` | mapper | Pure `toDomain` / `toEntity` mapper |
| `whatsapp-logs-mappers/manager-communication-whatsapp-logs-rag.mapper.ts` | mapper | Envelope-preserving `?format=rag` PII scrubber |
| `whatsapp-logs-repositories/manager-communication-whatsapp-logs-audit.helper.ts` | helper | Shared SELECT projection, phone masking, `audit_logs` + `outbox_events` writer |
| `whatsapp-logs-repositories/manager-communication-whatsapp-logs-read.repository.ts` | repository | Read-only SQL (`listLogs`, `branchBelongsToLibrary`, `resolveTenantBusinessDate`) |
| `whatsapp-logs-repositories/manager-communication-whatsapp-logs.repository.ts` | repository | Write SQL (`resendMessage`) with `FOR UPDATE`, enum cast, audit & outbox |
| `whatsapp-logs-services/manager-communication-whatsapp-logs-guard.helper.ts` | helper | UUID/DB/branch guards, status normalization, search sanitize, formula-safe CSV escape |
| `whatsapp-logs-services/manager-communication-whatsapp-logs.service.ts` | service | Orchestrates list, bounded multi-page CSV export, resend transaction |
| `whatsapp-logs-controllers/manager-communication-whatsapp-logs-query.controller.ts` | controller | 2 GET routes with actor extraction, Swagger docs, `?format=rag` envelope |
| `whatsapp-logs-controllers/manager-communication-whatsapp-logs-command.controller.ts` | controller | `POST /:id/resend` with `IdempotencyInterceptor`, `ParseUUIDPipe`, actor extraction |
| `whatsapp-logs-locales/{en,hi}/*.json` | locales | 1:1 EN and Roman Hinglish error/message bundles |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Auth | Idempotency |
|---|---|---|---|---|
| `QueryController.listLogs` | GET | `/api/v1/manager/communication/whatsapp-logs` | `JwtAuthGuard`, `RolesGuard` | — |
| `QueryController.exportCsv` | GET | `/api/v1/manager/communication/whatsapp-logs/export-csv` | `JwtAuthGuard`, `RolesGuard` | — |
| `CommandController.resendMessage` | POST | `/api/v1/manager/communication/whatsapp-logs/:id/resend` | `JwtAuthGuard`, `RolesGuard` | `IdempotencyInterceptor` |

## 4. Frozen API Contract
See `communication-whatsapp-logs-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against FE `api/manager_communication_whatsapp_logs.api.ts`, `config/*.url_config.ts`, and `schemas/ManagerCommunicationWhatsappLogsApiSchema.ts`.
- All 3 routes match 1:1. `listLogs` returns `data: ManagerWhatsappLogDomain[]` + `meta: PaginationMeta` (direct match with FE `ManagerWhatsappLogsListSchema`).

## 6. Query & Mutation Flow / Key Sequences
- `GET /`: `QueryController` → `Service` (`assertWaUuid`, `resolveScopedWaBranch`, `normalizeWaStatusFilter`, `sanitizeWaSearch`, `ensureBranchAccess`) → `ReadRepository.listLogs` (`COUNT(*)` + `m.branch_id = w.branch_id` + `ORDER BY w.created_at DESC, w.id DESC`) → `ApiSuccess` (or envelope-wrapped RAG).
- `GET /export-csv`: multi-page bounded fetch (`<=1000` rows), tenant business date filename (`libraries.timezone`), formula-safe CSV escaping.
- `POST /:id/resend`: `ds.transaction` → `FOR UPDATE` source lock → cross-branch `403` → `INSERT` `'QUEUED'::public.admin_whatsapp_logs_status_enum` → `audit_logs` (masked phone) + `outbox_events` (`COMMUNICATION.WHATSAPP_LOG.DISPATCHED`).

## 7. Permissions, RBAC & Tenant Isolation Rules
- Guards: `JwtAuthGuard`, `RolesGuard`; Roles: `MANAGER`, `BRANCH_MANAGER`, `ADMIN`.
- Branch-scoped JWT (`actorBranchId`) strictly enforced on `listLogs`, `exportCsv`, and `resendMessage` (`403` on mismatch).
- `admin_members` join enforces `m.library_id = w.library_id AND m.branch_id = w.branch_id AND m.deleted_at IS NULL`.

## 8. Data and State Architecture
- Owned table: `public.admin_whatsapp_logs` (`status`: `admin_whatsapp_logs_status_enum` `QUEUED|SENT|DELIVERED|FAILED`, `recipient_phone varchar(32)`, `message_type varchar(32)`, `dispatch_mode varchar(32)`, `error_message varchar(255)`, `provider_message_id varchar(128)`, `revision int4`, `deleted_at timestamptz`).
- Shared infra writes: `public.audit_logs` (`resource_id::text`), `public.outbox_events` (`aggregate_id uuid`).
- Same-DB reads: `public.branches`, `public.libraries`, `public.admin_members`.
- Host registry note (`⚠️`): `admin_whatsapp_logs` is absent from `database-architecture/data-architecture-registry.json`.

## 9. Repository Layer & Query Methods
- `ReadRepository`: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `listLogs`.
- `Repository`: `resendMessage`.
- Zero RAM fallbacks; DB errors propagate as typed HTTP exceptions.

## 10. Caching Strategy & Redis Key Registry
- No Redis cache inside this submodule (Rule 106 N/A).

## 11. Event Emitter & Consumer Registry
- Emitted (registered in `src/core/event-registry.constants.ts`): `COMMUNICATION.WHATSAPP_LOG.DISPATCHED`.
- Consumed: none. Host outbox relay worker pending (`⚠️`).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue or `@Cron` inside this submodule (Rules 23/42/61 N/A).

## 13. Concurrency, Locks & Idempotency Rules
- `resendMessage` locks source row via `SELECT ... FOR UPDATE` and inserts a new `'QUEUED'` row (`revision = 0`) inside a single DB transaction.
- `IdempotencyInterceptor` applied on `POST /:id/resend` (`manager-core` host caveats noted as `⚠️`).

## 14. Error & Exception Registry
- `MANAGER.WA_LOGS.VALIDATION_FAILED` (400)
- `MANAGER.WA_LOGS.FORBIDDEN` (403)
- `MANAGER.WA_LOGS.NOT_FOUND` (404)
- `MANAGER.WA_LOGS.CONFLICT` (409)
- `MANAGER.WA_LOGS.DATABASE_UNAVAILABLE` (503)
- `MANAGER.WA_LOGS.TRANSACTION_FAILED` (500)

## 15. Security, PII & Audit Logging Requirements
- `audit_logs` masks phone numbers (`recipientPhoneMasked`) and omits message body.
- `?format=rag` strips `recipientPhone`, `studentName`, `student`, `name`, `title`, `messageContent`, `message`, `phone`, `email`, `libraryId`, etc.
- CSV export neutralizes formula injection prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).

## 16. Approved External & Infrastructure Dependencies
- 7 / 7 host contracts declared in `contracts/required-core-contracts.json`.
- Zero sibling sub-module imports.

## 17. File Responsibility Map & Architecture Exceptions
- Every non-test `.ts` file starts with `// RESPONSIBILITY:` and `// FLOW:` headers.
- `contracts/` unprefixed folder per Rule 0H exception.

## 18. ADR & Known Contract Gaps
- **ADR-001**: Split repository into read repo, audit helper, and write repo + service guard helper so every source file remains strictly under Rule 75 limits.
- **ADR-002**: `library_os_master.admin_whatsapp_logs.status` is `admin_whatsapp_logs_status_enum`, whereas `library_os_test.admin_whatsapp_logs.status` drifts to `text` (causing PG `42883` on enum-cast WHERE filter unless `test` DB column matches `master`). Repository intentionally retains `::public.admin_whatsapp_logs_status_enum` to match `master` and preserve enum index usage; live TX verification aligns the column type strictly inside a rolled-back transaction.
- **Known Gaps (`⚠️`)**: `admin_whatsapp_logs` absent from host `data-architecture-registry.json`; `manager-core` `IdempotencyInterceptor` & `JwtAuthGuard` host gaps; host `outbox_events` relay worker pending; CI scanners not installed.

## 19. Rule Compliance Checklist
| Rule | Check | Status |
|---|---|---|
| 0A.2 | 4-tier hierarchy & zero sibling imports | COMPLIANT |
| 0I | 15 non-test `.ts` files (target 5–20), 1 primary lifecycle | COMPLIANT |
| 0G / 83 | JWT tenant + branch scope + `m.branch_id = w.branch_id` join | COMPLIANT |
| 7 / 89 | No SQL in services; pure mapper | COMPLIANT |
| 28 / 117 | Canonical envelope + PII-stripped RAG envelope on `GET /` | COMPLIANT |
| 29 / 41 | `deleted_at IS NULL`, `FOR UPDATE`, explicit enum casts | COMPLIANT |
| 49 | Registered `COMMUNICATION.WHATSAPP_LOG.DISPATCHED` + masked `audit_logs` | COMPLIANT |
| 103 | `IdempotencyInterceptor` on `POST /:id/resend` (`manager-core` caveats noted) | PARTIALLY_COMPLIANT |
| Host | `admin_whatsapp_logs` registry, `JwtAuthGuard` alg/iss/aud, outbox relay, CI scanners | NOT_VERIFIED / PARTIALLY_COMPLIANT |

## 20. Standalone Run, Mock & Test Harness
- Unit tests: `whatsapp-logs-tests/unit/manager-communication-whatsapp-logs.spec.ts`
- Live read-only PG test: `whatsapp-logs-tests/unit/manager-communication-whatsapp-logs-live-readonly.integration.test.mjs`
- 8-state fixture & mock catalog: `whatsapp-logs-tests/fixtures/`
- Harness & seed: `whatsapp-logs-tests/harness/`

## 21. Module Portability & Host Integration Guide
1. Copy `communication-whatsapp-logs/` into `src/backend-manager/manager-modules/manager-communication/`.
2. Import `CommunicationWhatsappLogsModule` in `manager-communication.module.ts`.
3. Ensure live PG tables (`admin_whatsapp_logs`, `admin_members`, `branches`, `libraries`, `audit_logs`, `outbox_events`) and `admin_whatsapp_logs_status_enum` exist.
4. Provide the 7 host contracts declared in `contracts/required-core-contracts.json`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.1 | 2026-12-21 | Backend Audit | Hardened CSV `FORMULA_PREFIX_RE` to block leading spaces/control chars before formula prefixes (`/^[\u0000-\u0020]*[=+\-@]/`), switched `resolveTenantBusinessDate` fallback to `Asia/Kolkata` `en-CA` formatter, expanded CSV injection unit test, verified live PG schema parity (16 cols both DBs) and live PG TX rollback (`library_os_test`). |
| 1.1.0 | 2026-12-21 | Backend Audit | JWT actor/branch scope, `m.branch_id = w.branch_id` join, status alias map + explicit enum cast, `FOR UPDATE` resend + masked `audit_logs` + registered `COMMUNICATION.WHATSAPP_LOG.DISPATCHED` outbox event, `PaginationMeta` + tie-breaker, bounded multi-page formula-safe CSV with tenant business date, RAG envelope + PII scrubbing, DTO sanitization, EN/HI Roman Hinglish locales, 7/7 contracts manifest, live PG read-only test. |
| 1.0.0 | 2026-12-10 | AI Architect | Initial static source scan documentation. |
