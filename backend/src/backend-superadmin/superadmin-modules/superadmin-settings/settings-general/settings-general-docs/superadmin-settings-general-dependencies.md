# superadmin-settings / settings-general — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-settings`
- **Sub-Module:** `settings-general`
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
- **Controllers (2):** `superadmin-settings-general-command.controller.ts`, `superadmin-settings-general-query.controller.ts`
- **Services (14):** `superadmin-settings-general-authorization.service.ts`, `superadmin-settings-general-branch-defaults-policy.service.ts`, `superadmin-settings-general-global-settings-query.service.ts`, `superadmin-settings-general-gst-tax-policy.service.ts`, `superadmin-settings-general-maintenance-mode-policy.service.ts`, `superadmin-settings-general-platform-regional-policy.service.ts`, `superadmin-settings-general-retention-policy.service.ts`, `superadmin-settings-general-security-policy.service.ts`, `superadmin-settings-general-settings-export.service.ts`, `superadmin-settings-general-settings-reset.service.ts`, `superadmin-settings-general-settings-update.service.ts`, `superadmin-settings-general-subscription-grace-policy.service.ts`, `superadmin-settings-general-upload-restrictions-policy.service.ts`, `superadmin-settings-general.service.ts`
- **Repositories (2):** `superadmin-settings-general-read.repository.ts`, `superadmin-settings-general-write.repository.ts`
- **Entities (2):** `superadmin-settings-general-platform-setting.entity.ts`, `superadmin-settings-general-platform-settings.entity.ts`
- **DTOs (13):** `superadmin-settings-general-branch-defaults-policy-request.dto.ts`, `superadmin-settings-general-command-response.dto.ts`, `superadmin-settings-general-global-settings-response.dto.ts`, `superadmin-settings-general-gst-tax-policy-request.dto.ts`, `superadmin-settings-general-maintenance-mode-policy-request.dto.ts`, `superadmin-settings-general-platform-regional-policy-request.dto.ts`, `superadmin-settings-general-retention-policy-request.dto.ts`, `superadmin-settings-general-security-policy-request.dto.ts`, `superadmin-settings-general-settings-export-request.dto.ts`, `superadmin-settings-general-settings-reset-request.dto.ts`, `superadmin-settings-general-settings-update-request.dto.ts`, `superadmin-settings-general-subscription-grace-policy-request.dto.ts`, `superadmin-settings-general-upload-restrictions-policy-request.dto.ts`
