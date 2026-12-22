---
submodule: settings-general
role: superadmin
domain: superadmin-settings
status: verified-module-scoped
base_path: /api/v1/superadmin/settings/general
---

# Backend Feature Specification: settings-general

## 1. Purpose
Manage platform-wide general settings across 9 sections: general config, branch defaults, security policy, upload restrictions, maintenance, data retention, subscription grace, API config, and GST tax config.

## 2. Ownership
Strictly owns `public.superadmin_settings_general_records` and conditional entity `public.superadmin_settings_general`.

## 3. Actors & Roles
`UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`.

## 4. Permissions
- View: `superadmin.settings.general.view`
- Update/Reset: `superadmin.settings.general.update`

## 5. Endpoints
- `GET /api/v1/superadmin/settings/general`
- `PUT /api/v1/superadmin/settings/general`
- `PATCH /api/v1/superadmin/settings/general`
- `POST /api/v1/superadmin/settings/general/reset`

## 6. Query Parameters
`format` (`json|rag` strict allowlist on `GET`).

## 7. Request Payloads
Accepts nested 9-section payload (`SuperadminSettingsGeneralFullSchema`) or flat `generalConfig` (`SuperadminSettingsGeneralConfigSchema`).

## 8. Response Shapes
`SuperadminSettingsGeneralRecord` wrapped by `SuperadminResponseInterceptor`.

## 9. RAG Projection
Sanitized markdown via `mapGeneralSettingsToRagMarkdown` (excludes `emergencyBypassKey` and `supportPhone`).

## 10. Business Rules
- `GET` never auto-writes defaults; returns `404` when unconfigured.
- Maintenance mode requires a non-empty message when enabled.

## 11. Validation
Strict Zod schemas in `general-dto/superadmin-settings-general.dto.ts`.

## 12. Security Controls
JWT + Roles guard, permission checks, safe JSONB parsing (`try/catch`), safe PG error mapping, secret excluded from audit/outbox/RAG.

## 13. Audit Logging
Atomic `public.audit_logs` insert (`$5::text` cast) with summary payload only.

## 14. Domain Events
`SETTINGS.GENERAL.UPDATED`, `SETTINGS.GENERAL.RESET`.

## 15. Idempotency
Class-level `SuperadminIdempotencyInterceptor` on command controller.

## 16. Persistence & Schema
Active `public.superadmin_settings_general_records`; conditional `public.superadmin_settings_general` (`1796477900001`).

## 17. Error Handling
Typed `400/403/404/409/500` exceptions with `errorCode` and `messageKey`.

## 18. Localization
Roman Hinglish EN/HI bundles in `general-locales/{en,hi}/`.

## 19. Performance
Single-key primary lookup with `LIMIT 1`.

## 20. Offline Testability
8-state mock catalog in `general-tests/fixtures/superadmin-settings-general-mock-scenarios.ts`.

## 21. Verification
Compiled unit tests, source conditional test, live read-only PostgreSQL test, and `sql-schema-parity-audit`.

## 22. Open Follow-Ups
Register `SETTINGS.GENERAL.*` in `src/core/event-registry.constants.ts`; encrypt/mask `maintenance.emergencyBypassKey`; host `CoreApiExceptionFilter` sub-code passthrough.
