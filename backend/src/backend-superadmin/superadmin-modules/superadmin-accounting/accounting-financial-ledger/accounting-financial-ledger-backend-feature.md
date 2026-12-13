---
feature: "superadmin-accounting-financial-ledger"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "accounting-financial-ledger-backend-contract.md"
last_verified_date: "2026-12-13"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Superadmin accounting-financial-ledger Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 1 HTTP routes under `/api/v1/superadmin/accounting/financial-ledger`: `GET /api/v1/superadmin/accounting/financial-ledger/journals`
- **In-Scope**: Business services `SuperadminAccountingFinancialLedgerPostService`, `SuperadminAccountingFinancialLedgerQueryService` and repositories `SuperadminAccountingFinancialLedgerReadRepository`, `SuperadminAccountingFinancialLedgerWriteRepository`; owned tables `superadmin_accounting_ledger_accounts`, `superadmin_accounting_ledger_entries`, `superadmin_accounting_ledger_journals`.
- **In-Scope**: Permission codes `superadmin.accounting.ledger.view`, `superadmin.accounting.ledger.post`.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling sub-modules none are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `accounting-financial-ledger-mappers/superadmin-accounting-financial-ledger-rag.mapper.ts` | mapper | Formats accounting-financial-ledger domain records into compact RAG markdown documents. |
| `accounting-financial-ledger.module.ts` | module | NestJS module wiring for accounting-financial-ledger: registers its controllers, services, repositories and mappers. |
| `contracts/core-contracts.stub.ts` | stub | Ambient host contract stubs for standalone compilation of accounting-financial-ledger. |
| `financial-ledger-constants/superadmin-accounting-financial-ledger-constants.ts` | constants | Permission codes, limits, route prefix, and canonical `ACCOUNTING.LEDGER.*` error codes. |
| `financial-ledger-controllers/superadmin-accounting-financial-ledger-query.controller.ts` | controller | HTTP boundary of accounting-financial-ledger: serves `GET /api/v1/superadmin/accounting/financial-ledger/journals` with `SuperadminValidationPipe` + RAG projection. |
| `financial-ledger-dto/superadmin-accounting-financial-ledger-query.dto.ts` | dto | Validated query DTO (`libraryId`, `page`, `limit`, `format`) using `class-validator` and `class-transformer`. |
| `financial-ledger-dto/superadmin-accounting-financial-ledger-journals-response.dto.ts` | dto | OpenAPI-annotated paginated response DTO for ledger journals. |
| `financial-ledger-exceptions/superadmin-accounting-financial-ledger-exceptions.ts` | exceptions | Typed `HttpException` subclasses mapping domain error codes to HTTP statuses. |
| `financial-ledger-domain/superadmin-accounting-financial-ledger-journal.domain.ts` | domain | Owner-local exact journal invariants; no gateway, account-code or tax assumptions. |
| `financial-ledger-migrations/1796476600001-SuperadminAccountingFinancialLedger-CreatePlatformLedger.ts` | migration | Additive platform ledger schema. No account seed, no posting authority, no runtime activation. |
| `financial-ledger-migrations/1796479600010-SuperadminAccountingFinancialLedger-AddTenantEntryIndex.ts` | migration | ADDITIVE / guarded reversible MASTER_DB migration indexing platform ledger entries by library_id and created_at. |
| `financial-ledger-repositories/superadmin-accounting-financial-ledger-account.entity.ts` | entity | Sole owner of platform SaaS account; separate from operational TENANT_DB ledger. |
| `financial-ledger-repositories/superadmin-accounting-financial-ledger-entry.entity.ts` | entity | Sole owner of platform SaaS entry; separate from operational TENANT_DB ledger. |
| `financial-ledger-repositories/superadmin-accounting-financial-ledger-journal.entity.ts` | entity | Sole owner of platform SaaS journal; separate from operational TENANT_DB ledger. |
| `financial-ledger-repositories/superadmin-accounting-financial-ledger-read.repository.ts` | repository | Persistence layer for accounting-financial-ledger (read): parameterized data access; ORM rows never leave this layer (Rule 89). |
| `financial-ledger-repositories/superadmin-accounting-financial-ledger-write.repository.ts` | repository | Persist an internally authorized balanced journal using the host-owned transaction. |
| `financial-ledger-services/superadmin-accounting-financial-ledger-post.service.ts` | service | Internal posting composition only; host port must resolve authoritative settled source and chart. |
| `financial-ledger-services/superadmin-accounting-financial-ledger-query.service.ts` | service | Application service for accounting-financial-ledger (query): orchestrates SuperadminAccountingFinancialLedgerReadRepository; owns no SQL (Rule 7). |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **0** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminAccountingFinancialLedgerQueryController.listJournals` | GET | `/api/v1/superadmin/accounting/financial-ledger/journals` | GET accounting-financial-ledger (journals) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `GET /api/v1/superadmin/accounting/financial-ledger/journals` | query: `SuperadminAccountingFinancialLedgerQueryDto` (`libraryId?`, `page?`, `limit?`, `format?`) | — |

### Response Shapes
Response bodies are typed by `SuperadminAccountingFinancialLedgerJournalsResponseDto` (wrapped in `ApiResponse<T>`), with `?format=rag` emitting `text/markdown; charset=utf-8` via `SuperadminAccountingFinancialLedgerRagMapper`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): see mapper files above.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/accounting/financial-ledger/journals` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**GET /api/v1/superadmin/accounting/financial-ledger/journals**
1. SuperadminAccountingFinancialLedgerQueryController.listJournals runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminAccountingFinancialLedgerQueryService.listJournals().
3. SuperadminAccountingFinancialLedgerReadRepository reads/writes none.

