// RESPONSIBILITY: 8-state canonical mock scenario catalog for subscriptions-overview (referenced by AI_REPAIR_SCOPE.md).
// FLOW: Unit tests / offline review -> OVERVIEW_MOCK_SCENARIOS

export type OverviewMockScenarioKey =
  | 'ideal'
  | 'empty'
  | 'loading'
  | 'validation_error'
  | 'unauthorized'
  | 'forbidden'
  | 'conflict'
  | 'internal_error';

export interface OverviewMockScenario {
  readonly key: OverviewMockScenarioKey;
  readonly httpStatus: number;
  readonly description: string;
  readonly errorCode?: string;
}

export const OVERVIEW_MOCK_SCENARIOS: Readonly<Record<OverviewMockScenarioKey, OverviewMockScenario>> = Object.freeze({
  ideal: { key: 'ideal', httpStatus: 200, description: 'Populated subscription overview list and KPI summary.' },
  empty: { key: 'empty', httpStatus: 200, description: 'Zero matching subscriptions.' },
  loading: { key: 'loading', httpStatus: 200, description: 'In-flight loading skeleton state.' },
  validation_error: { key: 'validation_error', httpStatus: 400, description: 'Invalid filter or mutation payload.', errorCode: 'SUBSCRIPTIONS.OVERVIEW.INVALID_FILTER' },
  unauthorized: { key: 'unauthorized', httpStatus: 401, description: 'Missing or invalid JWT bearer token.', errorCode: 'AUTH.UNAUTHORIZED' },
  forbidden: { key: 'forbidden', httpStatus: 403, description: 'Missing granular subscription permission.', errorCode: 'SUBSCRIPTIONS.OVERVIEW.PERMISSION_DENIED' },
  conflict: { key: 'conflict', httpStatus: 409, description: 'Optimistic revision mismatch or duplicate record.', errorCode: 'SUBSCRIPTIONS.OVERVIEW.REVISION_OR_DELETED_CONFLICT' },
  internal_error: { key: 'internal_error', httpStatus: 500, description: 'PostgreSQL datasource unavailable or query failed.', errorCode: 'SUBSCRIPTIONS.OVERVIEW.QUERY_FAILED' },
});
