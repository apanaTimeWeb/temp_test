---
feature: "admin-communication-whatsapp-templates"
owner_role: "admin"
module_version: "1.2.0"
api_contract_source: "communication-whatsapp-templates-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "UPDATED_AFTER_UNIT10_AUDIT"
portability_score: "7/7_CORE_CONTRACT_SLOTS_VERIFIED_WITH_HOST_ENV_FOLLOWUPS"
---

# Admin communication-whatsapp-templates Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 4 HTTP routes under `/api/v1/admin/communication/whatsapp/templates`: `GET /`, `POST /`, `PATCH /:id`, `DELETE /:id`.
- **In-Scope**: `AdminCommunicationWhatsappTemplatesService`, facade `AdminCommunicationWhatsappTemplatesRepository`, concern-split read/write repositories, owned table `public.admin_whatsapp_templates`.
- **Non-Scope / Delegated**: Authentication (`JwtAuthGuard`), role gating (`RolesGuard`), durable idempotency store (host follow-up), global exception envelope filter, outbox relay worker; sibling submodules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
- `communication-whatsapp-templates.module.ts` — NestJS module wiring
- `contracts/core-contracts.stub.ts` & `contracts/required-core-contracts.json` (7/7 host slots)
- `whatsapp-templates-constants/admin-communication-whatsapp-templates.constants.ts`
- `whatsapp-templates-controllers/admin-communication-whatsapp-templates-command.controller.ts`
- `whatsapp-templates-controllers/admin-communication-whatsapp-templates-query.controller.ts`
- `whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.ts`
- `whatsapp-templates-dto/admin-communication-whatsapp-templates.dto.ts`
- `whatsapp-templates-exceptions/admin-communication-whatsapp-templates.exceptions.ts`
- `whatsapp-templates-locales/{en,hi}/admin-communication-whatsapp-templates-{errors,messages}.json` (English + Roman Hinglish)
- `whatsapp-templates-mappers/admin-communication-whatsapp-templates.mapper.ts`
- `whatsapp-templates-mappers/admin-communication-whatsapp-templates-rag.mapper.ts`
- `whatsapp-templates-migrations/1796500000008-AdminCommunicationWhatsappTemplates-CreateTable.ts` (applied, untouched per Rule 24)
- `whatsapp-templates-migrations/1796600000152-AdminCommunicationWhatsappTemplates-SeedStarterTemplates.ts` (unapplied; fixed PG `42P08` parameter cast bug)
- `whatsapp-templates-repositories/admin-communication-whatsapp-templates-template.entity.ts`
- `whatsapp-templates-repositories/admin-communication-whatsapp-templates-read.repository.ts`
- `whatsapp-templates-repositories/admin-communication-whatsapp-templates-write.repository.ts`
- `whatsapp-templates-repositories/admin-communication-whatsapp-templates.repository.ts`
- `whatsapp-templates-services/admin-communication-whatsapp-templates.service.ts`
- `whatsapp-templates-types/admin-communication-whatsapp-templates.types.ts`
- `whatsapp-templates-tests/{fixtures,harness,unit}/*`

Non-test, non-migration TypeScript source files: **15** (Rule 0I target `5–20`).

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Guards / Roles | Idempotency |
|---|---|---|---|---|
| `AdminCommunicationWhatsappTemplatesQueryController.listTemplates` | GET | `/api/v1/admin/communication/whatsapp/templates` | `JwtAuthGuard, RolesGuard` / `ADMIN, LIBRARY_OWNER` | Read-only |
| `AdminCommunicationWhatsappTemplatesCommandController.createTemplate` | POST | `/api/v1/admin/communication/whatsapp/templates` | `JwtAuthGuard, RolesGuard` / `ADMIN, LIBRARY_OWNER` | `IdempotencyInterceptor` (`required: true`) |
| `AdminCommunicationWhatsappTemplatesCommandController.updateTemplate` | PATCH | `/api/v1/admin/communication/whatsapp/templates/:id` | `JwtAuthGuard, RolesGuard` / `ADMIN, LIBRARY_OWNER` | `IdempotencyInterceptor` (`required: true`) |
| `AdminCommunicationWhatsappTemplatesCommandController.deleteTemplate` | DELETE | `/api/v1/admin/communication/whatsapp/templates/:id` | `JwtAuthGuard, RolesGuard` / `ADMIN, LIBRARY_OWNER` | Naturally idempotent soft-delete |

