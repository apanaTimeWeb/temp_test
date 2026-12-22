# Manager manager-communication Domain Contract Index

Synced from live controller source and `src/core/event-registry.constants.ts` on `2026-12-21`.
Each sub-module owns its frozen contract; this file indexes them.

## communication-complaints
- Contract file: `communication-complaints/communication-complaints-backend-contract.md`
- Routes (4): `POST /api/v1/manager/communication/complaints`, `PATCH /api/v1/manager/communication/complaints/:id/status`, `GET /api/v1/manager/communication/complaints`, `GET /api/v1/manager/communication/complaints/member-options`
- Registered emitted events: `COMMUNICATION.COMPLAINT.STATUS_UPDATED`, `COMMUNICATION.COMPLAINT.SUBMITTED`

## communication-notification-center
- Contract file: `communication-notification-center/communication-notification-center-backend-contract.md`
- Routes (7): `POST /api/v1/manager/communication/notifications`, `PATCH /api/v1/manager/communication/notifications/:id/read`, `POST /api/v1/manager/communication/notifications/clear-all`, `DELETE /api/v1/manager/communication/notifications/:id`, `GET /api/v1/manager/communication/notifications`, `GET /api/v1/manager/communication/notifications/member-options`, `GET /api/v1/manager/communication/notifications/quick-templates`
- Registered emitted events: `COMMUNICATION.NOTIFICATION.ALL_READ`, `COMMUNICATION.NOTIFICATION.CREATED`, `COMMUNICATION.NOTIFICATION.DISMISSED`, `COMMUNICATION.NOTIFICATION.READ`

## communication-whatsapp-logs
- Contract file: `communication-whatsapp-logs/communication-whatsapp-logs-backend-contract.md`
- Routes (3): `POST /api/v1/manager/communication/whatsapp-logs/:id/resend`, `GET /api/v1/manager/communication/whatsapp-logs`, `GET /api/v1/manager/communication/whatsapp-logs/export-csv`
- Registered emitted events: `COMMUNICATION.WHATSAPP_LOG.DISPATCHED`

## communication-whatsapp-templates
- Contract file: `communication-whatsapp-templates/communication-whatsapp-templates-backend-contract.md`
- Routes (4): `PATCH /api/v1/manager/communication/whatsapp-templates/:id`, `POST /api/v1/manager/communication/whatsapp-templates/:id/test`, `GET /api/v1/manager/communication/whatsapp-templates`, `GET /api/v1/manager/communication/whatsapp-templates/:id/preview`
- Registered emitted events: `COMMUNICATION.WHATSAPP_LOG.DISPATCHED`, `COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED`
