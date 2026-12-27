import { MANAGER_MEMBERS_NEW_ADMISSION_API } from '@/app/frontend_manager/manager_members/members_new_admission/config/manager_members_new_admission.url_config';
import {
  MANAGER_MEMBERS_NEW_ADMISSION_BRANCH_SCENARIO,
  MANAGER_MEMBERS_NEW_ADMISSION_CREATED_SCENARIO,
  MANAGER_MEMBERS_NEW_ADMISSION_OPTIONS_SCENARIO,
} from '@/app/frontend_manager/manager_members/members_new_admission/mocks/scenarios/manager_members_new_admission.scenarios';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

export type NewAdmissionMockScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

function buildEnvelope<T>(data: T, message = 'OK') {
  return { success: true, message, data, requestId: 'msw-new-admission-req' };
}

function buildErrorEnvelope(status: number, errorCode: string, message: string, error = errorCode) {
  return HttpResponse.json(
    { success: false, message, data: null, error, errorCode, statusCode: status, requestId: 'msw-new-admission-err' },
    { status },
  );
}

function scenarioError(scenario: NewAdmissionMockScenario) {
  if (scenario === 'serverError') return buildErrorEnvelope(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', 'Internal server error', 'INTERNAL_SERVER_ERROR');
  if (scenario === 'unauthorized') return buildErrorEnvelope(StatusCodes.UNAUTHORIZED, 'UNAUTHORIZED', 'Unauthorized', 'UNAUTHORIZED');
  if (scenario === 'timeout') return buildErrorEnvelope(StatusCodes.GATEWAY_TIMEOUT, 'GATEWAY_TIMEOUT', 'Gateway timeout', 'GATEWAY_TIMEOUT');
  return null;
}

/**
 * MSW v2 handlers covering all 7 verified backend endpoints owned by
 * manager_members/members_new_admission.
 */
export function createManagerMembersNewAdmissionHandlers(scenario: NewAdmissionMockScenario = 'populated') {
  return [
    http.get(`*${MANAGER_MEMBERS_NEW_ADMISSION_API.BRANCH_INFO}`, () => {
      return scenarioError(scenario) ?? HttpResponse.json(buildEnvelope(MANAGER_MEMBERS_NEW_ADMISSION_BRANCH_SCENARIO));
    }),

    http.get(`*${MANAGER_MEMBERS_NEW_ADMISSION_API.OPTIONS}`, () => {
      const err = scenarioError(scenario);
      if (err) return err;
      if (scenario === 'empty') {
        return HttpResponse.json(buildEnvelope({ plans: [], shifts: [], availableSeats: [], availableLockers: [] }));
      }
      return HttpResponse.json(buildEnvelope(MANAGER_MEMBERS_NEW_ADMISSION_OPTIONS_SCENARIO));
    }),

    http.get(`*${MANAGER_MEMBERS_NEW_ADMISSION_API.CREATE}/enquiries/:enquiryId`, ({ params }) => {
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope({
        id: String(params.enquiryId),
        branchId: MANAGER_MEMBERS_NEW_ADMISSION_BRANCH_SCENARIO.branchId,
        name: 'Sample Lead',
        phone: '9876543210',
        preferredShift: null,
        notes: null,
        status: 'NEW',
      }));
    }),

    http.get(`*${MANAGER_MEMBERS_NEW_ADMISSION_API.CREATE}/coupons/validate`, ({ request }) => {
      const err = scenarioError(scenario);
      if (err) return err;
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
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required', 'BAD_REQUEST');
      }
      const err = scenarioError(scenario);
      if (err) return err;
      await request.clone().json();
      return HttpResponse.json(buildEnvelope(MANAGER_MEMBERS_NEW_ADMISSION_CREATED_SCENARIO, 'Created'), { status: StatusCodes.CREATED });
    }),

    http.post(`*${MANAGER_MEMBERS_NEW_ADMISSION_API.CREATE}/:memberId/photo`, ({ request, params }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required', 'BAD_REQUEST');
      }
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope({ memberId: String(params.memberId), storageKey: 'msw-photo.png', mimeType: 'image/png', sizeBytes: 128 }));
    }),

    http.post(`*${MANAGER_MEMBERS_NEW_ADMISSION_API.CREATE}/:memberId/documents`, ({ request, params }) => {
      if (!request.headers.get('Idempotency-Key')) {
        return buildErrorEnvelope(StatusCodes.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header required', 'BAD_REQUEST');
      }
      const err = scenarioError(scenario);
      if (err) return err;
      return HttpResponse.json(buildEnvelope({ memberId: String(params.memberId), document: { id: 'doc-msw-1', storageKey: 'msw-doc.pdf', status: 'Pending' } }));
    }),
  ];
}

export const managerMembersNewAdmissionHandlers = createManagerMembersNewAdmissionHandlers('populated');
