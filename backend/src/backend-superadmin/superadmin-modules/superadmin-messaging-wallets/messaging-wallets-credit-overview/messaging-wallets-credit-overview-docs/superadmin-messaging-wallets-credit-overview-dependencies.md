# superadmin-messaging-wallets / messaging-wallets-credit-overview — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-messaging-wallets`
- **Sub-Module:** `messaging-wallets-credit-overview`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`

## 4. Internal Layer Inventory
- **Controllers (1):** `superadmin-messaging-wallets-credit-overview.controller.ts`
- **Services (1):** `superadmin-messaging-wallets-credit-overview-query.service.ts`
- **Repositories (1):** `superadmin-messaging-wallets-credit-overview.repository.ts`
- **Entities (0):** None
- **DTOs (1):** `superadmin-messaging-wallets-credit-overview-projection-response.dto.ts`
