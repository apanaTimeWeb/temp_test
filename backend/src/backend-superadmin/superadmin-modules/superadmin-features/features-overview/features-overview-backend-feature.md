# Superadmin features-overview Backend Feature Specification

## 1. Module Identity & Ownership
- Role: `superadmin`
- Domain: `superadmin-features`
- Directory: `backend/src/backend-superadmin/superadmin-modules/superadmin-features/features-overview`
- `@Module` classes currently co-located: `FeaturesOverviewModule`, `FeaturesTenantOverridesModule` (**Rule 0I split flagged**, requires editing domain aggregator outside unit scope).
- Owned live tables: `public.superadmin_features_overview_records` (3 live rows), `public.superadmin_features_tenant_overrides_records` (2 live rows).
- Read-only joins: `public.libraries`, `public.branches`, `public.superadmin_saas_subscriptions`, `public.superadmin_saas_plans`.

## 2. Purpose & Business Capability
Manages platform-wide feature module defaults, plan-tier entitlements (Starter/Professional/Enterprise), API guard simulation, tenant/branch targeting lists, and tenant-specific feature overrides (`Force_Enabled` / `Force_Disabled`).

## 3. Consumer Parity (Frontend Read-Only)
Aligned with `frontend/src/app/frontend_superadmin/superadmin_features/features_overview/config/superadmin_features_overview.url_config.ts` and `utils/superadmin_features_overview_envelope.ts`.

## 4. Architecture & Layering
- `overview-*`: controllers (2), services (6), repositories (split: `search.repository`, `tenants-read.repository`, `helpers`, `snapshot-read.repository`, 2 candidate entities), dto (6), domain (3), mappers (2), constants (2), types (1), exceptions (1), locales (4).
- `tenant-overrides-*`: controllers (2), service (1), repositories (split: `search.repository`, `helpers`, 1 candidate entity), dto (1), mappers (1), constants (1), types (1), exceptions (1), locales (2).

## 5. Authentication & Authorization
All 4 controllers enforce `SuperadminJwtAuthGuard`, `SuperadminRolesGuard` (`SUPERADMIN`, `PLATFORM_ADMIN`), and fine-grained permission assertions per endpoint.

## 6. Idempotency & Response Envelope
All 4 controllers bind `SuperadminResponseInterceptor`; both command controllers bind `SuperadminIdempotencyInterceptor` at class level. `listLibraries()` returns raw array so interceptor wraps it once without double-enveloping.

## 7. Input Validation & Boundary Rules
Strict Zod schemas validate toggle payloads, plan entitlements, guard simulation inputs, filter params, override payloads, and `?format=json|rag` on both query controllers.

## 8. Single-Pass Overview Query
`SuperadminFeaturesOverviewPlatformModuleStateQueryService.execute()` reads `allAsync()` once and filters in memory (removes duplicate full-table scan).

## 9. Tenant & Branch Targeting Read Query
`SuperadminFeaturesOverviewTenantsReadRepository.listTenantsAsync()` executes library+plan lateral join and branch query via `Promise.all` with deterministic `ORDER BY` tie-breakers (`l.id ASC`, `s.id DESC`, `id ASC`) and `LIMIT`.

## 10. Soft-Delete Protection
Both `overview-search.repository.ts` and `tenant-overrides-search.repository.ts` guard `ON CONFLICT ... DO UPDATE` with `WHERE ... deleted_at IS NULL` and throw `409 Conflict` rather than resurrecting soft-deleted rows.

## 11. Supersede Semantics for Tenant Overrides
Saving an override atomically soft-deletes prior active overrides for the same `tenant_id + COALESCE(branch_id, '') + module_id` inside `ds.transaction()`.

## 12. Audit Logging & Transactional Outbox
Every mutation commits `public.audit_logs` (`resource_id` cast `::text`, never `NULL` or dropped non-UUID) and canonical `public.outbox_events` (`FEATURES.PLATFORM_DEFAULT.*`, `FEATURES.PLAN_ENTITLEMENT.UPDATED`, `FEATURES.TENANT_OVERRIDE.*`) atomically.

## 13. Corrupt JSON Defense
`mapPlatformModuleRow` throws structured `500 FEATURES.OVERVIEW.CORRUPT_ENDPOINTS` on invalid `api_endpoints` JSON instead of swallowing or silently returning `[]`.

## 14. Error Handling & PG Code Mapping
`mapOverviewPgError` and `mapTenantOverridePgError` translate `23505 -> 409 Conflict` and `22P02 -> 400 Bad Request`; unexpected DB failures fail closed with `500 Internal Server Error`.

## 15. Exceptions & Localization (EN/HI)
All exception classes in both modules emit `{ errorCode, messageKey, message }` (`+ 409 ConflictException`). All 6 EN/HI Roman Hinglish locale JSON files are populated with matching keys and zero Devanagari.

## 16. RAG Format Support
Both `GET /overview` and `GET /tenant-overrides` accept `?format=json` (default) or `?format=rag` via local RAG mappers and reject unsupported values with `400 Bad Request`.

## 17. Deterministic Ordering & Limits
`overview`: `ORDER BY module_id ASC LIMIT 500`. `tenant-overrides`: `ORDER BY updated_at DESC, id DESC LIMIT 200`. `libraries`: `ORDER BY l.name ASC, l.id ASC LIMIT 200`. `branches`: `ORDER BY name ASC, id ASC LIMIT 1000`.

## 18. Actor Honesty
`deleteByIdAsync` no longer fabricates `'superadmin'` fallback in `audit_logs.actor_id`.

## 19. Migrations & Candidate Entities
Operational migrations `1796477300002` and `1796477200004` match live PostgreSQL schema. Conditional migrations `1796477200002`, `1796477300001`, and `1796477200003` remain unregistered candidate schemas.

## 20. Open Host/Shared & Split Items
- Rule 0I mandatory split: separate `FeaturesTenantOverridesModule` into sibling `features-tenant-overrides/` (requires updating `superadmin-features.module.ts`).
- Host `src/core/event-registry.constants.ts` does not yet register `FEATURES.*`.
- Host `CoreApiExceptionFilter`, `SuperadminIdempotencyInterceptor` RAM fallback, CI scanners, 3 pre-existing `src/core/database/` TS errors.

## 21. Test Coverage
- 9 unit test suites (7 overview + 2 tenant-overrides).
- 1 live read-only PostgreSQL integration test (`superadmin-features-overview-pg.integration.test.ts`).

## 22. Dependency Budget
7/7 consumed host contracts (`SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`, `DataSource`). Zero sibling module imports.
