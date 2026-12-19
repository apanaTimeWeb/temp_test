import { MANAGER_MEMBERS_DIRECTORY_API } from '@/app/frontend_manager/manager_members/members_directory/config/manager_members_directory.url_config';
import {
  MANAGER_MEMBERS_DIRECTORY_SCENARIO_LIST,
  MANAGER_MEMBERS_DIRECTORY_SCENARIO_UPDATED,
} from '@/app/frontend_manager/manager_members/members_directory/mocks/scenarios/manager_members_directory.scenarios';
import { http, HttpResponse } from 'msw';

export type MembersDirectoryMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-directory-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, errorCode, statusCode: status, requestId: 'msw-directory-err' },
    { status },
  );
}

/**
 * MSW v2 handlers covering all 7 verified backend endpoints owned by
 * manager_members/members_directory.
 */
export function createManagerMembersDirectoryHandlers(scenario: MembersDirectoryMockScenario = 'populated') {
  const base = `*${MANAGER_MEMBERS_DIRECTORY_API.LIST}`;

  return [
    http.get(`*${MANAGER_MEMBERS_DIRECTORY_API.OPTIONS}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(
        buildEnvelope({
          plans: [{ id: 'plan-1', name: 'Monthly', priceMinor: 100000, durationDays: 30 }],
          shifts: [{ id: 'shift-1', name: 'Morning' }],
          availableSeats: [{ id: 'seat-1', seatCode: 'S-01' }],
          availableLockers: [{ id: 'locker-1', lockerCode: 'L-01' }],
        }),
      );
    }),

    http.get(`*${MANAGER_MEMBERS_DIRECTORY_API.EXPORT_CSV}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(
        buildEnvelope({
          filename: 'manager_members_directory.csv',
          csv: 'id,name\nmem-101,Aarav',
          count: scenario === 'empty' ? 0 : 1,
        }),
      );
    }),

    http.get(`${base}/:id`, ({ params }) => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(
        buildEnvelope({ ...MANAGER_MEMBERS_DIRECTORY_SCENARIO_LIST[0], id: String(params.id) }),
      );
    }),

    http.get(base, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(
        buildEnvelope(scenario === 'empty' ? [] : MANAGER_MEMBERS_DIRECTORY_SCENARIO_LIST),
      );
    }),

    http.patch(`${base}/:id/status`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      const body = (await request.clone().json()) as { status: string };
      return HttpResponse.json(buildEnvelope({ ...MANAGER_MEMBERS_DIRECTORY_SCENARIO_UPDATED, id: String(params.id), status: body.status }));
    }),

    http.post(`${base}/:id/graduate`, ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      return HttpResponse.json(buildEnvelope({ ...MANAGER_MEMBERS_DIRECTORY_SCENARIO_UPDATED, id: String(params.id) }));
    }),

    http.patch(`${base}/:id`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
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
