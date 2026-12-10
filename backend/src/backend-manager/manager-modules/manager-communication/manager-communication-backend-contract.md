# Manager manager-communication Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## communication-complaints
- Contract file: `communication-complaints/communication-complaints-backend-contract.md`
- Routes: `POST /api/v1/manager/communication/complaints`, `PATCH /api/v1/manager/communication/complaints/:id/status`, `GET /api/v1/manager/communication/complaints`
- Emitted events: none

## communication-notification-center
- Contract file: `communication-notification-center/communication-notification-center-backend-contract.md`
- Routes: `PATCH /api/v1/manager/communication/notifications/:id/read`, `POST /api/v1/manager/communication/notifications/clear-all`, `GET /api/v1/manager/communication/notifications`
- Emitted events: none

## communication-whatsapp-logs
- Contract file: `communication-whatsapp-logs/communication-whatsapp-logs-backend-contract.md`
- Routes: `POST /api/v1/manager/communication/whatsapp-logs/:id/resend`, `GET /api/v1/manager/communication/whatsapp-logs`, `GET /api/v1/manager/communication/whatsapp-logs/export-csv`
- Emitted events: none

## communication-whatsapp-templates
- Contract file: `communication-whatsapp-templates/communication-whatsapp-templates-backend-contract.md`
- Routes: `GET /api/v1/manager/communication/whatsapp-templates`, `GET /api/v1/manager/communication/whatsapp-templates/:id/preview`
- Emitted events: none
