# superadmin-system / system-audit-logs — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-system`
- **Sub-Module:** `system-audit-logs`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:fs`
- `node:path`
- `node:test`
- `typeorm`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-system-audit-logs-query.controller.ts`, `superadmin-system-audit-logs.controller.ts`
- **Services (4):** `superadmin-system-audit-logs-audit-log-detail-query.service.ts`, `superadmin-system-audit-logs-audit-log-list-query.service.ts`, `superadmin-system-audit-logs-authorization.service.ts`, `superadmin-system-audit-logs.service.ts`
- **Repositories (3):** `superadmin-system-audit-logs-read.repository.ts`, `superadmin-system-audit-logs-search.repository.ts`, `superadmin-system-audit-logs-store.repository.ts`
- **Entities (0):** None
- **DTOs (3):** `superadmin-system-audit-logs-audit-log-detail-response.dto.ts`, `superadmin-system-audit-logs-audit-log-list-response.dto.ts`, `superadmin-system-audit-logs-filter.dto.ts`
