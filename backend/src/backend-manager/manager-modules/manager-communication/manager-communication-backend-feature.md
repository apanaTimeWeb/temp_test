# manager-communication Domain Architecture

## 1. Domain Scope
- **Role:** `backend-manager`
- **Domain:** `manager-communication`
- **Isolation:** Strict `TENANT_DB` boundary (`gym_id` + `deleted_at IS NULL`), zero cross-role entity imports (Rule 0I).

## 2. Security, RBAC & Idempotency
- Every submodule controller is guarded by `JwtAuthGuard` + `RolesGuard` with explicit `@Roles(...)` and JWT-verified `TenantContext`.
- Mutation `@Post` endpoints enforce `Idempotency-Key` via `IdempotencyInterceptor`.

## 3. Clean Architecture & Verification
- Submodules follow strict CQRS controller separation (`*-query.controller.ts` / `*-command.controller.ts`), domain mappers, `?format=rag` projections, and 8-state unit specs + harnesses.
