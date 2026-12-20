---
submodule: settings-library-configuration
role: superadmin
domain: superadmin-settings
status: verified-module-scoped
base_path: /api/v1/superadmin/settings/library-configuration
---

# Backend Feature Specification: settings-library-configuration

## 1. Purpose
Manage default tenant library configuration: app branding, grace/late-fee rules, UPI/payment toggles, notification channel settings, and timezone/currency defaults.

## 2. Ownership
Strictly owns `public.superadmin_settings_library_config_records` and conditional entity `public.superadmin_settings_library_configuration_defaults`.

## 3. Actors & Roles
`UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`.

## 4. Permissions
- View: `superadmin.settings.library_config.view`
- Update/Test: `superadmin.settings.library_config.update`

## 5. Endpoints
- `GET /api/v1/superadmin/settings/library-configuration`
- `PUT /api/v1/superadmin/settings/library-configuration`
- `POST /api/v1/superadmin/settings/library-configuration/test-connection`

## 6. Query Parameters
`format` (`json|rag` strict allowlist on `GET`).

## 7. Request Payloads
Strict Zod schema `SuperadminLibraryConfigurationDefaultsSchema`.

## 8. Response Shapes
`SuperadminLibraryConfigurationDefaults` / `NotificationConnectionTestResponse` wrapped/passed through by `SuperadminResponseInterceptor`.

## 9. RAG Projection
Sanitized markdown via `mapLibraryConfigToRagMarkdown` (omits base64 image blobs and masks `upiId`).

## 10. Business Rules
- `GET` never auto-writes defaults; returns `404` when unconfigured.
- Notification readiness counts `activeProvidersCount: 1` only when enabled AND `notification_sender_id` is non-empty.

## 11. Validation
Strict Zod schema in `library-configuration-dto/superadmin-settings-library-configuration.dto.ts`.

## 12. Security Controls
JWT + Roles guard, permission checks, HTTPS/image URL check (SVG XSS note tracked), masked UPI in RAG, safe PG error mapping.

## 13. Audit Logging
Atomic `public.audit_logs` insert (`$5::text` cast) omitting base64 image blobs.

## 14. Domain Events
`SETTINGS.LIBRARY_CONFIG.UPDATED`.

## 15. Idempotency
Class-level `SuperadminIdempotencyInterceptor` on command controller.

## 16. Persistence & Schema
Active `public.superadmin_settings_library_config_records` (`penalty_per_day: numeric`); conditional `public.superadmin_settings_library_configuration_defaults` (`penalty_minor_per_day: bigint`).

## 17. Error Handling
Typed `400/403/404/409/500` exceptions with `errorCode` and `messageKey`.

## 18. Localization
Roman Hinglish EN/HI bundles in `library-configuration-locales/{en,hi}/`.

## 19. Performance
Single-key primary lookup with `LIMIT 1`.

## 20. Offline Testability
8-state mock catalog in `library-configuration-tests/fixtures/superadmin-settings-library-configuration-mock-scenarios.ts`.

## 21. Verification
Compiled unit tests, source conditional test, live read-only PostgreSQL test, and `sql-schema-parity-audit`.

## 22. Open Follow-Ups
Register `SETTINGS.LIBRARY_CONFIG.UPDATED` in `src/core/event-registry.constants.ts`; SVG data URL XSS review; `penalty_per_day` numeric -> minor-unit `BIGINT` migration; host `CoreApiExceptionFilter` sub-code passthrough.
