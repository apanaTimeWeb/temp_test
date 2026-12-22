export const MANAGER_COMMUNICATION_NOTIFICATION_CENTER_SCENARIOS = {
  empty: [],
  notifications: [
    {
      id: 'notif-1',
      title: 'Fee Reminder Batch',
      message: 'Sent 12 fee reminders via WhatsApp.',
      category: 'admissions',
      isRead: false,
      createdAt: '2026-04-12T09:00:00.000Z',
    },
  ],
  members: [
    {
      id: 'mem-1',
      memberCode: 'LIB-1001',
      name: 'Aarav Sharma',
      phone: '9876500001',
      seatCode: 'A-10',
      status: 'Active',
    },
  ],
  ACTIVE_RECORDS: {
    status: 200,
    success: true,
    data: [
      {
        id: 'notif-1',
        title: 'Fee Reminder Batch',
        message: 'Sent 12 fee reminders via WhatsApp.',
        category: 'admissions',
        isRead: false,
        createdAt: '2026-04-12T09:00:00.000Z',
      },
    ],
  },
  EMPTY_DATA: { status: 200, success: true, data: [] },
  SERVER_500_ERROR: { status: 500, success: false, errorCode: 'SERVER_ERROR', data: null },
  NETWORK_TIMEOUT: { status: 504, success: false, errorCode: 'NETWORK_TIMEOUT', data: null },
  UNAUTHORIZED_401: { status: 401, success: false, errorCode: 'UNAUTHORIZED', data: null },
} as const;
