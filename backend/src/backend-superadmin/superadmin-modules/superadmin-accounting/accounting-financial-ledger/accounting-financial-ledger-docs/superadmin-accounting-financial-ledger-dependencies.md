# superadmin-accounting / accounting-financial-ledger — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-accounting`
- **Sub-Module:** `accounting-financial-ledger`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `node:assert/strict`
- `node:crypto`
- `node:test`
- `typeorm`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`
- `@/core/entities/base-master.entity.js`
- `@/core/entities/immutable-base.entity.js`

## 4. Internal Layer Inventory
- **Controllers (1):** `superadmin-accounting-financial-ledger-query.controller.ts`
- **Services (2):** `superadmin-accounting-financial-ledger-post.service.ts`, `superadmin-accounting-financial-ledger-query.service.ts`
- **Repositories (2):** `superadmin-accounting-financial-ledger-read.repository.ts`, `superadmin-accounting-financial-ledger-write.repository.ts`
- **Entities (3):** `superadmin-accounting-financial-ledger-account.entity.ts`, `superadmin-accounting-financial-ledger-entry.entity.ts`, `superadmin-accounting-financial-ledger-journal.entity.ts`
- **DTOs (0):** None
