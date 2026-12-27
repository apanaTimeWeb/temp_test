import { MANAGER_MEMBERS_DIRECTORY_API } from '@/app/frontend_manager/manager_members/members_directory/config/manager_members_directory.url_config';
import {
  MANAGER_MEMBERS_DIRECTORY_SCENARIO_LIST,
  MANAGER_MEMBERS_DIRECTORY_SCENARIO_UPDATED,
} from '@/app/frontend_manager/manager_members/members_directory/mocks/scenarios/manager_members_directory.scenarios';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

export type MembersDirectoryMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-directory-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string, error = errorCode) {
  return HttpResponse.json(
    { success: false, message, data: null, error, errorCode, statusCode: status, requestId: 'msw-directory-err' },
    { status },
  );
}

function scenarioError(scenario: MembersDirectoryMockScenario) {
  if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error', 'INTERNAL_SERVER_ERROR');
  if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized', 'UNAUTHORIZED');
  if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout', 'GATEWAY_TIMEOUT');
  return null;
}

/**
 * MSW v2 handlers covering all 7 verified backend endpoints owned by
 * manager_members/members_directory.
 */
export function createManagerMembersDirectoryHandlers(scenario: MembersDirectoryMockScenario = 'populated') {
  const base = `*${MANAGER_MEMBERS_DIRECTORY_API.LIST}`;

  return [
    http.get(`*${MANAGER_MEMBERS_DIRECTORY_API.OPTIONS}`, () => {
      return scenarioError(scenario) ?? HttpResponse.json(
        buildEnvelope({
          plans: [{ id: 'plan-1', name: 'Monthly', priceMinor: 100000, durationDays: 30 }],
          shifts: [{ id: 'shift-1', name: 'Morning' }],
          availableSeats: [{ id: 'seat-1', seatCode: 'S-01' }],
          availableLockers: [{ id: 'locker-1', lockerCode: 'L-01' }],
        }),
      );
    }),

    http.get(`*${MANAGER_MEMBERS_DIRECTORY_API.EXPORT_CSV}`, () => {
      return scenarioError(scenario) ?? HttpResponse.json(
        buildEnvelope({
          filename: 'manager_members_directory.csv',
          csv: 'id,name\nmem-101,Aarav',
          count: scenario === 'empty' ? 0 : 1,
        }),
      );
    }),

    http.get(`${base}/:id`, ({ params }) => {
      return scenarioError(scenario) ?? HttpResponse.json(
        buildEnvelope({ ...MANAGER_MEMBERS_DIRECTORY_SCENARIO_LIST[0], id: String(params.id) }),
      );
    }),

    http.get(base, () => {
      return scenarioError(scenario) ?? HttpResponse.json(
        buildEnvelope(scenario === 'empty' ? [] : MANAGER_MEMBERS_DIRECTORY_SCENARIO_LIST),
      );
    }),

    http.patch(`${base}/:id/status`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required', 'BAD_REQUEST');
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error', 'INTERNAL_SERVER_ERROR');
      const body = (await request.clone().json()) as { status: string };
      return HttpResponse.json(buildEnvelope({ ...MANAGER_MEMBERS_DIRECTORY_SCENARIO_UPDATED, id: String(params.id), status: body.status }));
    }),

    http.post(`${base}/:id/graduate`, ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required', 'BAD_REQUEST');
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error', 'INTERNAL_SERVER_ERROR');
      return HttpResponse.json(buildEnvelope({ ...MANAGER_MEMBERS_DIRECTORY_SCENARIO_UPDATED, id: String(params.id) }));
    }),

    http.patch(`${base}/:id`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required', 'BAD_REQUEST');
      if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error', 'INTERNAL_SERVER_ERROR');
      const body = (await request.clone().json()) as { name?: string };
      return HttpResponse.json(
        buildEnvelope({
          ...MANAGER_MEMBERS_DIRECTORY_SCENARIO_UPDATED,
          id: String(params.id),
          name: body.name ?? MANAGER_MEMBERS_DIRECTORY_SCENARIO_UPDATED.name,
        }),
      );
    }),
  ];
}

export const managerMembersDirectoryHandlers = createManagerMembersDirectoryHandlers('populated');
