# messaging-wallets-credit-overview dependencies

Frontend route: `app/frontend_superadmin/superadmin_communication/communication_notification_center/page.tsx`

Evidence: components/SuperadminCommunicationTenantWalletView.tsx:37-80,95-124

API adapter source inventory: app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center.api.ts; app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center.store.ts; app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center_templates.api.ts

Relevant client functions: None independently established.

Wallet tab is a display projection; frontend calculates balances/credits and simulates top-up using notification dispatch. No authoritative balance, ledger or top-up operation is established. Do not create financial mutation endpoints, schema or infer currency conversion.

Rule 49: host and event contracts NOT_VERIFIED; no cross-sibling imports or new dependencies authorized.
