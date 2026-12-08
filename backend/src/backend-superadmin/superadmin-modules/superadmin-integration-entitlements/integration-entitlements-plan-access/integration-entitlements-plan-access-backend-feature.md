# integration-entitlements-plan-access Backend Feature

## 1. Overview & Responsibility
- **Role:** `backend-superadmin`
- **Domain:** `superadmin-integration-entitlements`
- **Submodule:** `integration-entitlements-plan-access`
- **Database Scope:** `MASTER_DB` / `TENANT_DB` (strict parameterized SQL & repository isolation)

## 2. CQRS Architecture (Rule 48)
- Query (`*-query.controller.ts`) and Command (`*-command.controller.ts`) controllers are cleanly separated.

## 3. Authentication, RBAC & Actor Integrity (Rule 0G, 39, 83, P0 Fix)
- Guarded by `SuperadminJwtAuthGuard` + `SuperadminRolesGuard` (or `CorePlatformJwtGuard`) with `@Roles('SUPERADMIN', 'PLATFORM_ADMIN')`.
- Actor identity is extracted strictly from JWT-verified `req.user` via `resolveVerifiedSuperadminActor`.

## 4. API Contracts & OpenAPI (Rule 103, 117, P2)
- Swagger `@ApiTags` and `@ApiOperation` annotations are present on controller routes.
- `@Post` mutations enforce `Idempotency-Key` via `SuperadminIdempotencyInterceptor`.
