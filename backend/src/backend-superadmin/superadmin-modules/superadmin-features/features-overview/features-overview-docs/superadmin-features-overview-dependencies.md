# superadmin-features / features-overview — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-features`
- **Sub-Module:** `features-overview`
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
- **Controllers (2):** `superadmin-features-overview-command.controller.ts`, `superadmin-features-overview-query.controller.ts`
- **Services (6):** `superadmin-features-overview-api-guard-simulation.service.ts`, `superadmin-features-overview-authorization.service.ts`, `superadmin-features-overview-candidate-provider.service.ts`, `superadmin-features-overview-plan-entitlement-update.service.ts`, `superadmin-features-overview-platform-module-state-query.service.ts`, `superadmin-features-overview-platform-toggle.service.ts`
- **Repositories (4):** `superadmin-features-overview-read.repository.ts`, `superadmin-features-overview-search.repository.ts`, `superadmin-features-overview-snapshot-read.repository.ts`, `superadmin-features-overview-write.repository.ts`
- **Entities (2):** `superadmin-features-overview-plan-feature-entitlement.entity.ts`, `superadmin-features-overview-platform-feature-default.entity.ts`
- **DTOs (6):** `superadmin-features-overview-api-guard-simulation-request.dto.ts`, `superadmin-features-overview-command-response.dto.ts`, `superadmin-features-overview-filter.dto.ts`, `superadmin-features-overview-plan-entitlement-update-request.dto.ts`, `superadmin-features-overview-platform-module-state-response.dto.ts`, `superadmin-features-overview-platform-toggle-request.dto.ts`
