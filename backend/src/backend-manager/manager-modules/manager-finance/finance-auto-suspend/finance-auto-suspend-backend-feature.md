---
feature: "manager-finance-auto-suspend"
owner_role: "manager"
module_version: "1.1.1"
api_contract_source: "finance-auto-suspend-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_SOURCE_AND_LIVE_READONLY_PG"
portability_score: "NOT_CERTIFIED (host runtime & CI scanners outside unit scope)"
---

# Manager finance-auto-suspend Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 4 HTTP routes under `/api/v1/manager/finance/auto-suspend`: `GET /`, `GET /export-csv`, `POST /:id/suspend`, `POST /:id/reinstate`.
- **Non-Scope**: JWT verification/RBAC, idempotency interceptor (`manager-core`), global exception filter, outbox relay worker, and sibling modules.

## 2. Sub-Module Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `finance-auto-suspend.module.ts` | module | NestJS registration for controllers, read/write repos, service |
| `auto-suspend-constants/manager-finance-auto-suspend.constants.ts` | constants | Rate tiers, member statuses, limits, registered events, error/message keys |
| `auto-suspend-types/manager-finance-auto-suspend.types.ts` | types | Actor context, filters, DB rows, locked row, CSV result |
| `auto-suspend-domain/manager-finance-auto-suspend.domain.ts` | domain | Queue item, summary config, list payload domain contracts |
| `auto-suspend-dto/manager-finance-auto-suspend.dto.ts` | dto | Validated & sanitized query/action DTOs |
| `auto-suspend-exceptions/manager-finance-auto-suspend.exceptions.ts` | exception | Typed 400/403/404/409/500/503 exceptions |
| `auto-suspend-mappers/manager-finance-auto-suspend.mapper.ts` | mapper | `parseSafeDueMinor` (`BigInt`) + pure `toDomain()` mapper |
| `auto-suspend-mappers/manager-finance-auto-suspend-rag.mapper.ts` | mapper | Envelope-preserving `?format=rag` PII scrubber |
| `auto-suspend-repositories/manager-finance-auto-suspend-audit.helper.ts` | helper | Shared SELECT projection, `audit_logs` + registered `outbox_events` writer |
| `auto-suspend-repositories/manager-finance-auto-suspend-read.repository.ts` | repository | Read-only SQL (`listQueue`, `getSummaryConfig`, `getMemberItem`, branch & date helpers) |
| `auto-suspend-repositories/manager-finance-auto-suspend.repository.ts` | repository | Write SQL (`suspendMember`, `reinstateMember`) with `FOR UPDATE`, live PG enums, audit & outbox |
| `auto-suspend-services/manager-finance-auto-suspend-guard.helper.ts` | helper | UUID/DB/branch/status/text/CSV-escape helpers |
| `auto-suspend-services/manager-finance-auto-suspend.service.ts` | service | Orchestrates queue, bounded CSV export, suspend, and reinstate |
| `auto-suspend-controllers/manager-finance-auto-suspend-query.controller.ts` | controller | 2 GET routes with actor extraction & RAG envelope |
| `auto-suspend-controllers/manager-finance-auto-suspend-command.controller.ts` | controller | 2 POST routes forwarding `dto.reason`, actor context, `ParseUUIDPipe`, `IdempotencyInterceptor` |
| `auto-suspend-locales/{en,hi}/*.json` | locales | 1:1 EN and Roman Hinglish error/message bundles |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Idempotency |
|---|---|---|---|
| `QueryController.listQueue` | GET | `/api/v1/manager/finance/auto-suspend` | — |
| `QueryController.exportCsv` | GET | `/api/v1/manager/finance/auto-suspend/export-csv` | — |
| `CommandController.suspendMember` | POST | `/api/v1/manager/finance/auto-suspend/:id/suspend` | `IdempotencyInterceptor` |
| `CommandController.reinstateMember` | POST | `/api/v1/manager/finance/auto-suspend/:id/reinstate` | `IdempotencyInterceptor` |

