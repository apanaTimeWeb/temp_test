import { MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API } from '@/app/frontend_manager/manager_communication/communication_notification_center/config/manager_communication_notification_center.url_config';
import { MANAGER_COMMUNICATION_NOTIFICATION_CENTER_SCENARIOS } from '@/app/frontend_manager/manager_communication/communication_notification_center/mocks/scenarios/manager_communication_notification_center.scenarios';
import { http, HttpResponse } from 'msw';

const TEST_REQUEST_ID = 'msw-manager-communication-notification-center';

export const managerNotificationCenterHandlers = [
  http.get(`*${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.LIST}`, ({ request }) => {
    const mode = new URL(request.url).searchParams.get('__testMode');
    if (mode === 'error') {
      return HttpResponse.json(
        { success: false, message: 'Server error', data: null, errorCode: 'SERVER_ERROR', statusCode: 500, requestId: TEST_REQUEST_ID },
        { status: 500 },
      );
    }
    if (mode === 'unauthorized') {
      return HttpResponse.json(
        { success: false, message: 'Unauthorized', data: null, errorCode: 'UNAUTHORIZED', statusCode: 401, requestId: TEST_REQUEST_ID },
        { status: 401 },
      );
    }
    if (mode === 'timeout') {
      return HttpResponse.json(
        { success: false, message: 'Gateway timeout', data: null, errorCode: 'NETWORK_TIMEOUT', statusCode: 504, requestId: TEST_REQUEST_ID },
        { status: 504 },
      );
    }
    return HttpResponse.json({
      success: true,
      message: 'Notifications loaded.',
      data: mode === 'empty' ? MANAGER_COMMUNICATION_NOTIFICATION_CENTER_SCENARIOS.empty : MANAGER_COMMUNICATION_NOTIFICATION_CENTER_SCENARIOS.notifications,
      requestId: TEST_REQUEST_ID,
    });
  }),
  http.get(`*${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.MEMBERS_DIRECTORY}`, () =>
    HttpResponse.json({
      success: true,
      message: 'Members loaded.',
      data: MANAGER_COMMUNICATION_NOTIFICATION_CENTER_SCENARIOS.members,
      requestId: TEST_REQUEST_ID,
    }),
  ),
  http.get(`*${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.QUICK_TEMPLATES}`, () =>
    HttpResponse.json({
      success: true,
      message: 'Templates loaded.',
      data: [
        { id: 'tpl-1', templateKey: 'fee_due', title: 'Fee Due Reminder', category: 'Due reminder', body: 'Please clear dues.' },
      ],
      requestId: TEST_REQUEST_ID,
    }),
  ),
  http.post(`*${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.CLEAR_ALL}`, () =>
    HttpResponse.json({
      success: true,
      message: 'Cleared.',
      data: { cleared: true },
      requestId: TEST_REQUEST_ID,
    }),
  ),
  http.post(`*${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.SEND}`, () =>
    HttpResponse.json(
      {
        success: true,
        message: 'Created.',
        data: MANAGER_COMMUNICATION_NOTIFICATION_CENTER_SCENARIOS.notifications[0],
        requestId: TEST_REQUEST_ID,
      },
      { status: 201 },
    ),
  ),
  http.patch(`*${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.LIST}/:id/read`, () =>
    HttpResponse.json({
      success: true,
      message: 'Updated.',
      data: { ...MANAGER_COMMUNICATION_NOTIFICATION_CENTER_SCENARIOS.notifications[0], isRead: true },
      requestId: TEST_REQUEST_ID,
    }),
  ),
  http.delete(`*${MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API.LIST}/:id`, ({ params }) =>
    HttpResponse.json({
      success: true,
      message: 'Dismissed.',
      data: { deleted: true, id: String(params.id) },
      requestId: TEST_REQUEST_ID,
    }),
  ),
];
