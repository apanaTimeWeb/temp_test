// RESPONSIBILITY: Behavioral unit tests for superadmin-support-tickets.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSupportTicketsService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-services/superadmin-support-tickets.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: [
    'superadmin.support.tickets.view',
    'superadmin.support.tickets.create',
    'superadmin.support.tickets.update',
  ],
} as const;

test('support-tickets creates, transitions, escalates, and emits RAG queue', async () => {
  const service = new SuperadminSupportTicketsService();
  service.seed([]);

  const ticket = await service.create(SUPERADMIN_ACTOR, {
    libraryId: 'lib-1',
    tenantName: 'Takshila Central Library',
    category: 'Billing issue',
    priority: 'Urgent',
    subject: 'Razorpay webhook signature mismatch',
  });
  assert.equal(ticket.status, 'Open');

  const escalated = await service.transition(SUPERADMIN_ACTOR, ticket.id, {
    status: 'Escalated',
    escalatedTo: 'Billing Operations Lead',
    resolutionNotes: 'Assigned to billing ops',
  });
  assert.equal(escalated.status, 'Escalated');

  const rag = await service.list(SUPERADMIN_ACTOR, undefined, 'rag');
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /Razorpay webhook signature mismatch/);
});

test('support-tickets throws not-found and rejects unauthorized actor', async () => {
  const service = new SuperadminSupportTicketsService();
  service.seed([]);

  await assert.rejects(
    () => service.transition(SUPERADMIN_ACTOR, 'missing-ticket', { status: 'Resolved' }),
    /was not found/i,
  );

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

test('support-tickets fails closed when DataSource is uninitialized and repository is unseeded', async () => {
  const service = new SuperadminSupportTicketsService();
  await assert.rejects(() => service.list(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});
