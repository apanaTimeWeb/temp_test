# superadmin-data-archival / data-archival-retention-policy — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-data-archival`
- **Sub-Module:** `data-archival-retention-policy`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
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
- `@/core/entities/immutable-base.entity.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-data-archival-retention-policy-command.controller.ts`, `superadmin-data-archival-retention-policy-query.controller.ts`
- **Services (10):** `superadmin-data-archival-retention-policy-archive-overview-query.service.ts`, `superadmin-data-archival-retention-policy-archived-records-query.service.ts`, `superadmin-data-archival-retention-policy-authorization.service.ts`, `superadmin-data-archival-retention-policy-execution-authorization.service.ts`, `superadmin-data-archival-retention-policy-legal-hold-toggle.service.ts`, `superadmin-data-archival-retention-policy-orchestrator.service.ts`, `superadmin-data-archival-retention-policy-record-unarchive.service.ts`, `superadmin-data-archival-retention-policy-retention-rule-update.service.ts`, `superadmin-data-archival-retention-policy-retention-rules-query.service.ts`, `superadmin-data-archival-retention-policy.service.ts`
- **Repositories (4):** `superadmin-data-archival-retention-policy-read.repository.ts`, `superadmin-data-archival-retention-policy-search.repository.ts`, `superadmin-data-archival-retention-policy-tenant-archive-read.repository.ts`, `superadmin-data-archival-retention-policy-write.repository.ts`
- **Entities (3):** `superadmin-data-archival-retention-policy-archive-record.entity.ts`, `superadmin-data-archival-retention-policy-legal-hold.entity.ts`, `superadmin-data-archival-retention-policy-retention-rule.entity.ts`
- **DTOs (8):** `superadmin-data-archival-retention-policy-archive-overview-response.dto.ts`, `superadmin-data-archival-retention-policy-archived-records-response.dto.ts`, `superadmin-data-archival-retention-policy-command-response.dto.ts`, `superadmin-data-archival-retention-policy-filter.dto.ts`, `superadmin-data-archival-retention-policy-legal-hold-toggle-request.dto.ts`, `superadmin-data-archival-retention-policy-record-unarchive-request.dto.ts`, `superadmin-data-archival-retention-policy-retention-rule-update-request.dto.ts`, `superadmin-data-archival-retention-policy-retention-rules-response.dto.ts`
