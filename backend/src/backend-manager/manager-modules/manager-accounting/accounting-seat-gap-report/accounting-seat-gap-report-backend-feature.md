---
feature: "manager-accounting-seat-gap-report"
owner_role: "manager"
module_version: "1.2.0"
api_contract_source: "accounting-seat-gap-report-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "9/10 (host-core follow-ups noted)"
---

# Manager accounting-seat-gap-report Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 4 HTTP routes under `/api/v1/manager/accounts/seat-gap-report`: `GET /`, `GET /matching-leads`, `GET /export-csv`, `PATCH /:id/status`.
- **In-Scope**: Shift-wise capacity vs active branch-scoped occupancy revenue gap calculation (`BigInt`), paginated waitlist lead matching, bounded formula-safe CSV export, and branch-scoped shift/seat maintenance toggling with `OCCUPIED`/`EXPIRING` conflict guard (`409`), `public.audit_logs`, and `public.outbox_events`.
- **Non-Scope / Delegated**: Authentication (`JwtAuthGuard`), role gating (`RolesGuard`), idempotency (`IdempotencyInterceptor`), global exception filtering (`CoreApiExceptionFilter`), and table DDL ownership (`backend-admin` owns `admin_shifts`, `admin_seats`, `admin_members`, `admin_enquiries`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `accounting-seat-gap-report.module.ts` | module | Autonomous NestJS sub-module registration |
| `seat-gap-report-constants/manager-accounting-seat-gap-report.constants.ts` | constants | Enum, rate tiers, Rule 50 events, Rule 64 errors |
| `seat-gap-report-controllers/manager-accounting-seat-gap-report.controller.ts` | controller | `GET /`, `GET /matching-leads`, `GET /export-csv` + `?format=rag` |
| `seat-gap-report-controllers/manager-accounting-seat-gap-report-command.controller.ts` | controller | `PATCH /:id/status` with verified JWT actor/branch |
| `seat-gap-report-domain/manager-accounting-seat-gap-report.domain.ts` | domain | Pure domain row interface |
| `seat-gap-report-dto/manager-accounting-seat-gap-report.dto.ts` | dto | `class-validator` + `class-transformer` DTOs |
| `seat-gap-report-exceptions/manager-accounting-seat-gap-report.exceptions.ts` | exception | Structured HTTP exceptions (`400/403/404/409/500/503`) |
| `seat-gap-report-mappers/manager-accounting-seat-gap-report.mapper.ts` | mapper | `BigInt` revenue gap calculator + CSV injection sanitizer |
| `seat-gap-report-mappers/manager-accounting-seat-gap-report-rag.mapper.ts` | mapper | PII-stripped RAG projection mapper |
| `seat-gap-report-repositories/manager-accounting-seat-gap-report-read.repository.ts` | repository | Concern-split read queries (`admin_shifts`, `admin_members`, `admin_enquiries`) |
| `seat-gap-report-repositories/manager-accounting-seat-gap-report-audit.helper.ts` | helper | Transactional `audit_logs` + `outbox_events` persistence |
| `seat-gap-report-repositories/manager-accounting-seat-gap-report.repository.ts` | repository | Transactional write (`updateStatus` w/ `FOR UPDATE` + `OCCUPIED` guard) |
| `seat-gap-report-services/manager-accounting-seat-gap-report.service.ts` | service | Tenant/branch guards, `PaginationMeta`, bounded CSV export, TX orchestration |
| `seat-gap-report-types/manager-accounting-seat-gap-report.types.ts` | types | Isolated SQL row, lead, actor, outcome interfaces |
| `seat-gap-report-locales/{en,hi}/*.json` | locales | Roman Hinglish + English error & message bundles |
| `contracts/core-contracts.stub.ts` & `required-core-contracts.json` | contracts | Ambient host stubs & 7-slot manifest |
| `seat-gap-report-tests/unit/*.spec.ts` & `*-live-readonly.integration.test.mjs` | tests | Behavioral unit tests & live read-only PG verification |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `QueryController.getReport` | GET | `/api/v1/manager/accounts/seat-gap-report` | Paginated shift revenue gap report | `200, 400, 401, 403` | `JwtAuthGuard, RolesGuard` |
| `QueryController.listMatchingLeads` | GET | `/api/v1/manager/accounts/seat-gap-report/matching-leads` | Paginated active waitlist enquiries | `200, 400, 401, 403` | `JwtAuthGuard, RolesGuard` |
| `QueryController.exportCsv` | GET | `/api/v1/manager/accounts/seat-gap-report/export-csv` | Bounded formula-safe CSV export | `200, 400, 401, 403` | `JwtAuthGuard, RolesGuard` |
| `CommandController.updateStatus` | PATCH | `/api/v1/manager/accounts/seat-gap-report/:id/status` | Toggle shift/free seat maintenance status | `200, 400, 401, 403, 404, 409, 503` | `JwtAuthGuard, RolesGuard, IdempotencyInterceptor` |

## 4. Frozen API Contract
See `accounting-seat-gap-report-backend-contract.md`. Exact 1:1 parity with `frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/config/manager_accounts_seat_gap_report.url_config.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `ManagerAccountsSeatGapReportApiSchema.ts`:
- Report rows: `shiftId`, `shiftName`, `branchId`, `timing`, `totalCapacity`, `occupiedSeats`, `vacantSeats`, `occupancyPct`, `monthlyRateMinor`, `actualRevenueMinor`, `potentialRevenueMinor`, `revenueGapMinor`, `currency`, `status`.
- Leads: `id`, `name`, `phone`, `preferredShift`, `status`, `enquiryDate`, `createdAt`.
- Export: `filename`, `csv`, `count`. Status update: `id`, `status`.

## 6. Query & Mutation Flow / Key Sequences
1. Guards verify JWT signature/expiry/tenant/role and hydrate `req.tenantContext`.
2. `getReport` joins `admin_shifts` with `admin_members` on `shift_id + library_id + branch_id`, computes revenue gap in `BigInt`, returns `PaginationMeta`.
3. `updateStatus` opens `ds.transaction`, locks shift (`FOR UPDATE`, branch-scoped) or seat (`FOR UPDATE`, branch-scoped), rejects `OCCUPIED`/`EXPIRING` seats (`409`), updates with explicit `::public.admin_seats_status_enum` cast + `revision = revision + 1`, and atomically writes `public.audit_logs` + `public.outbox_events`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Roles: `ManagerRole.MANAGER`, `ManagerRole.BRANCH_MANAGER`, `ManagerRole.ADMIN`.
- Branch-scoped JWT cannot read/export/toggle another `branchId` (`403` on query mismatch, `WHERE branch_id = $3::uuid` on mutation).

## 8. Data and State Architecture
- **Owned Table**: None (`backend-admin` owns `admin_shifts`, `admin_seats`, `admin_members`, `admin_enquiries`, Rule 39A).
- **Enum**: `public.admin_seats_status_enum` (`FREE`, `OCCUPIED`, `EXPIRING`, `MAINTENANCE`, `BROKEN`).

## 9. Repository Layer & Query Methods
- Concern-split: `ManagerAccountingSeatGapReportReadRepository` (`getSeatGapReport`, `listMatchingLeads`) + `ManagerAccountingSeatGapReportRepository` (`updateStatus`).
- Deterministic ordering: `ORDER BY sh.start_time ASC, sh.id ASC` and `ORDER BY created_at DESC, id DESC`.

## 10. Caching Strategy & Redis Key Registry
- No Redis cache inside this sub-module (`NOT_APPLICABLE`).

## 11. Event Emitter & Consumer Registry
- **Emitted (via transactional `public.outbox_events`)**:
  - `ADMIN.SEATS_MATRIX.SHIFT_UPDATED` (v1) — registered in `src/core/event-registry.constants.ts`
  - `ADMIN.SEATS_MATRIX.STATUS_UPDATED` (v1) — registered in `src/core/event-registry.constants.ts`
- **Consumed**: None.

## 12. Background Jobs & Distributed Queue Tasks
- None inside this sub-module (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules
- `SELECT ... FOR UPDATE` on both `admin_shifts` and `admin_seats` inside `ds.transaction`, `WHERE status::text NOT IN ('OCCUPIED', 'EXPIRING')` atomic guard, `revision = revision + 1`.
- `IdempotencyInterceptor` wired on `PATCH :id/status`.

## 14. Error & Exception Registry
| Exception | ErrorCode | HTTP Status | Message Key |
|---|---|---|---|
| `ValidationException` | `ACCOUNTING.SEAT_GAP.VALIDATION_FAILED` | `HttpStatus.BAD_REQUEST` | `errors.manager_accounting_seat_gap_report.validationFailed` |
| `ForbiddenException` | `ACCOUNTING.SEAT_GAP.FORBIDDEN` | `HttpStatus.FORBIDDEN` | `errors.manager_accounting_seat_gap_report.forbidden` |
| `NotFoundException` | `ACCOUNTING.SEAT_GAP.NOT_FOUND` | `HttpStatus.NOT_FOUND` | `errors.manager_accounting_seat_gap_report.notFound` |
| `ConflictException` | `ACCOUNTING.SEAT_GAP.SEAT_OCCUPIED` / `CONFLICT` | `HttpStatus.CONFLICT` | `errors.manager_accounting_seat_gap_report.seatOccupied` / `conflict` |
| `DatabaseUnavailableException` | `ACCOUNTING.SEAT_GAP.DB_UNAVAILABLE` | `HttpStatus.SERVICE_UNAVAILABLE` | `errors.manager_accounting_seat_gap_report.databaseUnavailable` |
| `TransactionFailedException` | `ACCOUNTING.SEAT_GAP.TX_FAILED` | `HttpStatus.INTERNAL_SERVER_ERROR` | `errors.manager_accounting_seat_gap_report.transactionFailed` |

## 15. Security, PII & Audit Logging Requirements
- Lead `phone` and `libraryId` stripped from `?format=rag`; CSV formula injection neutralized; redacted `audit_logs` row written on every status toggle.

## 16. Approved External & Infrastructure Dependencies
- Core contracts (7/7 budget): `TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `EventPublisher`, `AuditLogger`.
- Sibling imports: **NONE**.

## 17. File Responsibility Map & Architecture Exceptions
- Every executable file starts with `// RESPONSIBILITY:` + `// FLOW:` headers and stays within Rule 75 ceilings.
- **Role-level coupling note (`P0-OWN`)**: Reads/toggles `admin_shifts` and `admin_seats` owned by `backend-admin` (no competing entity/DDL created).

## 18. ADR & Known Contract Gaps
- **ADR-001 (Lead `phone` Exposure)**: `GET /matching-leads` returns `phone` for manager follow-up parity with FE `ManagerSeatGapEnquiriesListSchema`, while `?format=rag` strips `phone`.
- **Host/Core Follow-Ups**: `manager-idempotency.interceptor.ts` (inline DDL, RAM `Map`, key length, missing `X-Cache`), `manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud`), host outbox relay worker, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## 19. Rule Compliance Checklist
- Rules `0A.2`, `0G`, `0H`, `0I`, `3`, `6`, `7`, `8A.1`, `9`, `10`, `11`, `12`, `18`, `19`, `29`, `30`, `36`, `37`, `41`, `46`, `48`, `50`, `64`, `70`, `73`, `75`, `76`, `79`, `80`, `82A`, `83`, `84`, `88`, `89`, `94`, `95`, `101`, `107`, `109`, `116`, `117` audited and repaired inside Unit 03 scope.

