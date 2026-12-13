# Superadmin accounting-financial-ledger Frozen API & Event Contract

Base path: `/api/v1/superadmin/accounting/financial-ledger` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `GET /api/v1/superadmin/accounting/financial-ledger/journals`
- **Handler**: `SuperadminAccountingFinancialLedgerQueryController.listJournals` → `SuperadminAccountingFinancialLedgerQueryService.listJournals()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.accounting.ledger.view` + role guard (`UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`)
- **Query DTO (`SuperadminAccountingFinancialLedgerQueryDto`)**:
  - `libraryId?: string` (optional UUIDv4)
  - `page?: number` (optional integer `>= 1`, default `1`)
  - `limit?: number` (optional integer `1..100`, default `20`)
  - `format?: 'json' | 'rag'` (optional, default `'json'`)
- **Response Body (canonical envelope / `SuperadminAccountingFinancialLedgerJournalsResponseDto`)**:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "OK",
    "requestId": "<uuid>",
    "data": {
      "total": 1,
      "items": [],
      "balancedCount": 1,
      "meta": { "total": 1, "page": 1, "limit": 20, "totalPages": 1, "hasNextPage": false, "hasPrevPage": false }
    }
  }
  ```
- **Query formats**: `?format=rag` returns `Content-Type: text/markdown; charset=utf-8` via `SuperadminAccountingFinancialLedgerRagMapper`.

## Emitted Domain Events
None.

## Consumed Events
None declared.
