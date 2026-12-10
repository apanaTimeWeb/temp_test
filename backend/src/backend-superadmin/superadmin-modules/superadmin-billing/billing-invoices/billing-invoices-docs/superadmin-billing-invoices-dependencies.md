# superadmin-billing / billing-invoices — Dependencies (Rule 49)

## 1. Module Isolation & Boundary
- **Role Container:** `backend-superadmin`
- **Domain:** `superadmin-billing`
- **Sub-Module:** `billing-invoices`
- **Cross-Submodule Imports:** None (strictly quarantined per Rule 0A.2 / Rule 10).

## 2. External & Framework Packages
- `@nestjs/common`
- `@nestjs/swagger`
- `@nestjs/typeorm`
- `node:assert/strict`
- `node:crypto`
- `node:test`
- `typeorm`
- `zod`

## 3. Core & Role-Core Contracts
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js`
- `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js`
- `@/core/database/database-policy.js`
- `@/core/entities/base-master.entity.js`
- `@/core/entities/immutable-base.entity.js`

## 4. Internal Layer Inventory
- **Controllers (2):** `superadmin-billing-invoices-command.controller.ts`, `superadmin-billing-invoices-query.controller.ts`
- **Services (9):** `superadmin-billing-invoices-authorization.service.ts`, `superadmin-billing-invoices-credit-note-issue.service.ts`, `superadmin-billing-invoices-draft-create.service.ts`, `superadmin-billing-invoices-invoice-create.service.ts`, `superadmin-billing-invoices-invoice-detail-query.service.ts`, `superadmin-billing-invoices-invoice-list-query.service.ts`, `superadmin-billing-invoices-invoice-update.service.ts`, `superadmin-billing-invoices-orchestrator.service.ts`, `superadmin-billing-invoices-payment-failure-policy-update.service.ts`
- **Repositories (4):** `superadmin-billing-invoices-promotion-basis.repository.ts`, `superadmin-billing-invoices-read.repository.ts`, `superadmin-billing-invoices-search.repository.ts`, `superadmin-billing-invoices-write.repository.ts`
- **Entities (5):** `superadmin-billing-invoices-credit-note.entity.ts`, `superadmin-billing-invoices-financial-ledger-entry.entity.ts`, `superadmin-billing-invoices-invoice-line-item.entity.ts`, `superadmin-billing-invoices-invoice.entity.ts`, `superadmin-billing-invoices-payment-receipt.entity.ts`
- **DTOs (8):** `superadmin-billing-invoices-command-response.dto.ts`, `superadmin-billing-invoices-credit-note-issue-request.dto.ts`, `superadmin-billing-invoices-filter.dto.ts`, `superadmin-billing-invoices-invoice-create-request.dto.ts`, `superadmin-billing-invoices-invoice-detail-response.dto.ts`, `superadmin-billing-invoices-invoice-list-response.dto.ts`, `superadmin-billing-invoices-invoice-update-request.dto.ts`, `superadmin-billing-invoices-payment-failure-policy-update-request.dto.ts`
