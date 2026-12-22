---
feature: "manager-members-id-card-generator"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "members-id-card-generator-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_LIVE_LOCAL_PG_READONLY"
portability_score: "NOT_CERTIFIED (host runtime E2E / CI scanners deferred)"
---

# Manager members-id-card-generator Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 5 HTTP routes under `/api/v1/manager/members/id-cards` (`GET /`, `GET /candidates`, `GET /:id`, `POST /`, `PATCH /:id/print`).
- **In-Scope**: Audit helper, read/write repositories, guard helper, service, controllers, DTOs, mappers, exceptions, EN/HI Roman Hinglish locales, entity preserved (`ADR-001`), behavioral & live PG read-only tests.
- **Non-Scope / Shared**: `JwtAuthGuard` (`alg`/`iss`/`aud`), `IdempotencyInterceptor` (inline DDL / RAM `Map`), and CI scanners belong to host/`manager-core`.

## 2. Sub-Module Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `members-id-card-generator.module.ts` | module | NestJS module registration |
| `id-card-generator-constants/manager-members-id-card-generator.constants.ts` | constants | Limits and dotted keys |
| `id-card-generator-types/manager-members-id-card-generator.types.ts` | types | Actor, SQL row, candidate interfaces |
| `id-card-generator-domain/manager-members-id-card-generator.domain.ts` | domain | Domain interfaces |
| `id-card-generator-dto/manager-members-id-card-generator.dto.ts` | dto | Sanitized DTOs (`templateCode <= 40`) |
| `id-card-generator-exceptions/manager-members-id-card-generator.exceptions.ts` | exception | Typed `400`/`403`/`404`/`409`/`500`/`503` exceptions |
| `id-card-generator-mappers/manager-members-id-card-generator.mapper.ts` | mapper | `parseSafeIdCardMinor` + domain/candidate mapping |
| `id-card-generator-mappers/manager-members-id-card-generator-rag.mapper.ts` | mapper | Envelope-preserving PII-free RAG projection |
| `id-card-generator-services/manager-members-id-card-generator-guard.helper.ts` | helper | UUID/DB/branch/text/bounded-card-number/PG error helpers |
| `id-card-generator-services/manager-members-id-card-generator.service.ts` | service | Orchestration, tenant `businessDate`, `buildPaginationMeta` |
| `id-card-generator-repositories/manager-members-id-card-generator-audit.helper.ts` | helper | Shared SQL projections & atomic `audit_logs` |
| `id-card-generator-repositories/manager-members-id-card-generator-read.repository.ts` | repository | Branch-scoped read SQL |
| `id-card-generator-repositories/manager-members-id-card-generator.repository.ts` | repository | Transactional `generateCard` & `recordPrint` |
| `id-card-generator-repositories/manager-members-id-card-generator-card.entity.ts` | entity | Preserved entity (`ADR-001`) |
| `id-card-generator-controllers/manager-members-id-card-generator-query.controller.ts` | controller | 3 GET routes with actor scope & Swagger |
| `id-card-generator-controllers/manager-members-id-card-generator-command.controller.ts` | controller | 2 mutating routes with idempotency & Swagger |

## 3. Controller & Endpoint Inventory
5/5 routes under `/api/v1/manager/members/id-cards`.

