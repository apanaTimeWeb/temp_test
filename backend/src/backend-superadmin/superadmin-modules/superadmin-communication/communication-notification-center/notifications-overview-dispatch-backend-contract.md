# Superadmin communication-notification-center Frozen API & Event Contract

Contains 5 merged NestJS `@Module`s (flagged under Rule 0I for future split). All 9 controller classes bind `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminResponseInterceptor`, and `@ApiBearerAuth()` (`SUPERADMIN`, `PLATFORM_ADMIN`).

## Public HTTP Endpoints
### A. `MessagingWalletsCreditOverviewModule`
- `GET /api/v1/superadmin/messaging-wallets/credit-overview` (`?format=rag` allowlisted non-PII KPIs)
- `GET /api/v1/superadmin/communication/wallets`
- `POST /api/v1/superadmin/communication/wallets/:libraryId/top-up` (`Idempotency-Key`, exact `amountInr * 4` WA credits, no soft-delete resurrection)

### B. `NotificationsDeliveryLogsModule`
- `GET /api/v1/superadmin/notifications/delivery-logs` (`channel`, `status`, `page`, `limit`, PII-free `?format=rag` stripping `recipient`)

### C. `NotificationsOverviewDispatchModule`
- `GET /api/v1/superadmin/notifications/overview-dispatch` (alias `/communication/notifications`, wildcard-escaped `ILIKE`, `NaN`-safe `page`/`limit`, `?format=rag`)
- `POST /api/v1/superadmin/notifications/overview-dispatch` (and `/dispatch`) (`Idempotency-Key`, no soft-delete resurrection)
- `POST /api/v1/superadmin/notifications/overview-dispatch/:id/retry` (`Idempotency-Key`)

### D. `NotificationsTemplatesModule`
- `GET /api/v1/superadmin/notifications/templates` (alias `/communication/templates`, `ORDER BY updated_at DESC, id DESC LIMIT 200`, `?format=rag`)
- `PUT /api/v1/superadmin/notifications/templates`, `PUT /:id`, `PATCH /:id` (`Idempotency-Key`, no soft-delete resurrection)

### E. `NotificationsUsageModule`
- `GET /api/v1/superadmin/notifications/usage` (alias `/communication/usage`, `days`, accurate `totalFailed` excluding `PENDING`, PII-free `?format=rag`)
- `GET /api/v1/superadmin/communication/accounts`

## Emitted Domain Events
- `COMMUNICATION.WALLET.TOP_UP`
- `COMMUNICATION.TEMPLATE.UPSERTED`
- `COMMUNICATION.NOTIFICATION.DISPATCHED`
- `COMMUNICATION.NOTIFICATION.RETRIED`

## Consumed Events
None declared.
