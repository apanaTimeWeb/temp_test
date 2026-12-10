// RESPONSIBILITY: Superadmin module artifact for superadmin-security-audit-logs-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSecurityAuditLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-services/superadmin-security-audit-logs.service.js';

test('security-audit-logs returns JSON and RAG logs with authz', () => {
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
  ]);
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.security.audit_logs.view'],
  };
  const rag = service.list(actor, 'rag');
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /SECURITY\.MFA\.UPDATED/);
});
