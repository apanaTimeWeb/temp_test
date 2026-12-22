import {
  createManagerAsset,
  deleteManagerAsset,
  exportManagerAssetsRegisterReport,
  fetchManagerAssetsRegister,
  updateManagerAssetStatus,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/api/manager_assets_register.api';
import { MANAGER_ASSETS_REGISTER_API } from '@/app/frontend_manager/manager_accounts_assets/assets_register/config/manager_assets_register.url_config';
import { MANAGER_ASSETS_REGISTER_SCENARIOS } from '@/app/frontend_manager/manager_accounts_assets/assets_register/mocks/scenarios/manager_assets_register.scenarios';
import * as apiModule from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('manager_assets_register.api contract', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
  });

  it('fetchManagerAssetsRegister validates and normalizes asset list', async () => {
    mockApiFetch.mockResolvedValueOnce(MANAGER_ASSETS_REGISTER_SCENARIOS.ACTIVE_RECORDS);

    const res = await fetchManagerAssetsRegister();

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_ASSETS_REGISTER_API.LIST, { method: 'GET' });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toHaveLength(2);
      expect(res.data[0].name).toBe('Daikin 2-Ton Inverter AC');
      expect(res.data[0].backendId).toBe('550e8400-e29b-41d4-a716-446655440011');
    }
  });

  it('fetchManagerAssetsRegister clamps limit <= 100 and forwards filters', async () => {
    mockApiFetch.mockResolvedValueOnce(MANAGER_ASSETS_REGISTER_SCENARIOS.EMPTY_DATA);

    await fetchManagerAssetsRegister({ branchId: 'lib_1', status: 'active', page: 2, limit: 500 });

    expect(mockApiFetch).toHaveBeenCalledWith(
      `${MANAGER_ASSETS_REGISTER_API.LIST}?branchId=lib_1&status=active&page=2&limit=100`,
      { method: 'GET' },
    );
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

  it('normalizes thrown ApiResponseError using .errorCode/.statusCode/.requestId', async () => {
    mockApiFetch.mockRejectedValueOnce(
      new ApiResponseError('Forbidden resource', {
        errorCode: 'FORBIDDEN',
        statusCode: 403,
        requestId: 'req_403',
      }),
    );

    const res = await fetchManagerAssetsRegister();

    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.statusCode).toBe(403);
      expect(res.errorCode).toBe('FORBIDDEN');
      expect(res.requestId).toBe('req_403');
    }
  });

  it('createManagerAsset forwards idempotencyKey and optional DTO fields', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_reg_create',
      statusCode: 201,
      message: 'created',
      data: MANAGER_ASSETS_REGISTER_SCENARIOS.ACTIVE_RECORDS.data[0],
    });

    const payload = {
      branchId: 'lib_202',
      name: 'Daikin 2-Ton Inverter AC',
      category: 'Appliance',
      locationWithinBranch: 'Main Reading Hall',
      purchaseDate: '2025-06-15',
      purchaseCostMinor: 5400000,
      vendorName: 'CoolTech Systems',
      serialNumber: 'DKN-2025-001',
    };

    const res = await createManagerAsset(payload, '550e8400-e29b-41d4-a716-446655440099');

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_ASSETS_REGISTER_API.CREATE, {
      method: 'POST',
      idempotencyKey: '550e8400-e29b-41d4-a716-446655440099',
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
      data: {
        ...MANAGER_ASSETS_REGISTER_SCENARIOS.ACTIVE_RECORDS.data[0],
        status: 'maintenance',
      },
    });

    const res = await updateManagerAssetStatus(
      '550e8400-e29b-41d4-a716-446655440011',
      'MAINTENANCE',
      '550e8400-e29b-41d4-a716-446655440088',
    );

    expect(mockApiFetch).toHaveBeenCalledWith(
      MANAGER_ASSETS_REGISTER_API.UPDATE('550e8400-e29b-41d4-a716-446655440011'),
      {
        method: 'PATCH',
        idempotencyKey: '550e8400-e29b-41d4-a716-446655440088',
        body: JSON.stringify({ status: 'MAINTENANCE' }),
      },
    );
    expect(res.success).toBe(true);
  });

  it('deleteManagerAsset validates response schema and forwards idempotencyKey', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_reg_del',
      statusCode: 200,
      message: 'deleted',
      data: { id: '550e8400-e29b-41d4-a716-446655440011', deleted: true },
    });

    const res = await deleteManagerAsset(
      '550e8400-e29b-41d4-a716-446655440011',
      '550e8400-e29b-41d4-a716-446655440077',
    );

    expect(mockApiFetch).toHaveBeenCalledWith(
      MANAGER_ASSETS_REGISTER_API.DELETE('550e8400-e29b-41d4-a716-446655440011'),
      {
        method: 'DELETE',
        idempotencyKey: '550e8400-e29b-41d4-a716-446655440077',
      },
    );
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

  it('preserves nullable purchaseDate and locationWithinBranch without fake fallback strings', async () => {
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
      expect(res.data[0].location).toBe('');
      expect(res.data[0].status).toBe('active');
    }
  });
});
