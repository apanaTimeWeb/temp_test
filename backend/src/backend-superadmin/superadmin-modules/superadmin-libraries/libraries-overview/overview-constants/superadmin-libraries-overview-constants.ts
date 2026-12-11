// RESPONSIBILITY: Owner-local constants, allowlists, and bounds for libraries-overview.
// FLOW: SuperadminLibrariesOverviewAuthorizationService | SuperadminLibrariesOverviewException -> superadmin-libraries-overview-constants.ts

/**
 * Canonical constants for `libraries-overview` pagination, sorting, statuses, and error codes.
 * Intent: Centralize immutable validation bounds and avoid magic values across controllers/services.
 * Edge Cases: Sort allowlist prevents dynamic ORDER BY SQL injection (Rule 92).
 * Side Effects: None.
 * AI Notes: Module-local under Strict WET; never import from sibling submodules.
 */
export const SUPERADMIN_LIBRARIES_OVERVIEW_CONSTANTS = Object.freeze({
  ROUTE_PREFIX: 'api/v1/superadmin/libraries',
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  STATUSES: ['Active', 'Trial', 'Suspended', 'Maintenance'] as const,
  MANAGER_MODULE_KEYS: [
    'attendance',
    'qr_scanner',
    'seats_matrix',
    'lockers',
    'fee_collection',
    'renewals',
    'daily_settlement',
    'expenses',
    'whatsapp',
    'id_card',
    'complaints',
  ] as const,
  ALLOWED_SORT_FIELDS: ['id', 'name', 'status', 'createdAt', 'updatedAt'] as const,
  INDIAN_STATES_AND_UTS: [
    'Andhra Pradesh',
    'Arunachal Pradesh',
    'Assam',
    'Bihar',
    'Chhattisgarh',
    'Goa',
    'Gujarat',
    'Haryana',
    'Himachal Pradesh',
    'Jharkhand',
    'Karnataka',
    'Kerala',
    'Madhya Pradesh',
    'Maharashtra',
    'Manipur',
    'Meghalaya',
    'Mizoram',
    'Nagaland',
    'Odisha',
    'Punjab',
    'Rajasthan',
    'Sikkim',
    'Tamil Nadu',
    'Telangana',
    'Tripura',
    'Uttar Pradesh',
    'Uttarakhand',
    'West Bengal',
    'Andaman and Nicobar Islands',
    'Chandigarh',
    'Dadra and Nagar Haveli and Daman and Diu',
    'Delhi',
    'Jammu and Kashmir',
    'Ladakh',
    'Lakshadweep',
    'Puducherry',
  ] as const,
  ERROR_CODES: Object.freeze({
    NOT_FOUND: 'LIBRARIES.RESOURCE.NOT_FOUND',
    CONFLICT: 'LIBRARIES.LIBRARY.VERSION_CONFLICT',
    VALIDATION_FAILED: 'VALIDATION.DTO.FAILED',
    UNAUTHORIZED: 'AUTH.TOKEN.INVALID',
    FORBIDDEN: 'AUTH.ROLE.FORBIDDEN',
  }),
});
