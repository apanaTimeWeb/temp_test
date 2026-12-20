// RESPONSIBILITY: 8-state canonical mock scenario catalog for system-health-overview.
// FLOW: Unit tests / offline review -> SYSTEM_HEALTH_MOCK_SCENARIOS

export type SystemHealthMockScenarioKey =
  | 'ideal'
  | 'empty'
  | 'loading'
  | 'validation_error'
  | 'unauthorized'
  | 'forbidden'
  | 'conflict'
  | 'internal_error';

export interface SystemHealthMockScenario {
  readonly key: SystemHealthMockScenarioKey;
  readonly httpStatus: number;
  readonly description: string;
  readonly errorCode?: string;
}

export const SYSTEM_HEALTH_MOCK_SCENARIOS: Readonly<
  Record<SystemHealthMockScenarioKey, SystemHealthMockScenario>
> = Object.freeze({
  ideal: { key: 'ideal', httpStatus: 200, description: 'Live HEALTHY telemetry snapshot.' },
  empty: { key: 'empty', httpStatus: 200, description: 'Default runtime controls & deployments when DB state rows are 0.' },
  loading: { key: 'loading', httpStatus: 200, description: 'In-flight probe loading state.' },
  validation_error: { key: 'validation_error', httpStatus: 400, description: 'Unknown runtime control flag or invalid format.', errorCode: 'SYSTEM_HEALTH_OVERVIEW_BAD_REQUEST' },
  unauthorized: { key: 'unauthorized', httpStatus: 401, description: 'Missing or invalid JWT bearer token.', errorCode: 'AUTH.UNAUTHORIZED' },
  forbidden: { key: 'forbidden', httpStatus: 403, description: 'Missing superadmin.system.health.view permission.', errorCode: 'SYSTEM_HEALTH_OVERVIEW_FORBIDDEN' },
  conflict: { key: 'conflict', httpStatus: 409, description: 'Catalog completeness placeholder (singleton state).' },
  internal_error: { key: 'internal_error', httpStatus: 500, description: 'Persistence failure on diagnostics/action.', errorCode: 'SYSTEM_HEALTH_OVERVIEW_INTERNAL_ERROR' },
});
