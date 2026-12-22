// RESPONSIBILITY: 8-state canonical mock scenario catalog for system-audit-logs.
// FLOW: Unit tests / offline review -> SYSTEM_AUDIT_LOGS_MOCK_SCENARIOS

export type SystemAuditLogsMockScenarioKey =
  | 'ideal'
  | 'empty'
  | 'loading'
  | 'validation_error'
  | 'unauthorized'
  | 'forbidden'
  | 'conflict'
  | 'internal_error';

export interface SystemAuditLogsMockScenario {
  readonly key: SystemAuditLogsMockScenarioKey;
  readonly httpStatus: number;
  readonly description: string;
  readonly errorCode?: string;
}

export const SYSTEM_AUDIT_LOGS_MOCK_SCENARIOS: Readonly<
  Record<SystemAuditLogsMockScenarioKey, SystemAuditLogsMockScenario>
> = Object.freeze({
  ideal: { key: 'ideal', httpStatus: 200, description: 'Paginated system audit logs with summary.' },
  empty: { key: 'empty', httpStatus: 200, description: 'Zero matching audit log records.' },
  loading: { key: 'loading', httpStatus: 200, description: 'In-flight loading skeleton state.' },
  validation_error: { key: 'validation_error', httpStatus: 400, description: 'Invalid filter query or page/limit.', errorCode: 'SYSTEM_AUDIT_LOGS_BAD_REQUEST' },
  unauthorized: { key: 'unauthorized', httpStatus: 401, description: 'Missing or invalid JWT bearer token.', errorCode: 'AUTH.UNAUTHORIZED' },
  forbidden: { key: 'forbidden', httpStatus: 403, description: 'Missing superadmin.system.audit_logs.view permission.', errorCode: 'SYSTEM_AUDIT_LOGS_FORBIDDEN' },
  conflict: { key: 'conflict', httpStatus: 409, description: 'Not applicable on read-only endpoint (catalog completeness).' },
  internal_error: { key: 'internal_error', httpStatus: 500, description: 'PostgreSQL datasource unavailable or query failed.', errorCode: 'SYSTEM_AUDIT_LOGS_QUERY_FAILED' },
});
