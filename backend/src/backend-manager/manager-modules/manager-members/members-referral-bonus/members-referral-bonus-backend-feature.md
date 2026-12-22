---
feature: "manager-members-referral-bonus"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "members-referral-bonus-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_LIVE_LOCAL_PG_READONLY"
portability_score: "NOT_CERTIFIED (host runtime E2E / CI scanners deferred)"
---

# Manager members-referral-bonus Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 6 HTTP routes under `/api/v1/manager/members/referral-bonus` (`GET /`, `GET /member-options`, `GET /export-csv`, `POST /`, `PATCH /:id/approve`, `DELETE /:id`).
- **In-Scope**: Audit helper, read/write repositories, guard helper, service, controllers, DTOs, mappers, exceptions, EN/HI Roman Hinglish locales, behavioral & live PG read-only tests.
- **Non-Scope / Shared**: `JwtAuthGuard` (`alg`/`iss`/`aud`), `IdempotencyInterceptor` (inline DDL / RAM `Map` / `DELETE` skip), `outbox_events` relay worker, and CI scanners belong to host/`manager-core`.

## 2. Sub-Module Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `members-referral-bonus.module.ts` | module | NestJS module registration |
| `referral-bonus-constants/manager-members-referral-bonus.constants.ts` | constants | Limits, 3 registered events, dotted keys |
| `referral-bonus-types/manager-members-referral-bonus.types.ts` | types | Actor, SQL row, member option interfaces |
| `referral-bonus-domain/manager-members-referral-bonus.domain.ts` | domain | Domain interfaces |
| `referral-bonus-dto/manager-members-referral-bonus.dto.ts` | dto | Sanitized DTOs |
| `referral-bonus-exceptions/manager-members-referral-bonus.exceptions.ts` | exception | Typed `400`/`403`/`404`/`409`/`500`/`503` exceptions |
| `referral-bonus-mappers/manager-members-referral-bonus.mapper.ts` | mapper | `BigInt` rounding & INR display mapping |
| `referral-bonus-mappers/manager-members-referral-bonus-rag.mapper.ts` | mapper | Envelope-preserving PII-free RAG projection |
| `referral-bonus-services/manager-members-referral-bonus-guard.helper.ts` | helper | UUID/DB/branch/sanitize/CSV/PG error helpers |
| `referral-bonus-services/manager-members-referral-bonus.service.ts` | service | Orchestration, bounded CSV, `buildPaginationMeta` |
| `referral-bonus-repositories/manager-members-referral-bonus-audit.helper.ts` | helper | SQL projections, `audit_logs`, registered outbox |
| `referral-bonus-repositories/manager-members-referral-bonus-read.repository.ts` | repository | Branch-scoped read SQL & tenant date |
| `referral-bonus-repositories/manager-members-referral-bonus.repository.ts` | repository | Transactional create/approve/delete |
| `referral-bonus-controllers/manager-members-referral-bonus-query.controller.ts` | controller | 3 GET routes with actor scope & Swagger |
| `referral-bonus-controllers/manager-members-referral-bonus-command.controller.ts` | controller | 3 mutating routes with idempotency & Swagger |

## 3. Controller & Endpoint Inventory
6/6 routes under `/api/v1/manager/members/referral-bonus`.

