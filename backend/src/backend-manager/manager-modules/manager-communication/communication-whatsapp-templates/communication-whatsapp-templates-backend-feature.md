---
feature: "manager-communication-whatsapp-templates"
owner_role: "manager"
module_version: "1.1.1"
api_contract_source: "communication-whatsapp-templates-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_SOURCE_AND_LIVE_READONLY_PG"
portability_score: "NOT_CERTIFIED (host runtime & CI scanners outside unit scope)"
---

# Manager communication-whatsapp-templates Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 4 HTTP routes under `/api/v1/manager/communication/whatsapp-templates`: `GET /`, `GET /:id/preview`, `PATCH /:id`, `POST /:id/test`.
- **Non-Scope**: JWT verification/RBAC, global exception filter, idempotency interceptor (`manager-core`), outbox relay worker, external WhatsApp provider, and sibling communication sub-modules.

## 2. Sub-Module Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `communication-whatsapp-templates.module.ts` | module | NestJS registration for controllers, read/write repos, service |
| `whatsapp-templates-constants/manager-communication-whatsapp-templates.constants.ts` | constants | READ/WRITE rate tiers, dispatch modes, limits, registered events, error/message keys |
| `whatsapp-templates-types/manager-communication-whatsapp-templates.types.ts` | types | Actor context, filters, DB row, update input, test dispatch result |
| `whatsapp-templates-domain/manager-communication-whatsapp-templates.domain.ts` | domain | Template & preview domain contracts |
| `whatsapp-templates-dto/manager-communication-whatsapp-templates.dto.ts` | dto | Validated & sanitized query/preview/update/test DTOs |
| `whatsapp-templates-exceptions/manager-communication-whatsapp-templates.exceptions.ts` | exception | Typed 400/403/404/409/500/503 exceptions |
| `whatsapp-templates-mappers/manager-communication-whatsapp-templates.mapper.ts` | mapper | Pure `toDomain` / `toEntity` mapper |
| `whatsapp-templates-mappers/manager-communication-whatsapp-templates-rag.mapper.ts` | mapper | Envelope-preserving `?format=rag` PII scrubber |
| `whatsapp-templates-repositories/manager-communication-whatsapp-templates-audit.helper.ts` | helper | Shared SELECT projection, phone masking, `audit_logs` + `outbox_events` writer |
| `whatsapp-templates-repositories/manager-communication-whatsapp-templates-read.repository.ts` | repository | Read-only SQL (`listTemplates`, `previewTemplate`, `branchBelongsToLibrary`, `resolveBranchId`) |
| `whatsapp-templates-repositories/manager-communication-whatsapp-templates.repository.ts` | repository | Write SQL (`updateTemplate`, `sendTestMessage`) with `FOR UPDATE`, enum casts, audit & outbox |
| `whatsapp-templates-services/manager-communication-whatsapp-templates-guard.helper.ts` | helper | UUID/DB/branch/phone/text validation and error helper |
| `whatsapp-templates-services/manager-communication-whatsapp-templates.service.ts` | service | Orchestrates listing, preview, updates, and test dispatches |
| `whatsapp-templates-controllers/manager-communication-whatsapp-templates.controller.ts` | controller | 2 GET routes with actor extraction & RAG envelope |
| `whatsapp-templates-controllers/manager-communication-whatsapp-templates-command.controller.ts` | controller | 2 command routes with `WRITE` rate tier, `IdempotencyInterceptor`, `ParseUUIDPipe`, actor extraction |
| `whatsapp-templates-locales/{en,hi}/*.json` | locales | 1:1 EN and Roman Hinglish error/message bundles |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Rate Tier | Idempotency |
|---|---|---|---|---|
| `QueryController.listTemplates` | GET | `/api/v1/manager/communication/whatsapp-templates` | `READ` | — |
| `QueryController.previewTemplate` | GET | `/api/v1/manager/communication/whatsapp-templates/:id/preview` | `READ` | — |
| `CommandController.updateTemplate` | PATCH | `/api/v1/manager/communication/whatsapp-templates/:id` | `WRITE` | `IdempotencyInterceptor` |
| `CommandController.sendTestMessage` | POST | `/api/v1/manager/communication/whatsapp-templates/:id/test` | `WRITE` | `IdempotencyInterceptor` |

