// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-communication-notification-center (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINCOMMUNICATIONNOTIFICATIONCENTER_8_STATES } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-tests/fixtures/admin-communication-notification-center-8states.fixture.js';
import { createAdminCommunicationNotificationCenterHarness } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-tests/harness/admin-communication-notification-center.harness.js';
import { mapAdminCommunicationNotificationCenterListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-mappers/admin-communication-notification-center-rag.mapper.js';
import { AdminCommunicationNotificationCenterRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-repositories/admin-communication-notification-center.repository.js';
import { AdminCommunicationNotificationCenterService } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-services/admin-communication-notification-center.service.js';
import { AdminNotificationCenterValidationException } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-exceptions/admin-communication-notification-center.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminCommunicationNotificationCenter unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINCOMMUNICATIONNOTIFICATIONCENTER_8_STATES).length, 8);
    assert.equal(ADMINCOMMUNICATIONNOTIFICATIONCENTER_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminCommunicationNotificationCenterHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminCommunicationNotificationCenterListToRag(ADMINCOMMUNICATIONNOTIFICATIONCENTER_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-communication-notification-center');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing or invalid libraryId and returns paginated meta with SQL tenant predicate', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '1' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminCommunicationNotificationCenterRepository();
    const service = new AdminCommunicationNotificationCenterService(mockDs, repo);

    await assert.rejects(
      () => service.listNotifications(undefined),
      AdminNotificationCenterValidationException,
    );

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listNotifications(libraryId, undefined, undefined, undefined, 'true', 2, 10, 'overdue');
    assert.equal(res.meta?.total, 1);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
  });
});
