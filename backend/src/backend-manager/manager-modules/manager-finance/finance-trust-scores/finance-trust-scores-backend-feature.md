---
feature: "manager-finance-trust-scores"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "finance-trust-scores-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_LIVE_PG_READONLY"
portability_score: "NOT_CERTIFIED (Host runtime & CI gates pending)"
---

# Manager finance-trust-scores Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 3 read-only HTTP GET routes under `/api/v1/manager/finance/trust-scores` (`GET /`, `GET /export-csv`, `GET /:smartId`).
- **Non-Scope**: Frontend changes, `manager-core/` internals, sibling finance submodules, mutations/outbox, rewriting applied migration `1796600000024`.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `trust-scores-constants/manager-finance-trust-scores.constants.ts` | constants | Live PG badge enum, limits, dotted Rule 64 error/message keys |
| `trust-scores-controllers/manager-finance-trust-scores.controller.ts` | controller | 3 GET routes with verified actor scope, Swagger, envelope RAG |
| `trust-scores-domain/manager-finance-trust-scores.domain.ts` | domain | Domain contract for member trust score record |
| `trust-scores-dto/manager-finance-trust-scores.dto.ts` | dto | Sanitized query DTO aligned with live PG badge enum and widths |
| `trust-scores-exceptions/manager-finance-trust-scores.exceptions.ts` | exception | Typed NestJS `HttpException` subclasses incl. `FORBIDDEN` (`403`) |
| `trust-scores-locales/{en,hi}/manager-finance-trust-scores-{errors,messages}.json` | locales | 1:1 EN/HI Roman Hinglish bundles (`5` error keys, `3` message keys) |
| `trust-scores-mappers/manager-finance-trust-scores.mapper.ts` | mapper | Pure SQL row -> domain mapper clamping metrics safely |
| `trust-scores-mappers/manager-finance-trust-scores-rag.mapper.ts` | mapper | Envelope-preserving RAG projection stripping PII keys |
| `trust-scores-migrations/1796600000024-ManagerFinanceTrustScores-CreateTable.ts` | migration | Applied TENANT_DB migration (do NOT rewrite; see `ADR-001`) |
| `trust-scores-repositories/manager-finance-trust-scores-score.entity.ts` | entity | TypeORM entity for `public.manager_member_trust_scores` |
| `trust-scores-repositories/manager-finance-trust-scores.repository.ts` | repository | Branch-scoped read SQL with live badge enum cast, `COUNT(*)`, tie-breaker, tenant date |
| `trust-scores-services/manager-finance-trust-scores-guard.helper.ts` | helper | UUID/DB/branch/badge/text/formula-safe CSV guards and `runTrustOp` |
| `trust-scores-services/manager-finance-trust-scores.service.ts` | service | Orchestration with `buildPaginationMeta`, bounded CSV, tenant business date |
| `trust-scores-types/manager-finance-trust-scores.types.ts` | types | Internal actor, filter, and SQL row interfaces |
| `finance-trust-scores.module.ts` | module | Autonomous NestJS module wiring |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Auth | Roles |
|---|---|---|---|---|
| `ManagerFinanceTrustScoresQueryController.listTrustScores` | GET | `/api/v1/manager/finance/trust-scores` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceTrustScoresQueryController.exportCsv` | GET | `/api/v1/manager/finance/trust-scores/export-csv` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceTrustScoresQueryController.getBySmartId` | GET | `/api/v1/manager/finance/trust-scores/:smartId` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |

## 4. Frozen API Contract
See `finance-trust-scores-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- `ManagerFinanceTrustScoresListSchema` accepts array in `data`; backend preserves array and adds canonical `meta: PaginationMeta`.
- `trustScore` clamped `0..100` matching `CHK_mgr_trust_score_rng`.

## 6. Query & Mutation Flow / Key Sequences
- `GET /`: branch check -> `listTrustScores` (`COUNT(*)`, live badge enum cast, branch-scoped joins, `, t.id DESC`) -> `buildPaginationMeta` -> `ApiSuccess` (or envelope RAG).
- `GET /export-csv`: bounded multi-page loop (`<=1000`), formula-safe CSV cells, tenant business date filename.
- `GET /:smartId`: sanitized `smartId` (`1..64`) -> case-insensitive member_code or UUID match -> `403` cross-branch / `404` missing.

## 7. Permissions, RBAC & Tenant Isolation Rules
- `JwtAuthGuard`, `RolesGuard`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`.
- Cross-branch access denied with `403 Forbidden` across all 3 GET routes; `m` and `sh` joins both enforce `branch_id = t.branch_id`.

## 8. Data and State Architecture
- Owned table: `public.manager_member_trust_scores` (read-only by this submodule).
- Same-DB reads: `public.admin_members`, `public.admin_shifts`, `public.branches`, `public.libraries`.
- Host registry gap: `manager_member_trust_scores`, `admin_members`, `admin_shifts` are `false` in `backend/database-architecture/data-architecture-registry.json` (`⚠️`).