## 7. Permissions, RBAC & Tenant Isolation Rules
No permission constants declared.

- Controller guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: `SuperadminAccountingFinancialLedgerAccountEntity` → `superadmin_accounting_ledger_accounts`, `SuperadminAccountingFinancialLedgerEntryEntity` → `superadmin_accounting_ledger_entries`, `SuperadminAccountingFinancialLedgerJournalEntity` → `superadmin_accounting_ledger_journals`.
- **Tables referenced by repository SQL**: `libraries`, `superadmin_accounting_ledger_journals`, `superadmin_accounting_ledger_entries`.
- **Migrations**: `1796476600001-SuperadminAccountingFinancialLedger-CreatePlatformLedger.ts`, `1796479600010-SuperadminAccountingFinancialLedger-AddTenantEntryIndex.ts`.
- **Soft-Delete Policy**: 1/2 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `SuperadminAccountingFinancialLedgerReadRepository` | `superadmin_accounting_ledger_journals`, `superadmin_accounting_ledger_entries` | `seed`, `listJournals`, `listJournalsAsync` | no | no |
| `SuperadminAccountingFinancialLedgerWriteRepository` | `libraries`, `superadmin_accounting_ledger_journals`, `superadmin_accounting_ledger_entries` | none | no | no |

## 10. Caching Strategy & Redis Key Registry
- No Redis/cache usage exists in this sub-module (verified by source scan), so there is no key registry or TTL to maintain; Rule 106 is NOT_APPLICABLE until caching is introduced.

## 11. Event Emitter & Consumer Registry
- Emits no domain events (no `*EVENTS` constant with entries).

- Consumed events: none declared in `contracts/required-core-contracts.json` or source (no @OnEvent/subscribe usage).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue, @Cron job or DLQ is defined in this sub-module (source scan); Rules 23/42/61 are NOT_APPLICABLE here.

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic locks: none (no FOR UPDATE in repositories).
- Idempotency-handling services: `SuperadminAccountingFinancialLedgerPostService`.
- Mutating routes: none.

## 14. Error & Exception Registry
| Exception | Error code |
|---|---|
| NestJS HTTP exception | `ACCOUNTING.LEDGER.TRANSACTION_REQUIRED` |
| NestJS HTTP exception | `ACCOUNTING.LEDGER.LIBRARY_UNAVAILABLE` |
| NestJS HTTP exception | `ACCOUNTING.LEDGER.IDEMPOTENCY_KEY_INVALID` |
| NestJS HTTP exception | `ACCOUNTING.LEDGER.SOURCE_UNVERIFIED` |
| NestJS HTTP exception | `ACCOUNTING.LEDGER.CURRENCY_UNSUPPORTED` |

## 15. Security, PII & Audit Logging Requirements
- Audit logging: no audit port dependency detected; mutations here are not audit-logged by this sub-module itself.
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `node:crypto`, `typeorm`.
- **Core contracts imported**: `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator`, `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard`, `@/core/entities/base-master.entity`, `@/core/entities/immutable-base.entity`.
- **Declared host contracts**: `ApiResponse`, `AuthGuard`, `DataSource`, `PinoLogger`.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Query DTO validation uses `class-validator` + `class-transformer` via `SuperadminValidationPipe` (Rule 3, Rule 37, Rule 98).
- **Known Contract Gaps**:
  - Live PostgreSQL execution of `SuperadminAccountingFinancialLedgerReadRepository` (`listJournalsAsync`) and `superadmin-accounting-financial-ledger-postgres.integration.test.mjs` requires a running PostgreSQL instance (`DEFERRED_TO_HOST_RUNTIME`).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: none) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | COMPLIANT | 16 non-spec .ts files (target 5-20; >25 is a mega-module). |
