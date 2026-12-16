// RESPONSIBILITY: Define source-level and schema contract test coverage for system audit logs.
// FLOW: Test runner -> superadmin_system/system_audit_logs/tests/SuperadminSystemAuditLogsPreviewOnlyApiContract.test.ts -> assertions.

import { describe, expect, it } from 'vitest';
import { SUPERADMINAUDITLOGSOVERVIEW_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/api/superadmin_audit_logs_overview.api';
import { SUPERADMIN_SYSTEM_AUDIT_LOGS_API } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/config/superadmin_audit_logs.url_config';
import { SystemAuditLogsListResponseSchema } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/schemas/SuperadminAuditLogsSchema';

describe('superadmin_system/system_audit_logs live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SYSTEM_AUDIT_LOGS_API.LIST).toBe('/api/v1/superadmin/system/audit-logs');
  });

  it('validates paginated audit logs list responses with Zod', () => {
    const parsed = SystemAuditLogsListResponseSchema.parse({
      total: 1,
      page: 1,
      limit: 10,
      summary: { total: 1, createdCount: 1, deletedCount: 0, uniqueActors: 1 },
      items: [{ id: 'log-1', actorId: 'admin-1', action: 'CREATE_TICKET', occurredAt: '2026-12-16T08:00:00Z' }],
    });
    expect(parsed.total).toBe(1);
    expect(parsed.summary?.createdCount).toBe(1);
  });
});
