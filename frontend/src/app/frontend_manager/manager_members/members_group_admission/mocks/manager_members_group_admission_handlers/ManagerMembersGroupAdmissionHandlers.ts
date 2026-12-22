import { MANAGER_MEMBERS_GROUP_ADMISSION_API } from '@/app/frontend_manager/manager_members/members_group_admission/config/manager_members_group_admission.url_config';
import { MANAGER_STUDENTS_FIXTURES } from '@/app/frontend_manager/manager_members/members_group_admission/mocks/manager_members_group_admission_fixtures/ManagerMembersGroupAdmissionFixtures';
import {
  MANAGER_MEMBERS_GROUP_ADMISSION_BATCHES_SCENARIO,
  MANAGER_MEMBERS_GROUP_ADMISSION_OPTIONS_SCENARIO,
} from '@/app/frontend_manager/manager_members/members_group_admission/mocks/scenarios/manager_members_group_admission.scenarios';
import { http, HttpResponse } from 'msw';

export type GroupAdmissionMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-group-admission-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, errorCode, statusCode: status, requestId: 'msw-group-admission-err' },
    { status },
  );
}

/**
 * MSW v2 handlers covering all 5 verified backend endpoints owned by
 * manager_members/members_group_admission.
 */
export function createManagerMembersGroupAdmissionHandlers(scenario: GroupAdmissionMockScenario = 'populated') {
  const base = `*${MANAGER_MEMBERS_GROUP_ADMISSION_API.GROUPS}`;

  return [
    http.get(`*${MANAGER_MEMBERS_GROUP_ADMISSION_API.BRANCH_INFO}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(buildEnvelope({ branchId: MANAGER_MEMBERS_GROUP_ADMISSION_OPTIONS_SCENARIO.branchId }));
    }),

    http.get(`*${MANAGER_MEMBERS_GROUP_ADMISSION_API.OPTIONS}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      if (scenario === 'empty') {
        return HttpResponse.json(
          buildEnvelope({ branchId: MANAGER_MEMBERS_GROUP_ADMISSION_OPTIONS_SCENARIO.branchId, plans: [], shifts: [], availableSeats: [] }),
        );
      }
      return HttpResponse.json(buildEnvelope(MANAGER_MEMBERS_GROUP_ADMISSION_OPTIONS_SCENARIO));
    }),

    http.get(`${base}/:id`, ({ params }) => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      const fixture = MANAGER_STUDENTS_FIXTURES[0];
      return HttpResponse.json(buildEnvelope({ ...fixture, id: String(params.id) }));
    }),

    http.get(base, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? [] : MANAGER_MEMBERS_GROUP_ADMISSION_BATCHES_SCENARIO));
    }),

    http.post(base, async ({ request }) => {
      const idempotencyKey = request.headers.get('Idempotency-Key');
      if (!idempotencyKey) {
        return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      const body = (await request.clone().json()) as { groupName: string; members?: unknown[] };
      return HttpResponse.json(
        buildEnvelope(
          {
            id: 'grp-created-1',
            batchId: 'GRP-CREATED-1',
            groupName: body.groupName,
            memberCount: Array.isArray(body.members) ? body.members.length : 0,
            status: 'ACTIVE',
          },
          'Created',
        ),
        { status: 201 },
      );
    }),
  ];
}

export const managerMembersGroupAdmissionHandlers = createManagerMembersGroupAdmissionHandlers('populated');
