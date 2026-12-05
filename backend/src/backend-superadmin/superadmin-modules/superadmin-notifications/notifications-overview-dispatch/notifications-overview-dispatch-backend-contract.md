# notifications-overview-dispatch contract draft

Frontend route: `app/frontend_superadmin/superadmin_communication/communication_notification_center/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center.api.ts; app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center.store.ts; app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center_templates.api.ts

Relevant client functions: dispatchSuperadminNotification, fetchSuperadminTargetAccounts.

Overview/dispatch and target-account selector; list/retry owned by delivery logs, templates/usage separate. Wallet has no confirmed financial owner.

Rule 67: NOT_VERIFIED. No authoritative API, persistence, or event contract asserted. No runtime registration.