## 9. Repository Layer & Query Methods
- `Repository`: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `listTrustScores`, `getBySmartIdOrMemberId`.

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no Redis cache).

## 11. Event Emitter & Consumer Registry
- Not applicable (read-only module; zero emitted/consumed events).

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (no BullMQ worker or `@Cron`).

## 13. Concurrency, Locks & Idempotency Rules
- Not applicable (read-only GET endpoints; no mutations).

## 14. Error & Exception Registry
- `MANAGER.TRUST_SCORES.VALIDATION_FAILED` (`400`), `MANAGER.TRUST_SCORES.FORBIDDEN` (`403`), `MANAGER.TRUST_SCORES.NOT_FOUND` (`404`), `MANAGER.TRUST_SCORES.DATABASE_UNAVAILABLE` (`503`), `MANAGER.TRUST_SCORES.TRANSACTION_FAILED` (`500`).

## 15. Security, PII & Audit Logging Requirements
- `?format=rag` strips `email`, `phone`, `mobile`, `name`, `studentName`, `smartId`, `libraryId`, `library_id`, and credential keys while preserving envelope.
- CSV export escapes formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
- HTML tags and control characters stripped from `shift`, `search`, and `smartId`.
- Read-only module (no mutation `audit_logs` writes).

## 16. Approved External & Infrastructure Dependencies
- 6/7 declared core contracts in `contracts/required-core-contracts.json` (`offlineTestable: true`).
- Zero sibling submodule imports.

## 17. File Responsibility Map & Architecture Exceptions
- All non-test `.ts` files begin with `// RESPONSIBILITY:` and `// FLOW:` headers and stay `<=200` lines.

## 18. ADR & Known Contract Gaps
- **ADR-001 (Migration `1796600000024` vs Live PG Schema Drift)**: Applied migration `1796600000024` declares `badge varchar(32)` + `revision integer NOT NULL DEFAULT 0`, whereas live PG `public.manager_member_trust_scores` has `badge manager_member_trust_scores_badge_enum` (`RELIABLE|MODERATE|LOW`) and NO `revision` column (and `BaseBranchScopedEntity` does not define `revision`). Runtime SQL strictly follows live PG (`::public.manager_member_trust_scores_badge_enum`). Applied migration is NOT rewritten.
- **ADR-002 (Unit 23 Combined Audit Verification — 2026-12-21)**: Verified `public.manager_member_trust_scores` columns and `manager_member_trust_scores_badge_enum` (`RELIABLE|MODERATE|LOW`) match 1:1 between `library_os_master` and `library_os_test` (no `test` drift on this table). Hardened `FORMULA_PREFIX_RE` to `/^[\u0000-\u0020\uFEFF]*[=+\-@\t\r]/` (neutralizes leading spaces/controls/BOM) and replaced UTC `toISOString().slice(0, 10)` fallback in `resolveTenantBusinessDate()` with `Asia/Kolkata` `en-CA` formatting.
- Host `data-architecture-registry.json` missing `manager_member_trust_scores`, `admin_members`, `admin_shifts` (`⚠️`).
- Shared `manager-jwt-auth.guard.ts` and CI scanners pending (`⚠️`).

## 19. Rule Compliance Checklist
Verified via `tsc`, behavioral unit tests, live read-only PG check, SQL parity audit, and static hygiene scan (see `backend/BACKEND_MANAGER_RULE_CHECKLIST.md` for full 35-row table).

## 20. Standalone Run, Mock & Test Harness
- Harness: `trust-scores-tests/harness/manager-finance-trust-scores.harness.ts`
- Fixtures: `trust-scores-tests/fixtures/manager-finance-trust-scores-8states.fixture.ts`
- Unit spec: `trust-scores-tests/unit/manager-finance-trust-scores.spec.ts`
- Live read-only PG test: `trust-scores-tests/unit/manager-finance-trust-scores-live-readonly.integration.test.mjs`

## 21. Module Portability & Host Integration Guide
1. Keep `finance-trust-scores/` under `src/backend-manager/manager-modules/manager-finance/`.
2. Import `FinanceTrustScoresModule` in `manager-finance.module.ts`.
3. Provide TypeORM `DataSource` and 6 core contracts.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.0 | 2026-12-21 | AI Audit | Enforced cross-branch RBAC (`403`) and branch-scoped joins (`m`, `sh`), aligned live PG `badge` enum cast and `shift<=80`, sanitized inputs, added `buildPaginationMeta` (`totalPages=0`), `, t.id DESC` tie-breaker, bounded formula-safe CSV (`1000`) with tenant `businessDate`, envelope RAG PII strip (`studentName`, `smartId`, `phone`, `libraryId`), dotted Rule 64 exceptions, 1:1 EN/HI Roman Hinglish locales, `6/7` contracts, 22-section `feature.md` (`ADR-001`), behavioral unit tests, and live read-only PG check. |
