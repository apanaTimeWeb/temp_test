import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import { validateSync } from 'class-validator';

import { SUPERADMIN_SUPPORT_TICKETS_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-constants/superadmin-support-tickets-constants.js';
import { SuperadminSupportTicketCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-dto/superadmin-support-tickets-commands.dto.js';
import { SuperadminSupportTicketListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-dto/superadmin-support-tickets-query.dto.js';
import {
  SuperadminSupportTicketsConflictException,
  SuperadminSupportTicketsInternalException,
  SuperadminSupportTicketsNotFoundException,
  SuperadminSupportTicketsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-exceptions/superadmin-support-tickets-exceptions.js';
import { buildSupportTicketsRagContext } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-mappers/superadmin-support-tickets-rag.mapper.js';
import { mapSupportTicketsPgError } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-pg.helpers.js';
import {
  buildTicketFilterClause,
  escapeLikePattern,
  parseTicketJson,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-search.helpers.js';
import { SuperadminSupportTicketsSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-search.repository.js';
import { SuperadminSupportTicketsService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-services/superadmin-support-tickets.service.js';
import { STUB_SUPPORT_TICKETS_ACTOR } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-tests/fixtures/core-contracts.stub.js';
import { SUPPORT_TICKETS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-tests/fixtures/superadmin-support-tickets-mock-scenarios.js';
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
  assert.equal(created.ticket.slaBreach, false);

  const page1 = await service.list({ priority: 'Urgent', search: 'Invoice', page: 1, limit: 10 }, 'rag');
  assert.equal(page1.total, 1);
  assert.equal(page1.summary.total, 1);
  assert.equal(page1.summary.openCount, 1);
  assert.equal(page1.summary.slaBreachCount, 0);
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

test('support-tickets: enforces safe helpers, Rule 50 events, no soft-delete resurrection, PII-safe RAG, DTO validators, and 8-state catalog', async () => {
  for (const evt of Object.values(SUPERADMIN_SUPPORT_TICKETS_EVENTS)) {
    assert.match(evt, /^[A-Z][A-Z0-9_]{0,63}\.[A-Z][A-Z0-9_]{0,63}\.[A-Z][A-Z0-9_]{0,63}$/);
  }
  assert.equal(parseTicketJson('{corrupt'), undefined);
  assert.deepEqual(parseTicketJson('{"ok":true}'), { ok: true });
  assert.equal(escapeLikePattern('50%_\\x'), '50\\%\\_\\\\x');

  const clause = buildTicketFilterClause({ search: '100%_a', status: 'Open' });
  assert.match(clause.whereClause, /ESCAPE '\\'/);
  assert.equal(clause.params[1], '%100\\%\\_a%');

  assert.throws(() => mapSupportTicketsPgError({ code: '22P02' }, 'FB'), SuperadminSupportTicketsValidationException);
  assert.throws(() => mapSupportTicketsPgError({ code: '23505' }, 'FB'), SuperadminSupportTicketsConflictException);
  assert.throws(
    () => mapSupportTicketsPgError({ message: 'SECRET SQL' }, 'FB'),
    (e: unknown) => e instanceof SuperadminSupportTicketsInternalException && e.getResponse() !== 'SECRET SQL',
  );

  // Create conflict (no resurrection) & transition not-found (no resurrection)
  const sample: SupportTicketRecord = {
    id: 'TKT-001', libraryId: 'lib-1', tenantName: 'Nalanda', category: 'Billing', priority: 'High',
    subject: 'Billing issue', phone: '+919999999999', email: 'secret@nalanda.edu', contact: 'Owner',
    status: 'Open', assignedTo: 'agent-1', replies: 0, hasAttachment: false, slaBreach: false,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  };
  const txMock = {
    isInitialized: true,
    async transaction(fn: (tx: { query: (sql: string) => Promise<unknown[]> }) => Promise<void>) {
      await fn({ async query(sql: string) { assert.match(sql, /DO NOTHING RETURNING id|deleted_at IS NULL RETURNING id/); return []; } });
    },
  };
  const repo = new SuperadminSupportTicketsSearchRepository(txMock as never);
  await assert.rejects(() => repo.saveAsync(sample, 'create', STUB_SUPPORT_TICKETS_ACTOR), SuperadminSupportTicketsConflictException);
  await assert.rejects(() => repo.saveAsync(sample, 'transition', STUB_SUPPORT_TICKETS_ACTOR), SuperadminSupportTicketsNotFoundException);

  const rag = buildSupportTicketsRagContext([sample], 1);
  assert.doesNotMatch(rag.text, /\+919999999999/);
  assert.doesNotMatch(rag.text, /secret@nalanda\.edu/);
  assert.match(rag.text, /Nalanda/);

  const qDto = new SuperadminSupportTicketListQueryDto();
  qDto.page = 10001;
  assert.ok(validateSync(qDto).length > 0);
  const cDto = new SuperadminSupportTicketCreateDto();
  cDto.libraryId = 'lib-1';
  cDto.tenantName = 'Nalanda';
  cDto.subject = 'Valid ticket subject';
  assert.equal(validateSync(cDto).length, 0);

  assert.equal(Object.keys(SUPPORT_TICKETS_MOCK_SCENARIOS).length, 8);
});
