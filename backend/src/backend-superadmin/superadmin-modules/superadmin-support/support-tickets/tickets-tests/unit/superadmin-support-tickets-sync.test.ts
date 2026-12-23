// RESPONSIBILITY: Permanent unit tests for support-tickets two-way sync, fail-closed filtering, SLA metrics, lookup validation, and DTO bounds.
import 'reflect-metadata';
import assert from 'node:assert/strict';
import test from 'node:test';
import { validateSync } from 'class-validator';

import {
  SuperadminSupportTicketCreateDto,
  SuperadminSupportTicketTransitionDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-dto/superadmin-support-tickets-commands.dto.js';
import { SuperadminSupportTicketsValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-exceptions/superadmin-support-tickets-exceptions.js';
import {
  buildTenantSyncedMessages,
  computeSupportAvgFirstResponseMinutes,
  countSupportReplies,
  mapSaPriorityToAdminEnum,
  mapSaStatusToAdminEnum,
  normalizeSupportCategory,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-sync.helpers.js';
import {
  mirrorCreatedTicketToTenantTx,
  syncTransitionToTenantTx,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-tenant-sync.helpers.js';
import { SuperadminSupportTicketsService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-services/superadmin-support-tickets.service.js';
import type {
  SupportTicketRecord,
  SupportTicketsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

test('maps statuses, priorities, and raw categories canonically', () => {
  assert.equal(mapSaStatusToAdminEnum('Open'), 'OPEN');
  assert.equal(mapSaStatusToAdminEnum('Reopened'), 'OPEN');
  assert.equal(mapSaStatusToAdminEnum('In-Progress'), 'IN_PROGRESS');
  assert.equal(mapSaStatusToAdminEnum('Escalated'), 'IN_PROGRESS');
  assert.equal(mapSaStatusToAdminEnum('Resolved'), 'RESOLVED');
  assert.equal(mapSaStatusToAdminEnum('Closed'), 'CLOSED');

  assert.equal(mapSaPriorityToAdminEnum('Urgent'), 'URGENT');
  assert.equal(mapSaPriorityToAdminEnum('High'), 'HIGH');
  assert.equal(mapSaPriorityToAdminEnum('Medium'), 'MEDIUM');
  assert.equal(mapSaPriorityToAdminEnum('Low'), 'LOW');

  assert.equal(normalizeSupportCategory('TECHNICAL'), 'Technical issue');
  assert.equal(normalizeSupportCategory('billing'), 'Billing issue');
  assert.equal(normalizeSupportCategory('bug'), 'Bug report');
  assert.equal(normalizeSupportCategory('other'), 'Other');
  assert.equal(normalizeSupportCategory('general'), 'Other');
});

test('buildTenantSyncedMessages fails closed against internal notes, non-booleans, getters, and unknown roles', () => {
  const getterTrap = { id: 'g1', role: 'support_agent', text: 'Should be blocked' };
  Object.defineProperty(getterTrap, 'isInternalNote', {
    get() {
      throw new Error('GETTER_MUST_NOT_RUN');
    },
  });
  const safe = buildTenantSyncedMessages([
    { id: '1', sender: 'Admin', role: 'tenant_admin', timestamp: '2026-12-24T00:00:00Z', text: 'Help' },
    { id: '2', sender: 'Agent', role: 'support_agent', isInternalNote: false, timestamp: '2026-12-24T01:00:00Z', text: 'Public reply' },
    { id: '3', sender: 'Agent', role: 'support_agent', isInternalNote: true, text: 'Secret true' },
    { id: '4', sender: 'Agent', role: 'support_agent', isInternalNote: 'true', text: 'Secret string' },
    { id: '5', sender: 'Agent', role: 'support_agent', isInternalNote: 1, text: 'Secret numeric' },
    { id: '6', sender: 'Agent', role: 'support_agent', isInternalNote: 'yes', text: 'Secret yes' },
    { id: '7', sender: 'Bot', role: 'unknown_role', text: 'Bad role' },
    getterTrap,
  ]);
  assert.equal(safe.length, 2);
  assert.equal(countSupportReplies(safe), 1);
  assert.ok(!JSON.stringify(safe).includes('Secret'));
});

test('computeSupportAvgFirstResponseMinutes computes real durations and ignores non-ISO or internal messages', () => {
  assert.equal(computeSupportAvgFirstResponseMinutes([]), null);
  const avg = computeSupportAvgFirstResponseMinutes([
    {
      created_at: '2026-12-24T00:00:00.000Z',
      messages: [
        { role: 'support_agent', isInternalNote: true, timestamp: '2026-12-24T00:05:00.000Z', text: 'Internal' },
        { role: 'support_agent', timestamp: 'Just now', text: 'Bad ts' },
        { role: 'support_agent', timestamp: '2026-12-24T01:00:00.000Z', text: 'First public reply' },
        { role: 'support_agent', timestamp: '2026-12-24T03:00:00.000Z', text: 'Second reply' },
      ],
    },
    {
      created_at: '2026-12-24T00:00:00.000Z',
      messages: [{ role: 'support_agent', timestamp: '2026-12-24T00:30:00.000Z', text: 'Fast reply' }],
    },
  ]);
  assert.equal(avg, 45);
});

test('syncTransitionToTenantTx and mirrorCreatedTicketToTenantTx guard non-UUIDs and never leak internal notes', async () => {
  const calls: Array<{ sql: string; params?: unknown[] }> = [];
  const tx = {
    async query(sql: string, params?: unknown[]) {
      calls.push({ sql, params });
      return sql.includes('FROM public.branches') ? [{ id: '22222222-2222-4222-8222-222222222222' }] : [];
    },
  };
  const nonUuid: SupportTicketRecord = {
    id: 'TKT-LEGACY', libraryId: 'legacy-slug', tenantName: 'Demo', category: 'Other', priority: 'Low',
    subject: 'Legacy', status: 'Open', assignedTo: 'Unassigned', replies: 0, hasAttachment: false,
    slaBreach: false, createdAt: '2026-12-24T00:00:00Z', updatedAt: '2026-12-24T00:00:00Z',
  };
  await syncTransitionToTenantTx(tx, nonUuid);
  await mirrorCreatedTicketToTenantTx(tx, nonUuid);
  assert.equal(calls.length, 0);

  const uuidRec: SupportTicketRecord = {
    ...nonUuid,
    id: '11111111-1111-4111-8111-111111111111',
    libraryId: '33333333-3333-4333-8333-333333333333',
    status: 'Resolved',
    priority: 'Urgent',
    resolutionNotes: 'Resolved cleanly',
    messages: [
      { id: '1', sender: 'Agent', role: 'support_agent', text: 'Public note', timestamp: '2026-12-24T00:10:00Z' },
      { id: '2', sender: 'Agent', role: 'support_agent', isInternalNote: true, text: 'INTERNAL_SECRET', timestamp: '2026-12-24T00:11:00Z' },
    ],
  };
  await mirrorCreatedTicketToTenantTx(tx, uuidRec);
  await syncTransitionToTenantTx(tx, uuidRec);
  assert.equal(calls.length, 3);
  assert.ok(!JSON.stringify(calls).includes('INTERNAL_SECRET'));
  assert.equal(calls[2]?.params?.[1], 'RESOLVED');
  assert.equal(calls[2]?.params?.[2], 'URGENT');
  assert.equal(calls[2]?.params?.[4], 1);
});

test('validates library lookup search length and command DTO max lengths', async () => {
  const repo: SupportTicketsRepositoryPort = {
    async findPageAsync() { throw new Error('unused'); },
    async findByIdAsync() { return null; },
    async saveAsync(r) { return r; },
    async listLibrariesAsync(search) { return search ? [{ id: '1', code: 'C1', name: search, city: 'Patna', ownerName: null, contactEmail: null, contactPhone: null, status: 'ACTIVE' }] : []; },
    async listAgentsAsync() { return [{ id: 'a1', displayName: 'Owner', email: 'o@x.com', roleName: 'superadmin' }]; },
  };
  const service = new SuperadminSupportTicketsService(repo);
  await assert.rejects(() => service.listLibraries('x'.repeat(121)), SuperadminSupportTicketsValidationException);
  assert.equal((await service.listLibraries('Central')).items.length, 1);
  assert.equal((await service.listAgents()).items[0]?.displayName, 'Owner');

  const createDto = new SuperadminSupportTicketCreateDto();
  createDto.libraryId = 'lib-1';
  createDto.tenantName = 'Demo';
  createDto.subject = 'Valid';
  createDto.email = 'a'.repeat(255);
  createDto.phone = '1'.repeat(25);
  createDto.desc = 'd'.repeat(5001);
  const createErrs = validateSync(createDto).map((e) => e.property);
  assert.ok(createErrs.includes('email') && createErrs.includes('phone') && createErrs.includes('desc'));

  const transDto = new SuperadminSupportTicketTransitionDto();
  transDto.status = 'Open';
  transDto.resolutionNotes = 'r'.repeat(4001);
  assert.ok(validateSync(transDto).some((e) => e.property === 'resolutionNotes'));
});
