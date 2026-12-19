import { MANAGER_MEMBERS_NEW_ADMISSION_API } from '@/app/frontend_manager/manager_members/members_new_admission/config/manager_members_new_admission.url_config';
import {
  MANAGER_MEMBERS_NEW_ADMISSION_BRANCH_SCENARIO,
  MANAGER_MEMBERS_NEW_ADMISSION_CREATED_SCENARIO,
  MANAGER_MEMBERS_NEW_ADMISSION_OPTIONS_SCENARIO,
} from '@/app/frontend_manager/manager_members/members_new_admission/mocks/scenarios/manager_members_new_admission.scenarios';
import { http, HttpResponse } from 'msw';

export type NewAdmissionMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-new-admission-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string) {
  return HttpResponse.json(
    { success: false, message, data: null, errorCode, statusCode: status, requestId: 'msw-new-admission-err' },
    { status },
  );
}

/**
 * MSW v2 handlers covering all 4 verified backend endpoints owned by
 * manager_members/members_new_admission.
 */
export function createManagerMembersNewAdmissionHandlers(scenario: NewAdmissionMockScenario = 'populated') {
  return [
    http.get(`*${MANAGER_MEMBERS_NEW_ADMISSION_API.BRANCH_INFO}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      return HttpResponse.json(buildEnvelope(MANAGER_MEMBERS_NEW_ADMISSION_BRANCH_SCENARIO));
    }),

    http.get(`*${MANAGER_MEMBERS_NEW_ADMISSION_API.OPTIONS}`, () => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      if (scenario === 'empty') {
        return HttpResponse.json(buildEnvelope({ plans: [], shifts: [], availableSeats: [], availableLockers: [] }));
      }
      return HttpResponse.json(buildEnvelope(MANAGER_MEMBERS_NEW_ADMISSION_OPTIONS_SCENARIO));
    }),

    http.get('*/api/v1/manager/members/new-admission/coupons/validate', ({ request }) => {
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      const url = new URL(request.url);
      const code = (url.searchParams.get('code') ?? 'DIS-100').toUpperCase();
      return HttpResponse.json(
        buildEnvelope({
          couponId: '44444444-4444-4444-8444-444444444444',
          code,
          discountType: 'FLAT',
          discountValue: 100,
          discountMinor: 10000,
          currency: 'INR',
          branchApplicability: 'MAIN BRANCH',
          validUntil: '2026-12-31',
        }),
      );
    }),

    http.post(`*${MANAGER_MEMBERS_NEW_ADMISSION_API.CREATE}`, async ({ request }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(400, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required');
      }
      if (scenario === 'serverError') return buildErrorEnvelope(500, 'INTERNAL_ERROR', 'Internal server error');
      if (scenario === 'unauthorized') return buildErrorEnvelope(401, 'UNAUTHORIZED', 'Unauthorized');
      if (scenario === 'timeout') return buildErrorEnvelope(504, 'GATEWAY_TIMEOUT', 'Gateway timeout');
      await request.clone().json();
      return HttpResponse.json(buildEnvelope(MANAGER_MEMBERS_NEW_ADMISSION_CREATED_SCENARIO, 'Created'), { status: 201 });
    }),
  ];
}

export const managerMembersNewAdmissionHandlers = createManagerMembersNewAdmissionHandlers('populated');