## 4. Frozen API Contract
See `communication-whatsapp-templates-backend-contract.md` for full DTOs, headers, responses, and errors.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Read-only parity checked against `frontend/src/app/frontend_admin/admin_communication/communication_whatsapp_templates/`:
- `url_config.ts`: exact match on all 4 endpoints under `/api/v1/admin/communication/whatsapp/templates`.
- `api.ts`: sends `category`, `search`, `limit`, `templateKey`, `title`, `icon`, `triggerEvent`, `body`, `dispatchMode` (`AUTO_API_SINGLE | MANUAL_FREE_WEB`). Response fields `id`, `templateKey`, `title`, `category`, `icon`, `body`, `triggerEvent`, `dispatchMode` all returned.
- Parity verified: `EditModal.tsx` `category` maxLength fixed to `64` (matching DB `varchar(64)` and BE `@MaxLength(64)`); `body` remains `1024` (within backend DTO `4000`, DB `text`). `CommandController.{updateTemplate,deleteTemplate}` enforce `ParseUUIDPipe`.

## 6. Query & Mutation Flow / Key Sequences
- `GET /`: validates `libraryId` UUID → `queryAdminWhatsappTemplatesList` (`ESCAPE '\\'`, `::public.admin_whatsapp_templates_dispatch_mode_enum`, `ORDER BY created_at ASC, id ASC`) → `ApiSuccess` + `PaginationMeta` (or PII-redacted RAG docs when `format=rag`).
- `POST /`: verifies `libraryId` & JWT `actorId` (`401`) → `ds.transaction` → `findDuplicateWhatsappTemplateKey` (active or soft-deleted reserved key → `409`) → `insertAdminWhatsappTemplate` → `audit_logs` + `outbox_events` (`COMMUNICATION.WHATSAPP_TEMPLATE.CREATED` v1).
- `PATCH /:id`: verifies `libraryId`, `id`, JWT `actorId` (`401`), non-empty patch, non-blank `title`/`body` → `ds.transaction` → `findByIdForUpdate` (`FOR UPDATE`, `404` if missing) → `updateAdminWhatsappTemplateRow` (`revision + 1`) → `audit_logs` + `outbox_events` (`COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED` v1).
- `DELETE /:id`: verifies `libraryId`, `id`, JWT `actorId` (`401`) → `ds.transaction` → `findByIdForUpdate` (`FOR UPDATE`, `404` if missing) → `softDeleteAdminWhatsappTemplateRow` (`deleted_at = NOW()`, `revision + 1`) → `audit_logs` + `outbox_events` (`COMMUNICATION.WHATSAPP_TEMPLATE.DELETED` v1).

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard`; roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- `@AdminTenantId()` / `@AdminTenantScope()` extract authoritative `libraryId`, `actorId`, and `actorRole` from verified JWT context; `x-library-id` is optional hint only.

## 8. Data and State Architecture
- Table: `public.admin_whatsapp_templates` (entity `AdminCommunicationWhatsappTemplatesTemplateEntity`).
- Applied migration: `AdminCommunicationWhatsappTemplatesCreateTable1796500000008` (untouched per Rule 24).
- Soft-delete policy: `deleted_at IS NULL` enforced on all list, lock, update, and soft-delete queries.
- Live DB verified: `dispatch_mode` is PostgreSQL enum `public.admin_whatsapp_templates_dispatch_mode_enum` (applied migration `1796500000008` preserved per Rule 24); `UQ_adm_wa_tpl_gym_key_active` is a **partial** unique index on `(library_id, lower(template_key)) WHERE deleted_at IS NULL` (via `1796600000110`).

## 9. Repository Layer & Query Methods
- `admin-communication-whatsapp-templates-read.repository.ts`: `queryAdminWhatsappTemplatesList`, `findDuplicateWhatsappTemplateKey`, `findWhatsappTemplateByIdForUpdate`.
- `admin-communication-whatsapp-templates-write.repository.ts`: `insertAdminWhatsappTemplate`, `updateAdminWhatsappTemplateRow`, `softDeleteAdminWhatsappTemplateRow`, `insertWhatsappTemplateAuditLog`, `insertWhatsappTemplateOutboxEvent`.
- `admin-communication-whatsapp-templates.repository.ts`: thin Injectable facade.

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no Redis/cache layer inside this submodule).

## 11. Event Emitter & Consumer Registry
- `COMMUNICATION.WHATSAPP_TEMPLATE.CREATED` (v1)
- `COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED` (v1)
- `COMMUNICATION.WHATSAPP_TEMPLATE.DELETED` (v1)
- Consumed events: none.
- Host registry sync (`src/core/event-registry.constants.ts`): verified lines 225–227 register `CREATED`, `UPDATED`, `DELETED`.

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (no BullMQ queue or cron job in this submodule).

## 13. Concurrency, Locks & Idempotency Rules
- `FOR UPDATE` row lock acquired inside `ds.transaction` on `PATCH /:id` and `DELETE /:id`.
- `revision = revision + 1` on update and soft-delete.
- `IdempotencyInterceptor` on `POST` and `PATCH` is durable PostgreSQL-backed (`public.idempotency_keys`, SHA-256 fingerprint, `409` mismatch protection); `DELETE` is naturally idempotent soft-delete.

## 14. Error & Exception Registry
- `ADMIN_WA_TPL_UNAUTHORIZED` (`401`)
- `ADMIN_WA_TPL_VALIDATION_FAILED` (`400`, with optional `validationErrors`)
- `ADMIN_WA_TPL_NOT_FOUND` (`404`)
- `ADMIN_WA_TPL_CONFLICT` (`409`, duplicate active/reserved key or PG `23505`)
- `ADMIN_WA_TPL_DB_UNAVAILABLE` (`503`)
- `ADMIN_WA_TPL_TX_FAILED` (`500`, safe public message; no raw DB error leak)

## 15. Security, PII & Audit Logging Requirements
- `public.audit_logs` records explicit `id`, `occurred_at`, `library_id`, `actor_id`, `actor_role`, `operation`, `request_id`, `old_value`, `new_value` (summary only, no raw body dump).
- RAG mapper strips PII/secret keys (`email`, `phone`, `mobile`, `recipientPhone`, `contact`, `password`, `token`, `secret`, `apiKey`, `otp`, `aadhaar`, `pan`, etc.).

## 16. Approved External & Infrastructure Dependencies
- 7/7 host slots declared in `contracts/required-core-contracts.json`.
- Sibling submodule imports: **0** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TS file carries `// RESPONSIBILITY:` and `// FLOW:` headers (Rules 76/79).
- All source files stay under the 300-line ceiling (Rule 75).