## 4. Frozen API Contract
All 5/5 routes match frontend `url_config.ts` and `api.ts`; see `members-id-card-generator-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Candidate projection preserves all FE card fields (`id`, `smartId`, `name`, `phone`, `status`, `joined`, `expiryDate`, `college`, `shift`, `seat`, `locker`, `branch`, `wifiSsid`, `wifiPassword`, `helpdeskPhone`, `emergencyPhone`, `plan`, `dueMinor`, `currency`, `cardId`, `cardNumber`, `printCount`).

## 6. Query & Mutation Flow / Key Sequences
`HTTP -> Guards -> Controller (extractVerifiedActor, ParseUUIDPipe) -> ValidationPipe/DTO -> Service (guard helper, businessDate, buildPaginationMeta) -> Repository (branch-scoped joins, bounded cardNumber<=40, enum cast, FOR UPDATE, audit_logs) -> Mapper -> ApiSuccess envelope`.

## 7. Permissions, RBAC & Tenant Isolation Rules
`JwtAuthGuard, RolesGuard` (`MANAGER`, `BRANCH_MANAGER`, `ADMIN`). Every query, lateral join, generate, and print enforces `library_id`, `branch_id`, and `deleted_at IS NULL`; cross-branch returns `403`.

## 8. Data and State Architecture
- Live PG `public.manager_member_id_cards`: `card_number: varchar(40)`, `qr_payload: varchar(255)`, `template_code: varchar(40)`, `status: manager_member_id_cards_status_enum` (`ACTIVE|EXPIRED|REVOKED`), **NO `revision` column**.
- Applied migration `1796600000027` untouched (`ADR-001` drift noted).

## 9. Repository Layer & Query Methods
Read: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `listIdCards`, `getCardById`, `listCandidates`, `getCandidateById`. Write: `generateCard`, `recordPrint`.

## 10. Caching Strategy & Redis Key Registry
No Redis cache used in this submodule.

## 11. Event Emitter & Consumer Registry
No `MEMBER.ID_CARD.*` events registered in `src/core/event-registry.constants.ts` (0 emitted, 0 consumed).

## 12. Background Jobs & Distributed Queue Tasks
No BullMQ queues or `@Cron` jobs (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules
- `recordPrint` acquires `FOR UPDATE` lock before incrementing `print_count`.
- Both `POST /` and `PATCH /:id/print` carry `IdempotencyInterceptor` + `Idempotency-Key` header.

## 14. Error & Exception Registry
Dotted keys: `MANAGER.ID_CARD.{VALIDATION_FAILED, FORBIDDEN, CONFLICT, NOT_FOUND, DATABASE_UNAVAILABLE, TRANSACTION_FAILED}`.

## 15. Security, PII & Audit Logging Requirements
HTML/control-char sanitization, parameterized SQL (`$1..$N`), RAG strips PII including `qrPayload` & `wifiPassword`, redacted atomic `audit_logs`.

## 16. Approved External & Infrastructure Dependencies
Zero sibling imports. `7/7` declared contracts in `contracts/required-core-contracts.json` (`offlineTestable: true`).

## 17. File Responsibility Map & Architecture Exceptions
Every non-test `.ts` file starts with `// RESPONSIBILITY:` / `// FLOW:` and stays `<= 200` lines.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001 (Migration `1796600000027`, Registry & Events)**: Live PG uses `manager_member_id_cards_status_enum` with NO `revision` column (migration had `varchar(32)` + `revision`). Tables absent from read-only `data-architecture-registry.json`. No `MEMBER.ID_CARD.*` event registered in `event-registry.constants.ts`. Applied migration NOT rewritten.
- **ADR-002 (Shared `manager-core`)**: `IdempotencyInterceptor` and `JwtAuthGuard` hardening belong to `manager-core`.
- **ADR-003 (Unit 28 Live DB Parity & Timezone Fallback — 2026-12-21)**: Verified `public.manager_member_id_cards` columns and `manager_member_id_cards_status_enum` (`ACTIVE|EXPIRED|REVOKED`) match 1:1 between `library_os_master` and `library_os_test` (zero `test` drift on this table). Replaced UTC `toISOString().slice(0, 10)` fallback in `resolveTenantBusinessDate()` with `Asia/Kolkata` `en-CA`.

## 19. Rule Compliance Checklist
Verified via `tsc --noEmit`, behavioral unit tests, live read-only PG integration test, `npm run test:sql-parity`, and static hygiene scan (`BACKEND_MANAGER_RULE_CHECKLIST.md` Unit 29).

## 20. Standalone Run, Mock & Test Harness
Harness, 8-state fixture, behavioral unit spec, and live PG read-only integration spec live under `id-card-generator-tests/`.

## 21. Module Portability & Host Integration Guide
Keep under `src/backend-manager/manager-modules/manager-members/members-id-card-generator/`; already registered in `manager-members.module.ts`.

## 22. Deliverables & Version History
| Version | Date | Changes |
|---|---|---|
| 1.1.0 | 2026-12-21 | Enforced cross-branch `403`, bounded `cardNumber<=40`/`templateCode<=40`/`qrPayload<=255`, live PG enum cast, `dueMinor::bigint::text`, tenant `businessDate`, atomic redacted `audit_logs`, PII-free envelope RAG, EN/HI Roman Hinglish locales, `5/5` contract docs, `<=200L` refactor, behavioral & live PG read-only tests. |
