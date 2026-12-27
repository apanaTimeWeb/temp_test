import { MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/constants/ManagerCommunicationWhatsappTemplatesConstants';

export const MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_SCENARIOS = {
  empty: [],
  backendRows: [
    {
      id: 'tpl-1',
      templateKey: 'fee_reminder_v1',
      title: 'Fee Reminder',
      category: 'billing',
      icon: 'bell',
      body: 'Hello {{name}}, your fee of {{amount}} is due on {{duedate}}.',
      triggerEvent: 'DUE_SOON',
      dispatchMode: 'API',
    },
    {
      id: 'tpl-2',
      templateKey: 'welcome_v1',
      title: 'Welcome Message',
      category: 'onboarding',
      icon: 'sparkles',
      body: 'Welcome {{name}} to {{libraryname}}! Your seat is {{seat}}.',
      triggerEvent: 'ADMISSION',
      dispatchMode: 'WEB',
    },
  ],
  ACTIVE_RECORDS: {
    status: MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS.OK,
    success: true,
    data: [
      {
        id: 'tpl-1',
        templateKey: 'fee_reminder_v1',
        title: 'Fee Reminder',
        category: 'billing',
        icon: 'bell',
        body: 'Hello {name}, your fee of {amount} is due on {duedate}.',
        dispatchMode: 'API',
      },
    ],
  },
  EMPTY_DATA: { status: MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS.OK, success: true, data: [] },
  SERVER_500_ERROR: { status: MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS.INTERNAL_SERVER_ERROR, success: false, error: 'INTERNAL_SERVER_ERROR', errorCode: 'SERVER_ERROR', data: null },
  NETWORK_TIMEOUT: { status: MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS.GATEWAY_TIMEOUT, success: false, error: 'GATEWAY_TIMEOUT', errorCode: 'NETWORK_TIMEOUT', data: null },
  UNAUTHORIZED_401: { status: MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS.UNAUTHORIZED, success: false, error: 'UNAUTHORIZED', errorCode: 'UNAUTHORIZED', data: null },
} as const;
