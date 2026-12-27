import { MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS } from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';

export const MANAGER_COMMUNICATION_COMPLAINTS_SCENARIOS = {
  empty: [],
  backendRows: [
    {
      id: 'cmp-1',
      subject: 'AC cooling issue',
      description: 'Reading Hall 2 AC needs servicing',
      status: 'OPEN',
      priority: 'URGENT',
      studentName: 'Aarav Sharma',
      studentPhone: '9876500001',
      seatNumber: 'B-12',
      createdAt: '2026-04-12T10:00:00.000Z',
    },
    {
      id: 'cmp-2',
      subject: 'Wi-Fi router drop',
      description: 'Intermittent Wi-Fi near east desk',
      status: 'RESOLVED',
      priority: 'NORMAL',
      studentName: 'Priya Verma',
      studentPhone: '9876500002',
      seatNumber: 'A-04',
      createdAt: '2026-04-10T09:00:00.000Z',
      resolvedBy: 'Branch Manager',
      resolvedDate: '2026-04-11',
      resolvedNote: 'Router restarted and firmware updated.',
    },
  ],
  ACTIVE_RECORDS: {
    status: MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.OK,
    success: true,
    data: [
      {
        id: 'cmp-1',
        subject: 'AC cooling issue',
        description: 'Reading Hall 2 AC needs servicing',
        status: 'OPEN',
        priority: 'URGENT',
        studentName: 'Aarav Sharma',
        studentPhone: '9876500001',
        seatNumber: 'B-12',
        createdAt: '2026-04-12T10:00:00.000Z',
      },
    ],
  },
  EMPTY_DATA: { status: MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.OK, success: true, data: [] },
  SERVER_500_ERROR: { status: MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.INTERNAL_SERVER_ERROR, success: false, error: 'SERVER_ERROR', errorCode: 'SERVER_ERROR', data: null },
  NETWORK_TIMEOUT: { status: MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.GATEWAY_TIMEOUT, success: false, error: 'NETWORK_TIMEOUT', errorCode: 'NETWORK_TIMEOUT', data: null },
  UNAUTHORIZED_401: { status: MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.UNAUTHORIZED, success: false, error: 'UNAUTHORIZED', errorCode: 'UNAUTHORIZED', data: null },
} as const;