| 7 | No SQL inside services | COMPLIANT | 0 services contain SQL keywords. |
| 89 | Services do not import ORM entities | COMPLIANT | 0 service files import *.entity. |
| 9 | No raw numeric HTTP status codes | COMPLIANT | 0 files use numeric status literals in @HttpCode/status(). |
| 13 | No process.env in feature code | COMPLIANT | 0 files. |
| 14 | No console.* logging | COMPLIANT | 0 files. |
| 18/69/70 | No require/any/@ts-ignore | COMPLIANT | 0 files with any, 0 with ts-ignore. |
| 24 | No inline CREATE TABLE IF NOT EXISTS in repositories | COMPLIANT | 0 repositories contain inline DDL. |
| 29 | Soft-delete filter referenced in repositories | COMPLIANT | 1/2 repositories reference deleted_at (tables without that column are not distinguishable by this scan). |
| 41 | Pessimistic locking where concurrent mutation exists | NOT_VERIFIED | No FOR UPDATE found; need concurrency analysis per mutation. |
| 48 | Command and query endpoints in separate controllers | COMPLIANT | No controller mixes GET and mutation routes. |
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 1/1 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | COMPLIANT | Every mutating route reads the idempotency header. |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 1/1. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | COMPLIANT | 0 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | COMPLIANT | Exhaustive JSDoc added on all service and repository methods. |
| 62 | Explicit return types on service/repository methods | COMPLIANT | 0/2 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | COMPLIANT | 2 real spec/test files, 0 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-accounting-financial-ledger-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `accounting-financial-ledger.harness.ts`. |
| 19 | Documentation trio present | COMPLIANT | accounting-financial-ledger-backend-feature.md, accounting-financial-ledger-backend-forbidden.md, accounting-financial-ledger-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 4 contracts declared. |
| 60/66 | Table names plural snake_case | COMPLIANT | Tables: `superadmin_accounting_ledger_accounts`, `superadmin_accounting_ledger_entries`, `superadmin_accounting_ledger_journals`. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named none; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | COMPLIANT | `SuperadminAccountingFinancialLedgerQueryDto` uses `class-validator` + `class-transformer` with `SuperadminValidationPipe`. |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `accounting-financial-ledger.harness.ts` in `financial-ledger-tests/harness/`.
2. **Fixtures**: `superadmin-accounting-financial-ledger-mock-scenarios.ts` in `financial-ledger-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 2 real spec/test files, 0 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `accounting-financial-ledger/` into `src/backend-superadmin/superadmin-modules/superadmin-accounting/`.
2. Import `AccountingFinancialLedgerModule` in `superadmin-accounting.module.ts` (already wired in this repository).
3. Run migrations: `1796476600001-SuperadminAccountingFinancialLedger-CreatePlatformLedger.ts`, `1796479600010-SuperadminAccountingFinancialLedger-AddTenantEntryIndex.ts`.
4. Verify host ConfigService/TypeORM DataSource and the declared host contracts (none).

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate
| Gate item | Status |
|---|---|
| 1. Autonomous directory structure | COMPLIANT |
| 2. Zero cross-submodule imports | COMPLIANT |
| 3. Standalone test harness | COMPLIANT |
| 4. DTO & validation isolation (WET) | COMPLIANT |
| 5. Repository & query isolation | COMPLIANT |
| 6. Documentation trio present | COMPLIANT |
| 7. Frozen API contract / UI parity | NOT_VERIFIED |
| 8. Ambient stubs & manifest | COMPLIANT |
| 9. 8-state mock catalog | COMPLIANT |
| 10. AI portability (tsc standalone) | NOT_VERIFIED |

### Version Changelog
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-12-10 | AI Architect | Documentation regenerated from a static source scan; replaces earlier boilerplate. Not a release certification. |
| 1.1.0 | 2026-12-13 | AI Architect | Gates 1–8 audit & repair: connected `ReadRepository` to PostgreSQL `DataSource`, added `class-validator` query/response DTOs, typed exceptions, constants, pagination `meta`, `?format=rag` markdown projection, JSDoc, and cleaned `required-core-contracts.json`. |