## 4. Frozen API Contract
See `finance-auto-suspend-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against FE `api/manager_finance_auto_suspend.api.ts`, `config/*.url_config.ts`, and `schemas/ManagerFinanceAutoSuspendApiSchema.ts`.
- All 4 routes match 1:1; `{ items, config }` payload + `meta: PaginationMeta` matches FE `ManagerFinanceAutoSuspendListSchema`.

## 6. Query & Mutation Flow / Key Sequences
- `GET /`: actor extraction → `ensureBranchAccess` → `resolveTenantBusinessDate` → `listQueue` (`COUNT(*)` + `::bigint::text` + branch-scoped joins) + `getSummaryConfig` → `ApiSuccess` (or RAG envelope).
- `GET /export-csv`: bounded multi-page (`<=1000` rows), formula-safe CSV, tenant business date filename.
- `POST /:id/suspend`: `FOR UPDATE` → cross-branch `403` → `admin_members` `'SUSPENDED'` + optional seat release (`'FREE'::public.admin_seats_status_enum` + `'RELEASED'::public.manager_seat_allocation_history_status_enum`) → `audit_logs` + `FINANCE.AUTO_SUSPEND.EXECUTED`.
- `POST /:id/reinstate`: `FOR UPDATE` → cross-branch `403` → `admin_members` `'ACTIVE'`/`'PAID'`/`0` (previous `dueFeeMinor` audited) → `audit_logs` + `FINANCE.AUTO_SUSPEND.MEMBER_RESTORED`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Guards: `JwtAuthGuard`, `RolesGuard`; Roles: `MANAGER`, `BRANCH_MANAGER`, `ADMIN`.
- Branch-scoped JWT (`actorBranchId`) strictly enforced on all 4 routes (`403` on conflict).
- All joins enforce `branch_id = m.branch_id` (`s`, `sh`, `p`).

## 8. Data and State Architecture
- Live PG enum fixes: `admin_seats.status = 'FREE'::public.admin_seats_status_enum` (was invalid `'AVAILABLE'`), `manager_seat_allocation_history.status = 'RELEASED'::public.manager_seat_allocation_history_status_enum`.
- Host registry note (`⚠️`): `admin_auto_suspend_rules` & `manager_seat_allocation_history` absent from `database-architecture/data-architecture-registry.json`.

## 9. Repository Layer & Query Methods
- `ReadRepository`: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `listQueue`, `getSummaryConfig`, `getMemberItem`.
- `Repository`: `suspendMember`, `reinstateMember`.

## 10. Caching Strategy & Redis Key Registry
- No Redis cache inside this submodule (Rule 106 N/A).

## 11. Event Emitter & Consumer Registry
- Emitted (registered in `src/core/event-registry.constants.ts`): `FINANCE.AUTO_SUSPEND.EXECUTED`, `FINANCE.AUTO_SUSPEND.MEMBER_RESTORED`.
- Host outbox relay worker pending (`⚠️`).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue or `@Cron` inside this submodule (Rules 23/42/61 N/A).

## 13. Concurrency, Locks & Idempotency Rules
- `lockOwnedMember` locks target row via `SELECT ... FOR UPDATE` and increments `revision = revision + 1`.
- `IdempotencyInterceptor` applied on both command routes (`manager-core` caveats noted as `⚠️`).

## 14. Error & Exception Registry
- `MANAGER.AUTO_SUSPEND.VALIDATION_FAILED` (400)
- `MANAGER.AUTO_SUSPEND.FORBIDDEN` (403)
- `MANAGER.AUTO_SUSPEND.NOT_FOUND` (404)
- `MANAGER.AUTO_SUSPEND.CONFLICT` (409)
- `MANAGER.AUTO_SUSPEND.DATABASE_UNAVAILABLE` (503)
- `MANAGER.AUTO_SUSPEND.TRANSACTION_FAILED` (500)

## 15. Security, PII & Audit Logging Requirements
- `audit_logs` records `old_value.dueFeeMinorText`, `new_value`, `actor_id`, `request_id`, and sanitized `reason`.
- `?format=rag` strips `studentName`, `smartId`, `phone`, `name`, `title`, `email`, `libraryId`, etc.
- CSV export neutralizes formula injection prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).

## 16. Approved External & Infrastructure Dependencies
- 7 / 7 host contracts declared in `contracts/required-core-contracts.json`.
- Zero sibling sub-module imports.

## 17. File Responsibility Map & Architecture Exceptions
- Every non-test `.ts` file starts with `// RESPONSIBILITY:` and `// FLOW:` headers.
- `contracts/` unprefixed folder per Rule 0H exception.

## 18. ADR & Known Contract Gaps
- **ADR-001 (Product Decision Needed `⚠️`)**: `reinstateMember` preserves the existing live rule resetting `fee_status = 'PAID'` and `due_fee_minor = 0`. Every previous `due_fee_minor` is now preserved in `public.audit_logs.old_value.dueFeeMinorText` and `outbox_events.payload.previousDueFeeMinorText` so finance teams can audit any waiver pending explicit product decision on ledger reversal/waiver policy.
- **ADR-002**: `library_os_master` uses enum columns on `admin_members.{status,fee_status}` and `admin_seats.status`, whereas `library_os_test` drifts to `text`. Repositories intentionally retain explicit enum casts to match `master`; live PG TX verification aligns those columns strictly inside a rolled-back transaction.
- **Known Gaps (`⚠️`)**: `admin_auto_suspend_rules` & `manager_seat_allocation_history` absent from host `data-architecture-registry.json`; cross-role writes to `admin_members`/`admin_seats`; `manager-core` `IdempotencyInterceptor` & `JwtAuthGuard` host gaps; host outbox relay worker pending; CI scanners not installed.

## 19. Rule Compliance Checklist
| Rule | Check | Status |
|---|---|---|
| 0A.2 | 4-tier hierarchy & zero sibling code imports (cross-role writes noted) | PARTIALLY_COMPLIANT |
| 0I | 15 non-test `.ts` files (target 5–20) | COMPLIANT |
| 0G / 83 | JWT tenant + branch scope + branch-scoped joins (`s`, `sh`, `p`) | COMPLIANT |
| 73 / 109 | `::bigint::text` + `parseSafeDueMinor` (zero float casts) | COMPLIANT |
| 28 / 117 | Envelope-wrapped PII-stripped `?format=rag` on `GET /` | COMPLIANT |
| 29 / 41 | `deleted_at IS NULL`, `FOR UPDATE`, `revision = revision + 1`, live PG enum casts | COMPLIANT |
| 49 | Registered `FINANCE.AUTO_SUSPEND.EXECUTED` & `MEMBER_RESTORED` | COMPLIANT |
| 103 | `IdempotencyInterceptor` on both command routes (`manager-core` caveats noted) | PARTIALLY_COMPLIANT |
| Host | Host registry, `JwtAuthGuard` alg/iss/aud, outbox relay, CI scanners | NOT_VERIFIED / PARTIALLY_COMPLIANT |

## 20. Standalone Run, Mock & Test Harness
- Unit tests: `auto-suspend-tests/unit/manager-finance-auto-suspend.spec.ts`
- Live read-only PG test: `auto-suspend-tests/unit/manager-finance-auto-suspend-live-readonly.integration.test.mjs`
- 8-state fixture & mock catalog: `auto-suspend-tests/fixtures/`
- Harness & seed: `auto-suspend-tests/harness/`

## 21. Module Portability & Host Integration Guide
1. Copy `finance-auto-suspend/` into `src/backend-manager/manager-modules/manager-finance/`.
2. Import `FinanceAutoSuspendModule` in `manager-finance.module.ts`.
3. Provide the 7 host contracts declared in `contracts/required-core-contracts.json`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.1 | 2026-12-21 | Backend Audit | Hardened CSV `FORMULA_PREFIX_RE` to block leading spaces/control chars (`/^[\u0000-\u0020]*[=+\-@]/`), replaced UTC `resolveTenantBusinessDate` fallback with `Asia/Kolkata` `en-CA` formatter, documented ADR-002 (`library_os_test` enum→text drift), and verified 7-assertion live PG TX rollback (`library_os_test`, seat release + reinstate + both registered outbox events). |
| 1.1.0 | 2026-12-21 | Backend Audit | Fixed live PG enum crash `'AVAILABLE' -> 'FREE'`, replaced float casts with `::bigint::text` + `BigInt`, replaced `CURRENT_DATE`/UTC with tenant business date, replaced unregistered events with `FINANCE.AUTO_SUSPEND.EXECUTED`/`MEMBER_RESTORED`, forwarded `dto.reason` into `audit_logs`+outbox, enforced JWT branch scope (`403`) + branch-scoped joins (`s`/`sh`/`p`), `FOR UPDATE`, `revision = revision + 1`, `PaginationMeta` + tie-breakers, bounded multi-page formula-safe CSV, RAG envelope + PII strip, split repos (`over200=[]`), `auto-suspend-types/`, EN/HI Roman Hinglish locales, 7/7 contracts manifest, live PG read-only test. |
| 1.0.0 | 2026-12-10 | AI Architect | Initial static source scan documentation. |
