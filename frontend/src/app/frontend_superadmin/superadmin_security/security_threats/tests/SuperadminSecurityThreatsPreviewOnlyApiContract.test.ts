// RESPONSIBILITY: Live API contract & schema verification for superadmin_security/security_threats.
// FLOW: Test runner -> SuperadminSecurityThreatsPreviewOnlyApiContract.test.ts -> assertions

import { SUPERADMIN_SECURITY_THREATS_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_security/security_threats/api/superadmin_security_threats.api';
import { SUPERADMIN_SECURITY_THREATS_API } from '@/app/frontend_superadmin/superadmin_security/security_threats/config/superadmin_security_threats.url_config';
import {
  SecurityThreatCreateSchema,
  SecurityThreatsListPayloadSchema,
} from '@/app/frontend_superadmin/superadmin_security/security_threats/schemas/SuperadminSecurityThreatsSchema';
import { describe, expect, it } from 'vitest';

describe('superadmin_security/security_threats live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(SUPERADMIN_SECURITY_THREATS_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMIN_SECURITY_THREATS_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SECURITY_THREATS_API.LIST).toBe('/api/v1/superadmin/security/threats');
    expect(SUPERADMIN_SECURITY_THREATS_API.CREATE).toBe('/api/v1/superadmin/security/threats');
    expect(SUPERADMIN_SECURITY_THREATS_API.MITIGATE('t-1')).toBe(
      '/api/v1/superadmin/security/threats/t-1/mitigate',
    );
  });

  it('validates create payloads and paginated list responses with Zod', () => {
    const validCreate = SecurityThreatCreateSchema.safeParse({
      severity: 'HIGH',
      sourceIp: '203.0.113.42',
      description: 'Credential stuffing burst detected',
    });
    expect(validCreate.success).toBe(true);

    const parsedList = SecurityThreatsListPayloadSchema.safeParse({
      items: [
        {
          id: 'threat-1',
          severity: 'HIGH',
          sourceIp: '203.0.113.42',
          description: 'Credential stuffing burst detected',
          status: 'OPEN',
          detectedAt: '2026-12-16T00:00:00.000Z',
        },
      ],
      total: 1,
      page: 1,
      limit: 25,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
      counts: { total: 1, openCount: 1, mitigatedCount: 0, criticalCount: 1 },
    });
    expect(parsedList.success).toBe(true);
  });
});
