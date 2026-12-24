// RESPONSIBILITY: Preserve closed API error metadata (statusCode + errorCode) for plans_pricing_catalog without exposing raw server messages.
// FLOW: useSuperadminPlansPricingCatalog -> PlansCatalogRequestError -> SuperadminPlansPricingCatalogPageClient -> localized toast message.

export class PlansCatalogRequestError extends Error {
  readonly statusCode: number;
  readonly errorCode: string;

  constructor(fallbackKey: string, statusCode?: number, errorCode?: string) {
    super(fallbackKey);
    this.name = 'PlansCatalogRequestError';
    this.statusCode = typeof statusCode === 'number' ? statusCode : 0;
    this.errorCode = typeof errorCode === 'string' && /^[A-Z0-9._-]{1,80}$/.test(errorCode) ? errorCode : '';
  }
}

export function resolvePlansCatalogError(err: unknown): { key: string; errorCode: string; shouldRefetch: boolean } {
  if (!(err instanceof PlansCatalogRequestError)) {
    return { key: 'COPY.PLANS_TOAST_SAVE_ERROR', errorCode: '', shouldRefetch: false };
  }
  const errorCode = err.errorCode;
  if (errorCode === 'PLANS.REVISION.CONFLICT') {
    return { key: 'COPY.PLANS_CONFLICT_REVISION', errorCode, shouldRefetch: true };
  }
  if (errorCode === 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH') {
    return { key: 'COPY.PLANS_CONFLICT_IDEMPOTENCY', errorCode, shouldRefetch: false };
  }
  if (errorCode === 'IDEMPOTENCY.REQUEST.IN_PROGRESS') {
    return { key: 'COPY.PLANS_CONFLICT_IN_PROGRESS', errorCode, shouldRefetch: false };
  }
  if (errorCode === 'PLANS.COMMAND.POLICY_DENIED') {
    return { key: 'COPY.PLANS_CONFLICT_POLICY', errorCode, shouldRefetch: false };
  }
  if (err.statusCode === 409) {
    return { key: 'COPY.PLANS_CONFLICT_GENERIC', errorCode: errorCode || 'PLANS.MUTATION.CONFLICT', shouldRefetch: true };
  }
  if (err.statusCode === 403) {
    return { key: 'COPY.PLANS_ERROR_FORBIDDEN', errorCode, shouldRefetch: false };
  }
  if (err.statusCode === 404) {
    return { key: 'COPY.PLANS_ERROR_NOT_FOUND', errorCode, shouldRefetch: true };
  }
  if (err.statusCode === 400) {
    return { key: 'COPY.PLANS_ERROR_VALIDATION', errorCode, shouldRefetch: false };
  }
  if (err.statusCode === 429) {
    return { key: 'COPY.PLANS_ERROR_RATE_LIMIT', errorCode, shouldRefetch: false };
  }
  return {
    key: err.message === 'PLANS_CATALOG_CREATE_ERROR' ? 'COPY.PLANS_CREATE_ERROR' : 'COPY.PLANS_UPDATE_ERROR',
    errorCode,
    shouldRefetch: false,
  };
}
