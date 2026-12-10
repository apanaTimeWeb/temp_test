# Admin accounting-financial-reports Frozen API & Event Contract

Base path: `/api/v1/admin/accounting/reports/financial` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `GET /api/v1/admin/accounting/reports/financial`
- **Handler**: `AdminAccountingFinancialReportsQueryController.getFinancialReport` → `AdminAccountingFinancialReportsService.getFinancialReport()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input**: performed inside the service (controller types the body as `unknown`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `admin.accounting.financial_report.generated`
- Constant: `GENERATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
