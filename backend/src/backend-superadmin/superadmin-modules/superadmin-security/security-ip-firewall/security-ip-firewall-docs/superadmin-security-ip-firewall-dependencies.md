# superadmin-security / security-ip-firewall — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-security`
- **Sub-Module:** `security-ip-firewall`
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
- **Controllers (2):** `superadmin-security-ip-firewall-command.controller.ts`, `superadmin-security-ip-firewall-query.controller.ts`
- **Services (6):** `superadmin-security-ip-firewall-authorization.service.ts`, `superadmin-security-ip-firewall-firewall-rule-create.service.ts`, `superadmin-security-ip-firewall-firewall-rule-delete.service.ts`, `superadmin-security-ip-firewall-firewall-rule-list-query.service.ts`, `superadmin-security-ip-firewall-firewall-rule-update.service.ts`, `superadmin-security-ip-firewall.service.ts`
- **Repositories (3):** `superadmin-security-ip-firewall-read.repository.ts`, `superadmin-security-ip-firewall-search.repository.ts`, `superadmin-security-ip-firewall-write.repository.ts`
- **Entities (1):** `superadmin-security-ip-firewall-ip-rule.entity.ts`
- **DTOs (6):** `superadmin-security-ip-firewall-command-response.dto.ts`, `superadmin-security-ip-firewall-filter.dto.ts`, `superadmin-security-ip-firewall-firewall-rule-create-request.dto.ts`, `superadmin-security-ip-firewall-firewall-rule-delete-request.dto.ts`, `superadmin-security-ip-firewall-firewall-rule-list-response.dto.ts`, `superadmin-security-ip-firewall-firewall-rule-update-request.dto.ts`
