# superadmin-security / security-active-sessions — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-security`
- **Sub-Module:** `security-active-sessions`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:test`
- `typeorm`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-security-active-sessions-command.controller.ts`, `superadmin-security-active-sessions-query.controller.ts`
- **Services (6):** `superadmin-security-active-sessions-active-session-list-query.service.ts`, `superadmin-security-active-sessions-authorization.service.ts`, `superadmin-security-active-sessions-session-export.service.ts`, `superadmin-security-active-sessions-session-policy-update.service.ts`, `superadmin-security-active-sessions-session-revoke.service.ts`, `superadmin-security-active-sessions.service.ts`
- **Repositories (2):** `superadmin-security-active-sessions-read.repository.ts`, `superadmin-security-active-sessions-search.repository.ts`
- **Entities (0):** None
- **DTOs (5):** `superadmin-security-active-sessions-active-session-list-response.dto.ts`, `superadmin-security-active-sessions-filter.dto.ts`, `superadmin-security-active-sessions-session-export-request.dto.ts`, `superadmin-security-active-sessions-session-policy-update-request.dto.ts`, `superadmin-security-active-sessions-session-revoke-request.dto.ts`
