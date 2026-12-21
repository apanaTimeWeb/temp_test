---
feature: "manager-members-new-admission"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "members-new-admission-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_LIVE_LOCAL_PG_READONLY"
portability_score: "NOT_CERTIFIED (host runtime E2E / CI scanners deferred)"
---

# Manager members-new-admission Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 4 HTTP routes under `/api/v1/manager/members/new-admission` (`GET /branch-context`, `GET /options`, `GET /coupons/validate`, `POST /`).
- **In-Scope**: Transactional admission (member, seat, locker, seat history, subscription, payment, optional coupon, security deposit, payment promise, enquiry conversion, audit, outbox), options lookup, coupon validation, locales, behavioral & live PG read-only tests.
- **Non-Scope / Shared**: `JwtAuthGuard` (`alg`/`iss`/`aud`), `IdempotencyInterceptor` (inline DDL / RAM `Map`), `outbox_events` relay worker, and CI scanners belong to host/`manager-core`.

## 2. Sub-Module Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `members-new-admission.module.ts` | module | NestJS module registration (exports Service & Repository) |
| `new-admission-constants/manager-members-new-admission.constants.ts` | constants | Payment modes, limits, 7 registered events, dotted keys |
| `new-admission-types/manager-members-new-admission.types.ts` | types | Actor, outbox item, coupon row interfaces |
| `new-admission-domain/manager-members-new-admission.domain.ts` | domain | Domain interfaces |
| `new-admission-dto/manager-members-new-admission*.dto.ts` | dto | Sanitized DTOs (`gender<=24`, `department<=80`, enum `paymentMode`) |
| `new-admission-exceptions/manager-members-new-admission.exceptions.ts` | exception | Typed `400`/`403`/`404`/`409`/`500`/`503` exceptions |
| `new-admission-mappers/manager-members-new-admission.mapper.ts` | mapper | `parseSafeAdmissionMinor` + member mapping |
| `new-admission-mappers/manager-members-new-admission-rag.mapper.ts` | mapper | Envelope-preserving PII-free RAG projection |
| `new-admission-services/manager-members-new-admission-guard.helper.ts` | helper | UUID/DB/branch/mode/date/UTC/`BigInt` coupon/PG error helpers |
| `new-admission-services/manager-members-new-admission.service.ts` | service | Orchestration, sanitization, tenant `businessDate` |
| `new-admission-repositories/manager-members-new-admission-sql.constants.ts` | sql | Parameterized SQL with explicit PG enum casts |
| `new-admission-repositories/manager-members-new-admission-audit.helper.ts` | helper | Financials/enquiry side-effects, `audit_logs`, outbox |
| `new-admission-repositories/manager-members-new-admission-base.repository.ts` | repository | Branch context, coupon validation, options lookup |
| `new-admission-repositories/manager-members-new-admission.repository.ts` | repository | Transactional `admitMember` |
| `new-admission-controllers/manager-members-new-admission-query.controller.ts` | controller | 3 GET routes with actor scope & Swagger |
| `new-admission-controllers/manager-members-new-admission-command.controller.ts` | controller | 1 POST route with idempotency & Swagger |

## 3. Controller & Endpoint Inventory
4/4 routes under `/api/v1/manager/members/new-admission`.

## 4. Frozen API Contract
All 4/4 routes match frontend `url_config.ts` and `api.ts`; see `members-new-admission-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
All branch context, options (`plans`, `shifts`, `availableSeats`, `availableLockers`, `referrers`, `lockerPolicy`, `pricingRules`), coupon validation, and created member fields match FE schemas.

## 6. Query & Mutation Flow / Key Sequences
`HTTP -> Guards -> Controller (extractVerifiedActor) -> ValidationPipe/DTO -> Service (guard helper, calendar dates, paymentMode, businessDate) -> Repository (branch/plan/shift/seat/locker/enquiry/referrer/coupon locks, BigInt math, enum casts, revision+1, financials, audit_logs + outbox_events) -> Mapper -> ApiSuccess envelope`.

## 7. Permissions, RBAC & Tenant Isolation Rules
`JwtAuthGuard, RolesGuard` (`MANAGER`, `BRANCH_MANAGER`, `ADMIN`). Every lookup, coupon check, referrer search, enquiry conversion, and seat/locker update enforces `library_id`, `branch_id`, and `deleted_at IS NULL`; cross-branch returns `403`.

## 8. Data and State Architecture
- Live PG enum columns verified across all 12 tables (`admin_members`, `admin_seats`, `admin_lockers`, `admin_shifts`, `admin_membership_plans`, `admin_coupons`, `admin_payments`, `admin_security_deposits`, `manager_member_subscriptions`, `manager_seat_allocation_history`, `manager_payment_promises`, `admin_enquiries`).
- `revision: int4` updated on `admin_seats`, `admin_lockers`, `admin_coupons`, `admin_enquiries` (absent on `manager_seat_allocation_history`, `manager_member_subscriptions`, `manager_payment_promises`).

## 9. Repository Layer & Query Methods
Base: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `getBranchContext`, `validateCoupon`, `getAdmissionOptions`. Write: `lockAndValidateAdmission`, `admitMember`.

## 10. Caching Strategy & Redis Key Registry
No Redis cache used in this submodule.

## 11. Event Emitter & Consumer Registry
- Emitted (registered): `ADMIN.MEMBERS_DIRECTORY.CREATED`, `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `FINANCE.PAYMENT.CREATED`, `FINANCE.SECURITY_DEPOSIT.CREATED`, `MEMBER.COUPON.UPDATED`, `MEMBER.ENQUIRY.STATUS_UPDATED`.
- Consumed: none.

