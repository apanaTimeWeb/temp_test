# Admin admin-members Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## members-blacklist
- Contract file: `members-blacklist/members-blacklist-backend-contract.md`
- Routes: `POST /api/v1/admin/members/blacklist`, `PATCH /api/v1/admin/members/blacklist/:id/revoke`, `GET /api/v1/admin/members/blacklist`
- Emitted events: none

## members-coupons
- Contract file: `members-coupons/members-coupons-backend-contract.md`
- Routes: `POST /api/v1/admin/members/coupons`, `PATCH /api/v1/admin/members/coupons/:id`, `DELETE /api/v1/admin/members/coupons/:id`, `GET /api/v1/admin/members/coupons`
- Emitted events: none

## members-directory
- Contract file: `members-directory/members-directory-backend-contract.md`
- Routes: `POST /api/v1/admin/members`, `PATCH /api/v1/admin/members/:id`, `DELETE /api/v1/admin/members/:id`, `GET /api/v1/admin/members`, `GET /api/v1/admin/members/:id`
- Emitted events: none

## members-enquiries
- Contract file: `members-enquiries/members-enquiries-backend-contract.md`
- Routes: `POST /api/v1/admin/crm`, `PATCH /api/v1/admin/crm/:id/status`, `POST /api/v1/admin/crm/:id/follow-ups`, `GET /api/v1/admin/crm`, `GET /api/v1/admin/crm/:id`
- Emitted events: none

## members-plans
- Contract file: `members-plans/members-plans-backend-contract.md`
- Routes: `POST /api/v1/admin/members/plans`, `PATCH /api/v1/admin/members/plans/:id`, `DELETE /api/v1/admin/members/plans/:id`, `GET /api/v1/admin/members/plans`
- Emitted events: `ADMIN.MEMBERS_PLANS.CREATED`, `ADMIN.MEMBERS_PLANS.UPDATED`, `ADMIN.MEMBERS_PLANS.DELETED`
