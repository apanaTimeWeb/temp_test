# Admin admin-communication Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## communication-complaints
- Contract file: `communication-complaints/communication-complaints-backend-contract.md`
- Routes: `POST /api/v1/admin/communication/complaints`, `PATCH /api/v1/admin/communication/complaints/:id/status`, `GET /api/v1/admin/communication/complaints`
- Emitted events: `admin.communication.complaint.submitted`, `admin.communication.complaint.status_updated`

## communication-notices
- Contract file: `communication-notices/communication-notices-backend-contract.md`
- Routes: `POST /api/v1/admin/communication/notices`, `DELETE /api/v1/admin/communication/notices/:id`, `GET /api/v1/admin/communication/notices`
- Emitted events: `admin.communication.notice.created`, `admin.communication.notice.deleted`

## communication-notification-center
- Contract file: `communication-notification-center/communication-notification-center-backend-contract.md`
- Routes: `POST /api/v1/admin/communication/notifications`, `PATCH /api/v1/admin/communication/notifications/mark-all-read`, `PATCH /api/v1/admin/communication/notifications/:id/read`, `GET /api/v1/admin/communication/notifications`
- Emitted events: `admin.communication.notification.created`, `admin.communication.notification.read`, `admin.communication.notification.all_read`

## communication-whatsapp-logs
- Contract file: `communication-whatsapp-logs/communication-whatsapp-logs-backend-contract.md`
- Routes: `POST /api/v1/admin/communication/whatsapp/logs`, `PATCH /api/v1/admin/communication/whatsapp/logs/:id/status`, `GET /api/v1/admin/communication/whatsapp/logs`
- Emitted events: `admin.communication.whatsapp_log.dispatched`, `admin.communication.whatsapp_log.status_updated`

## communication-whatsapp-templates
- Contract file: `communication-whatsapp-templates/communication-whatsapp-templates-backend-contract.md`
- Routes: `POST /api/v1/admin/communication/whatsapp/templates`, `PATCH /api/v1/admin/communication/whatsapp/templates/:id`, `DELETE /api/v1/admin/communication/whatsapp/templates/:id`, `GET /api/v1/admin/communication/whatsapp/templates`
- Emitted events: `admin.communication.whatsapp_template.created`, `admin.communication.whatsapp_template.updated`, `admin.communication.whatsapp_template.deleted`
