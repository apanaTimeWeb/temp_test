// Canonical 5 MSW/test scenarios for manager assets_register (tests & isolated dev only).
import { MANAGER_ASSETS_REGISTER_HTTP_STATUS } from '@/app/frontend_manager/manager_accounts_assets/assets_register/constants/ManagerAssetsRegisterConstants';
import type { ManagerAssetsRegisterAsset } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';

const ACTIVE_ASSETS: ManagerAssetsRegisterAsset[] = [
  {
    id: 1,
    backendId: '550e8400-e29b-41d4-a716-446655440011',
    name: 'Daikin 2-Ton Inverter AC',
    category: 'Appliance',
    purchaseDate: '2025-06-15',
    purchaseValue: 5400000,
    currentValue: 4860000,
    location: 'Main Reading Hall',
    status: 'active',
    vendorName: 'CoolTech Systems',
    serialNumber: 'DKN-2025-001',
  },
  {
    id: 2,
    backendId: '550e8400-e29b-41d4-a716-446655440012',
    name: 'Hikvision 8-Ch NVR & CCTV Kit',
    category: 'Security',
    purchaseDate: '2025-01-10',
    purchaseValue: 3200000,
    currentValue: 2720000,
    location: 'Entrance & Reception',
    status: 'maintenance',
    vendorName: 'SecureView India',
  },
];

export const MANAGER_ASSETS_REGISTER_SCENARIOS = {
  ACTIVE_RECORDS: {
    success: true as const,
    statusCode: MANAGER_ASSETS_REGISTER_HTTP_STATUS.OK,
    requestId: 'req_u5_active',
    message: 'ok',
    data: ACTIVE_ASSETS,
  },
  EMPTY_DATA: {
    success: true as const,
    statusCode: MANAGER_ASSETS_REGISTER_HTTP_STATUS.OK,
    requestId: 'req_u5_empty',
    message: 'ok',
    data: [] as ManagerAssetsRegisterAsset[],
  },
  SERVER_500_ERROR: {
    success: false as const,
    statusCode: MANAGER_ASSETS_REGISTER_HTTP_STATUS.INTERNAL_SERVER_ERROR,
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'INTERNAL_SERVER_ERROR',
    requestId: 'req_u5_500',
    message: 'Internal server error',
    data: null,
  },
  NETWORK_TIMEOUT: {
    success: false as const,
    statusCode: MANAGER_ASSETS_REGISTER_HTTP_STATUS.GATEWAY_TIMEOUT,
    error: 'TIMEOUT',
    errorCode: 'TIMEOUT',
    requestId: 'req_u5_timeout',
    message: 'Request timed out',
    data: null,
  },
  UNAUTHORIZED_401: {
    success: false as const,
    statusCode: MANAGER_ASSETS_REGISTER_HTTP_STATUS.UNAUTHORIZED,
    error: 'UNAUTHORIZED',
    errorCode: 'UNAUTHORIZED',
    requestId: 'req_u5_401',
    message: 'Unauthorized',
    data: null,
  },
} as const;
