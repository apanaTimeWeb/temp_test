// RESPONSIBILITY: Define source-level test coverage for security active sessions using declared fixtures/contracts.
// FLOW: Test runner -> superadmin_security/security_active_sessions/tests/SuperadminSecurityActiveSessionsPreviewOnlyApiContract.test.ts -> assertions.
import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/api/superadmin_security_active_sessions.api';
import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/config/superadmin_security_active_sessions.url_config';
import {
  ActiveSessionsListPayloadSchema,
  ActiveSessionsRevokeAllPayloadSchema,
} from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/schemas/SuperadminSecurityActiveSessionsPolicySchema';
import { describe, expect, it } from 'vitest';

describe('superadmin_security/security_active_sessions live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API.LIST).toBe('/api/v1/superadmin/security/active-sessions');
    expect(SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API.REVOKE_ALL).toBe('/api/v1/superadmin/security/active-sessions/revoke-all');
    expect(SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API.REVOKE('sess-1')).toBe('/api/v1/superadmin/security/active-sessions/sess-1');
  });

  it('validates paginated list and revoke-all payloads at runtime', () => {
    const listParsed = ActiveSessionsListPayloadSchema.safeParse({
      total: 1,
      items: [
        {
          sessionId: 'sess-1',
          actorId: 'actor-1',
          ipAddress: '10.0.0.1',
          userAgent: 'Chrome',
          status: 'ACTIVE',
          createdAt: '2026-12-16T00:00:00.000Z',
          location: 'Mumbai',
          role: 'SUPERADMIN',
          user: 'admin@libraryos.in',
        },
      ],
      meta: {
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
      scopeCounts: {
        all: 1,
        superadmin: 1,
        libraryAdmin: 0,
      },
    });
    expect(listParsed.success).toBe(true);

    const revokeAllParsed = ActiveSessionsRevokeAllPayloadSchema.safeParse({ revokedCount: 1 });
    expect(revokeAllParsed.success).toBe(true);
  });
});
