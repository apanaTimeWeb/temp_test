import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as apiModule from '@/lib/api';
import {
  createManagerAsset,
  deleteManagerAsset,
  exportManagerAssetsRegisterReport,
  fetchManagerAssetsRegister,
  updateManagerAssetStatus,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/api/manager_assets_register.api';
import { MANAGER_ASSETS_REGISTER_API } from '@/app/frontend_manager/manager_accounts_assets/assets_register/config/manager_assets_register.url_config';
import { MANAGER_ASSETS_REGISTER_SCENARIOS } from '@/app/frontend_manager/manager_accounts_assets/assets_register/mocks/scenarios/manager_assets_register.scenarios';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('manager_assets_register.api contract', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
  });

  it('fetchManagerAssetsRegister validates and normalizes asset list', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_reg_1',
      statusCode: 200,
      message: 'ok',
      data: MANAGER_ASSETS_REGISTER_SCENARIOS.assets,
    });

    const res = await fetchManagerAssetsRegister();

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_ASSETS_REGISTER_API.LIST, { method: 'GET' });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toHaveLength(2);
      expect(res.data[0].name).toBe('Daikin 2-Ton Inverter AC');
    }
  });

  it('fetchManagerAssetsRegister returns 502 INVALID_RESPONSE_SCHEMA on malformed payload', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_reg_bad',
      statusCode: 200,
      message: 'ok',
      data: { invalid: true },
    });

    const res = await fetchManagerAssetsRegister();

    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.statusCode).toBe(502);
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('createManagerAsset forwards idempotencyKey and validates response', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_reg_create',
      statusCode: 201,
      message: 'created',
      data: MANAGER_ASSETS_REGISTER_SCENARIOS.assets[0],
    });

    const payload = {
      branchId: 'lib_202',
      name: 'Daikin 2-Ton Inverter AC',
      category: 'Appliance',
      locationWithinBranch: 'Main Reading Hall',
      purchaseDate: '2025-06-15',
      purchaseCostMinor: 5400000,
    };

    const res = await createManagerAsset(payload, 'idem-reg-create-1');

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_ASSETS_REGISTER_API.CREATE, {
      method: 'POST',
      idempotencyKey: 'idem-reg-create-1',
      body: JSON.stringify(payload),
    });
    expect(res.success).toBe(true);
  });

  it('updateManagerAssetStatus forwards idempotencyKey and validates response', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_reg_status',
      statusCode: 200,
      message: 'updated',
      data: { ...MANAGER_ASSETS_REGISTER_SCENARIOS.assets[0], status: 'maintenance' },
    });

    const res = await updateManagerAssetStatus('1', 'MAINTENANCE', 'idem-reg-status-1');

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_ASSETS_REGISTER_API.UPDATE('1'), {
      method: 'PATCH',
      idempotencyKey: 'idem-reg-status-1',
      body: JSON.stringify({ status: 'MAINTENANCE' }),
    });
    expect(res.success).toBe(true);
  });

  it('deleteManagerAsset forwards idempotencyKey', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_reg_del',
      statusCode: 200,
      message: 'deleted',
      data: { deleted: true },
    });

    const res = await deleteManagerAsset('1', 'idem-reg-del-1');

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_ASSETS_REGISTER_API.DELETE('1'), {
      method: 'DELETE',
      idempotencyKey: 'idem-reg-del-1',
    });
    expect(res.success).toBe(true);
  });

  it('exportManagerAssetsRegisterReport validates export CSV payload', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_reg_export',
      statusCode: 200,
      message: 'ok',
      data: {
        csv: 'id,name\n1,Daikin 2-Ton Inverter AC',
        filename: 'assets_register.csv',
        count: 1,
      },
    });

    const res = await exportManagerAssetsRegisterReport();

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_ASSETS_REGISTER_API.EXPORT_CSV, {
      method: 'GET',
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.filename).toBe('assets_register.csv');
    }
  });

  it('maps nullable purchaseDate/locationWithinBranch and currentBookValueMinor from backend rows', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_reg_nullable',
      statusCode: 200,
      message: 'ok',
      data: [
        {
          id: '550e8400-e29b-41d4-a716-446655440022',
          name: 'UPS System',
          category: 'Electronics',
          purchaseDate: null,
          purchaseCostMinor: 3200000,
          currentBookValueMinor: 2500000,
          locationWithinBranch: null,
          status: 'WORKING',
        },
      ],
    });
    const res = await fetchManagerAssetsRegister();
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data[0].purchaseDate).toBe('');
      expect(res.data[0].currentValue).toBe(2500000);
      expect(res.data[0].location).toBe('Main Hall');
      expect(res.data[0].status).toBe('active');
    }
  });
});
