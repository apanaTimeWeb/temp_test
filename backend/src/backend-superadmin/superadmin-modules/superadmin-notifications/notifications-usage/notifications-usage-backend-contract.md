# notifications-usage contract draft

Frontend route: `app/frontend_superadmin/superadmin_communication/communication_notification_center/page.tsx`

Evidence: components/SuperadminCommunicationNotificationCenterMain.tsx:39; api/superadmin_communication_notification_center_templates.api.ts:61

API adapter source inventory: app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center.api.ts; app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center.store.ts; app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center_templates.api.ts

Relevant client functions: fetchSuperadminNotificationUsage.

Usage tab, independent analytics read adapter.

Rule 67: NOT_VERIFIED. No authoritative API, persistence, or event contract asserted. No runtime registration.
