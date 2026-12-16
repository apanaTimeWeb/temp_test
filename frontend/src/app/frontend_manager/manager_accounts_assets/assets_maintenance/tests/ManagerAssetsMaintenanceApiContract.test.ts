import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as apiModule from '@/lib/api';
import {
  createManagerAssetsMaintenanceOrder,
  deleteManagerAssetsMaintenanceOrder,
  exportManagerAssetsMaintenanceReport,
  fetchManagerAssetsMaintenance,
  fetchManagerMaintenanceAssets,
  updateManagerAssetsMaintenanceStatus,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/api/manager_assets_maintenance.api';
import { MANAGER_ASSETS_MAINTENANCE_API } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/config/manager_assets_maintenance.url_config';
import { MANAGER_ASSETS_MAINTENANCE_SCENARIOS } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/mocks/scenarios/manager_assets_maintenance.scenarios';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('manager_assets_maintenance.api contract', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
  });

  it('fetchManagerAssetsMaintenance validates and normalizes maintenance logs', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_mnt_1',
      statusCode: 200,
      message: 'ok',
      data: MANAGER_ASSETS_MAINTENANCE_SCENARIOS.logs,
    });

    const res = await fetchManagerAssetsMaintenance();

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_ASSETS_MAINTENANCE_API.LIST, { method: 'GET' });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toHaveLength(2);
      expect(res.data[0].assetName).toBe('Main Hall AC Unit 1');
    }
  });

  it('fetchManagerAssetsMaintenance returns 502 INVALID_CONTRACT on malformed payload', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_mnt_bad',
      statusCode: 200,
      message: 'ok',
      data: { unexpected: true },
    });

    const res = await fetchManagerAssetsMaintenance();

    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.statusCode).toBe(502);
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('fetchManagerMaintenanceAssets validates asset options', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_mnt_assets',
      statusCode: 200,
      message: 'ok',
      data: MANAGER_ASSETS_MAINTENANCE_SCENARIOS.assets,
    });

    const res = await fetchManagerMaintenanceAssets();

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_ASSETS_MAINTENANCE_API.ASSETS_LIST, {
      method: 'GET',
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toHaveLength(2);
    }
  });

  it('createManagerAssetsMaintenanceOrder forwards Idempotency-Key header and validates response', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_mnt_create',
      statusCode: 201,
      message: 'created',
      data: MANAGER_ASSETS_MAINTENANCE_SCENARIOS.logs[0],
    });

    const payload = {
      assetId: 'ast_01',
      issue: 'Compressor vibration and low cooling',
      scheduledDate: '2026-04-02',
      vendorName: 'CoolAir Services',
      costMinor: 240000,
    };

    const res = await createManagerAssetsMaintenanceOrder(payload, 'idem-create-1');

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_ASSETS_MAINTENANCE_API.CREATE, {
      method: 'POST',
      idempotencyKey: 'idem-create-1',
      body: JSON.stringify(payload),
    });
    expect(res.success).toBe(true);
  });

  it('updateManagerAssetsMaintenanceStatus forwards Idempotency-Key header and validates response', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_mnt_status',
      statusCode: 200,
      message: 'updated',
      data: { ...MANAGER_ASSETS_MAINTENANCE_SCENARIOS.logs[0], status: 'completed' },
    });

    const res = await updateManagerAssetsMaintenanceStatus('mnt_01', 'completed', 'idem-status-1');

    expect(mockApiFetch).toHaveBeenCalledWith(
      MANAGER_ASSETS_MAINTENANCE_API.UPDATE_STATUS('mnt_01'),
      {
        method: 'PATCH',
        idempotencyKey: 'idem-status-1',
        body: JSON.stringify({ status: 'completed' }),
      },
    );
    expect(res.success).toBe(true);
  });

  it('exportManagerAssetsMaintenanceReport validates export CSV payload', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_mnt_export',
      statusCode: 200,
      message: 'ok',
      data: {
        csv: 'id,assetName\nmnt_01,Main Hall AC Unit 1',
        filename: 'maintenance.csv',
        count: 1,
      },
    });

    const res = await exportManagerAssetsMaintenanceReport();

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_ASSETS_MAINTENANCE_API.EXPORT_CSV, {
      method: 'GET',
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.filename).toBe('maintenance.csv');
    }
  });

  it('deletes a maintenance order with idempotencyKey and handles nullable scheduledDate/vendorName', async () => {
    const logId = '550e8400-e29b-41d4-a716-446655440010';
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_mnt_nullable',
      statusCode: 200,
      message: 'ok',
      data: [
        {
          id: logId,
          assetName: 'Water Dispenser',
          issue: 'Filter replacement',
          reportedDate: '2026-04-12',
          scheduledDate: null,
          vendorName: null,
          costMinor: 0,
          status: 'PENDING',
        },
      ],
    });
    const listRes = await fetchManagerAssetsMaintenance();
    expect(listRes.success).toBe(true);
    if (listRes.success) {
      expect(listRes.data[0].scheduledDate).toBe('');
      expect(listRes.data[0].vendor).toBe('');
    }

    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_mnt_del',
      statusCode: 200,
      message: 'deleted',
      data: { id: logId, deleted: true },
    });
    const delRes = await deleteManagerAssetsMaintenanceOrder(logId, 'idem-del-1');
    expect(delRes.success).toBe(true);
    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_ASSETS_MAINTENANCE_API.DELETE(logId), {
      method: 'DELETE',
      idempotencyKey: 'idem-del-1',
    });
  });
});
