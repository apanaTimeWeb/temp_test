// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-communication-whatsapp-templates (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-tests/fixtures/admin-communication-whatsapp-templates-8states.fixture.js';
import { createAdminCommunicationWhatsappTemplatesHarness } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-tests/harness/admin-communication-whatsapp-templates.harness.js';
import { mapAdminCommunicationWhatsappTemplatesListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-mappers/admin-communication-whatsapp-templates-rag.mapper.js';
import { AdminCommunicationWhatsappTemplatesRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-repositories/admin-communication-whatsapp-templates.repository.js';
import { AdminCommunicationWhatsappTemplatesService } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-services/admin-communication-whatsapp-templates.service.js';
import { AdminWhatsappTemplatesValidationException } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/admin-communication-whatsapp-templates.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminCommunicationWhatsappTemplates unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES).length, 8);
    assert.equal(ADMINCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminCommunicationWhatsappTemplatesHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminCommunicationWhatsappTemplatesListToRag(ADMINCOMMUNICATIONWHATSAPPTEMPLATES_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-communication-whatsapp-templates');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing or invalid libraryId and returns paginated meta with SQL tenant predicate', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '3' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminCommunicationWhatsappTemplatesRepository();
    const service = new AdminCommunicationWhatsappTemplatesService(mockDs, repo);

    await assert.rejects(
      () => service.listTemplates(undefined),
      AdminWhatsappTemplatesValidationException,
    );

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listTemplates(libraryId, 'Finance', 'AUTO_API_SINGLE', 2, 10, 'fee');
    assert.equal(res.meta?.total, 3);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
  });
});
