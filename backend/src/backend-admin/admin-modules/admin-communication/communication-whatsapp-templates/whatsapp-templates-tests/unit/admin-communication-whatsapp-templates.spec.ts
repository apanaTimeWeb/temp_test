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

  it('creates inside transaction, updates dispatchMode, and soft-deletes WhatsApp templates', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const tplId = '33333333-3333-4333-8333-333333333333';
    const row = {
      id: tplId,
      library_id: libraryId,
      template_key: 'fee_reminder',
      title: 'Monthly Fee Reminder',
      category: 'Finance',
      icon: '💬',
      body: 'Hi {name}, please clear ₹{amount}.',
      trigger_event: '3 days before due date',
      dispatch_mode: 'AUTO_API_SINGLE',
      created_at: '2026-06-01T10:00:00.000Z',
      updated_at: '2026-06-01T10:00:00.000Z',
    };
    let txCount = 0;
    const manager = {
      query: async (sql: string) => {
        if (sql.includes('LOWER(template_key)')) return [];
        if (sql.includes('INSERT INTO public.admin_whatsapp_templates')) return [row];
        if (sql.includes('SET updated_at = NOW(), revision = revision + 1')) {
          return [{ ...row, dispatch_mode: 'MANUAL_FREE_WEB' }];
        }
        if (sql.includes('SET deleted_at = NOW()')) return [{ id: tplId }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = {
      isInitialized: true,
      manager,
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => {
        txCount += 1;
        return cb(manager);
      },
    } as unknown as DataSource;
    const service = new AdminCommunicationWhatsappTemplatesService(ds, new AdminCommunicationWhatsappTemplatesRepository());

    const created = await service.createTemplate(libraryId, {
      templateKey: 'fee_reminder',
      title: 'Monthly Fee Reminder',
      category: 'Finance',
      body: 'Hi {name}, please clear ₹{amount}.',
      dispatchMode: 'AUTO_API_SINGLE',
    });
    assert.equal(created.data.dispatchMode, 'AUTO_API_SINGLE');
    assert.equal(txCount, 1);

    const updated = await service.updateTemplate(libraryId, tplId, { dispatchMode: 'MANUAL_FREE_WEB' });
    assert.equal(updated.data.dispatchMode, 'MANUAL_FREE_WEB');

    const deleted = await service.deleteTemplate(libraryId, tplId);
    assert.equal(deleted.data.id, tplId);
  });
});
