import { MANAGER_NOTIFICATION_CENTER_HTTP_STATUS } from '@/app/frontend_manager/manager_communication/communication_notification_center/constants/ManagerCommunicationNotificationCenterConstants';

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
    status: MANAGER_NOTIFICATION_CENTER_HTTP_STATUS.OK,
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
  EMPTY_DATA: { status: MANAGER_NOTIFICATION_CENTER_HTTP_STATUS.OK, success: true, data: [] },
  SERVER_500_ERROR: { status: MANAGER_NOTIFICATION_CENTER_HTTP_STATUS.INTERNAL_SERVER_ERROR, success: false, error: 'INTERNAL_SERVER_ERROR', errorCode: 'SERVER_ERROR', data: null },
  NETWORK_TIMEOUT: { status: MANAGER_NOTIFICATION_CENTER_HTTP_STATUS.GATEWAY_TIMEOUT, success: false, error: 'GATEWAY_TIMEOUT', errorCode: 'NETWORK_TIMEOUT', data: null },
  UNAUTHORIZED_401: { status: MANAGER_NOTIFICATION_CENTER_HTTP_STATUS.UNAUTHORIZED, success: false, error: 'UNAUTHORIZED', errorCode: 'UNAUTHORIZED', data: null },
} as const;
