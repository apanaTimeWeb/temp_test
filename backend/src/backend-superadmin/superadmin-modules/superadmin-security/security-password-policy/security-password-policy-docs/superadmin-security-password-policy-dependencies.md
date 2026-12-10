# superadmin-security / security-password-policy — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-security`
- **Sub-Module:** `security-password-policy`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `node:assert/strict`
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
- **Controllers (2):** `superadmin-security-password-policy-command.controller.ts`, `superadmin-security-password-policy-query.controller.ts`
- **Services (4):** `superadmin-security-password-policy-authorization.service.ts`, `superadmin-security-password-policy-password-policy-query.service.ts`, `superadmin-security-password-policy-password-policy-update.service.ts`, `superadmin-security-password-policy.service.ts`
- **Repositories (2):** `superadmin-security-password-policy-read.repository.ts`, `superadmin-security-password-policy-write.repository.ts`
- **Entities (1):** `superadmin-security-password-policy-password-policy.entity.ts`
- **DTOs (3):** `superadmin-security-password-policy-command-response.dto.ts`, `superadmin-security-password-policy-password-policy-response.dto.ts`, `superadmin-security-password-policy-password-policy-update-request.dto.ts`
