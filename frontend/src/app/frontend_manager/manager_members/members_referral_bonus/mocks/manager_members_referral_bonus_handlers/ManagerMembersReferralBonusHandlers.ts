import { MANAGER_MEMBERS_REFERRAL_BONUS_API } from '@/app/frontend_manager/manager_members/members_referral_bonus/config/manager_members_referral_bonus.url_config';
import {
  MANAGER_MEMBERS_REFERRAL_BONUS_MEMBERS_SCENARIO,
  MANAGER_MEMBERS_REFERRAL_BONUS_SCENARIO_LIST,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/mocks/scenarios/manager_members_referral_bonus.scenarios';
import { http, HttpResponse } from 'msw';

export type ReferralBonusMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-referral-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, errorCode, statusCode: status, requestId: 'msw-referral-err' },
    { status },
  );
}

/**
 * MSW v2 handlers covering all 6 verified backend endpoints owned by
 * manager_members/members_referral_bonus.
 */
export function createManagerMembersReferralBonusHandlers(scenario: ReferralBonusMockScenario = 'populated') {
  const base = `*${MANAGER_MEMBERS_REFERRAL_BONUS_API.LIST}`;

  return [
    http.get(`*${MANAGER_MEMBERS_REFERRAL_BONUS_API.MEMBERS_DIRECTORY}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? [] : MANAGER_MEMBERS_REFERRAL_BONUS_MEMBERS_SCENARIO));
    }),

    http.get(`*${MANAGER_MEMBERS_REFERRAL_BONUS_API.EXPORT_CSV}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(
        buildEnvelope({
          filename: 'manager_referral_bonus_export.csv',
          csv: scenario === 'empty' ? 'Referrer,Referred,Bonus\n' : 'Referrer,Referred,Bonus\nAarav,Rohan,500\n',
          count: scenario === 'empty' ? 0 : 1,
        }),
      );
    }),

    http.get(base, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? [] : MANAGER_MEMBERS_REFERRAL_BONUS_SCENARIO_LIST));
    }),

    http.post(base, async ({ request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      const body = (await request.clone().json()) as { referredMemberName: string };
      return HttpResponse.json(
        buildEnvelope({ id: 'ref-created-1', referredMemberName: body.referredMemberName, status: 'PENDING' }, 'Created'),
        { status: 201 },
      );
    }),

    http.patch(`${base}/:id/approve`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      await request.clone().json();
      return HttpResponse.json(buildEnvelope({ id: String(params.id), status: 'CREDITED' }));
    }),

    http.delete(`${base}/:id`, ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(buildEnvelope({ id: String(params.id), deleted: true }));
    }),
  ];
}

export const managerMembersReferralBonusHandlers = createManagerMembersReferralBonusHandlers('populated');
