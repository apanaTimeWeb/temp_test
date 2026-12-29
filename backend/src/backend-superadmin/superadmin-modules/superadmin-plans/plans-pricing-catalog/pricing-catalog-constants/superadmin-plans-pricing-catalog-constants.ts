// RESPONSIBILITY: Owner-local constants, allowlists, and bounds for plans-pricing-catalog.
// FLOW: SuperadminPlansPricingCatalogAuthorizationService | SuperadminPlansPricingCatalogException | SuperadminPlansPricingCatalogFilterDto | SuperadminPlansPricingCatalogPlanCreateRequestDto | +2 more -> superadmin-plans-pricing-catalog-constants.ts

/**
 * Canonical constants for `plans-pricing-catalog` pagination, sorting, enums, and error codes.
 * Intent: Centralize immutable validation bounds and avoid magic values across controllers/services.
 * Edge Cases: Sort allowlist restricts dynamic ORDER BY keys against SQL injection (Rule 92).
 * Side Effects: None.
 * AI Notes: Module-local under Strict WET; never import from sibling submodules.
 */
export const SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS = Object.freeze({
  ROUTE_PREFIX: 'api/v1/superadmin/plans/catalog',
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  SUPPORTED_CURRENCIES: ['INR', 'USD', 'AED', 'EUR', 'GBP'] as const,
  BACKUP_POLICIES: ['Daily', 'Weekly', 'Realtime'] as const,
  SUPPORT_LEVELS: ['Standard', 'Priority', 'Dedicated 24/7'] as const,
  TIER_TYPES: ['Starter', 'Professional', 'Enterprise', 'Custom'] as const,
  // Authoritative UPPERCASE values enforced by snapshot domain & PG CHECK constraints (HTTP boundary maps/validates wire enums).
  CANONICAL_WIRE_BACKUP_POLICIES: ['DAILY', 'WEEKLY', 'REALTIME'] as const,
  CANONICAL_WIRE_SUPPORT_LEVELS: ['STANDARD', 'PRIORITY', 'DEDICATED'] as const,
  CANONICAL_WIRE_TIER_TYPES: ['STARTER', 'PROFESSIONAL', 'ENTERPRISE', 'CUSTOM'] as const,
  ALLOWED_SORT_FIELDS: ['id', 'name', 'monthlyMinor', 'tierType', 'createdAt', 'updatedAt'] as const,
  ERROR_CODES: Object.freeze({
    NOT_FOUND: 'PLANS.RESOURCE.NOT_FOUND',
    CONFLICT: 'PLANS.PLAN.VERSION_CONFLICT',
    VALIDATION_FAILED: 'VALIDATION.DTO.FAILED',
    TRANSPORT_INVALID: 'PLANS.TRANSPORT.INVALID',
    UNAUTHORIZED: 'AUTH.TOKEN.INVALID',
    FORBIDDEN: 'AUTH.ROLE.FORBIDDEN',
  }),
  CACHE_KEYS: Object.freeze({
    LIST_PREFIX: 'superadmin:plans:catalog:list',
    DETAIL_PREFIX: 'superadmin:plans:catalog:detail',
    TTL_SECONDS: 300,
  }),
});
