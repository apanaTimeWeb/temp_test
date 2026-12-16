// RESPONSIBILITY: Executable unit tests verifying branches-overview PostgreSQL queries, JOIN libraryName, durable audit_logs/outbox_events, and audit trail reads.
// FLOW: Test runner -> SuperadminBranchesOverviewRuntimeRepository & Query/Command services

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminBranchesOverviewRuntimeRepository } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-runtime.repository.js';
import { SuperadminBranchesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-authorization.service.js';
import { SuperadminBranchesOverviewBranchDirectoryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-directory-query.service.js';

test('listBranches joins libraries, maps real fields without fake contact defaults, and reads audit logs', async () => {
  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  const ds = {
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      captured.push({ sql, params });
      if (sql.includes('COUNT(*)')) {
        return [{ total: 1 }];
      }
      if (sql.includes('FROM public.audit_logs')) {
        return [
          {
            id: 'aud-1',
            actor_role: 'SUPERADMIN',
            action: 'EDIT',
            target_id: '00000000-0000-4000-8000-000000000010',
            new_value: { branchCode: 'BR-01', branchName: 'North', details: 'Capacity increased' },
            created_at: '2026-12-15T10:00:00.000Z',
          },
        ];
      }
      return [
        {
          id: '00000000-0000-4000-8000-000000000010',
          library_id: '00000000-0000-4000-8000-000000000001',
          library_name: 'Takshila Central Library',
          code: 'BR-01',
          name: 'North Reading Room',
          city: 'Jaipur',
          state: 'Rajasthan',
          address: 'MI Road',
          postal_code: '302001',
          capacity: 150,
          shifts_count: 2,
          email: null,
          phone: null,
          status: 'active',
          allowed_modules: { seats: true },
          revision: 1,
        },
      ];
    },
  } as unknown as DataSource;

  const repo = new SuperadminBranchesOverviewRuntimeRepository(ds);
  const page = await repo.listBranches({ page: 1, limit: 100 });
  assert.equal(page.items.length, 1);
  assert.equal(page.items[0].libraryName, 'Takshila Central Library');
  assert.equal(page.items[0].pinCode, '302001');
  assert.equal(page.items[0].managerEmail, '');
  assert.equal(page.items[0].managerPhone, '');
  assert.ok(captured[0].sql.includes('LEFT JOIN public.libraries'));

  const auth = new SuperadminBranchesOverviewAuthorizationService();
  const queryService = new SuperadminBranchesOverviewBranchDirectoryQueryService(auth, repo);
  const actor = { actorId: 'a1', sessionId: 's1', requestId: 'r1', expiresAtMs: Date.now() + 60_000 };
  const logs = await queryService.listAuditLogs(actor, '00000000-0000-4000-8000-000000000010');
  assert.equal(logs.data.length, 1);
  assert.equal(logs.data[0].details, 'Capacity increased');
  const auditQuery = captured.find((c) => c.sql.includes('FROM public.audit_logs'));
  assert.ok(auditQuery);
  assert.match(auditQuery.sql, /WHERE resource_type = 'branch' AND resource_id = \$1/);
});

test('updateBranch transactionally persists branch update, audit_logs, and outbox_events', async () => {
  const executed: Array<{ sql: string; params?: unknown[] }> = [];
  const manager = {
    query: async (sql: string, params?: unknown[]) => {
      executed.push({ sql, params });
      if (sql.includes('UPDATE public.branches')) {
        return [
          {
            id: '00000000-0000-4000-8000-000000000010',
            library_id: '00000000-0000-4000-8000-000000000001',
            code: 'BR-01',
            name: 'Updated Name',
            city: 'Jaipur',
            address: 'MI Road',
            capacity: 200,
            shifts_count: 1,
            email: '',
            phone: '',
            status: 'active',
            allowed_modules: { seats: true },
            revision: 2,
          },
        ];
      }
      if (sql.includes('FROM public.users')) {
        return [{ id: '11111111-1111-4111-8111-111111111111' }];
      }
      return [];
    },
  };
  const ds = {
    isInitialized: true,
    transaction: async <T>(fn: (m: typeof manager) => Promise<T>) => fn(manager),
  } as unknown as DataSource;

  const repo = new SuperadminBranchesOverviewRuntimeRepository(ds);
  const updated = await repo.updateBranch('11111111-1111-4111-8111-111111111111', '00000000-0000-4000-8000-000000000010', {
    name: 'Updated Name',
    capacity: 200,
    allowedModules: ['seats'],
  });

  assert.equal(updated.name, 'Updated Name');
  const updateQ = executed.find((e) => e.sql.includes('UPDATE public.branches'));
  assert.equal(updateQ?.params?.[8], '{"seats":true}');
  const auditInsert = executed.find((e) => e.sql.includes('INSERT INTO public.audit_logs'));
  assert.ok(auditInsert);
  assert.match(auditInsert.sql, /operation,\s*occurred_at,\s*outcome,\s*resource_type,\s*resource_id,\s*request_id/);
  assert.doesNotMatch(auditInsert.sql, /\baction\b|\btarget_type\b|\btarget_id\b/);
  const outboxInsert = executed.find((e) => e.sql.includes('INSERT INTO public.outbox_events'));
  assert.ok(outboxInsert);
  assert.match(outboxInsert.sql, /event_id,\s*event_type,\s*aggregate_id,\s*payload,\s*schema_version,\s*available_at,\s*attempt_count,\s*status/);
});
