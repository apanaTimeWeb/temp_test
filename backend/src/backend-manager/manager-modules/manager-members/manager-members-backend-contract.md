# Manager manager-members Domain Contract Index

Synced from live controller source and `src/core/event-registry.constants.ts` on `2026-12-21`.
Each sub-module owns its frozen contract; this file indexes them.

## members-alumni
- Contract file: `members-alumni/members-alumni-backend-contract.md`
- Routes (4): `POST /api/v1/manager/members/alumni`, `DELETE /api/v1/manager/members/alumni/:id`, `GET /api/v1/manager/members/alumni`, `GET /api/v1/manager/members/alumni/active-members`
- Registered emitted events: `ADMIN.LOCKERS_MATRIX.UPDATED`, `ADMIN.MEMBERS_DIRECTORY.UPDATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED`

## members-directory
- Contract file: `members-directory/members-directory-backend-contract.md`
- Routes (7): `PATCH /api/v1/manager/members/directory/:id/status`, `POST /api/v1/manager/members/directory/:id/graduate`, `PATCH /api/v1/manager/members/directory/:id`, `GET /api/v1/manager/members/directory`, `GET /api/v1/manager/members/directory/edit-options`, `GET /api/v1/manager/members/directory/export-csv`, `GET /api/v1/manager/members/directory/:id`
- Registered emitted events: `ADMIN.LOCKERS_MATRIX.UPDATED`, `ADMIN.MEMBERS_DIRECTORY.UPDATED`, `ADMIN.SEATS_MATRIX.STATUS_UPDATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED`

## members-enquiries
- Contract file: `members-enquiries/members-enquiries-backend-contract.md`
- Routes (8): `POST /api/v1/manager/members/enquiries`, `POST /api/v1/manager/members/enquiries/:id/follow-ups`, `PATCH /api/v1/manager/members/enquiries/:id/status`, `POST /api/v1/manager/members/enquiries/bulk-delete`, `DELETE /api/v1/manager/members/enquiries/:id`, `GET /api/v1/manager/members/enquiries`, `GET /api/v1/manager/members/enquiries/branch-context`, `GET /api/v1/manager/members/enquiries/:id`
- Registered emitted events: `MEMBER.ENQUIRY.CREATED`, `MEMBER.ENQUIRY.FOLLOW_UP_ADDED`, `MEMBER.ENQUIRY.STATUS_UPDATED`

## members-group-admission
- Contract file: `members-group-admission/members-group-admission-backend-contract.md`
- Routes (5): `POST /api/v1/manager/members/group-admission`, `GET /api/v1/manager/members/group-admission`, `GET /api/v1/manager/members/group-admission/branch-context`, `GET /api/v1/manager/members/group-admission/options`, `GET /api/v1/manager/members/group-admission/:id`
- Registered emitted events: `ADMIN.LOCKERS_MATRIX.UPDATED`, `ADMIN.MEMBERS_DIRECTORY.CREATED`, `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED`, `FINANCE.PAYMENT.CREATED`

## members-id-card-generator
- Contract file: `members-id-card-generator/members-id-card-generator-backend-contract.md`
- Routes (5): `POST /api/v1/manager/members/id-cards`, `PATCH /api/v1/manager/members/id-cards/:id/print`, `GET /api/v1/manager/members/id-cards`, `GET /api/v1/manager/members/id-cards/candidates`, `GET /api/v1/manager/members/id-cards/:id`
- Registered emitted events: `MEMBER.ID_CARD.GENERATED`, `MEMBER.ID_CARD.PRINTED`

## members-new-admission
- Contract file: `members-new-admission/members-new-admission-backend-contract.md`
- Routes (4): `POST /api/v1/manager/members/new-admission`, `GET /api/v1/manager/members/new-admission/branch-context`, `GET /api/v1/manager/members/new-admission/options`, `GET /api/v1/manager/members/new-admission/coupons/validate`
- Registered emitted events: `ADMIN.LOCKERS_MATRIX.UPDATED`, `ADMIN.MEMBERS_DIRECTORY.CREATED`, `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED`, `FINANCE.PAYMENT.CREATED`, `FINANCE.SECURITY_DEPOSIT.CREATED`, `MEMBER.COUPON.UPDATED`, `MEMBER.ENQUIRY.STATUS_UPDATED`

## members-referral-bonus
- Contract file: `members-referral-bonus/members-referral-bonus-backend-contract.md`
- Routes (6): `POST /api/v1/manager/members/referral-bonus`, `PATCH /api/v1/manager/members/referral-bonus/:id/approve`, `DELETE /api/v1/manager/members/referral-bonus/:id`, `GET /api/v1/manager/members/referral-bonus`, `GET /api/v1/manager/members/referral-bonus/member-options`, `GET /api/v1/manager/members/referral-bonus/export-csv`
- Registered emitted events: `ADMIN.MEMBERS_DIRECTORY.UPDATED`, `FINANCE.REFERRAL.CREATED`, `FINANCE.REFERRAL.DELETED`, `FINANCE.REFERRAL.VOUCHER_ISSUED`
