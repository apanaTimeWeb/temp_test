// RESPONSIBILITY: Offline test stub for consumed superadmin-core host contracts in support-tickets.
// FLOW: Unit tests / offline harness -> core-contracts.stub.ts

import type { SupportTicketsAuditMeta } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

export const STUB_SUPPORT_TICKETS_ACTOR: SupportTicketsAuditMeta = Object.freeze({
  actorId: '00000000-0000-4000-8000-000000000011',
  roleId: 'SUPERADMIN',
  requestId: '00000000-0000-4000-8000-000000000013',
  ipAddress: '127.0.0.1',
});

export const STUB_SUPPORT_TICKETS_HOST_CONTRACTS = Object.freeze([
  'SuperadminJwtAuthGuard',
  'SuperadminRolesGuard',
  'SuperadminIdempotencyInterceptor',
  'SuperadminCurrentUserDecorator',
  'SuperadminValidationPipe',
  'SuperadminResponseInterceptor',
] as const);
