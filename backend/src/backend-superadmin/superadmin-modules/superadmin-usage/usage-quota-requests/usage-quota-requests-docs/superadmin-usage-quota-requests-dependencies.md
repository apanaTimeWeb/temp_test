# superadmin-usage / usage-quota-requests — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-usage`
- **Sub-Module:** `usage-quota-requests`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:test`
- `typeorm`
- `zod`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js`
- `@/core/entities/base-master.entity.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-usage-quota-requests-command.controller.ts`, `superadmin-usage-quota-requests-query.controller.ts`
- **Services (7):** `superadmin-usage-quota-requests-authorization.service.ts`, `superadmin-usage-quota-requests-orchestrator.service.ts`, `superadmin-usage-quota-requests-quota-request-approve.service.ts`, `superadmin-usage-quota-requests-quota-request-kpis-query.service.ts`, `superadmin-usage-quota-requests-quota-request-list-query.service.ts`, `superadmin-usage-quota-requests-quota-request-reject.service.ts`, `superadmin-usage-quota-requests-review-preparation.service.ts`
- **Repositories (4):** `superadmin-usage-quota-requests-pending-read.repository.ts`, `superadmin-usage-quota-requests-read.repository.ts`, `superadmin-usage-quota-requests-search.repository.ts`, `superadmin-usage-quota-requests-write.repository.ts`
- **Entities (1):** `superadmin-usage-quota-requests-quota-request.entity.ts`
- **DTOs (6):** `superadmin-usage-quota-requests-command-response.dto.ts`, `superadmin-usage-quota-requests-filter.dto.ts`, `superadmin-usage-quota-requests-quota-request-approve-request.dto.ts`, `superadmin-usage-quota-requests-quota-request-kpis-response.dto.ts`, `superadmin-usage-quota-requests-quota-request-list-response.dto.ts`, `superadmin-usage-quota-requests-quota-request-reject-request.dto.ts`
