# Superadmin superadmin-libraries Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## libraries-onboarding-setup
- Contract file: `libraries-onboarding-setup/libraries-onboarding-setup-backend-contract.md`
- Routes: `POST /api/v1/superadmin/libraries/onboarding/save`, `GET /api/v1/superadmin/libraries/onboarding/:libraryId`
- Emitted events: `LIBRARIES.ONBOARDING.SAVED`, `LIBRARIES.ONBOARDING.COMPLETED`, `LIBRARIES.ONBOARDING.SKIPPED`

## libraries-overview
- Contract file: `libraries-overview/libraries-overview-backend-contract.md`
- Routes: `POST /api/v1/superadmin/libraries/directory`, `PUT /api/v1/superadmin/libraries/directory/:id`, `PUT /api/v1/superadmin/libraries/directory/:id/status`, `PUT /api/v1/superadmin/libraries/directory/:id/settings`, `GET /api/v1/superadmin/libraries/directory/plans`, `GET /api/v1/superadmin/libraries/directory/:libraryId/organization`, `GET /api/v1/superadmin/libraries/directory`
- Emitted events: `LIBRARIES.LIBRARY.CREATED`, `LIBRARIES.LIBRARY.UPDATED`, `LIBRARIES.LIBRARY.STATUS_CHANGED`, `LIBRARIES.ACCOUNT.CREATED`, `LIBRARIES.MODULES.UPDATED`

## libraries-profile-configuration
- Contract file: `libraries-profile-configuration/libraries-profile-configuration-backend-contract.md`
- Routes: `PATCH /api/v1/superadmin/libraries/profile`, `PUT /api/v1/superadmin/libraries/profile`, `GET /api/v1/superadmin/libraries/profile`
- Emitted events: `LIBRARIES.PROFILE.UPDATED`
