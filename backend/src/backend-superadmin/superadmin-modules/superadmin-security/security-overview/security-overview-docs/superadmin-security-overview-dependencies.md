# superadmin-security / security-overview — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-security`
- **Sub-Module:** `security-overview`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `node:assert/strict`
- `node:test`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`

## 4. Internal Layer Inventory
- **Controllers (1):** `superadmin-security-overview-query.controller.ts`
- **Services (3):** `superadmin-security-overview-authorization.service.ts`, `superadmin-security-overview-security-summary-query.service.ts`, `superadmin-security-overview.service.ts`
- **Repositories (2):** `superadmin-security-overview-analytics.repository.ts`, `superadmin-security-overview-read.repository.ts`
- **Entities (0):** None
- **DTOs (1):** `superadmin-security-overview-security-summary-response.dto.ts`
