# Superadmin superadmin-subscriptions Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them. *(Legacy `subscriptions-active-subscribers` merged into `subscriptions-overview` and retired.)*

## subscriptions-overview
- Contract file: `subscriptions-overview/subscriptions-overview-backend-contract.md`
- Routes: `POST /api/v1/superadmin/subscriptions/overview`, `PATCH /api/v1/superadmin/subscriptions/overview/:subscriptionId`, `POST /api/v1/superadmin/subscriptions/overview/actions`, `POST /api/v1/superadmin/subscriptions/overview/whatsapp-dispatch`, `GET /api/v1/superadmin/subscriptions/overview`, `GET /api/v1/superadmin/subscriptions/overview/summary`, `GET /api/v1/superadmin/subscriptions/overview/plans`, `GET /api/v1/superadmin/subscriptions/overview/libraries`, `GET /api/v1/superadmin/subscriptions/overview/promotions/validate`, `GET /api/v1/superadmin/subscriptions/overview/:subscriptionId`, `GET /api/v1/superadmin/subscriptions/overview/:subscriptionId/history`
- Emitted events: `SUBSCRIPTIONS.SUBSCRIPTION.CREATED`, `SUBSCRIPTIONS.SUBSCRIPTION.UPDATED`, `SUBSCRIPTIONS.SUBSCRIPTION.ACTION_APPLIED`, `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED`, `SUBSCRIPTIONS.SUBSCRIPTION.SUSPENDED`, `SUBSCRIPTIONS.SUBSCRIPTION.CANCELLED`, `SUBSCRIPTIONS.SUBSCRIPTION.WHATSAPP_DISPATCHED`
