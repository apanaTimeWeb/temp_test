# Superadmin superadmin-plans Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## plans-pricing-catalog
- Contract file: `plans-pricing-catalog/plans-pricing-catalog-backend-contract.md`
- Routes: `POST /api/v1/superadmin/plans/catalog`, `PUT /api/v1/superadmin/plans/catalog/:id`, `GET /api/v1/superadmin/plans/catalog`, `GET /api/v1/superadmin/plans/catalog/:id`
- Emitted events: `PLANS.PLAN.CREATED`, `PLANS.PLAN.UPDATED`, `PLANS.PLAN.ARCHIVED`, `PLANS.PLAN.ACTIVATED`

## plans-promotions
- Contract file: `plans-promotions/plans-promotions-backend-contract.md`
- Routes: `POST /api/v1/superadmin/plans/promotions`, `PUT /api/v1/superadmin/plans/promotions/:id`, `GET /api/v1/superadmin/plans/promotions`, `GET /api/v1/superadmin/plans/promotions/:id`
- Emitted events: `PLANS.PROMOTION.CREATED`, `PLANS.PROMOTION.UPDATED`, `PLANS.PROMOTION.REDEEMED`, `PLANS.PROMOTION.EXPIRED`
