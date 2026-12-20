# AI Repair Scope & Boundary Contract: settings-profile

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-settings/settings-profile/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json`: `CoreAuthorizationContextService` (optional session cache invalidation).
- Rule 0A.2 resolved (2026-12-20): removed legacy direct write to `public.superadmin_users_directory_records` from `updateUserPassword`; emits `ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED` outbox event with `mustChangePassword: false` for decoupled consumer sync.

## 3. Host Verification Commands
- Compile isolated unit scope: `npx tsc -p <scratch>/tsconfig.unit27.json`
- Execute unit suite via compiled Node test runner: `node --test <scratch>/unit27-dist/...`
- Verify SQL parity: `npm run test:sql-parity`
- Verify with the 8-State Mock Catalog in `profile-tests/fixtures/admin-settings-profile-mock-scenarios.ts`
