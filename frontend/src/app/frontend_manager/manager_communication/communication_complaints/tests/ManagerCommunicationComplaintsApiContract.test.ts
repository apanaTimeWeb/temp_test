import {
  createManagerComplaint,
  fetchManagerCommunicationComplaints,
  updateManagerComplaintStatus,
} from '@/app/frontend_manager/manager_communication/communication_complaints/api/manager_communication_complaints.api';
import { MANAGER_COMMUNICATION_COMPLAINTS_API } from '@/app/frontend_manager/manager_communication/communication_complaints/config/manager_communication_complaints.url_config';
import { MANAGER_COMMUNICATION_COMPLAINTS_SCENARIOS } from '@/app/frontend_manager/manager_communication/communication_complaints/mocks/scenarios/manager_communication_complaints.scenarios';
import * as apiModule from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return {
    ...actual,
    apiFetch: vi.fn(),
  };
});

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('manager_communication_complaints.api contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes backend complaints without synthetic resolution strings', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: MANAGER_COMMUNICATION_COMPLAINTS_SCENARIOS.backendRows,
    });

    const list = await fetchManagerCommunicationComplaints();
    expect(mockApiFetch).toHaveBeenCalledWith(`${MANAGER_COMMUNICATION_COMPLAINTS_API.LIST}?limit=100`);
    expect(list).toHaveLength(2);
    expect(list[0].status).toBe('Open');
    expect(list[0].priority).toBe('Urgent');
    expect(list[0].resolvedBy).toBeNull();
    expect(list[1].status).toBe('Resolved');
    expect(list[1].resolvedBy).toBe('Branch Manager');
  });

  it('throws backend error when fetchManagerCommunicationComplaints fails', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: false,
      data: null,
      message: 'Complaints service unavailable',
      errorCode: 'SERVICE_UNAVAILABLE',
      statusCode: 503,
      requestId: 'req-err',
    });

    await expect(fetchManagerCommunicationComplaints()).rejects.toThrow('Complaints service unavailable');
  });

  it('forwards mandatory idempotencyKey on createManagerComplaint and updateManagerComplaintStatus', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'Created',
      requestId: 'req-2',
      data: MANAGER_COMMUNICATION_COMPLAINTS_SCENARIOS.backendRows[0],
    });
    await createManagerComplaint(
      { subject: 'Water dispenser', description: 'Refill needed', priority: 'NORMAL' },
      'idem-cmp-create-1',
    );
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_COMMUNICATION_COMPLAINTS_API.CREATE,
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-cmp-create-1' }),
    );

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      message: 'Updated',
      requestId: 'req-3',
      data: MANAGER_COMMUNICATION_COMPLAINTS_SCENARIOS.backendRows[1],
    });
    await updateManagerComplaintStatus('cmp-1', { status: 'RESOLVED', resolvedNote: 'Fixed' }, 'idem-cmp-upd-2');
    expect(apiModule.apiFetch).toHaveBeenCalledWith(
      MANAGER_COMMUNICATION_COMPLAINTS_API.UPDATE_STATUS('cmp-1'),
      expect.objectContaining({ method: 'PATCH', idempotencyKey: 'idem-cmp-upd-2' }),
    );
  });
});
