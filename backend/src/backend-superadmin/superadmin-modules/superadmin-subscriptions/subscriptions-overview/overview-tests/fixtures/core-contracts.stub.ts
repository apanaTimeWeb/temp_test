// RESPONSIBILITY: Offline test stub for consumed superadmin-core host contracts in subscriptions-overview.
// FLOW: Unit tests / offline harness -> core-contracts.stub.ts

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import type { SuperadminActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

export const STUB_OVERVIEW_ACTOR: SuperadminActorContext = Object.freeze({
  actorId: '00000000-0000-4000-8000-000000000011',
  sessionId: '00000000-0000-4000-8000-000000000012',
  roleId: 'SUPERADMIN',
  permissions: Object.freeze(Object.values(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS)),
  requestId: '00000000-0000-4000-8000-000000000013',
  ipAddress: '127.0.0.1',
});

export const STUB_OVERVIEW_HOST_CONTRACTS = Object.freeze([
  'SuperadminJwtAuthGuard',
  'SuperadminRolesGuard',
  'SuperadminIdempotencyInterceptor',
  'SuperadminCurrentUserDecorator',
  'SuperadminValidationPipe',
  'SuperadminResponseInterceptor',
] as const);
