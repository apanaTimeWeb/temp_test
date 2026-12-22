// RESPONSIBILITY: Offline test stub for consumed superadmin-core host contracts in system-audit-logs.
// FLOW: Unit tests / offline harness -> core-contracts.stub.ts

import { SUPERADMIN_SYSTEM_AUDIT_LOGS_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-constants/superadmin-system-audit-logs-constants.js';

export const STUB_SYSTEM_AUDIT_LOGS_ACTOR = Object.freeze({
  actorId: '00000000-0000-4000-8000-000000000011',
  roleId: 'SUPERADMIN',
  permissions: Object.freeze([SUPERADMIN_SYSTEM_AUDIT_LOGS_PERMISSIONS.VIEW]),
});

export const STUB_SYSTEM_AUDIT_LOGS_HOST_CONTRACTS = Object.freeze([
  'SuperadminJwtAuthGuard',
  'SuperadminRolesGuard',
  'SuperadminIdempotencyInterceptor',
  'SuperadminCurrentUserDecorator',
  'SuperadminValidationPipe',
  'SuperadminResponseInterceptor',
] as const);
