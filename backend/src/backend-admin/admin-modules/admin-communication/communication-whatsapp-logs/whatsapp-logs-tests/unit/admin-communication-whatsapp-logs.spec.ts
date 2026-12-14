// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-communication-whatsapp-logs (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINCOMMUNICATIONWHATSAPPLOGS_8_STATES } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-tests/fixtures/admin-communication-whatsapp-logs-8states.fixture.js';
import { createAdminCommunicationWhatsappLogsHarness } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-tests/harness/admin-communication-whatsapp-logs.harness.js';
import { mapAdminCommunicationWhatsappLogsListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-mappers/admin-communication-whatsapp-logs-rag.mapper.js';
import { AdminCommunicationWhatsappLogsRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-repositories/admin-communication-whatsapp-logs.repository.js';
import { AdminCommunicationWhatsappLogsService } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-services/admin-communication-whatsapp-logs.service.js';
import { AdminWhatsappLogsValidationException } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-exceptions/admin-communication-whatsapp-logs.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminCommunicationWhatsappLogs unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINCOMMUNICATIONWHATSAPPLOGS_8_STATES).length, 8);
    assert.equal(ADMINCOMMUNICATIONWHATSAPPLOGS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminCommunicationWhatsappLogsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminCommunicationWhatsappLogsListToRag(ADMINCOMMUNICATIONWHATSAPPLOGS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-communication-whatsapp-logs');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing or invalid libraryId and returns paginated meta with SQL tenant predicate', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '2' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminCommunicationWhatsappLogsRepository();
    const service = new AdminCommunicationWhatsappLogsService(mockDs, repo);

    await assert.rejects(
      () => service.listLogs(undefined),
      AdminWhatsappLogsValidationException,
    );

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listLogs(libraryId, undefined, 'SENT', 'fee_reminder', 2, 15, '98765');
    assert.equal(res.meta?.total, 2);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 15);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
  });
});
