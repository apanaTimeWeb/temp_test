import { MANAGER_COMMUNICATION_COMPLAINTS_API } from '@/app/frontend_manager/manager_communication/communication_complaints/config/manager_communication_complaints.url_config';
import { MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS } from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';
import {
  MANAGER_COMPLAINTS_API_FIXTURES,
  MANAGER_COMPLAINTS_EMPTY_FIXTURE,
} from '@/app/frontend_manager/manager_communication/communication_complaints/mocks/manager_communication_complaints_fixtures/ManagerCommunicationComplaintsApiFixtures';
import { managerComplaintsComplaintResponseListSchema } from '@/app/frontend_manager/manager_communication/communication_complaints/schemas/ManagerCommunicationComplaintsSchema';
import { http, HttpResponse } from 'msw';

const TEST_REQUEST_ID = 'msw-manager-communication-complaints';

export function managerComplaintsTestResponse<T>(request: Request, populated: T, empty: T) {
  const mode = new URL(request.url).searchParams.get('__testMode');
  if (mode === 'error') {
    return HttpResponse.json(
      {
        success: false,
        message: 'Synthetic test API error',
        data: null,
        error: 'SYNTHETIC_TEST_ERROR',
        errorCode: 'SYNTHETIC_TEST_ERROR',
        statusCode: MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.SERVICE_UNAVAILABLE,
        requestId: TEST_REQUEST_ID,
      },
      { status: MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.SERVICE_UNAVAILABLE },
    );
  }
  if (mode === 'unauthorized') {
    return HttpResponse.json(
      {
        success: false,
        message: 'Unauthorized',
        data: null,
        error: 'UNAUTHORIZED',
        errorCode: 'UNAUTHORIZED',
        statusCode: MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.UNAUTHORIZED,
        requestId: TEST_REQUEST_ID,
      },
      { status: MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.UNAUTHORIZED },
    );
  }

  return HttpResponse.json({
    success: true,
    message: 'Complaints loaded.',
    data: mode === 'empty' ? empty : populated,
    requestId: TEST_REQUEST_ID,
  });
}

const populated = managerComplaintsComplaintResponseListSchema.parse(MANAGER_COMPLAINTS_API_FIXTURES);
const empty = managerComplaintsComplaintResponseListSchema.parse(MANAGER_COMPLAINTS_EMPTY_FIXTURE);

export const managerComplaintsHandlers = [
  http.get(`*${MANAGER_COMMUNICATION_COMPLAINTS_API.KPIS}`, () =>
    HttpResponse.json({
      success: true,
      message: 'Complaint KPIs loaded.',
      data: {
        totalCount: populated.length,
        openCount: populated.filter((c) => c.status === 'open').length,
        inProgressCount: populated.filter((c) => c.status === 'in_progress').length,
        resolvedCount: populated.filter((c) => c.status === 'resolved').length,
        escalatedCount: 0,
        urgentOpenCount: populated.filter((c) => c.status !== 'resolved' && c.priority === 'Urgent').length,
      },
      requestId: TEST_REQUEST_ID,
    }),
  ),
  http.get(`*${MANAGER_COMMUNICATION_COMPLAINTS_API.LIST}`, ({ request }) =>
    managerComplaintsTestResponse(request, populated, empty),
  ),
  http.get(`*${MANAGER_COMMUNICATION_COMPLAINTS_API.MEMBERS_DIRECTORY}`, () =>
    HttpResponse.json({
      success: true,
      message: 'Members loaded.',
      data: [
        { id: 'mem-1', memberUuid: '11111111-1111-4111-8111-111111111111', name: 'Aarav Sharma', seat: 'B-12', phone: '9876500001' },
      ],
      requestId: TEST_REQUEST_ID,
    }),
  ),
  http.post(`*${MANAGER_COMMUNICATION_COMPLAINTS_API.CREATE}`, async () =>
    HttpResponse.json(
      {
        success: true,
        message: 'Complaint created.',
        data: populated[0],
        requestId: TEST_REQUEST_ID,
      },
      { status: MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.CREATED },
    ),
  ),
  http.get(`*${MANAGER_COMMUNICATION_COMPLAINTS_API.LIST}/:id/contact`, ({ params }) =>
    HttpResponse.json({
      success: true,
      message: 'Contact loaded.',
      data: { id: String(params.id), studentPhone: '9876500001' },
      requestId: TEST_REQUEST_ID,
    }),
  ),
  http.patch(`*${MANAGER_COMMUNICATION_COMPLAINTS_API.LIST}/:id/status`, () =>
    HttpResponse.json({
      success: true,
      message: 'Complaint updated.',
      data: { ...populated[0], status: 'resolved' },
      requestId: TEST_REQUEST_ID,
    }),
  ),
];
