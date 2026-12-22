import { MANAGER_MEMBERS_ID_CARD_GENERATOR_API } from '@/app/frontend_manager/manager_members/members_id_card_generator/config/manager_members_id_card_generator.url_config';
import { MANAGER_MEMBERS_ID_CARD_GENERATOR_SCENARIO_LIST } from '@/app/frontend_manager/manager_members/members_id_card_generator/mocks/scenarios/manager_members_id_card_generator.scenarios';
import { http, HttpResponse } from 'msw';

export type IdCardGeneratorMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-id-card-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, errorCode, statusCode: status, requestId: 'msw-id-card-err' },
    { status },
  );
}

/**
 * MSW v2 handlers covering all 5 verified backend endpoints owned by
 * manager_members/members_id_card_generator.
 */
export function createManagerMembersIdCardGeneratorHandlers(scenario: IdCardGeneratorMockScenario = 'populated') {
  const base = `*${MANAGER_MEMBERS_ID_CARD_GENERATOR_API.ISSUED_LIST}`;
  const sampleStudent = MANAGER_MEMBERS_ID_CARD_GENERATOR_SCENARIO_LIST[0];
  const sampleCard = {
    id: 'card-101',
    memberId: sampleStudent.id,
    cardNumber: 'ID-LIB-101',
    templateCode: 'STANDARD_QR',
    printCount: 1,
    status: 'ACTIVE',
  };

  return [
    http.get(`*${MANAGER_MEMBERS_ID_CARD_GENERATOR_API.LIST}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? [] : MANAGER_MEMBERS_ID_CARD_GENERATOR_SCENARIO_LIST));
    }),

    http.get(`${base}/:id`, ({ params }) => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(buildEnvelope({ ...sampleStudent, id: String(params.id) }));
    }),

    http.get(base, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? [] : [sampleCard]));
    }),

    http.post(base, async ({ request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      const body = (await request.clone().json()) as { memberId: string; templateCode?: string };
      return HttpResponse.json(
        buildEnvelope({ ...sampleCard, id: 'card-created-1', memberId: body.memberId, templateCode: body.templateCode ?? 'STANDARD_QR' }, 'Created'),
        { status: 201 },
      );
    }),

    http.patch(`${base}/:id/print`, ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(buildEnvelope({ ...sampleCard, id: String(params.id), printCount: 2 }));
    }),
  ];
}

export const managerMembersIdCardGeneratorHandlers = createManagerMembersIdCardGeneratorHandlers('populated');
