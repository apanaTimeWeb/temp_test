# Superadmin superadmin-features Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## features-overview
- Contract file: `features-overview/features-overview-backend-contract.md`
- Routes: `POST /api/v1/superadmin/features/overview/toggle`, `PUT /api/v1/superadmin/features/overview/plan-entitlements`, `POST /api/v1/superadmin/features/overview/simulate-guard`, `GET /api/v1/superadmin/features/overview`
- Emitted events: `FEATURES.PLATFORM_DEFAULT.TOGGLED`, `FEATURES.PLAN_ENTITLEMENT.UPDATED`

## features-tenant-overrides
- Contract file: `features-tenant-overrides/features-tenant-overrides-backend-contract.md`
- Routes: `POST /api/v1/superadmin/features/tenant-overrides`, `DELETE /api/v1/superadmin/features/tenant-overrides/:overrideId`, `GET /api/v1/superadmin/features/tenant-overrides`
- Emitted events: none
