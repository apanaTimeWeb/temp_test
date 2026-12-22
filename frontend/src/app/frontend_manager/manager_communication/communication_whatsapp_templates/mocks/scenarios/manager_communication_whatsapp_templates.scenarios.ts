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
    status: 200,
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
  EMPTY_DATA: { status: 200, success: true, data: [] },
  SERVER_500_ERROR: { status: 500, success: false, errorCode: 'SERVER_ERROR', data: null },
  NETWORK_TIMEOUT: { status: 504, success: false, errorCode: 'NETWORK_TIMEOUT', data: null },
  UNAUTHORIZED_401: { status: 401, success: false, errorCode: 'UNAUTHORIZED', data: null },
} as const;