## 4. Frozen API Contract
See `communication-whatsapp-templates-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against FE `api/manager_communication_whatsapp_templates.api.ts`, `config/*.url_config.ts`, and `schemas/ManagerCommunicationWhatsappTemplatesApiSchema.ts`.
- All 4 routes match 1:1. `listTemplates` returns `data` array + `meta: PaginationMeta` (direct match with FE `ManagerWhatsappTemplatesListSchema`).

## 6. Query & Mutation Flow / Key Sequences
- `GET /`: actor extraction → `ReadRepository.listTemplates` (`COUNT(*)` + `ORDER BY title ASC, id ASC`) → `ApiSuccess` (or envelope-wrapped RAG).
- `GET /:id/preview`: sanitizes `studentName`/`amount`, replaces `{{student_name}}`/`{{amount}}`, supports `?format=rag` stripping `studentName` & `renderedPreview`.
- `PATCH /:id`: `ds.transaction` → `FOR UPDATE` → explicit `::public.admin_whatsapp_templates_dispatch_mode_enum` cast + `revision = revision + 1` → `audit_logs` + `COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED`.
- `POST /:id/test`: `resolveScopedTplBranch` + `branchBelongsToLibrary` → `INSERT` into `admin_whatsapp_logs` (`::public.admin_whatsapp_logs_status_enum`) → masked `audit_logs` + `COMMUNICATION.WHATSAPP_LOG.DISPATCHED`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Guards: `JwtAuthGuard`, `RolesGuard`; Roles: `MANAGER`, `BRANCH_MANAGER`, `ADMIN`.
- Branch-scoped JWT (`actorBranchId`) strictly enforced on `POST /:id/test` (`403` on branch mismatch or foreign `branchId`).

## 8. Data and State Architecture
- Owned table: `public.admin_whatsapp_templates` (`dispatch_mode`: `admin_whatsapp_templates_dispatch_mode_enum` `AUTO_API_SINGLE|MANUAL_FREE_WEB`, `template_key varchar(64)`, `title varchar(120)`, `category varchar(64)`, `revision int4`, `deleted_at timestamptz`).
- Cross-submodule write (`⚠️`): `POST /:id/test` inserts `'QUEUED'` into `public.admin_whatsapp_logs` (owned by `communication-whatsapp-logs`; preserved for FE test-dispatch contract, zero sibling code import).
- Shared infra writes: `public.audit_logs` (`resource_id::text`), `public.outbox_events` (`aggregate_id uuid`).
- Same-DB read: `public.branches`.
- Host registry note (`⚠️`): `admin_whatsapp_templates` and `admin_whatsapp_logs` are absent from `database-architecture/data-architecture-registry.json`.

## 9. Repository Layer & Query Methods
- `ReadRepository`: `branchBelongsToLibrary`, `resolveBranchId`, `listTemplates`, `previewTemplate`.
- `Repository`: `updateTemplate`, `sendTestMessage`.
- Zero RAM fallbacks; DB errors propagate as typed HTTP exceptions.

## 10. Caching Strategy & Redis Key Registry
- No Redis cache inside this submodule (Rule 106 N/A).

## 11. Event Emitter & Consumer Registry
- Emitted (registered in `src/core/event-registry.constants.ts`): `COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED`, `COMMUNICATION.WHATSAPP_LOG.DISPATCHED`.
- Consumed: none. Host outbox relay worker pending (`⚠️`).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue or `@Cron` inside this submodule (Rules 23/42/61 N/A).

## 13. Concurrency, Locks & Idempotency Rules
- `updateTemplate` locks target row with `SELECT ... FOR UPDATE` and increments `revision = revision + 1`.
- `IdempotencyInterceptor` applied on `PATCH /:id` and `POST /:id/test` (`manager-core` host caveats noted as `⚠️`).

## 14. Error & Exception Registry
- `MANAGER.WA_TPL.VALIDATION_FAILED` (400)
- `MANAGER.WA_TPL.FORBIDDEN` (403)
- `MANAGER.WA_TPL.NOT_FOUND` (404)
- `MANAGER.WA_TPL.CONFLICT` (409)
- `MANAGER.WA_TPL.DATABASE_UNAVAILABLE` (503)
- `MANAGER.WA_TPL.TRANSACTION_FAILED` (500)

## 15. Security, PII & Audit Logging Requirements
- `audit_logs` masks test recipient phone numbers (`recipientPhoneMasked`) and omits rendered message bodies.
- `?format=rag` strips `email`, `phone`, `mobile`, `studentName`, `renderedPreview`, `libraryId`, etc.
- Command routes enforce `MANAGER_COMMUNICATION_WRITE` rate-limit tier (fixed from `READ`).

## 16. Approved External & Infrastructure Dependencies
- 7 / 7 host contracts declared in `contracts/required-core-contracts.json`.
- Zero sibling sub-module imports.

## 17. File Responsibility Map & Architecture Exceptions
- Every non-test `.ts` file starts with `// RESPONSIBILITY:` and `// FLOW:` headers.
- `contracts/` unprefixed folder per Rule 0H exception.

## 18. ADR & Known Contract Gaps
- **ADR-001**: Split repository into read repo, audit helper, and write repo + service guard helper (`over200=[]`).
- **ADR-002**: `library_os_master` uses enum columns (`admin_whatsapp_templates_dispatch_mode_enum`, `admin_whatsapp_logs_status_enum`), whereas `library_os_test` drifts to `text` on both. Repositories intentionally retain explicit enum casts to match `master`; live PG TX verification aligns both columns strictly inside a rolled-back transaction. Note also BE preview replaces `{{student_name}}`/`{{amount}}` while FE preview helpers support `{name}`/`{amount}` and aliases.
- **Known Gaps (`⚠️`)**: `POST /:id/test` writes to sibling-owned table `admin_whatsapp_logs`; `admin_whatsapp_templates` & `admin_whatsapp_logs` absent from host `data-architecture-registry.json`; `manager-core` `IdempotencyInterceptor` & `JwtAuthGuard` host gaps; host `outbox_events` relay worker pending; CI scanners not installed.

## 19. Rule Compliance Checklist
| Rule | Check | Status |
|---|---|---|
| 0A.2 | 4-tier hierarchy & zero sibling code imports (`admin_whatsapp_logs` cross-table write noted) | PARTIALLY_COMPLIANT |
| 0I | 15 non-test `.ts` files (target 5–20), 1 primary lifecycle | COMPLIANT |
| 0G / 83 | JWT tenant + branch scope on `POST /:id/test` + `branches` check | COMPLIANT |
| 7 / 89 | No SQL in services; pure mapper | COMPLIANT |
| 28 / 117 | Canonical envelope + PII-stripped RAG envelope on both GET routes | COMPLIANT |
| 29 / 41 | `deleted_at IS NULL`, `FOR UPDATE`, explicit enum casts, `revision = revision + 1` | COMPLIANT |
| 49 | Registered `COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED` & `COMMUNICATION.WHATSAPP_LOG.DISPATCHED` | COMPLIANT |
| 103 | `IdempotencyInterceptor` + `WRITE` rate tier on both command routes | PARTIALLY_COMPLIANT |
| Host | Host registry entries, `JwtAuthGuard` alg/iss/aud, outbox relay, CI scanners | NOT_VERIFIED / PARTIALLY_COMPLIANT |

## 20. Standalone Run, Mock & Test Harness
- Unit tests: `whatsapp-templates-tests/unit/manager-communication-whatsapp-templates.spec.ts`
- Live read-only PG test: `whatsapp-templates-tests/unit/manager-communication-whatsapp-templates-live-readonly.integration.test.mjs`
- 8-state fixture & mock catalog: `whatsapp-templates-tests/fixtures/`
- Harness & seed: `whatsapp-templates-tests/harness/`

## 21. Module Portability & Host Integration Guide
1. Copy `communication-whatsapp-templates/` into `src/backend-manager/manager-modules/manager-communication/`.
2. Import `CommunicationWhatsappTemplatesModule` in `manager-communication.module.ts`.
3. Ensure live PG tables (`admin_whatsapp_templates`, `admin_whatsapp_logs`, `branches`, `audit_logs`, `outbox_events`) and enums exist.
4. Provide the 7 host contracts declared in `contracts/required-core-contracts.json`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.1 | 2026-12-21 | Backend Audit | Re-audit verified live PG schema parity (`admin_whatsapp_templates` 13 cols both DBs), documented ADR-002 (`library_os_test` enum→text drift + preview placeholder convention), and verified 7-assertion live PG TX rollback (`library_os_test`, both registered outbox events emitted). |
| 1.1.0 | 2026-12-21 | Backend Audit | Fixed command `WRITE` rate tier, JWT actor/branch guard (`403`), explicit enum casts on update & test-log insert, `FOR UPDATE` + `audit_logs` (masked phone) + registered `outbox_events`, `PaginationMeta` + tie-breakers, RAG envelope on both GET routes + PII strip, DTO sanitization, EN/HI Roman Hinglish locales, 7/7 contracts manifest, live PG read-only test. |
| 1.0.0 | 2026-12-10 | AI Architect | Initial static source scan documentation. |
