import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as apiModule from '@/lib/api';
import {
  fetchManagerBranchInfo,
  updateManagerBranchInfo,
} from '../api/manager_settings_branch_info.api';
import { MANAGER_SETTINGS_BRANCH_INFO_API } from '../config/manager_settings_branch_info.url_config';
import { MANAGER_SETTINGS_BRANCH_INFO_SCENARIOS } from '../mocks/scenarios/manager_settings_branch_info.scenarios';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('manager_settings_branch_info.api contract', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
  });

  it('fetchManagerBranchInfo validates branch info payload', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_branch_1',
      statusCode: 200,
      message: 'ok',
      data: MANAGER_SETTINGS_BRANCH_INFO_SCENARIOS.branchInfo,
    });

    const res = await fetchManagerBranchInfo();

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_SETTINGS_BRANCH_INFO_API.GET_INFO, {
      method: 'GET',
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.wifiSsid).toBe('SmartLibrary_Student_5G');
    }
  });

  it('fetchManagerBranchInfo returns 502 INVALID_RESPONSE_SCHEMA on malformed payload', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_branch_bad',
      statusCode: 200,
      message: 'ok',
      data: 'not-an-object',
    });

    const res = await fetchManagerBranchInfo();

    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.statusCode).toBe(502);
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('updateManagerBranchInfo forwards idempotencyKey and validates response', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_branch_upd',
      statusCode: 200,
      message: 'updated',
      data: MANAGER_SETTINGS_BRANCH_INFO_SCENARIOS.branchInfo,
    });

    const payload = { branchId: 'lib_606', wifiSsid: 'SmartLibrary_Student_5G' };
    const res = await updateManagerBranchInfo(payload, 'idem-branch-upd-1');

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_SETTINGS_BRANCH_INFO_API.UPDATE_INFO, {
      method: 'PATCH',
      idempotencyKey: 'idem-branch-upd-1',
      body: JSON.stringify(payload),
    });
    expect(res.success).toBe(true);
  });

  it('normalizes live backend column names (timingLabel, totalCapacity, totalFloors, shiftsCount)', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_branch_live',
      statusCode: 200,
      message: 'ok',
      data: {
        branchId: '11111111-1111-4111-8111-111111111111',
        branchName: 'North Wing',
        branchCode: 'NW-01',
        timingLabel: '07:00 AM - 11:00 PM',
        totalCapacity: 180,
        totalFloors: 3,
        shiftsCount: 4,
      },
    });

    const res = await fetchManagerBranchInfo();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.workingHours).toBe('07:00 AM - 11:00 PM');
      expect(res.data.totalSeatingCapacity).toBe('180 Seats');
      expect(res.data.totalFloors).toBe('3 Floors');
      expect(res.data.totalShifts).toBe('4 Shifts');
      expect(res.data.timezone).toBeUndefined();
      expect(res.data.currency).toBeUndefined();
    }
  });
});
