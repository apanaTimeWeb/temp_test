// RESPONSIBILITY: Local domain event names for branches-overview (Rule 50).
// FLOW: controllers/services -> superadmin-branches-overview-events.constants.ts

export const SUPERADMIN_BRANCHES_OVERVIEW_EVENTS = Object.freeze({
  BRANCH_CREATED: 'BRANCHES.BRANCH.CREATED',
  BRANCH_UPDATED: 'BRANCHES.BRANCH.UPDATED',
  BRANCH_STATUS_CHANGED: 'BRANCHES.BRANCH.STATUS_CHANGED',
  BRANCH_CLOSED: 'BRANCHES.BRANCH.CLOSED',
  BRANCH_RESTORED: 'BRANCHES.BRANCH.RESTORED',
} as const);
