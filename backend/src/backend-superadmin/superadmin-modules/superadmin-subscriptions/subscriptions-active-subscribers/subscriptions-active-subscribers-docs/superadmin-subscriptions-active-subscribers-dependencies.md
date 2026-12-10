# superadmin-subscriptions / subscriptions-active-subscribers — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-subscriptions`
- **Sub-Module:** `subscriptions-active-subscribers`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `node:assert/strict`
- `node:test`
- `zod`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-subscriptions-active-subscribers-command.controller.ts`, `superadmin-subscriptions-active-subscribers-query.controller.ts`
- **Services (3):** `superadmin-subscriptions-active-subscribers-active-subscribers-query.service.ts`, `superadmin-subscriptions-active-subscribers-authorization.service.ts`, `superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch.service.ts`
- **Repositories (2):** `superadmin-subscriptions-active-subscribers-read.repository.ts`, `superadmin-subscriptions-active-subscribers-search.repository.ts`
- **Entities (0):** None
- **DTOs (3):** `superadmin-subscriptions-active-subscribers-active-subscribers-response.dto.ts`, `superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch-request.dto.ts`, `superadmin-subscriptions-active-subscribers-filter.dto.ts`
