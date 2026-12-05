# communication-notification-center-backend-contract.md

Status: NOT_VERIFIED / Rule 67 freeze pending.

- Frontend route: `app/frontend_superadmin/superadmin_communication/communication_notification_center/page.tsx`
  - API source: app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center.api.ts; app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center.store.ts; app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center_templates.api.ts
  - Client functions: fetchSuperadminNotifications, dispatchSuperadminNotification, retrySuperadminNotification, getFallbackUsage, getFallbackAccounts, getFallbackTemplates, filterFallbackNotifications, dispatchFallbackNotification, retryFallbackNotification, updateFallbackTemplate, fetchSuperadminNotificationTemplates, updateSuperadminNotificationTemplate, fetchSuperadminNotificationUsage, fetchSuperadminTargetAccounts
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

No authoritative server API, permission, persistence or event contract is asserted. Shared host infrastructure remains host-owned.
