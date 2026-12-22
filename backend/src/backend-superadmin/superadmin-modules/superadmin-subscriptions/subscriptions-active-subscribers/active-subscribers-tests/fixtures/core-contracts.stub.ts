// RESPONSIBILITY: Offline test stub for consumed superadmin-core host contracts in subscriptions-active-subscribers.
// FLOW: Unit tests / offline harness -> core-contracts.stub.ts

import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.js';
import type { SuperadminActiveSubscribersActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

export const STUB_SUPERADMIN_ACTOR: SuperadminActiveSubscribersActorContext = Object.freeze({
  actorId: '00000000-0000-4000-8000-000000000011',
  sessionId: '00000000-0000-4000-8000-000000000012',
  roleId: 'SUPERADMIN',
  permissions: Object.freeze(Object.values(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS)),
  requestId: '00000000-0000-4000-8000-000000000013',
  ipAddress: '127.0.0.1',
});

export const STUB_CONSUMED_HOST_CONTRACTS = Object.freeze([
  'SuperadminJwtAuthGuard',
  'SuperadminRolesGuard',
  'SuperadminIdempotencyInterceptor',
  'SuperadminCurrentUserDecorator',
  'SuperadminValidationPipe',
  'SuperadminResponseInterceptor',
] as const);
