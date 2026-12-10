# Superadmin superadmin-notifications Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## notifications-delivery-logs
- Contract file: `notifications-delivery-logs/notifications-delivery-logs-backend-contract.md`
- Routes: `GET /api/v1/superadmin/notifications/delivery-logs`
- Emitted events: none

## notifications-overview-dispatch
- Contract file: `notifications-overview-dispatch/notifications-overview-dispatch-backend-contract.md`
- Routes: `POST /api/v1/superadmin/notifications/overview-dispatch`, `POST /api/v1/superadmin/notifications/overview-dispatch/dispatch`, `POST /api/v1/superadmin/notifications/overview-dispatch/:id/retry`, `GET /api/v1/superadmin/notifications/overview-dispatch`
- Emitted events: none

## notifications-templates
- Contract file: `notifications-templates/notifications-templates-backend-contract.md`
- Routes: `PUT /api/v1/superadmin/notifications/templates`, `PUT /api/v1/superadmin/notifications/templates/:id`, `PATCH /api/v1/superadmin/notifications/templates/:id`, `GET /api/v1/superadmin/notifications/templates`
- Emitted events: none

## notifications-usage
- Contract file: `notifications-usage/notifications-usage-backend-contract.md`
- Routes: `GET /api/v1/superadmin/notifications/usage`
- Emitted events: none
