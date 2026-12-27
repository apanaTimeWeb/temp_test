import { MANAGER_MEMBERS_ALUMNI_API } from '@/app/frontend_manager/manager_members/members_alumni/config/manager_members_alumni.url_config';
import {
  MANAGER_MEMBERS_ALUMNI_MEMBERS_SCENARIO,
  MANAGER_MEMBERS_ALUMNI_RECORDS_SCENARIO,
} from '@/app/frontend_manager/manager_members/members_alumni/mocks/scenarios/manager_members_alumni.scenarios';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

export type AlumniMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-alumni-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, error: errorCode, errorCode, statusCode: status, requestId: 'msw-alumni-err' },
    { status },
  );
}

function scenarioError(scenario: AlumniMockScenario) {
  if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
  if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
  if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
  return null;
}

/**
 * MSW v2 handlers covering all 4 verified backend endpoints owned by
 * manager_members/members_alumni.
 */
export function createManagerMembersAlumniHandlers(scenario: AlumniMockScenario = 'populated') {
  const base = `*${MANAGER_MEMBERS_ALUMNI_API.LIST}`;

  return [
    http.get(`*${MANAGER_MEMBERS_ALUMNI_API.MEMBERS_DIRECTORY}`, () => {
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? [] : MANAGER_MEMBERS_ALUMNI_MEMBERS_SCENARIO));
    }),

    http.get(base, () => {
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? [] : MANAGER_MEMBERS_ALUMNI_RECORDS_SCENARIO));
    }),

    http.post(base, async ({ request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      const err = scenarioError(scenario);
      if (err) return err;
      const body = (await request.clone().json()) as { exam?: string };
      return HttpResponse.json(buildEnvelope({ id: 'alm-created-1', exam: body.exam ?? '' }, 'Created'), { status: StatusCodes.CREATED });
    }),

    http.delete(`${base}/:id`, ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope({ id: String(params.id) }, 'Deleted'));
    }),
  ];
}

export const managerMembersAlumniHandlers = createManagerMembersAlumniHandlers('populated');
