// RESPONSIBILITY: Canonical MSW/test scenarios covering populated, empty, 500, timeout, and 401 states.
import {
  MANAGER_SEAT_GAP_ERROR_CODES,
  MANAGER_SEAT_GAP_HTTP_STATUS,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/constants/ManagerAccountsSeatGapReportConstants';
import type { GapRow } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';

const POPULATED_ROWS: GapRow[] = [
  {
    id: '550e8400-e29b-41d4-a716-446655440201',
    seatNo: 'A-12',
    shift: 'Morning',
    floor: '1st Floor',
    lastOccupied: '2026-04-01',
    gapDays: 11,
    revenueLoss: 120000,
    status: 'vacant',
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440202',
    seatNo: 'B-04',
    shift: 'Afternoon',
    floor: '2nd Floor',
    lastOccupied: '2026-03-20',
    gapDays: 24,
    revenueLoss: 240000,
    status: 'maintenance',
  },
];

export const MANAGER_ACCOUNTS_SEAT_GAP_REPORT_SCENARIOS = {
  empty: [] as GapRow[],
  populated: POPULATED_ROWS,
  enquiries: [
    {
      id: 'enq-1',
      name: 'Aarav Sharma',
      phone: '9876500001',
      preferredShift: 'Morning',
      preferredFloor: '1st Floor',
      budget: '₹1,200',
      status: 'FOLLOW_UP',
      enquiryDate: '2026-04-10',
    },
  ],
  ACTIVE_RECORDS: {
    success: true as const,
    message: 'OK',
    requestId: 'req-sgr-active',
    data: POPULATED_ROWS,
  },
  EMPTY_DATA: {
    success: true as const,
    message: 'OK',
    requestId: 'req-sgr-empty',
    data: [] as GapRow[],
  },
  SERVER_500_ERROR: {
    success: false as const,
    data: null,
    message: 'Internal server error',
    errorCode: MANAGER_SEAT_GAP_ERROR_CODES.REQUEST_FAILED,
    statusCode: MANAGER_SEAT_GAP_HTTP_STATUS.INTERNAL_SERVER_ERROR,
    requestId: 'req-sgr-500',
  },
  NETWORK_TIMEOUT: {
    success: false as const,
    data: null,
    message: 'Request timed out',
    errorCode: MANAGER_SEAT_GAP_ERROR_CODES.TIMEOUT,
    statusCode: 0,
    requestId: 'req-sgr-timeout',
  },
  UNAUTHORIZED_401: {
    success: false as const,
    data: null,
    message: 'Unauthorized',
    errorCode: MANAGER_SEAT_GAP_ERROR_CODES.UNAUTHORIZED,
    statusCode: MANAGER_SEAT_GAP_HTTP_STATUS.UNAUTHORIZED,
    requestId: 'req-sgr-401',
  },
} as const;