## 20. Standalone Run, Mock & Test Harness
- Harness: `seat-gap-report-tests/harness/manager-accounting-seat-gap-report.harness.ts` & `accounting-seat-gap-report.seed.ts`.
- Fixtures: 8 canonical scenarios in `seat-gap-report-tests/fixtures/manager-accounting-seat-gap-report-mock-scenarios.ts`.
- Unit test: `npx tsx --test src/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-tests/unit/manager-accounting-seat-gap-report.spec.ts`.
- Live read-only PG test: `node --env-file=.env --test src/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-tests/unit/manager-accounting-seat-gap-report-live-readonly.integration.test.mjs`.

## 21. Module Portability & Host Integration Guide
1. Place folder under `src/backend-manager/manager-modules/manager-accounting/`.
2. Import `AccountingSeatGapReportModule` in `manager-accounting.module.ts`.
3. Ensure `admin_shifts`, `admin_seats`, `admin_members`, `admin_enquiries`, `audit_logs`, and `outbox_events` tables exist.
4. Confirm `ADMIN.SEATS_MATRIX.SHIFT_UPDATED` and `ADMIN.SEATS_MATRIX.STATUS_UPDATED` exist in `src/core/event-registry.constants.ts`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| `1.2.0` | `2026-12-21` | AI Architect | Unit 03 re-audit & polish: labeled `exportCsv` minor-unit headers with `(Paise)`, aligned `CSV_FORMULA_PREFIX_RE` with FE leading-whitespace neutralization, added regression assertions, and ran live PG TX rollback verification. |
| `1.1.0` | `2026-12-21` | AI Architect | Full Unit 03 audit & repair: closed cross-branch `admin_members` join, added branch-scoped `FOR UPDATE` + `OCCUPIED`/`EXPIRING` `409` guard + explicit `::admin_seats_status_enum` cast, switched revenue math to `BigInt`, added `PaginationMeta` + deterministic tie-breakers, bounded formula-safe CSV export, atomic `audit_logs` + registered `outbox_events`, `?format=rag` on all 3 GET routes (+ `phone`/`libraryId` strip), EN/HI Roman Hinglish locales, behavioral + live read-only PG tests. |
