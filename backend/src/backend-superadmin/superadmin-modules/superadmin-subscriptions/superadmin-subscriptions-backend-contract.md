# Superadmin superadmin-subscriptions Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## subscriptions-active-subscribers
- Contract file: `subscriptions-active-subscribers/subscriptions-active-subscribers-backend-contract.md`
- Routes: `POST /api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch`, `GET /api/v1/superadmin/subscriptions/active-subscribers`
- Emitted events: none

## subscriptions-overview
- Contract file: `subscriptions-overview/subscriptions-overview-backend-contract.md`
- Routes: `POST /api/v1/superadmin/subscriptions/overview`, `PATCH /api/v1/superadmin/subscriptions/overview/:subscriptionId`, `POST /api/v1/superadmin/subscriptions/overview/actions`, `GET /api/v1/superadmin/subscriptions/overview`, `GET /api/v1/superadmin/subscriptions/overview/summary`, `GET /api/v1/superadmin/subscriptions/overview/:subscriptionId`, `GET /api/v1/superadmin/subscriptions/overview/:subscriptionId/history`
- Emitted events: `SUBSCRIPTIONS.SUBSCRIPTION.CREATED`, `SUBSCRIPTIONS.SUBSCRIPTION.UPDATED`, `SUBSCRIPTIONS.SUBSCRIPTION.ACTION_APPLIED`, `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED`, `SUBSCRIPTIONS.SUBSCRIPTION.SUSPENDED`, `SUBSCRIPTIONS.SUBSCRIPTION.CANCELLED`
