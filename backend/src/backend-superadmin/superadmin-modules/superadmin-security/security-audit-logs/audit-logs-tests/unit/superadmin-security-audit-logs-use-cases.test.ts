// RESPONSIBILITY: Behavioral unit tests for superadmin-security-audit-logs.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityAuditLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-services/superadmin-security-audit-logs.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.audit_logs.view'],
} as const;

test('security-audit-logs returns JSON and RAG logs with filtering and pagination', async () => {
  const service = new SuperadminSecurityAuditLogsService();
  service.seed([
    {
      id: 'log-1',
      actorId: 'superadmin-1',
      operation: 'SECURITY.MFA.UPDATED',
      resourceType: 'MFA_POLICY',
      resourceId: 'global',
      occurredAt: '2026-06-01T00:00:00.000Z',
    },
    {
      id: 'log-2',
      actorId: 'superadmin-2',
      operation: 'SECURITY.IP_FIREWALL.UPDATED',
      resourceType: 'IP_RULE',
      resourceId: 'rule-1',
      occurredAt: '2026-06-02T00:00:00.000Z',
    },
  ]);

  const rag = await service.list(SUPERADMIN_ACTOR, 'rag');
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /SECURITY\.MFA\.UPDATED/);

  const filtered = await service.list(SUPERADMIN_ACTOR, {
    operation: 'SECURITY.IP_FIREWALL.UPDATED',
    page: 1,
    limit: 10,
  });
  assert.ok('items' in filtered);
  assert.equal(filtered.total, 1);
  assert.equal(filtered.items[0].id, 'log-2');
});

test('security-audit-logs fails closed when DataSource is uninitialized and repository is unseeded', async () => {
  const service = new SuperadminSecurityAuditLogsService();
  await assert.rejects(() => service.list(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('security-audit-logs rejects unauthorized actor', async () => {
  const service = new SuperadminSecurityAuditLogsService();
  service.seed([]);

  await assert.rejects(
    () =>
      service.list({
        actorId: 'staff-1',
        roleId: 'STAFF',
        permissions: [],
      }),
    /FORBIDDEN|permission|role|superadmin/i,
  );
});
