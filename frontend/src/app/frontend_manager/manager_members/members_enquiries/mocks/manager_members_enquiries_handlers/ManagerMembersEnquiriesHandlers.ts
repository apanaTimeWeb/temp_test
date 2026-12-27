import { MANAGER_MEMBERS_ENQUIRIES_API } from '@/app/frontend_manager/manager_members/members_enquiries/config/manager_members_enquiries.url_config';
import { getManagerEnquiriesMockEnquiries } from '@/app/frontend_manager/manager_members/members_enquiries/mocks/manager_members_enquiries_fixtures/ManagerMembersEnquiriesFixtures';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

export type EnquiriesMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-enquiries-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, error: errorCode, errorCode, statusCode: status, requestId: 'msw-enquiries-err' },
    { status },
  );
}

function scenarioError(scenario: EnquiriesMockScenario) {
  if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
  if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
  if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
  return null;
}

/**
 * MSW v2 handlers covering all 8 verified backend endpoints owned by
 * manager_members/members_enquiries.
 */
export function createManagerMembersEnquiriesHandlers(scenario: EnquiriesMockScenario = 'populated') {
  const base = `*${MANAGER_MEMBERS_ENQUIRIES_API.LIST}`;
  const sample = getManagerEnquiriesMockEnquiries();

  return [
    http.get(`*${MANAGER_MEMBERS_ENQUIRIES_API.BRANCH_INFO}`, () => {
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope({ branchId: '11111111-1111-4111-8111-111111111111' }));
    }),

    http.post(`*${MANAGER_MEMBERS_ENQUIRIES_API.BULK_DELETE}`, async ({ request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      const body = (await request.clone().json()) as { ids: string[] };
      return HttpResponse.json(buildEnvelope({ deletedIds: body.ids, count: body.ids.length }));
    }),

    http.get(`${base}/:id`, ({ params }) => {
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope({ ...sample[0], id: String(params.id) }));
    }),

    http.get(base, () => {
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? [] : sample));
    }),

    http.post(base, async ({ request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      const body = (await request.clone().json()) as { name: string; phone: string };
      return HttpResponse.json(buildEnvelope({ ...sample[0], id: 'enq-created-1', name: body.name, phone: body.phone }, 'Created'), { status: StatusCodes.CREATED });
    }),

    http.post(`${base}/:id/follow-ups`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      const body = (await request.clone().json()) as { date: string; remark: string };
      return HttpResponse.json(
        buildEnvelope({
          ...sample[0],
          id: String(params.id),
          followUps: [{ id: 'fu-new-1', date: body.date, time: '10:00 AM', by: 'Manager', remark: body.remark }],
        }, 'Created'),
        { status: StatusCodes.CREATED },
      );
    }),

    http.patch(`${base}/:id/status`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      const body = (await request.clone().json()) as { status: string };
      return HttpResponse.json(buildEnvelope({ ...sample[0], id: String(params.id), status: body.status }));
    }),

    http.delete(`${base}/:id`, ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
      return HttpResponse.json(buildEnvelope({ deletedIds: [String(params.id)], count: 1 }));
    }),
  ];
}

export const managerMembersEnquiriesHandlers = createManagerMembersEnquiriesHandlers('populated');
