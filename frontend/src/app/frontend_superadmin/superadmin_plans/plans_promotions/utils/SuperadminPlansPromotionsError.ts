// RESPONSIBILITY: Preserve closed API error metadata (statusCode + errorCode) for plans_promotions without exposing raw server messages.
// FLOW: useSuperadminPlansPromotions -> PlansPromotionsRequestError -> localized toast feedback.

export class PlansPromotionsRequestError extends Error {
  readonly statusCode: number;
  readonly errorCode: string;

  constructor(fallbackKey: string, statusCode?: number, errorCode?: string) {
    super(fallbackKey);
    this.name = 'PlansPromotionsRequestError';
    this.statusCode = typeof statusCode === 'number' ? statusCode : 0;
    this.errorCode = typeof errorCode === 'string' && /^[A-Z0-9._-]{1,80}$/.test(errorCode) ? errorCode : '';
  }
}

export function resolvePlansPromotionsError(err: unknown): { key: string; errorCode: string } {
  if (!(err instanceof PlansPromotionsRequestError)) {
    return { key: 'COPY.PROMO_TOAST_SAVE_ERROR', errorCode: '' };
  }
  const errorCode = err.errorCode;
  if (errorCode === 'PROMOTIONS.REVISION.CONFLICT') return { key: 'COPY.PROMO_CONFLICT_REVISION', errorCode };
  if (errorCode === 'PROMOTIONS.COMMAND.POLICY_DENIED') return { key: 'COPY.PROMO_CONFLICT_POLICY', errorCode };
  if (errorCode === 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH') return { key: 'COPY.PROMO_CONFLICT_IDEMPOTENCY', errorCode };
  if (err.statusCode === 409) return { key: 'COPY.PROMO_CONFLICT_GENERIC', errorCode: errorCode || 'PLANS.MUTATION.CONFLICT' };
  if (err.statusCode === 403) return { key: 'COPY.PROMO_ERROR_FORBIDDEN', errorCode };
  if (err.statusCode === 400) return { key: 'COPY.PROMO_ERROR_VALIDATION', errorCode };
  return {
    key: err.message === 'PROMO_TOGGLE_ERROR' ? 'COPY.PROMO_TOAST_TOGGLE_ERROR' : 'COPY.PROMO_TOAST_SAVE_ERROR',
    errorCode,
  };
}
