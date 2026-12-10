// RESPONSIBILITY: Owner-local constants, allowlists, and bounds for plans-promotions.
// FLOW: SuperadminPlansPromotionsAuthorizationService | SuperadminPlansPromotionsException | SuperadminPlansPromotionsFilterDto | SuperadminPlansPromotionsPromotionCreateRequestDto | +2 more -> superadmin-plans-promotions-constants.ts

/**
 * Canonical constants for `plans-promotions` pagination, sorting, discount types, and error codes.
 * Intent: Centralize immutable validation bounds and avoid magic values across controllers/services.
 * Edge Cases: Sort allowlist prevents dynamic ORDER BY SQL injection (Rule 92).
 * Side Effects: None.
 * AI Notes: Module-local under Strict WET; never import from sibling submodules.
 */
export const SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS = Object.freeze({
  ROUTE_PREFIX: 'api/v1/superadmin/plans/promotions',
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  SUPPORTED_CURRENCIES: ['INR', 'USD', 'AED', 'EUR', 'GBP'] as const,
  DISCOUNT_KINDS: ['PERCENT', 'FIXED'] as const,
  ALLOWED_SORT_FIELDS: ['id', 'code', 'expiresAt', 'usesCount', 'createdAt', 'updatedAt'] as const,
  ERROR_CODES: Object.freeze({
    NOT_FOUND: 'PROMOTIONS.RESOURCE.NOT_FOUND',
    CONFLICT: 'PROMOTIONS.PROMO.VERSION_CONFLICT',
    CODE_DUPLICATE: 'PROMOTIONS.PROMO.CODE_ALREADY_EXISTS',
    VALIDATION_FAILED: 'VALIDATION.DTO.FAILED',
    TRANSPORT_INVALID: 'PROMOTIONS.TRANSPORT.INVALID',
    UNAUTHORIZED: 'AUTH.TOKEN.INVALID',
    FORBIDDEN: 'AUTH.ROLE.FORBIDDEN',
  }),
  CACHE_KEYS: Object.freeze({
    LIST_PREFIX: 'superadmin:plans:promotions:list',
    DETAIL_PREFIX: 'superadmin:plans:promotions:detail',
    TTL_SECONDS: 300,
  }),
});
