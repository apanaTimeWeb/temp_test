// RESPONSIBILITY: Owner-local constants, allowlists, and bounds for branches-overview.
// FLOW: SuperadminBranchesOverviewAuthorizationService | SuperadminBranchesOverviewBranchCloseService | SuperadminBranchesOverviewBranchCreateRequestDto | SuperadminBranchesOverviewBranchCreateService | +6 more -> superadmin-branches-overview-constants.ts

export const SUPERADMIN_BRANCHES_OVERVIEW_CONSTANTS = Object.freeze({
  ROUTE_PREFIX: 'api/v1/superadmin/branches',
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  STATUSES: ['active', 'suspended', 'deactivated', 'closed'] as const,
  DEFAULT_ALLOWED_MODULES: ['catalog', 'circulation', 'seats', 'fees'] as const,
  ALLOWED_SORT_FIELDS: ['id', 'code', 'name', 'city', 'status', 'createdAt', 'updatedAt'] as const,
  MIN_CAPACITY_SEATS: 10,
  MAX_CAPACITY_SEATS: 5000,
  MIN_SHIFTS: 1,
  MAX_SHIFTS: 6,
  ERROR_CODES: Object.freeze({
    NOT_FOUND: 'BRANCHES.RESOURCE.NOT_FOUND',
    CODE_DUPLICATE: 'BRANCHES.CODE.ALREADY_EXISTS',
    CLOSE_SAFETY_FAILED: 'BRANCHES.CLOSURE.SAFETY_PRECHECK_FAILED',
    CONFLICT: 'BRANCHES.BRANCH.VERSION_CONFLICT',
    VALIDATION_FAILED: 'VALIDATION.DTO.FAILED',
    UNAUTHORIZED: 'AUTH.TOKEN.INVALID',
    FORBIDDEN: 'AUTH.ROLE.FORBIDDEN',
  }),
});
