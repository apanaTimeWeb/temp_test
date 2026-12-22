// RESPONSIBILITY: 8-state canonical mock scenario catalog for support-tickets (referenced by AI_REPAIR_SCOPE.md).
// FLOW: Unit tests / offline review -> SUPPORT_TICKETS_MOCK_SCENARIOS

export type SupportTicketsMockScenarioKey =
  | 'ideal'
  | 'empty'
  | 'loading'
  | 'validation_error'
  | 'unauthorized'
  | 'forbidden'
  | 'conflict'
  | 'internal_error';

export interface SupportTicketsMockScenario {
  readonly key: SupportTicketsMockScenarioKey;
  readonly httpStatus: number;
  readonly description: string;
  readonly errorCode?: string;
}

export const SUPPORT_TICKETS_MOCK_SCENARIOS: Readonly<
  Record<SupportTicketsMockScenarioKey, SupportTicketsMockScenario>
> = Object.freeze({
  ideal: { key: 'ideal', httpStatus: 200, description: 'Populated support tickets list and SLA summary.' },
  empty: { key: 'empty', httpStatus: 200, description: 'Zero matching support tickets.' },
  loading: { key: 'loading', httpStatus: 200, description: 'In-flight request loading state.' },
  validation_error: { key: 'validation_error', httpStatus: 400, description: 'Invalid query, create, or transition payload.', errorCode: 'SUPPORT.TICKETS.INVALID_QUERY' },
  unauthorized: { key: 'unauthorized', httpStatus: 401, description: 'Missing or invalid JWT token.', errorCode: 'AUTH.UNAUTHORIZED' },
  forbidden: { key: 'forbidden', httpStatus: 403, description: 'Actor role denied for support tickets.', errorCode: 'SUPPORT.TICKETS.FORBIDDEN' },
  conflict: { key: 'conflict', httpStatus: 409, description: 'Duplicate ticket ID conflict.', errorCode: 'SUPPORT.TICKETS.CONFLICT' },
  internal_error: { key: 'internal_error', httpStatus: 500, description: 'PostgreSQL datasource unavailable or query failed.', errorCode: 'SUPPORT.TICKETS.QUERY_FAILED' },
});
