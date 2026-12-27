import { SETTLEMENT_HTTP_STATUS } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/constants/ManagerAccountsDailySettlementConstants';
import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';

const POPULATED_ENTRIES: Entry[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    branchId: '22222222-2222-4222-8222-222222222201',
    settlementDate: '2026-12-19',
    shift: 'Morning',
    openingBalance: 100000,
    cashCollected: 450000,
    upiCollected: 320000,
    expenses: 40000,
    closingBalance: 510000,
    currency: 'INR',
    settledBy: '',
    status: 'pending',
    rawStatus: 'PENDING',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    branchId: '22222222-2222-4222-8222-222222222201',
    settlementDate: '2026-12-19',
    shift: 'Evening',
    openingBalance: 510000,
    cashCollected: 280000,
    upiCollected: 190000,
    expenses: 20000,
    closingBalance: 770000,
    actualHandoverCashMinor: 770000,
    differenceMinor: 0,
    currency: 'INR',
    settledBy: 'Branch Manager',
    status: 'settled',
    rawStatus: 'SETTLED',
  },
];

export const MANAGER_ACCOUNTS_DAILY_SETTLEMENT_SCENARIOS = {
  empty: [] as Entry[],
  populated: POPULATED_ENTRIES,
  ACTIVE_RECORDS: {
    status: SETTLEMENT_HTTP_STATUS.OK,
    envelope: {
      success: true as const,
      message: 'OK',
      data: POPULATED_ENTRIES,
      meta: { total: 2, page: 1, limit: 25, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      requestId: 'req-mock-active',
    },
  },
  EMPTY_DATA: {
    status: SETTLEMENT_HTTP_STATUS.OK,
    envelope: {
      success: true as const,
      message: 'OK',
      data: [] as Entry[],
      meta: { total: 0, page: 1, limit: 25, totalPages: 0, hasNextPage: false, hasPrevPage: false },
      requestId: 'req-mock-empty',
    },
  },
  SERVER_500_ERROR: {
    status: SETTLEMENT_HTTP_STATUS.INTERNAL_SERVER_ERROR,
    envelope: {
      success: false as const,
      message: 'Internal server error occurred',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'ERR_INTERNAL_500',
      statusCode: SETTLEMENT_HTTP_STATUS.INTERNAL_SERVER_ERROR,
      requestId: 'req-mock-500',
    },
  },
  NETWORK_TIMEOUT: {
    delayMs: 15000,
    status: SETTLEMENT_HTTP_STATUS.GATEWAY_TIMEOUT,
    envelope: {
      success: false as const,
      message: 'Gateway timeout',
      data: null,
      error: 'GATEWAY_TIMEOUT',
      errorCode: 'ERR_TIMEOUT',
      statusCode: SETTLEMENT_HTTP_STATUS.GATEWAY_TIMEOUT,
      requestId: 'req-mock-504',
    },
  },
  UNAUTHORIZED_401: {
    status: SETTLEMENT_HTTP_STATUS.UNAUTHORIZED,
    envelope: {
      success: false as const,
      message: 'Session expired',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'ERR_UNAUTHORIZED',
      statusCode: SETTLEMENT_HTTP_STATUS.UNAUTHORIZED,
      requestId: 'req-mock-401',
    },
  },
} as const;
