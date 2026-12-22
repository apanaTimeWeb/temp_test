// RESPONSIBILITY: Canonical MSW/test scenarios covering populated, empty, 500, timeout, and 401 states.
import {
  MANAGER_MAINTENANCE_ERROR_CODES,
  MANAGER_MAINTENANCE_HTTP_STATUS,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/constants/ManagerAssetsMaintenanceConstants';
import type { MaintenanceLogItem } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceTypes';

const LOGS: MaintenanceLogItem[] = [
  {
    id: 1,
    backendId: '550e8400-e29b-41d4-a716-446655440301',
    assetId: '550e8400-e29b-41d4-a716-446655440401',
    assetName: 'Main Hall AC Unit 1',
    issue: 'Compressor vibration and low cooling',
    reportedDate: '2026-04-01',
    scheduledDate: '2026-04-02',
    vendor: 'CoolAir Services',
    cost: 240000,
    status: 'pending',
    priority: 'urgent',
    type: 'breakdown',
  },
  {
    id: 2,
    backendId: '550e8400-e29b-41d4-a716-446655440302',
    assetId: '550e8400-e29b-41d4-a716-446655440402',
    assetName: 'UPS Inverter Bank A',
    issue: 'Quarterly battery electrolyte check',
    reportedDate: '2026-03-28',
    scheduledDate: '2026-04-05',
    vendor: 'PowerSafe Tech',
    cost: 85000,
    status: 'completed',
    priority: 'routine',
    type: 'preventive',
  },
];

export const MANAGER_ASSETS_MAINTENANCE_SCENARIOS = {
  logs: LOGS,
  assets: [
    { id: '550e8400-e29b-41d4-a716-446655440401', name: 'Main Hall AC Unit 1', category: 'HVAC', location: 'Main Reading Hall', status: 'needs-repair' },
    { id: '550e8400-e29b-41d4-a716-446655440402', name: 'UPS Inverter Bank A', category: 'Electrical', location: 'Server Closet', status: 'operational' },
  ],
  ACTIVE_RECORDS: { success: true as const, message: 'OK', requestId: 'req-mnt-active', data: LOGS },
  EMPTY_DATA: { success: true as const, message: 'OK', requestId: 'req-mnt-empty', data: [] as MaintenanceLogItem[] },
  SERVER_500_ERROR: {
    success: false as const, data: null, message: 'Internal server error',
    errorCode: MANAGER_MAINTENANCE_ERROR_CODES.REQUEST_FAILED, statusCode: MANAGER_MAINTENANCE_HTTP_STATUS.INTERNAL_SERVER_ERROR, requestId: 'req-mnt-500',
  },
  NETWORK_TIMEOUT: {
    success: false as const, data: null, message: 'Request timed out',
    errorCode: MANAGER_MAINTENANCE_ERROR_CODES.TIMEOUT, statusCode: 0, requestId: 'req-mnt-timeout',
  },
  UNAUTHORIZED_401: {
    success: false as const, data: null, message: 'Unauthorized',
    errorCode: MANAGER_MAINTENANCE_ERROR_CODES.UNAUTHORIZED, statusCode: MANAGER_MAINTENANCE_HTTP_STATUS.UNAUTHORIZED, requestId: 'req-mnt-401',
  },
} as const;
