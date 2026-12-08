# manager-lockers-management Backend Feature

## 1. Overview & Responsibility
- **Role:** `backend-manager`
- **Domain:** `manager-lockers`
- **Submodule:** `lockers-management`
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
- Read endpoints support `?format=rag` via `manager-lockers-management-rag.mapper.ts` with PII stripped.

## 5. Testing, Fixtures & Harness (Rule 11, Gate 8-9)
- Unit specs: `management-tests/unit/manager-lockers-management.spec.ts`
- 8-state fixtures: `management-tests/fixtures/manager-lockers-management-8states.fixture.ts`
- Standalone harness: `management-tests/harness/manager-lockers-management.harness.ts`
