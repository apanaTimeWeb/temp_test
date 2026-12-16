// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-settings-support (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSETTINGSSUPPORT_8_STATES } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-tests/fixtures/admin-settings-support-8states.fixture.js';
import { createAdminSettingsSupportHarness } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-tests/harness/admin-settings-support.harness.js';
import { mapAdminSettingsSupportListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support-rag.mapper.js';
import { AdminSettingsSupportReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-read.repository.js';
import { AdminSettingsSupportWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-write.repository.js';
import { AdminSettingsSupportService } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-services/admin-settings-support.service.js';
import {
  AdminSettingsSupportNotFoundException,
  AdminSettingsSupportValidationException,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-exceptions/admin-settings-support.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const TICKET_ID = '33333333-3333-4333-8333-333333333333';

describe('AdminSettingsSupport unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSETTINGSSUPPORT_8_STATES).length, 8);
    assert.equal(ADMINSETTINGSSUPPORT_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminSettingsSupportHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminSettingsSupportListToRag(ADMINSETTINGSSUPPORT_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-settings-support');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('listTickets and getTicket enforce UUID/pagination validation and not-found', async () => {
    const readRepo = {
      listByLibraryId: async () => ({ items: [], total: 0 }),
      findById: async () => null,
    } as unknown as AdminSettingsSupportReadRepository;
    const writeRepo = {} as AdminSettingsSupportWriteRepository;
    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const service = new AdminSettingsSupportService(ds, readRepo, writeRepo);

    await assert.rejects(() => service.listTickets('bad'), AdminSettingsSupportValidationException);
    await assert.rejects(() => service.listTickets(LIB_ID, BRANCH_ID, { page: 0 }), AdminSettingsSupportValidationException);

    const listed = await service.listTickets(LIB_ID, BRANCH_ID, { page: 1, limit: 25 });
    assert.equal(listed.success, true);
    assert.equal(listed.meta?.total, 0);
    assert.equal(listed.meta?.limit, 25);

    await assert.rejects(() => service.getTicket(LIB_ID, TICKET_ID, BRANCH_ID), AdminSettingsSupportNotFoundException);
  });

  it('createTicket rejects blank subject/description, checks branch ownership, and creates ticket', async () => {
    let branchOk = false;
    const readRepo = {
      branchExists: async () => branchOk,
    } as unknown as AdminSettingsSupportReadRepository;
    const writeRepo = {
      createTicket: async (_m: EntityManager, input: Record<string, unknown>) => ({
        id: TICKET_ID,
        ...input,
        ticketCode: 'SUP-12345',
        status: 'OPEN',
        repliesCount: 0,
        superadminTicketId: null,
        createdAt: new Date().toISOString(),
      }),
    } as unknown as AdminSettingsSupportWriteRepository;
    const ds = {
      isInitialized: true,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager),
    } as unknown as DataSource;
    const service = new AdminSettingsSupportService(ds, readRepo, writeRepo);

    await assert.rejects(
      () => service.createTicket(LIB_ID, { branchId: BRANCH_ID, category: 'bug', subject: '   ', description: 'Valid description' }),
      AdminSettingsSupportValidationException,
    );
    await assert.rejects(
      () => service.createTicket(LIB_ID, { branchId: BRANCH_ID, category: 'bug', subject: 'Sync issue', description: 'Valid description' }),
      AdminSettingsSupportNotFoundException,
    );

    branchOk = true;
    let capturedActorId: string | undefined;
    (writeRepo as unknown as { createTicket: (m: EntityManager, input: Record<string, unknown>) => Promise<unknown> }).createTicket = async (
      _m: EntityManager,
      input: Record<string, unknown>,
    ) => {
      capturedActorId = input.actorId as string | undefined;
      return {
        id: TICKET_ID,
        ...input,
        ticketCode: 'SUP-12345',
        status: 'OPEN',
        repliesCount: 0,
        superadminTicketId: null,
        createdAt: new Date().toISOString(),
      };
    };

    const created = await service.createTicket(
      LIB_ID,
      {
        branchId: BRANCH_ID,
        category: 'bug',
        subject: 'Sync issue',
        description: 'Valid description',
      },
      '44444444-4444-4444-8444-444444444444',
    );
    assert.equal(created.success, true);
    assert.equal(created.data.ticketCode, 'SUP-12345');
    assert.equal(capturedActorId, '44444444-4444-4444-8444-444444444444');
  });

  it('redacts extended PII fields and prioritizes subject/ticketCode in RAG title', () => {
    const rag = mapAdminSettingsSupportListToRag([
      {
        id: TICKET_ID,
        ticketCode: 'SUP-90012',
        subject: 'Gate scanner offline',
        contactEmail: 'admin@library.test',
        ipAddress: '10.0.0.12',
        status: 'OPEN',
      },
    ]) as Array<{ title: string; metadata: Record<string, unknown> }>;

    assert.equal(rag[0].title, 'Gate scanner offline');
    assert.equal('contactEmail' in rag[0].metadata, false);
    assert.equal('ipAddress' in rag[0].metadata, false);
    assert.equal(rag[0].metadata.ticketCode, 'SUP-90012');
  });
});
