# AI Repair Scope & Boundary Contract: communication-notification-center

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (`7/7`):
  1. `SuperadminJwtAuthGuard`
  2. `SuperadminRolesGuard`
  3. `SuperadminIdempotencyInterceptor`
  4. `SuperadminCurrentUserDecorator`
  5. `SuperadminValidationPipe`
  6. `SuperadminResponseInterceptor`
  7. `DataSource`

## 3. Structural Findings (Rule 0I & Rule 0A.2)
- Merges **5 separate NestJS `@Module`s** (`MessagingWalletsCreditOverviewModule`, `NotificationsDeliveryLogsModule`, `NotificationsOverviewDispatchModule`, `NotificationsTemplatesModule`, `NotificationsUsageModule`) — flagged for mandatory Rule 0I split across `superadmin-communication.module.ts` and migration/schema registries.
- Same-DB read joins access `public.libraries`, `public.branches`, `public.superadmin_saas_subscriptions`, `public.superadmin_saas_plans`, and `public.users`.
- Cross-role write note: `overview-dispatch-write.helpers.ts` fans out portal notifications into `public.admin_notifications`.

## 4. Verification Commands
- Fresh scratch TypeScript compile (`strict: true`, `NodeNext`): `npx tsc -p <scratch>/tsconfig.unit10.json`
- Unit tests (compiled + ESM alias loader): `node --import <loader> --test <all unit10 js tests>`
- Live read-only PG test: `node --test overview-dispatch-tests/integration/superadmin-communication-notification-center-live-readonly.integration.test.mjs`
- SQL parity audit: `npm run test:sql-parity`
