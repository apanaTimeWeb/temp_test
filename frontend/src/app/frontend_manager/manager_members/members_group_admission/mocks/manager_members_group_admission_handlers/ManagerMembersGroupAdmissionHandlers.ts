import { MANAGER_MEMBERS_GROUP_ADMISSION_API } from '@/app/frontend_manager/manager_members/members_group_admission/config/manager_members_group_admission.url_config';
import { MANAGER_STUDENTS_FIXTURES } from '@/app/frontend_manager/manager_members/members_group_admission/mocks/manager_members_group_admission_fixtures/ManagerMembersGroupAdmissionFixtures';
import {
  MANAGER_MEMBERS_GROUP_ADMISSION_BATCHES_SCENARIO,
  MANAGER_MEMBERS_GROUP_ADMISSION_OPTIONS_SCENARIO,
} from '@/app/frontend_manager/manager_members/members_group_admission/mocks/scenarios/manager_members_group_admission.scenarios';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

export type GroupAdmissionMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-group-admission-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string, error = errorCode) {
  return HttpResponse.json(
    { success: false, message, data: null, error, errorCode, statusCode: status, requestId: 'msw-group-admission-err' },
    { status },
  );
}

function scenarioError(scenario: GroupAdmissionMockScenario) {
  if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error', 'INTERNAL_SERVER_ERROR');
  if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized', 'UNAUTHORIZED');
  if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout', 'GATEWAY_TIMEOUT');
  return null;
}

/**
 * MSW v2 handlers covering all 5 verified backend endpoints owned by
 * manager_members/members_group_admission.
 */
export function createManagerMembersGroupAdmissionHandlers(scenario: GroupAdmissionMockScenario = 'populated') {
  const base = `*${MANAGER_MEMBERS_GROUP_ADMISSION_API.GROUPS}`;

  return [
    http.get(`*${MANAGER_MEMBERS_GROUP_ADMISSION_API.BRANCH_INFO}`, () => {
      return scenarioError(scenario) ?? HttpResponse.json(buildEnvelope({ branchId: MANAGER_MEMBERS_GROUP_ADMISSION_OPTIONS_SCENARIO.branchId }));
    }),

    http.get(`*${MANAGER_MEMBERS_GROUP_ADMISSION_API.OPTIONS}`, () => {
      const err = scenarioError(scenario);
      if (err) return err;
      if (scenario === 'empty') {
        return HttpResponse.json(
          buildEnvelope({ branchId: MANAGER_MEMBERS_GROUP_ADMISSION_OPTIONS_SCENARIO.branchId, plans: [], shifts: [], availableSeats: [] }),
        );
      }
      return HttpResponse.json(buildEnvelope(MANAGER_MEMBERS_GROUP_ADMISSION_OPTIONS_SCENARIO));
    }),

    http.get(`${base}/:id`, ({ params }) => {
      const err = scenarioError(scenario);
      if (err) return err;
      const fixture = MANAGER_STUDENTS_FIXTURES[0];
      return HttpResponse.json(buildEnvelope({ ...fixture, id: String(params.id) }));
    }),

    http.get(base, () => {
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? [] : MANAGER_MEMBERS_GROUP_ADMISSION_BATCHES_SCENARIO));
    }),

    http.post(base, async ({ request }) => {
      const idempotencyKey = request.headers.get('Idempotency-Key');
      if (!idempotencyKey) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required', 'BAD_REQUEST');
      }
      const err = scenarioError(scenario);
      if (err) return err;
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
        { status: StatusCodes.CREATED },
      );
    }),
  ];
}

export const managerMembersGroupAdmissionHandlers = createManagerMembersGroupAdmissionHandlers('populated');
