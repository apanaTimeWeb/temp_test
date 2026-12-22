---
feature: "manager-seats-history"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "seats-history-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_LIVE_LOCAL_PG_READONLY"
portability_score: "NOT_CERTIFIED (host runtime E2E / CI scanners deferred)"
---

# Manager seats-history Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Read-only `GET /api/v1/manager/seats/history` endpoint, branch-scoped SQL, enum validation, RAG PII masking, EN/HI Roman Hinglish locales, entity preserved (`ADR-001`), unit & live PG read-only tests.
- **Non-Scope / Shared**: `JwtAuthGuard` (`alg`/`iss`/`aud`) and CI scanners belong to host/`manager-core`.

## 2. Sub-Module Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `seats-history.module.ts` | module | NestJS module registration |
| `history-constants/manager-seats-history.constants.ts` | constants | Statuses, limits, dotted keys |
| `history-types/manager-seats-history.types.ts` | types | Actor, filter, SQL row interfaces |
| `history-domain/manager-seats-history.domain.ts` | domain | Domain row interface |
| `history-dto/manager-seats-history.dto.ts` | dto | Sanitized query DTO aligned with live PG enum/widths |
| `history-exceptions/manager-seats-history.exceptions.ts` | exception | Typed `400`/`403`/`404`/`500`/`503` exceptions |
| `history-mappers/manager-seats-history.mapper.ts` | mapper | Pure SQL-to-domain mapper with null `member_code` fallback |
| `history-mappers/manager-seats-history-rag.mapper.ts` | mapper | Envelope-preserving PII-free RAG projection |
| `history-services/manager-seats-history-guard.helper.ts` | helper | UUID/DB/branch/status/sanitize/error wrapper |
| `history-services/manager-seats-history.service.ts` | service | Orchestration + `buildPaginationMeta` |
| `history-repositories/manager-seats-history.repository.ts` | repository | Branch-scoped read SQL with enum cast & tie-breaker |
| `history-repositories/manager-seats-history-record.entity.ts` | entity | Preserved entity (`ADR-001`) |
| `history-controllers/manager-seats-history.controller.ts` | controller | 1 GET route with actor scope & Swagger |

## 3. Controller & Endpoint Inventory
1/1 route: `GET /api/v1/manager/seats/history`.

## 4. Frozen API Contract
Matches frontend `url_config.ts` and `api.ts`; see `seats-history-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
All FE fields (`id`, `seatNo`, `studentName`, `smartId`, `shift`, `occupiedFrom`, `occupiedTill`, `duration`, `reason`, `status`) preserved.

## 6. Query & Mutation Flow / Key Sequences
`HTTP GET -> Guards -> Controller (extractVerifiedActor) -> ValidationPipe/DTO -> Service (guard helper, branch check, buildPaginationMeta) -> Repository (branch-scoped joins, enum cast, ORDER BY occupied_from DESC, created_at DESC, id DESC) -> Mapper -> ApiSuccess envelope`.

## 7. Permissions, RBAC & Tenant Isolation Rules
`JwtAuthGuard, RolesGuard` (`MANAGER`, `BRANCH_MANAGER`, `ADMIN`). Enforces `library_id`, `branch_id` across all joins (`s`, `m`, `sh`), `deleted_at IS NULL`, and `403` on cross-branch query.

## 8. Data and State Architecture
Live PG `public.manager_seat_allocation_history`: `status: manager_seat_allocation_history_status_enum` (`ACTIVE|COMPLETED|RELEASED`), `reason: varchar(120)`, **NO `revision` column**. Applied migration `1796600000028` untouched (`ADR-001`).

## 9. Repository Layer & Query Methods
`branchBelongsToLibrary`, `listHistory`.

## 10. Caching Strategy & Redis Key Registry
No Redis cache (`NOT_APPLICABLE`).

## 11. Event Emitter & Consumer Registry
None (`NOT_APPLICABLE`, read-only module).

## 12. Background Jobs & Distributed Queue Tasks
No BullMQ queues or `@Cron` jobs (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules
Read-only module; no mutating routes (`NOT_APPLICABLE`).

## 14. Error & Exception Registry
Dotted keys: `MANAGER.SEATS_HISTORY.{VALIDATION_FAILED, FORBIDDEN, NOT_FOUND, DATABASE_UNAVAILABLE, TRANSACTION_FAILED}`.

## 15. Security, PII & Audit Logging Requirements
HTML/control-char sanitization, parameterized SQL (`$1..$N`), RAG strips `studentName`, `smartId`, `libraryId`, secrets.

## 16. Approved External & Infrastructure Dependencies
Zero sibling imports. `6/7` declared contracts (`offlineTestable: true`).

## 17. File Responsibility Map & Architecture Exceptions
Every non-test `.ts` file starts with `// RESPONSIBILITY:` / `// FLOW:` and stays `<= 200` lines.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001 (Migration `1796600000028` & Registry Drift)**: Applied migration declares `status varchar(32)` + `revision integer`, whereas live PG uses `manager_seat_allocation_history_status_enum` with NO `revision`. Table absent from read-only `data-architecture-registry.json`. Applied migration NOT rewritten.
- **ADR-002 (Shared `manager-core`)**: `JwtAuthGuard` hardening belongs to `manager-core`.
- **ADR-003 (Unit 33 Live `library_os_test` Column Drift & Hardening — 2026-12-21)**: All 5 referenced tables exist on both `library_os_master` and `library_os_test`, and `manager_seat_allocation_history.status` enum matches 1:1. `library_os_test` has `text` drift on `admin_members.{fee_status,status}` and `admin_seats.status`. Runtime SQL preserves `master` enum casts; TX tests align those 3 columns strictly inside rolled-back `BEGIN ... ROLLBACK` transactions. Added PG `22P02` (`400`) mapping in `runHistOp()`.

## 19. Rule Compliance Checklist
Verified via `tsc --noEmit`, behavioral unit tests, live read-only PG integration test, `npm run test:sql-parity`, and static hygiene scan (`BACKEND_MANAGER_RULE_CHECKLIST.md` Unit 32).

## 20. Standalone Run, Mock & Test Harness
Harness, 8-state fixture, behavioral unit spec, and live PG read-only integration spec live under `history-tests/`.

## 21. Module Portability & Host Integration Guide
Keep under `src/backend-manager/manager-modules/manager-seats/seats-history/`; already registered in `manager-seats.module.ts`.

## 22. Deliverables & Version History
| Version | Date | Changes |
|---|---|---|
| 1.1.0 | 2026-12-21 | Fixed status enum crash (`ACTIVE|COMPLETED|RELEASED` + PG cast), cross-branch `403`, branch-scoped joins, null `member_code` fallback, `buildPaginationMeta`, `, h.id DESC`, PII-free envelope RAG, EN/HI Roman Hinglish locales, behavioral & live PG read-only tests. |