## 12. Background Jobs & Distributed Queue Tasks
No BullMQ queues or `@Cron` jobs (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules
- `FOR UPDATE` locks on `admin_seats`, `admin_lockers`, `admin_coupons`, and `admin_enquiries`; occupied seat/locker returns `409`.
- `POST /` wired with `IdempotencyInterceptor` + `Idempotency-Key` header.

## 14. Error & Exception Registry
Dotted keys: `MANAGER.NEW_ADMISSION.{VALIDATION_FAILED, FORBIDDEN, CONFLICT, NOT_FOUND, DATABASE_UNAVAILABLE, TRANSACTION_FAILED}`.

## 15. Security, PII & Audit Logging Requirements
HTML/control-char sanitization, parameterized SQL (`$1..$N`), strict `paymentMode` validation, RAG PII stripping (incl. `referrers`), redacted atomic `audit_logs`.

## 16. Approved External & Infrastructure Dependencies
Zero sibling imports. `6/7` declared contracts in `contracts/required-core-contracts.json` (`offlineTestable: true`).

## 17. File Responsibility Map & Architecture Exceptions
Every non-test `.ts` file starts with `// RESPONSIBILITY:` / `// FLOW:` and stays `<= 200` lines.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001 (Host Registry)**: Queried business tables are absent from read-only `backend/database-architecture/data-architecture-registry.json`.
- **ADR-002 (Shared `manager-core`)**: `IdempotencyInterceptor` and `JwtAuthGuard` hardening belong to `manager-core`.
- **ADR-003 (Unit 29 Live `library_os_test` Column Drift, Missing Test Tables & Defensive Unwrap — 2026-12-21)**: `manager_member_subscriptions`, `manager_payment_promises`, and `manager_seat_allocation_history` enums match 1:1 between `library_os_master` and `library_os_test`. However, `library_os_test` has `text` drift on `admin_branch_settings.status`, `admin_coupons.status`, `admin_lockers.status`, `admin_members.{status,fee_status}`, `admin_membership_plans.status`, `admin_payments.{mode,status}`, `admin_seats.status`, and `admin_security_deposits.status` (all real PG enums on `library_os_master`), AND `admin_locker_policies` + `admin_library_pricing_rules` exist on `library_os_master` but are absent on `library_os_test` (causing `42P01` on raw `library_os_test` `getAdmissionOptions`). Runtime SQL strictly preserves `master` enum casts and table queries; TX tests align drifted columns and recreate those 2 master-matching tables strictly inside rolled-back `BEGIN ... ROLLBACK` transactions (`non_text=0 temp_tables_left=0` post-rollback). Added defensive tuple unwrap for `SQL_QUERY_3` (`INSERT ... RETURNING`) and replaced UTC `toISOString().slice(0, 10)` fallback in `resolveTenantBusinessDate()` with `Asia/Kolkata` `en-CA`.

## 19. Rule Compliance Checklist
Verified via `tsc --noEmit`, behavioral unit tests, live read-only PG integration test, `npm run test:sql-parity`, and static hygiene scan (`BACKEND_MANAGER_RULE_CHECKLIST.md` Unit 30).

## 20. Standalone Run, Mock & Test Harness
Harness, 8-state fixture, behavioral unit spec, and live PG read-only integration spec live under `new-admission-tests/`.

## 21. Module Portability & Host Integration Guide
Keep under `src/backend-manager/manager-modules/manager-members/members-new-admission/`; already registered in `manager-members.module.ts`. Relay `outbox_events` via host worker.

## 22. Deliverables & Version History
| Version | Date | Changes |
|---|---|---|
| 1.1.0 | 2026-12-21 | Fixed `gender<=24`/`department<=80`, strict `paymentMode` (removed silent `CASH` fallback), cross-branch `403`, active shift/plan/referrer/enquiry branch scoping, `BigInt` minor/coupon math, tenant `businessDate`, explicit PG enum casts, `revision + 1`, atomic `audit_logs` + 7 registered outbox events, PII-free envelope RAG, EN/HI Roman Hinglish locales, `4/4` contract docs, `<=200L` refactor, behavioral & live PG read-only tests. |
