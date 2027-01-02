import { escapeMaintenanceCsvCell } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/utils/ManagerAssetsMaintenanceExportHelpers';
import { MaintenanceDomainError, resolveMaintenanceErrorMessage } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/utils/ManagerAssetsMaintenanceErrorHelpers';
import { describe, expect, it } from 'vitest';

describe('ManagerAssetsMaintenance CSV & Error Helpers', () => {
  it('places CSV formula-escape apostrophe INSIDE quotes', () => {
    expect(escapeMaintenanceCsvCell('=1+1')).toBe('"\'=1+1"');
    expect(escapeMaintenanceCsvCell('+CMD()')).toBe('"\'+CMD()"');
    expect(escapeMaintenanceCsvCell('-10')).toBe('"\'-10"');
    expect(escapeMaintenanceCsvCell('@SUM("x")')).toBe('"\'@SUM(""x"")"');
    expect(escapeMaintenanceCsvCell('AC "Hall A"')).toBe('"AC ""Hall A"""');
  });

  it('maps domain error codes safely without leaking raw JS messages', () => {
    const t = (k: string) => `t:${k}`;
    expect(resolveMaintenanceErrorMessage(new MaintenanceDomainError('UNAUTHORIZED', 401), t)).toBe('t:UNAUTHORIZED');
    expect(resolveMaintenanceErrorMessage(new MaintenanceDomainError('FORBIDDEN', 403), t)).toBe('t:FORBIDDEN');
    expect(resolveMaintenanceErrorMessage(new MaintenanceDomainError('TIMEOUT', 0), t)).toBe('t:TIMEOUT');
    expect(resolveMaintenanceErrorMessage(new MaintenanceDomainError('NETWORK_ERROR', 0), t)).toBe('t:NETWORK_ERROR');
    expect(resolveMaintenanceErrorMessage(new MaintenanceDomainError('ASSETS.MAINTENANCE.ALREADY_COMPLETED', 409), t)).toBe('t:ALREADY_COMPLETED');
    expect(resolveMaintenanceErrorMessage(new MaintenanceDomainError('ASSETS.MAINTENANCE.ASSET_TERMINAL', 409), t)).toBe('t:ASSET_TERMINAL');
    expect(resolveMaintenanceErrorMessage(new MaintenanceDomainError('ASSETS.MAINTENANCE.NOT_FOUND', 404), t)).toBe('t:NOT_FOUND');
    expect(resolveMaintenanceErrorMessage(new MaintenanceDomainError('ASSETS.MAINTENANCE.DB_UNAVAILABLE', 503), t)).toBe('t:DB_UNAVAILABLE');
    expect(resolveMaintenanceErrorMessage(new MaintenanceDomainError('IDEMPOTENCY.KEY_CONFLICT', 409), t)).toBe('t:CONFLICT');
    expect(resolveMaintenanceErrorMessage(new MaintenanceDomainError('ASSETS.MAINTENANCE.FORBIDDEN', 403, 'Requested branchId is outside JWT branch scope.'), t)).toBe('Requested branchId is outside JWT branch scope.');
    expect(resolveMaintenanceErrorMessage(new MaintenanceDomainError('ASSETS.MAINTENANCE.NOT_FOUND', 404, 'Asset not found in tenant/branch scope.'), t)).toBe('Asset not found in tenant/branch scope.');
    expect(resolveMaintenanceErrorMessage(new MaintenanceDomainError('ASSETS.MAINTENANCE.VALIDATION_FAILED', 400, 'Scheduled date cannot be earlier than reported date.'), t)).toBe('Scheduled date cannot be earlier than reported date.');
    expect(resolveMaintenanceErrorMessage(new MaintenanceDomainError('ASSETS.MAINTENANCE.CONFLICT', 409, 'DELETE FROM manager_asset_maintenance_logs'), t)).toBe('t:CONFLICT');
    expect(resolveMaintenanceErrorMessage(new Error('Raw SQL leak'), t)).toBe('t:GENERIC_BODY');
  });
});
