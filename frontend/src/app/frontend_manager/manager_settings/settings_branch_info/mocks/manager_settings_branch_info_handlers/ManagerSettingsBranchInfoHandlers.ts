import { MANAGER_SETTINGS_BRANCH_INFO_API } from '@/app/frontend_manager/manager_settings/settings_branch_info/config/manager_settings_branch_info.url_config';
import { MANAGER_SETTINGS_BRANCH_INFO_SCENARIOS } from '@/app/frontend_manager/manager_settings/settings_branch_info/mocks/scenarios/manager_settings_branch_info.scenarios';
import { delay, http, HttpResponse } from 'msw';

const TEST_REQUEST_ID = 'msw-manager-settings-branch-info';

export type ManagerSettingsBranchInfoMswScenario = 'populated' | 'empty' | 'serverError' | 'unauthorized' | 'timeout';

/** Scenario-aware MSW v2 handlers for both verified endpoints: GET & PATCH /api/v1/manager/settings/branch-info. */
export function createManagerSettingsBranchInfoHandlers(scenario: ManagerSettingsBranchInfoMswScenario = 'populated') {
  return [
    http.get(`*${MANAGER_SETTINGS_BRANCH_INFO_API.GET_INFO}`, async () => {
      if (scenario === 'timeout') {
        await delay(500);
        return HttpResponse.error();
      }
      if (scenario === 'unauthorized') {
        return HttpResponse.json({ success: false, message: 'Unauthorized', data: null, errorCode: 'UNAUTHORIZED', statusCode: 401, requestId: TEST_REQUEST_ID }, { status: 401 });
      }
      if (scenario === 'serverError') {
        return HttpResponse.json({ success: false, message: 'Synthetic server error', data: null, errorCode: 'INTERNAL_SERVER_ERROR', statusCode: 500, requestId: TEST_REQUEST_ID }, { status: 500 });
      }
      return HttpResponse.json({
        success: true,
        message: 'OK',
        data: scenario === 'empty' ? {} : MANAGER_SETTINGS_BRANCH_INFO_SCENARIOS.branchInfo,
        requestId: TEST_REQUEST_ID,
      });
    }),
    http.patch(`*${MANAGER_SETTINGS_BRANCH_INFO_API.UPDATE_INFO}`, async ({ request }) => {
      if (scenario === 'timeout') {
        await delay(500);
        return HttpResponse.error();
      }
      if (scenario === 'unauthorized') {
        return HttpResponse.json({ success: false, message: 'Unauthorized', data: null, errorCode: 'UNAUTHORIZED', statusCode: 401, requestId: TEST_REQUEST_ID }, { status: 401 });
      }
      if (scenario === 'serverError') {
        return HttpResponse.json({ success: false, message: 'Synthetic server error', data: null, errorCode: 'INTERNAL_SERVER_ERROR', statusCode: 500, requestId: TEST_REQUEST_ID }, { status: 500 });
      }
      const idemKey = request.headers.get('Idempotency-Key');
      if (!idemKey || !idemKey.trim()) {
        return HttpResponse.json({ success: false, message: 'Missing Idempotency-Key header', data: null, errorCode: 'MISSING_IDEMPOTENCY_KEY', statusCode: 400, requestId: TEST_REQUEST_ID }, { status: 400 });
      }
      return HttpResponse.json({
        success: true,
        message: 'Updated',
        data: MANAGER_SETTINGS_BRANCH_INFO_SCENARIOS.branchInfo,
        requestId: TEST_REQUEST_ID,
      });
    }),
  ];
}
