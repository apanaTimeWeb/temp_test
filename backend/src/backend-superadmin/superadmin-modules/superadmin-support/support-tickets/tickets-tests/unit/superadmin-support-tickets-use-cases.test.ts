// RESPONSIBILITY: Superadmin module artifact for superadmin-support-tickets-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSupportTicketsService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-services/superadmin-support-tickets.service.js';

test('support-tickets creates, transitions, escalates, and emits RAG queue', async () => {
  const service = new SuperadminSupportTicketsService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: [
      'superadmin.support.tickets.view',
      'superadmin.support.tickets.create',
      'superadmin.support.tickets.update',
    ],
  };

  const ticket = await service.create(actor, {
    libraryId: 'lib-1',
    tenantName: 'Takshila Central Library',
    category: 'Billing issue',
    priority: 'Urgent',
    subject: 'Razorpay webhook signature mismatch',
  });
  assert.equal(ticket.status, 'Open');

  const escalated = await service.transition(actor, ticket.id, {
    status: 'Escalated',
    escalatedTo: 'Billing Operations Lead',
    resolutionNotes: 'Assigned to billing ops',
  });
  assert.equal(escalated.status, 'Escalated');

  const rag = await service.list(actor, undefined, 'rag');
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /Razorpay webhook signature mismatch/);
});