## 4. Frozen API Contract
All 6/6 routes match frontend `url_config.ts`; see `members-referral-bonus-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Preserves `id`, `branchId`, `referrerMemberId`, `referrer`, `referred`, `date`, `status`, `bonus` (`₹...`), `bonusMinor`, `redeemedMinor`, `balanceMinor`, `currency`, `method`.

## 6. Query & Mutation Flow / Key Sequences
`HTTP -> Guards -> Controller (extractVerifiedActor, ParseUUIDPipe) -> ValidationPipe/DTO -> Service (guard helper, CSV escape, buildPaginationMeta) -> Repository (FOR UPDATE, BigInt math, enum cast, revision+1, audit_logs + outbox_events) -> Mapper -> ApiSuccess envelope`.

## 7. Permissions, RBAC & Tenant Isolation Rules
`JwtAuthGuard, RolesGuard` (`MANAGER`, `BRANCH_MANAGER`, `ADMIN`). Every query, join (`m`, `v`, `s`), CSV export, create, approve, and delete enforces `library_id`, `branch_id`, and `deleted_at IS NULL`; cross-branch returns `403`.

## 8. Data and State Architecture
- `public.admin_referrals`: `revision: int4`, `bonus_earned_minor/redeemed_minor/balance_minor: int8`.
- `public.admin_referral_payout_vouchers`: `mode: admin_referral_payout_vouchers_mode_enum` (`FEE_ADJUSTMENT|CASH_UPI`), `revision: int4`.
- `public.admin_members`: `revision: int4`.

## 9. Repository Layer & Query Methods
Read: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `listReferrals`, `listReferralsForExport`, `getById`, `listMemberOptions`. Write: `createReferralBonus`, `approveReferralBonus`, `deleteReferralBonus`.

## 10. Caching Strategy & Redis Key Registry
No Redis cache used in this submodule.

## 11. Event Emitter & Consumer Registry
- Emitted (registered): `FINANCE.REFERRAL.CREATED`, `FINANCE.REFERRAL.VOUCHER_ISSUED`, `ADMIN.MEMBERS_DIRECTORY.UPDATED`.
- Consumed: none.

## 12. Background Jobs & Distributed Queue Tasks
No BullMQ queues or `@Cron` jobs (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules
- `FOR UPDATE` locks on `admin_members` (create) and `admin_referrals` (approve/delete); `revision = revision + 1` on all 4 updates.
- All 3 mutating routes wired with `IdempotencyInterceptor` + `Idempotency-Key` header.

## 14. Error & Exception Registry
Dotted keys: `MANAGER.REFERRAL_BONUS.{VALIDATION_FAILED, FORBIDDEN, CONFLICT, NOT_FOUND, DATABASE_UNAVAILABLE, TRANSACTION_FAILED}`.

## 15. Security, PII & Audit Logging Requirements
Formula-safe CSV escaping, HTML/control-char sanitization, parameterized SQL (`$1..$N`), RAG PII stripping (`referrer`, `referred`, `libraryId`), redacted atomic `audit_logs`.

## 16. Approved External & Infrastructure Dependencies
Zero sibling imports. `7/7` declared contracts in `contracts/required-core-contracts.json` (`offlineTestable: true`).

## 17. File Responsibility Map & Architecture Exceptions
Every non-test `.ts` file starts with `// RESPONSIBILITY:` / `// FLOW:` and stays `<= 200` lines.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001 (Host Registry & Delete Event)**: `admin_referrals` & `admin_referral_payout_vouchers` absent from read-only `data-architecture-registry.json`; no `FINANCE.REFERRAL.DELETED` registered in `event-registry.constants.ts`.
- **ADR-002 (Shared `manager-core`)**: `IdempotencyInterceptor` and `JwtAuthGuard` hardening belong to `manager-core`.
- **ADR-003 (Unit 30 Live `library_os_test` Column Drift & Hardening — 2026-12-21)**: All 6 referenced tables (`admin_referrals`, `admin_referral_payout_vouchers`, `admin_members`, `admin_seats`, `audit_logs`, `outbox_events`) exist on both `library_os_master` and `library_os_test`. However, `library_os_test` has type drift on `admin_members.{status,fee_status}` (`text`), `admin_seats.status` (`text`), and `admin_referral_payout_vouchers.mode` (`varchar` with missing `admin_referral_payout_vouchers_mode_enum` type — `['FEE_ADJUSTMENT','CASH_UPI']` on `master`). Runtime SQL strictly preserves `master` enum casts; TX tests create the enum type and align those 4 columns (with `DROP/SET DEFAULT`) only inside rolled-back `BEGIN ... ROLLBACK` transactions (`still_enum=0 temp_enum_left=0`). Replaced UTC `toISOString().slice(0, 10)` fallback in `resolveTenantBusinessDate()` with `Asia/Kolkata` `en-CA` and hardened `escapeRefCsvCell()` against leading whitespace/BOM formula injection.

## 19. Rule Compliance Checklist
Verified via `tsc --noEmit`, behavioral unit tests, live read-only PG integration test, `npm run test:sql-parity`, and static hygiene scan (`BACKEND_MANAGER_RULE_CHECKLIST.md` Unit 31).

## 20. Standalone Run, Mock & Test Harness
Harness, 8-state fixture, behavioral unit spec, and live PG read-only integration spec live under `referral-bonus-tests/`.

## 21. Module Portability & Host Integration Guide
Keep under `src/backend-manager/manager-modules/manager-members/members-referral-bonus/`; already registered in `manager-members.module.ts`. Relay `outbox_events` via host worker.

## 22. Deliverables & Version History
| Version | Date | Changes |
|---|---|---|
| 1.1.0 | 2026-12-21 | Enforced cross-branch `403`, `BigInt` rounding & balance checks, `revision + 1`, explicit payout mode enum cast, bounded formula-safe CSV, tenant `businessDate`, atomic `audit_logs` + 3 registered events, PII-free envelope RAG, EN/HI Roman Hinglish locales, `6/6` contract docs, `<=200L` refactor, behavioral & live PG read-only tests. |
