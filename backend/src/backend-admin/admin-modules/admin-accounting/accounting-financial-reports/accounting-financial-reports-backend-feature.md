# admin-accounting-financial-reports Backend Feature

## 1. Overview & Responsibility
- **Role:** `backend-admin`
- **Domain:** `admin-accounting`
- **Submodule:** `accounting-financial-reports`
- **Database Scope:** `TENANT_DB` (strict `gym_id` + `deleted_at IS NULL` isolation)

## 2. CQRS Architecture (Rule 48)
- Query and Command controllers are separated cleanly.
- Controllers delegate to domain services; services orchestrate repositories and mappers.

## 3. Authentication, RBAC & Tenant Isolation (Rule 0G, 39, 83)
- Guarded by `JwtAuthGuard` and `RolesGuard` with `@Roles(...)`.
- Tenant identity (`libraryId`) is extracted exclusively from JWT-verified `TenantContext`.
- Any mismatched `x-library-id` header is rejected with `403 Forbidden`.

## 4. API Contracts: Pagination, Idempotency & RAG (Rule 17, 94, 103, 117)
- List query DTOs inherit `PaginationQueryDto` (`page`, `limit`) and return `PaginationMeta`.
- Mutation `@Post` endpoints enforce `Idempotency-Key` via `IdempotencyInterceptor`.
- Read endpoints support `?format=rag` via `admin-accounting-financial-reports-rag.mapper.ts` with PII stripped.

## 5. Testing, Fixtures & Harness (Rule 11, Gate 8-9)
- Unit specs: `financial-reports-tests/unit/admin-accounting-financial-reports.spec.ts`
- 8-state fixtures: `financial-reports-tests/fixtures/admin-accounting-financial-reports-8states.fixture.ts`
- Standalone harness: `financial-reports-tests/harness/admin-accounting-financial-reports.harness.ts`
