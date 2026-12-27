import { MANAGER_WHATSAPP_LOGS_HTTP_STATUS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/constants/ManagerCommunicationWhatsappLogsConstants';

export const MANAGER_COMMUNICATION_WHATSAPP_LOGS_SCENARIOS = {
  empty: [],
  backendRows: [
    {
      id: 'wa-1',
      createdAt: '2026-04-12T08:00:00.000Z',
      studentName: 'Aarav Sharma',
      recipientPhone: '9876500001',
      messageType: 'fee_reminder',
      channelType: 'Server API (1x Auto)',
      messageContent: 'Fee reminder message',
      status: 'DELIVERED',
    },
    {
      id: 'wa-2',
      createdAt: '2026-04-12T09:00:00.000Z',
      studentName: 'Priya Verma',
      recipientPhone: '9876500002',
      messageType: 'notice',
      messageContent: 'Library notice update',
      status: 'FAILED',
      errorMessage: 'Recipient not on WhatsApp',
    },
  ],
  ACTIVE_RECORDS: {
    status: MANAGER_WHATSAPP_LOGS_HTTP_STATUS.OK,
    success: true,
    data: [
      {
        id: 'wa-1',
        createdAt: '2026-04-12T08:00:00.000Z',
        studentName: 'Aarav Sharma',
        recipientPhone: '9876500001',
        messageType: 'fee_reminder',
        channelType: 'Server API (1x Auto)',
        messageContent: 'Fee reminder message',
        status: 'DELIVERED',
      },
    ],
  },
  EMPTY_DATA: { status: MANAGER_WHATSAPP_LOGS_HTTP_STATUS.OK, success: true, data: [] },
  SERVER_500_ERROR: { status: MANAGER_WHATSAPP_LOGS_HTTP_STATUS.INTERNAL_SERVER_ERROR, success: false, error: 'INTERNAL_SERVER_ERROR', errorCode: 'SERVER_ERROR', data: null },
  NETWORK_TIMEOUT: { status: MANAGER_WHATSAPP_LOGS_HTTP_STATUS.GATEWAY_TIMEOUT, success: false, error: 'GATEWAY_TIMEOUT', errorCode: 'NETWORK_TIMEOUT', data: null },
  UNAUTHORIZED_401: { status: MANAGER_WHATSAPP_LOGS_HTTP_STATUS.UNAUTHORIZED, success: false, error: 'UNAUTHORIZED', errorCode: 'UNAUTHORIZED', data: null },
} as const;
