import {
  createManagerEnquiriesEnquiry,
  createManagerEnquiriesEnquiryFollowUp,
  deleteManagerEnquiriesBulk,
  fetchManagerEnquiriesEnquiryById,
  fetchManagerMembersEnquiries,
  updateManagerEnquiriesEnquiryStatus,
} from '@/app/frontend_manager/manager_members/members_enquiries/api/manager_members_enquiries.api';
import { MANAGER_MEMBERS_ENQUIRIES_API } from '@/app/frontend_manager/manager_members/members_enquiries/config/manager_members_enquiries.url_config';
import { getManagerEnquiriesMockEnquiries,getManagerEnquiriesMockEnquiry } from '@/app/frontend_manager/manager_members/members_enquiries/mocks/manager_members_enquiries_fixtures/ManagerMembersEnquiriesFixtures';
import { managerCrmEnquiryResponseSchema,managerCrmNormalizedEnquirySchema } from '@/app/frontend_manager/manager_members/members_enquiries/schemas/ManagerMembersEnquiriesSchema';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { beforeEach,describe,expect,it,vi } from 'vitest';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: vi.fn() };
});
const managerCrmApiFetchMock = vi.mocked(apiFetch as (...args: Parameters<typeof apiFetch>) => Promise<ApiResponse<unknown>>);

describe('CRM mock read contract', () => {
  it('keeps the mock list response compatible with the read API parser', () => {
    expect(managerCrmEnquiryResponseSchema.safeParse(getManagerEnquiriesMockEnquiries()).success).toBe(true);
  });

  it('keeps the mock detail response compatible with the normalized response schema', () => {
    const enquiryId = getManagerEnquiriesMockEnquiries()[0]?.id;
    expect(enquiryId).toBeDefined();
    if (!enquiryId) return;
    expect(managerCrmNormalizedEnquirySchema.safeParse(getManagerEnquiriesMockEnquiry(enquiryId)).success).toBe(true);
  });
});

describe('CRM read API success paths', () => {
  beforeEach(() => vi.resetAllMocks());
  it('fetches and normalizes the list response', async () => {
    managerCrmApiFetchMock.mockResolvedValueOnce({ success: true, message: 'ok', data: getManagerEnquiriesMockEnquiries(), requestId: 'test-list' });
    const result = await fetchManagerMembersEnquiries();
    expect(result.length).toBeGreaterThan(0);
    expect(managerCrmApiFetchMock).toHaveBeenCalledWith(MANAGER_MEMBERS_ENQUIRIES_API.LIST);
    expect(result[0].name).toBe(getManagerEnquiriesMockEnquiries()[0].name);
  });
  it('fetches and normalizes a detail response for the selected resource ID', async () => {
    const source = getManagerEnquiriesMockEnquiries()[0];
    managerCrmApiFetchMock.mockResolvedValueOnce({ success: true, message: 'ok', data: getManagerEnquiriesMockEnquiry(source.id), requestId: 'test-detail' });
    const result = await fetchManagerEnquiriesEnquiryById(source.id);
    expect(result.id).toBe(source.id);
    expect(managerCrmApiFetchMock).toHaveBeenCalledWith(MANAGER_MEMBERS_ENQUIRIES_API.DETAIL(source.id));
  });
});

describe('CRM mutation contract guard', () => {
  beforeEach(() => vi.resetAllMocks());

  it('sends enquiry creation with Idempotency-Key and surfaces API failures', async () => {
    managerCrmApiFetchMock.mockResolvedValueOnce({ success: false, message: 'Validation failed', data: null, errorCode: 'VALIDATION_ERROR', statusCode: 400, requestId: 'test-create-fail' });
    await expect(createManagerEnquiriesEnquiry({ name: 'Test Student', phone: '9876543210' }, 'idem-create-1')).rejects.toThrow('Validation failed');
    expect(managerCrmApiFetchMock).toHaveBeenCalledWith(
      MANAGER_MEMBERS_ENQUIRIES_API.LIST,
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-create-1' }),
    );
  });

  it('sends status updates with Idempotency-Key and maps status enum', async () => {
    managerCrmApiFetchMock.mockResolvedValueOnce({ success: false, message: 'Status update rejected', data: null, errorCode: 'BAD_REQUEST', statusCode: 400, requestId: 'test-status-fail' });
    await expect(updateManagerEnquiriesEnquiryStatus('enq-test-1', 'Visited', undefined, 'idem-status-1')).rejects.toThrow('Status update rejected');
    expect(managerCrmApiFetchMock).toHaveBeenCalledWith(
      MANAGER_MEMBERS_ENQUIRIES_API.STATUS('enq-test-1'),
      expect.objectContaining({ method: 'PATCH', idempotencyKey: 'idem-status-1' }),
    );
  });

  it('sends follow-ups with Idempotency-Key and surfaces API failures', async () => {
    managerCrmApiFetchMock.mockResolvedValueOnce({ success: false, message: 'Follow-up rejected', data: null, errorCode: 'BAD_REQUEST', statusCode: 400, requestId: 'test-followup-fail' });
    await expect(createManagerEnquiriesEnquiryFollowUp('enq-test-1', { date: '2026-10-13', remark: 'Call back' }, 'idem-followup-1')).rejects.toThrow('Follow-up rejected');
    expect(managerCrmApiFetchMock).toHaveBeenCalledWith(
      MANAGER_MEMBERS_ENQUIRIES_API.FOLLOW_UPS('enq-test-1'),
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-followup-1' }),
    );
  });
});

describe('CRM API response envelope failures', () => {
  beforeEach(() => vi.resetAllMocks());

  it('propagates list failure metadata rather than parsing null data', async () => {
    managerCrmApiFetchMock.mockResolvedValueOnce({ success: false, message: 'CRM service unavailable', data: null, errorCode: 'CRM_UNAVAILABLE', statusCode: 503, requestId: 'test-failure' });
    await expect(fetchManagerMembersEnquiries()).rejects.toThrow('CRM service unavailable');
  });

  it('normalizes FOLLOW_UP status, string handledBy, and missing follow-up time from backend detail/status payloads', async () => {
    managerCrmApiFetchMock.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      requestId: 'test-follow-up-norm',
      data: {
        id: 'enq-uuid-1',
        name: 'Vikram Singh',
        phone: '9876543210',
        preferredShift: 'Morning',
        source: 'Walk-In',
        handledBy: 'Front Desk',
        status: 'FOLLOW_UP',
        createdAt: '2026-12-01',
        followUps: [{ id: 'fu-1', date: '2026-12-05', by: 'Manager', remark: 'Will visit tomorrow' }],
      },
    });
    const detail = await fetchManagerEnquiriesEnquiryById('enq-uuid-1');
    expect(detail.status).toBe('Interested');
    expect(detail.handledBy).toBe('Front Desk');
    expect(detail.followUps[0].time).toBe('—');
  });

  it('sends bulk delete POST with mandatory Idempotency-Key', async () => {
    managerCrmApiFetchMock.mockResolvedValueOnce({
      success: true,
      message: 'Deleted',
      requestId: 'test-bulk-del',
      data: { deletedIds: ['enq-uuid-1'], count: 1 },
    });
    const res = await deleteManagerEnquiriesBulk(['enq-uuid-1'], 'idem-bulk-del-1');
    expect(res.count).toBe(1);
    expect(managerCrmApiFetchMock).toHaveBeenCalledWith(
      MANAGER_MEMBERS_ENQUIRIES_API.BULK_DELETE,
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-bulk-del-1' }),
    );
  });
});
