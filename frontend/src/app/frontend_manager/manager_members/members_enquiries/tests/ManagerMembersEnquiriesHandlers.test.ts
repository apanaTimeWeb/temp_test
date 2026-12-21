import {
  createManagerEnquiriesEnquiry,
  createManagerEnquiriesEnquiryFollowUp,
  deleteManagerEnquiriesBulk,
  fetchManagerEnquiriesBranchInfo,
  fetchManagerEnquiriesEnquiryById,
  fetchManagerMembersEnquiries,
  updateManagerEnquiriesEnquiryStatus,
} from '@/app/frontend_manager/manager_members/members_enquiries/api/manager_members_enquiries.api';
import { createManagerMembersEnquiriesHandlers } from '@/app/frontend_manager/manager_members/members_enquiries/mocks/manager_members_enquiries_handlers/ManagerMembersEnquiriesHandlers';
import {
  formatEnquiriesLocalIsoDate,
  resolveEnquiriesErrorKey,
} from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesFormatting';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();

describe('ManagerMembersEnquiries MSW handlers', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('serves populated and empty enquiry lists, detail, and branch info', async () => {
    server.use(...createManagerMembersEnquiriesHandlers('populated'));
    const list = await fetchManagerMembersEnquiries();
    expect(list.length).toBeGreaterThan(0);

    const detail = await fetchManagerEnquiriesEnquiryById('11111111-1111-4111-8111-111111111111');
    expect(detail.id).toBe('11111111-1111-4111-8111-111111111111');

    const branch = await fetchManagerEnquiriesBranchInfo();
    expect(branch.success).toBe(true);

    server.use(...createManagerMembersEnquiriesHandlers('empty'));
    const empty = await fetchManagerMembersEnquiries();
    expect(empty).toEqual([]);
  });

  it('propagates 500, 401, and 504 failures', async () => {
    server.use(...createManagerMembersEnquiriesHandlers('serverError'));
    await expect(fetchManagerMembersEnquiries()).rejects.toMatchObject({ statusCode: 500 });

    server.use(...createManagerMembersEnquiriesHandlers('unauthorized'));
    await expect(fetchManagerMembersEnquiries()).rejects.toMatchObject({ statusCode: 401 });

    server.use(...createManagerMembersEnquiriesHandlers('timeout'));
    await expect(fetchManagerMembersEnquiries()).rejects.toMatchObject({ statusCode: 504 });
  });

  it('forwards caller Idempotency-Key on create, follow-up, status, and bulk-delete mutations', async () => {
    const receivedKeys: string[] = [];
    const onRequest = ({ request }: { request: Request }) => {
      if (request.method === 'POST' || request.method === 'PATCH' || request.method === 'DELETE') {
        receivedKeys.push(request.headers.get('Idempotency-Key') ?? '');
      }
    };
    server.events.on('request:start', onRequest);
    try {
      server.use(...createManagerMembersEnquiriesHandlers('populated'));

      await createManagerEnquiriesEnquiry({ name: 'Anil Kumar', phone: '9876543210' }, '11111111-1111-4111-8111-111111111111');
      await createManagerEnquiriesEnquiryFollowUp(
        '11111111-1111-4111-8111-111111111119',
        { date: '2026-12-20', remark: 'Callback confirmed' },
        '11111111-1111-4111-8111-111111111112',
      );
      await updateManagerEnquiriesEnquiryStatus(
        '11111111-1111-4111-8111-111111111119',
        'Visited',
        undefined,
        '11111111-1111-4111-8111-111111111113',
      );
      const del = await deleteManagerEnquiriesBulk(['11111111-1111-4111-8111-111111111119'], '11111111-1111-4111-8111-111111111114');
      expect(del.count).toBe(1);

      expect(Array.from(new Set(receivedKeys))).toEqual([
        '11111111-1111-4111-8111-111111111111',
        '11111111-1111-4111-8111-111111111112',
        '11111111-1111-4111-8111-111111111113',
        '11111111-1111-4111-8111-111111111114',
      ]);
    } finally {
      server.events.removeListener('request:start', onRequest);
    }
  });

  it('formats local ISO dates and maps backend status/error codes to localized keys', () => {
    expect(formatEnquiriesLocalIsoDate(new Date(2026, 11, 21, 0, 30))).toBe('2026-12-21');
    expect(resolveEnquiriesErrorKey(401, undefined, 'LOAD_FAILED')).toBe('UNAUTHORIZED');
    expect(resolveEnquiriesErrorKey(403, 'MANAGER.ENQUIRIES.FORBIDDEN', 'UPDATE_FAILED')).toBe('FORBIDDEN');
    expect(resolveEnquiriesErrorKey(404, 'MANAGER.ENQUIRIES.NOT_FOUND', 'DELETE_FAILED')).toBe('NOT_FOUND');
    expect(resolveEnquiriesErrorKey(409, undefined, 'CREATE_FAILED')).toBe('CONFLICT');
    expect(resolveEnquiriesErrorKey(429, undefined, 'LOAD_FAILED')).toBe('RATE_LIMITED');
    expect(resolveEnquiriesErrorKey(503, 'MANAGER.ENQUIRIES.DATABASE_UNAVAILABLE', 'LOAD_FAILED')).toBe('SERVER_ERROR');
    expect(resolveEnquiriesErrorKey(400, 'MANAGER.ENQUIRIES.VALIDATION_FAILED', 'CREATE_FAILED')).toBe('CREATE_FAILED');
  });
});
