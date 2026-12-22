---
submodule: settings-branding
role: superadmin
domain: superadmin-settings
status: verified-module-scoped
base_path: /api/v1/superadmin/settings/branding
---

# Backend Feature Specification: settings-branding

## 1. Purpose
Manage platform-wide branding settings: library name, tagline, primary/accent hex colors, and optional logo URL/data URI.

## 2. Ownership
Strictly owns `public.superadmin_settings_branding_records` and conditional entity `public.superadmin_settings_branding`.

## 3. Actors & Roles
`UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`.

## 4. Permissions
- View: `superadmin.settings.branding.view`
- Update: `superadmin.settings.branding.update`

## 5. Endpoints
- `GET /api/v1/superadmin/settings/branding`
- `PUT /api/v1/superadmin/settings/branding`

## 6. Query Parameters
`format` (`json|rag` strict allowlist on `GET`).

## 7. Request Payloads
`PUT`: `{ libraryName, tagline, primaryColor, accentColor, logoUrl?, logoFileName? }`.

## 8. Response Shapes
`SuperadminSettingsBrandingRecord` wrapped by `SuperadminResponseInterceptor`.

## 9. RAG Projection
Sanitized markdown via `mapBrandingToRagMarkdown` (omits base64 `logoUrl` blob, exposes `Has Logo`).

## 10. Business Rules
- `GET` never auto-writes default branding; returns `404` when unconfigured.
- Hex colors must strictly match `^#[0-9a-fA-F]{6}$`.

## 11. Validation
Strict Zod schema in `branding-dto/superadmin-settings-branding.dto.ts`.

## 12. Security Controls
JWT + Roles guard, permission checks, HTTPS/image data URL check (SVG XSS note tracked as P1 follow-up), safe PG error mapping.

## 13. Audit Logging
Atomic `public.audit_logs` insert (`$5::text` cast) omitting raw base64 logo blob (`hasLogo: boolean`).

## 14. Domain Events
`SETTINGS.BRANDING.UPDATED`.

## 15. Idempotency
`SuperadminIdempotencyInterceptor` on command controller.

## 16. Persistence & Schema
Active `public.superadmin_settings_branding_records`; conditional `public.superadmin_settings_branding` (`1796477900002`). Applied migration `1796600000015` (335L) is historical and not rewritten.

## 17. Error Handling
Typed `400/403/404/409/500` exceptions with `errorCode` and `messageKey`.

## 18. Localization
Roman Hinglish EN/HI bundles in `branding-locales/{en,hi}/`.

## 19. Performance
Single-key primary lookup with `LIMIT 1`.

## 20. Offline Testability
8-state mock catalog in `branding-tests/fixtures/superadmin-settings-branding-mock-scenarios.ts`.

## 21. Verification
Compiled unit tests, source conditional test, live read-only PostgreSQL test, and `sql-schema-parity-audit`.

## 22. Open Follow-Ups
Register `SETTINGS.BRANDING.UPDATED` in `src/core/event-registry.constants.ts`; SVG data URL XSS review; host `CoreApiExceptionFilter` sub-code passthrough.
