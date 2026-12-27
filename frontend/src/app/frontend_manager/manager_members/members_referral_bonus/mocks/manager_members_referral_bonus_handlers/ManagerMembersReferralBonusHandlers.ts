import { MANAGER_MEMBERS_REFERRAL_BONUS_API } from '@/app/frontend_manager/manager_members/members_referral_bonus/config/manager_members_referral_bonus.url_config';
import {
  MANAGER_MEMBERS_REFERRAL_BONUS_MEMBERS_SCENARIO,
  MANAGER_MEMBERS_REFERRAL_BONUS_SCENARIO_LIST,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/mocks/scenarios/manager_members_referral_bonus.scenarios';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

export type ReferralBonusMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-referral-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, error: errorCode, errorCode, statusCode: status, requestId: 'msw-referral-err' },
    { status },
  );
}

function scenarioError(scenario: ReferralBonusMockScenario) {
  if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error');
  if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized');
  if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout');
  return null;
}

/**
 * MSW v2 handlers covering all 7 verified backend endpoints owned by
 * manager_members/members_referral_bonus.
 */
export function createManagerMembersReferralBonusHandlers(scenario: ReferralBonusMockScenario = 'populated') {
  const base = `*${MANAGER_MEMBERS_REFERRAL_BONUS_API.LIST}`;

  return [
    http.get(`*${MANAGER_MEMBERS_REFERRAL_BONUS_API.MEMBERS_DIRECTORY}`, () => {
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? [] : MANAGER_MEMBERS_REFERRAL_BONUS_MEMBERS_SCENARIO));
    }),

    http.get(`*${MANAGER_MEMBERS_REFERRAL_BONUS_API.EXPORT_CSV}`, () => {
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(
        buildEnvelope({
          filename: 'manager_referral_bonus_export.csv',
          csv: scenario === 'empty' ? 'Referrer,Referred,Bonus\n' : 'Referrer,Referred,Bonus\nAarav,Rohan,500\n',
          count: scenario === 'empty' ? 0 : 1,
        }),
      );
    }),

    http.get(base, () => {
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope(scenario === 'empty' ? [] : MANAGER_MEMBERS_REFERRAL_BONUS_SCENARIO_LIST));
    }),

    http.post(base, async ({ request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      const err = scenarioError(scenario);
      if (err) return err;
      const body = (await request.clone().json()) as { referredMemberName: string };
      return HttpResponse.json(
        buildEnvelope({ id: 'ref-created-1', referredMemberName: body.referredMemberName, status: 'PENDING' }, 'Created'),
        { status: StatusCodes.CREATED },
      );
    }),

    http.patch(`${base}/:id/approve`, async ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      const err = scenarioError(scenario);
      if (err) return err;
      await request.clone().json();
      return HttpResponse.json(buildEnvelope({ id: String(params.id), status: 'CREDITED' }));
    }),

    http.patch(`${base}/:id/vouchers/:voucherId/reverse`, ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope({ id: String(params.id), voucherId: String(params.voucherId), status: 'PENDING' }));
    }),

    http.delete(`${base}/:id`, ({ params, request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope({ id: String(params.id), deleted: true }));
    }),
  ];
}

export const managerMembersReferralBonusHandlers = createManagerMembersReferralBonusHandlers('populated');
