# superadmin-billing / billing-transactions-ledger — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-billing`
- **Sub-Module:** `billing-transactions-ledger`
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
- **Controllers (1):** `superadmin-billing-transactions-ledger-query.controller.ts`
- **Services (1):** `superadmin-billing-transactions-ledger-query.service.ts`
- **Repositories (1):** `superadmin-billing-transactions-ledger-read.repository.ts`
- **Entities (0):** None
- **DTOs (1):** `superadmin-billing-transactions-ledger-projection-response.dto.ts`
