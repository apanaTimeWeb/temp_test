// RESPONSIBILITY: 8-state canonical test fixture for manager-members-id-card-generator (Gate 9).
// FLOW: callers in members-id-card-generator -> manager-members-id-card-generator-8states.fixture.ts

import { HttpStatus } from '@nestjs/common';

export const MANAGERMEMBERSIDCARDGENERATOR_8_STATES = Object.freeze({
  empty: { items: [], total: 0, page: 1, limit: 25 },
  populated: { items: [{ id: '00000000-0000-4000-8000-000000000001', name: 'manager-members-id-card-generator sample', email: 'pii@example.com' }], total: 1, page: 1, limit: 25 },
  filtered: { items: [{ id: '00000000-0000-4000-8000-000000000002', status: 'ACTIVE' }], total: 1, page: 1, limit: 25 },
  paginated: { items: [], total: 50, page: 2, limit: 25 },
  unauthorized: { statusCode: HttpStatus.UNAUTHORIZED, code: 'AUTH.TOKEN.MISSING' },
  notFound: { statusCode: HttpStatus.NOT_FOUND, code: 'RESOURCE.NOT_FOUND' },
  conflict: { statusCode: HttpStatus.CONFLICT, code: 'RESOURCE.CONFLICT' },
  ragProjection: { format: 'rag', expectedSource: 'manager-members-id-card-generator' },
});
