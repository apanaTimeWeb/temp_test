// RESPONSIBILITY: Mock scenario catalog for features-overview tests (canonical 8 states).
// FLOW: unit tests + harness -> superadmin-features-overview-mock-scenarios.ts -> deterministic scenario payloads

import { HttpStatus } from '@nestjs/common';

import type { PlatformModuleStateRecord } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

export const FEATURES_OVERVIEW_MOCK_SCENARIOS: readonly PlatformModuleStateRecord[] = [
  {
    moduleId: 'mod-seats',
    key: 'SEAT_MANAGEMENT',
    name: 'Seat & Floor Management',
    description: 'Interactive floor plan and seat allocation.',
    category: 'core',
    minPlanTier: 'Starter',
    apiEndpoints: ['/api/v1/seats', '/api/v1/seats/assign'],
    platformDefault: true,
    starterPlanAllowed: true,
    professionalPlanAllowed: true,
    enterprisePlanAllowed: true,
    updatedAt: '2026-06-01T00:00:00.000Z',
  },
  {
    moduleId: 'mod-biometric',
    key: 'BIOMETRIC_SYNC',
    name: 'Biometric Attendance Sync',
    description: 'Hardware turnstile and fingerprint attendance sync.',
    category: 'operations',
    minPlanTier: 'Professional',
    apiEndpoints: ['/api/v1/attendance/biometric'],
    platformDefault: true,
    starterPlanAllowed: false,
    professionalPlanAllowed: true,
    enterprisePlanAllowed: true,
    updatedAt: '2026-06-01T00:00:00.000Z',
  },
  {
    moduleId: 'mod-whatsapp',
    key: 'WHATSAPP_ALERTS',
    name: 'WhatsApp Automated Alerts',
    description: 'Fee reminders and expiry alerts via WhatsApp.',
    category: 'engagement',
    minPlanTier: 'Professional',
    apiEndpoints: ['/api/v1/notifications/whatsapp'],
    platformDefault: true,
    starterPlanAllowed: false,
    professionalPlanAllowed: true,
    enterprisePlanAllowed: true,
    updatedAt: '2026-06-01T00:00:00.000Z',
  },
  {
    moduleId: 'mod-webhooks',
    key: 'PUBLIC_WEBHOOKS',
    name: 'Developer Webhooks',
    description: 'Real-time signed event delivery to tenant endpoints.',
    category: 'developer',
    minPlanTier: 'Enterprise',
    apiEndpoints: ['/api/v1/webhooks'],
    platformDefault: false,
    starterPlanAllowed: false,
    professionalPlanAllowed: false,
    enterprisePlanAllowed: true,
    updatedAt: '2026-06-01T00:00:00.000Z',
  },
];

// Canonical backend 8-state mock scenario catalog (Rule 20 / Gate 9): ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT.
export const SUPERADMIN_FEATURES_OVERVIEW_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: { statusCode: HttpStatus.OK, success: true, message: 'OK', data: [{ id: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }], meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false } },
  EMPTY: { statusCode: HttpStatus.OK, success: true, message: 'OK', data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0, hasNextPage: false, hasPrevPage: false } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, message: 'Authentication required.', data: null, error: 'UNAUTHORIZED', errorCode: 'AUTH.TOKEN.INVALID' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, message: 'Superadmin role required.', data: null, error: 'FORBIDDEN', errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, message: 'Resource not found.', data: null, error: 'NOT_FOUND', errorCode: 'FEATURES.RESOURCE.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, message: 'Validation failed.', data: null, error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', validationErrors: [{ field: 'id', message: 'id must be a UUID.' }] },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, message: 'Unexpected server error.', data: null, error: 'INTERNAL_SERVER_ERROR', errorCode: 'SYSTEM.INTERNAL.ERROR' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, message: 'Upstream timeout.', data: null, error: 'GATEWAY_TIMEOUT', errorCode: 'SYSTEM.TIMEOUT.EXCEEDED' },
});