## 18. ADR & Known Contract Gaps
- `⚠️` Live PG `dispatch_mode` enum vs migration `varchar(32)` drift (preserved per Rule 24).
- `⚠️` Non-partial `UQ_adm_wa_tpl_gym_key` blocks re-creating a soft-deleted `template_key` (mapped cleanly to `409`).
- `⚠️` FE `EditModal.tsx` `body` `1024` vs backend DTO `4000` (DB `text`; `category` aligned to `64`).
- `⚠️` Host-level: `event-registry.constants.ts` registration, global filter forwarding `validationErrors`/`messageKey`, outbox relay worker.

## 19. Rule Compliance Checklist
- Rule 0A.2 (isolation & no sibling imports): PASS
- Rule 0I (15 non-test non-migration TS files, target 5–20): PASS
- Rule 7 / 89 (no SQL or entity leaks in service/controller): PASS
- Rule 29 (soft-delete filtering): PASS
- Rule 41 (`FOR UPDATE` locking): PASS
- Rule 48 (command/query controller split): PASS
- Rule 49 / 50 (`audit_logs` + Rule 50 `outbox_events`): PASS
- Rule 75 / 76 / 79 (<=300 lines, `RESPONSIBILITY`/`FLOW` headers): PASS
- Rule 82A (read-only frontend parity verified with gaps logged): PASS with `⚠️`
- Rule 83 (RBAC + verified JWT actor `401`): PASS
- Rule 117 (RAG PII redaction): PASS

## 20. Standalone Run, Mock & Test Harness
- Fixtures: `whatsapp-templates-tests/fixtures/` (8 canonical states + mock catalog).
- Harness: `whatsapp-templates-tests/harness/`.
- Unit suite: `whatsapp-templates-tests/unit/admin-communication-whatsapp-templates.spec.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep folder at `src/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/`.
2. Register `CommunicationWhatsappTemplatesModule` in `admin-communication.module.ts` (already wired).
3. Register `AdminCommunicationWhatsappTemplatesCreateTable1796500000008` in host migration registry (already wired).
4. Provide host contracts declared in `contracts/required-core-contracts.json`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-12-10 | AI Architect | Initial static-scan documentation. |
| 1.1.0 | 2026-12-20 | AI Auditor | Unit 10 full audit & fixes: verified actor `401`, `FOR UPDATE`, atomic `audit_logs` + Rule 50 `outbox_events`, `::public.admin_whatsapp_templates_dispatch_mode_enum` casts, `ESCAPE '\\'`, `, id ASC`, `23505->409` / `22P02->400`, concern-split repos + types, EN/HI Roman Hinglish locales, `7/7` contracts, expanded tests, live PG rollback check. |
