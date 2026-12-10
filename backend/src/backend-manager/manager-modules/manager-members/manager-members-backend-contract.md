# Manager manager-members Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## members-alumni
- Contract file: `members-alumni/members-alumni-backend-contract.md`
- Routes: `POST /api/v1/manager/members/alumni`, `GET /api/v1/manager/members/alumni`
- Emitted events: `manager.members.alumni.recorded`

## members-directory
- Contract file: `members-directory/members-directory-backend-contract.md`
- Routes: `PATCH /api/v1/manager/members/directory/:id/status`, `PATCH /api/v1/manager/members/directory/:id`, `GET /api/v1/manager/members/directory`, `GET /api/v1/manager/members/directory/export-csv`, `GET /api/v1/manager/members/directory/:id`
- Emitted events: `manager.members.directory.status_updated`, `manager.members.directory.profile_updated`

## members-enquiries
- Contract file: `members-enquiries/members-enquiries-backend-contract.md`
- Routes: `POST /api/v1/manager/members/enquiries`, `POST /api/v1/manager/members/enquiries/:id/follow-ups`, `PATCH /api/v1/manager/members/enquiries/:id/status`, `GET /api/v1/manager/members/enquiries`, `GET /api/v1/manager/members/enquiries/:id`
- Emitted events: `manager.members.enquiries.created`, `manager.members.enquiries.follow_up_added`, `manager.members.enquiries.status_updated`

## members-group-admission
- Contract file: `members-group-admission/members-group-admission-backend-contract.md`
- Routes: `POST /api/v1/manager/members/group-admission`, `GET /api/v1/manager/members/group-admission`, `GET /api/v1/manager/members/group-admission/:id`
- Emitted events: `manager.members.group_admission.created`

## members-id-card-generator
- Contract file: `members-id-card-generator/members-id-card-generator-backend-contract.md`
- Routes: `POST /api/v1/manager/members/id-cards`, `PATCH /api/v1/manager/members/id-cards/:id/print`, `GET /api/v1/manager/members/id-cards`
- Emitted events: `manager.members.id_card.generated`, `manager.members.id_card.printed`

## members-new-admission
- Contract file: `members-new-admission/members-new-admission-backend-contract.md`
- Routes: `POST /api/v1/manager/members/new-admission`, `GET /api/v1/manager/members/new-admission/options`
- Emitted events: `manager.members.new_admission.created`

## members-referral-bonus
- Contract file: `members-referral-bonus/members-referral-bonus-backend-contract.md`
- Routes: `POST /api/v1/manager/members/referral-bonus`, `PATCH /api/v1/manager/members/referral-bonus/:id/approve`, `GET /api/v1/manager/members/referral-bonus`, `GET /api/v1/manager/members/referral-bonus/export-csv`
- Emitted events: `manager.members.referral_bonus.created`, `manager.members.referral_bonus.approved`
