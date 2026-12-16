// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-communication-complaints (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import type { DataSource, EntityManager } from 'typeorm';

import { AdminCommunicationComplaintsValidationException } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-exceptions/admin-communication-complaints.exceptions.js';
import { AdminCommunicationComplaintsRepository } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-repositories/admin-communication-complaints.repository.js';
import { AdminCommunicationComplaintsService } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-services/admin-communication-complaints.service.js';
import { ADMINCOMMUNICATIONCOMPLAINTS_8_STATES } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-tests/fixtures/admin-communication-complaints-8states.fixture.js';
import { createAdminCommunicationComplaintsHarness } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-tests/harness/admin-communication-complaints.harness.js';
import { mapAdminCommunicationComplaintsListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-mappers/admin-communication-complaints-rag.mapper.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';

describe('AdminCommunicationComplaints unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINCOMMUNICATIONCOMPLAINTS_8_STATES).length, 8);
    assert.equal(ADMINCOMMUNICATIONCOMPLAINTS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminCommunicationComplaintsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminCommunicationComplaintsListToRag(ADMINCOMMUNICATIONCOMPLAINTS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-communication-complaints');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on invalid libraryId and returns paginated complaints with tenant predicates', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 18 }];
        return [];
      },
    } as unknown as EntityManager;

    const ds = { isInitialized: true, manager } as unknown as DataSource;
    const service = new AdminCommunicationComplaintsService(ds, new AdminCommunicationComplaintsRepository());

    await assert.rejects(
      () => service.listComplaints(undefined),
      (err: unknown) => err instanceof AdminCommunicationComplaintsValidationException,
    );

    const res = await service.listComplaints(LIBRARY_ID, BRANCH_ID, 'OPEN', 'HIGH', 'true', 2, 10, 'WiFi');
    assert.equal(res.meta?.total, 18);
    assert.equal(res.meta?.totalPages, 2);
    assert.equal(res.meta?.hasNextPage, false);
    assert.equal(res.meta?.hasPrevPage, true);
    assert.equal(calls[0]?.params?.[0], LIBRARY_ID);
    assert.equal(calls[0]?.params?.[1], BRANCH_ID);
    assert.ok(calls[0]?.sql.includes('student_name'));

    const writeManager = {
      query: async (sql: string, params?: unknown[]) => {
        if (sql.includes('SELECT id FROM public.branches')) return [{ id: BRANCH_ID }];
        return [
          {
            id: '44444444-4444-4444-8444-444444444444',
            library_id: LIBRARY_ID,
            branch_id: BRANCH_ID,
            branch_name: 'Main Center',
            member_id: null,
            anonymous: Boolean(params?.[3]),
            subject: 'AC Issue',
            description: 'Filter needs cleaning',
            status: 'OPEN',
            priority: 'URGENT',
            category: null,
            is_escalated_to_hq: false,
            seat_number: null,
            student_name: params?.[9] ?? null,
            student_phone: params?.[10] ?? null,
            resolved_by: null,
            resolved_date: null,
            resolved_note: null,
            created_at: '2026-12-15T10:00:00.000Z',
            updated_at: '2026-12-15T10:00:00.000Z',
          },
        ];
      },
    } as unknown as EntityManager;
    const writeService = new AdminCommunicationComplaintsService({ isInitialized: true, manager: writeManager } as unknown as DataSource, new AdminCommunicationComplaintsRepository());
    const created = await writeService.createComplaint(LIBRARY_ID, {
      branchId: BRANCH_ID,
      subject: 'AC Issue',
      description: 'Filter needs cleaning',
      priority: 'URGENT',
      studentName: 'Rahul Sharma',
      anonymous: false,
    });
    assert.equal(created.data.branchName, 'Main Center');
    assert.equal(created.data.studentName, 'Rahul Sharma');
  });

});
