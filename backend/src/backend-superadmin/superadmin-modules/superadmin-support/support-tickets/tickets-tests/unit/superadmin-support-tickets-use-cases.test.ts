import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSupportTicketsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-exceptions/superadmin-support-tickets-exceptions.js';
import { SuperadminSupportTicketsSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-search.repository.js';
import { SuperadminSupportTicketsService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-services/superadmin-support-tickets.service.js';
import type {
  SupportTicketRecord,
  SupportTicketsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

function createRepositoryDouble(initial: SupportTicketRecord[] = []): {
  repo: SupportTicketsRepositoryPort;
  auditOps: string[];
} {
  const store = new Map<string, SupportTicketRecord>(initial.map((item) => [item.id, item]));
  const auditOps: string[] = [];

  const repo: SupportTicketsRepositoryPort = {
    async findPageAsync(query) {
      const all = Array.from(store.values());
      const filtered = all.filter((item) => {
        if (query.status && query.status.toLowerCase() !== 'all' && item.status.toLowerCase() !== query.status.toLowerCase()) {
          return false;
        }
        if (query.priority && query.priority.toLowerCase() !== 'all' && item.priority.toLowerCase() !== query.priority.toLowerCase()) {
          return false;
        }
        if (query.category && query.category.toLowerCase() !== 'all' && item.category.toLowerCase() !== query.category.toLowerCase()) {
          return false;
        }
        if (query.search) {
          const needle = query.search.toLowerCase();
          return (
            item.id.toLowerCase().includes(needle) ||
            item.subject.toLowerCase().includes(needle) ||
            item.tenantName.toLowerCase().includes(needle) ||
            item.assignedTo.toLowerCase().includes(needle)
          );
        }
        return true;
      });
      const offset = (query.page - 1) * query.limit;
      const items = filtered.slice(offset, offset + query.limit);
      return {
        items,
        total: filtered.length,
        page: query.page,
        limit: query.limit,
        summary: {
          total: all.length,
          openCount: all.filter((item) => ['Open', 'In-Progress', 'Escalated', 'Reopened'].includes(item.status)).length,
          slaBreachCount: all.filter((item) => item.slaBreach).length,
          resolvedCount: all.filter((item) => item.status === 'Resolved' || item.status === 'Closed').length,
        },
      };
    },
    async findByIdAsync(id) {
      return store.get(id) ?? null;
    },
    async saveAsync(record, operation, auditMeta) {
      store.set(record.id, record);
      auditOps.push(`${operation}:${auditMeta.actorId}`);
      return record;
    },
  };

  return { repo, auditOps };
}

test('support-tickets: fail-closed repository throws when DataSource is not initialized', async () => {
  const repo = new SuperadminSupportTicketsSearchRepository(undefined);
  await assert.rejects(
    () => repo.findPageAsync({ page: 1, limit: 10 }),
    (err: unknown) => err instanceof SuperadminSupportTicketsInternalException,
  );
  await assert.rejects(
    () => repo.findByIdAsync('TKT-101'),
    (err: unknown) => err instanceof SuperadminSupportTicketsInternalException,
  );
});

test('support-tickets: create, filter/paginate, and transition support tickets cleanly', async () => {
  const { repo, auditOps } = createRepositoryDouble();
  const service = new SuperadminSupportTicketsService(repo);
  const auditMeta = { actorId: 'superadmin-1', roleId: 'SUPERADMIN', requestId: undefined, ipAddress: null };

  const created = await service.create(
    {
      libraryId: 'lib-1',
      tenantName: 'Central Knowledge Hub',
      category: 'Billing issue',
      priority: 'Urgent',
      subject: 'Invoice mismatch after plan upgrade',
      desc: 'Plan invoice still reflects Starter pricing.',
    },
    auditMeta,
  );

  assert.equal(created.auditAction, 'CREATE_TICKET');
  assert.equal(created.ticket.status, 'Open');
  assert.equal(created.ticket.slaBreach, true);

  const page1 = await service.list({ priority: 'Urgent', search: 'Invoice', page: 1, limit: 10 }, 'rag');
  assert.equal(page1.total, 1);
  assert.equal(page1.summary.total, 1);
  assert.equal(page1.summary.openCount, 1);
  assert.equal(page1.summary.slaBreachCount, 1);
  assert.ok(page1.ragContext?.text.includes('Central Knowledge Hub'));

  const transitioned = await service.transition(
    created.ticket.id,
    {
      status: 'Resolved',
      assignedTo: 'ops-lead-1',
      resolutionNotes: 'Recalculated prorated invoice.',
    },
    auditMeta,
  );

  assert.equal(transitioned.auditAction, 'TRANSITION_TICKET');
  assert.equal(transitioned.ticket.status, 'Resolved');
  assert.equal(transitioned.ticket.assignedTo, 'ops-lead-1');
  assert.deepEqual(auditOps, ['create:superadmin-1', 'transition:superadmin-1']);
});
