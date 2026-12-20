// RESPONSIBILITY: Offline test stub for consumed superadmin-core host contracts in system-health-overview.
// FLOW: Unit tests / offline harness -> core-contracts.stub.ts

import { SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-constants/superadmin-system-health-overview-constants.js';

export const STUB_SYSTEM_HEALTH_ACTOR = Object.freeze({
  actorId: '00000000-0000-4000-8000-000000000011',
  roleId: 'SUPERADMIN',
  permissions: Object.freeze([SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_PERMISSIONS.VIEW]),
  requestId: '00000000-0000-4000-8000-000000000013',
  ipAddress: '127.0.0.1',
});

export const STUB_SYSTEM_HEALTH_HOST_CONTRACTS = Object.freeze([
  'SuperadminJwtAuthGuard',
  'SuperadminRolesGuard',
  'SuperadminIdempotencyInterceptor',
  'SuperadminCurrentUserDecorator',
  'SuperadminValidationPipe',
  'SuperadminResponseInterceptor',
] as const);
