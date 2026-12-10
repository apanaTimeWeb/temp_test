# superadmin-security / security-threats — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-security`
- **Sub-Module:** `security-threats`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:crypto`
- `node:fs`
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
- **Controllers (2):** `superadmin-security-threats-command.controller.ts`, `superadmin-security-threats-query.controller.ts`
- **Services (4):** `superadmin-security-threats-authorization.service.ts`, `superadmin-security-threats-threat-create.service.ts`, `superadmin-security-threats-threat-list-query.service.ts`, `superadmin-security-threats.service.ts`
- **Repositories (3):** `superadmin-security-threats-read.repository.ts`, `superadmin-security-threats-search.repository.ts`, `superadmin-security-threats-write.repository.ts`
- **Entities (1):** `superadmin-security-threats-threat-record.entity.ts`
- **DTOs (4):** `superadmin-security-threats-command-response.dto.ts`, `superadmin-security-threats-filter.dto.ts`, `superadmin-security-threats-threat-create-request.dto.ts`, `superadmin-security-threats-threat-list-response.dto.ts`
