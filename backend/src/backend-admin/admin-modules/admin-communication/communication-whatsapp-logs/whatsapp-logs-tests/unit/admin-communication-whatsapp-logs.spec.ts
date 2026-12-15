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
    const res = await service.listLogs(libraryId, undefined, 'SENT', 'fee_reminder', 2, 15, '98765', 'auto_api_single', '2026-01-01', '2026-12-31');
    assert.equal(res.meta?.total, 2);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 15);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
    assert.equal(queries[0]?.sql.includes('LEFT JOIN public.admin_members m'), true);
    assert.equal(queries[0]?.sql.includes('dispatch_mode'), true);
  });

  it('creates logs inside transaction with branchName/studentName and clears error on retry', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const logId = '33333333-3333-4333-8333-333333333333';
    const row = {
      id: logId,
      library_id: libraryId,
      branch_id: branchId,
      branch_name: 'Karol Bagh Central',
      member_id: null,
      student_name: 'Amit Verma',
      template_id: null,
      recipient_phone: '+919876543210',
      status: 'FAILED',
      message_type: 'fee_reminder',
      dispatch_mode: 'auto_api_single',
      message_content: 'Please pay your due fee',
      error_message: 'Not registered',
      provider_message_id: null,
      created_at: '2026-06-01T10:00:00.000Z',
      updated_at: '2026-06-01T10:00:00.000Z',
    };
    let txCount = 0;
    const manager = {
      query: async (sql: string) => {
        if (sql.includes('INSERT INTO public.admin_whatsapp_logs')) return [row];
        if (sql.includes('UPDATE public.admin_whatsapp_logs')) return [{ ...row, status: 'SENT', error_message: null }];
        if (sql.includes('SELECT id FROM public.branches')) return [{ id: branchId }];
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
    const service = new AdminCommunicationWhatsappLogsService(ds, new AdminCommunicationWhatsappLogsRepository());

    const created = await service.createLog(libraryId, {
      branchId,
      recipientPhone: '+919876543210',
      status: 'FAILED',
      messageType: 'fee_reminder',
      dispatchMode: 'auto_api_single',
      messageContent: 'Please pay your due fee',
    });
    assert.equal(created.data.branchName, 'Karol Bagh Central');
    assert.equal(created.data.studentName, 'Amit Verma');
    assert.equal(txCount, 1);

    const retried = await service.updateStatus(libraryId, logId, { status: 'SENT' }, branchId);
    assert.equal(retried.data.status, 'SENT');
    assert.equal(retried.data.errorMessage, null);
  });
});
