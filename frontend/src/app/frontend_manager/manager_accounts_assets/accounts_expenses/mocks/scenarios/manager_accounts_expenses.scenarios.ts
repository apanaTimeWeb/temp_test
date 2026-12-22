// RESPONSIBILITY: Canonical MSW/test scenarios covering populated, empty, 500, timeout, and 401 states.
import {
  MANAGER_EXPENSES_ERROR_CODES,
  MANAGER_EXPENSES_HTTP_STATUS,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/constants/ManagerAccountsExpensesConstants';
import type { Expense } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/types/ManagerAccountsExpensesComponentTypes';

const POPULATED_EXPENSES: Expense[] = [
  {
    id: 1,
    backendId: '550e8400-e29b-41d4-a716-446655440101',
    date: '2026-04-12',
    category: 'Electricity',
    description: 'Electricity Bill',
    amount: 320000,
    paidBy: 'Branch Lead',
    mode: 'upi',
    source: 'bank_direct',
    voucherNo: 'V-1001',
  },
  {
    id: 2,
    backendId: '550e8400-e29b-41d4-a716-446655440102',
    date: '2026-04-13',
    category: 'Cleaning',
    description: 'Housekeeping Supplies',
    amount: 45000,
    paidBy: 'Front Desk',
    mode: 'cash',
    source: 'petty_cash',
    voucherNo: 'V-1002',
  },
];

export const MANAGER_ACCOUNTS_EXPENSES_SCENARIOS = {
  empty: [] as Expense[],
  populated: POPULATED_EXPENSES,
  backendRows: [
    {
      id: '401',
      expenseDate: '2026-04-12T00:00:00.000Z',
      categoryName: 'Maintenance',
      description: 'AC Filter Service',
      amountMinor: 1500,
      paidBy: 'Branch Staff',
      mode: 'CASH',
      isPettyCashRequest: true,
    },
  ],
  ACTIVE_RECORDS: {
    success: true as const,
    message: 'OK',
    requestId: 'req-exp-active',
    data: POPULATED_EXPENSES,
  },
  EMPTY_DATA: {
    success: true as const,
    message: 'OK',
    requestId: 'req-exp-empty',
    data: [] as Expense[],
  },
  SERVER_500_ERROR: {
    success: false as const,
    data: null,
    message: 'Internal server error',
    errorCode: MANAGER_EXPENSES_ERROR_CODES.REQUEST_FAILED,
    statusCode: MANAGER_EXPENSES_HTTP_STATUS.INTERNAL_SERVER_ERROR,
    requestId: 'req-exp-500',
  },
  NETWORK_TIMEOUT: {
    success: false as const,
    data: null,
    message: 'Request timed out',
    errorCode: MANAGER_EXPENSES_ERROR_CODES.TIMEOUT,
    statusCode: 0,
    requestId: 'req-exp-timeout',
  },
  UNAUTHORIZED_401: {
    success: false as const,
    data: null,
    message: 'Unauthorized',
    errorCode: MANAGER_EXPENSES_ERROR_CODES.UNAUTHORIZED,
    statusCode: MANAGER_EXPENSES_HTTP_STATUS.UNAUTHORIZED,
    requestId: 'req-exp-401',
  },
} as const;
