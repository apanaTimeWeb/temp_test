/**
 * Canonical browser route and backend API contracts for admin_members/members_plans.
 * Verified 1:1 against admin-members-plans-{query,command}.controller.ts.
 * Rule 11: exports strictly ADMIN_MEMBERS_PLANS_ROUTES and ADMIN_MEMBERS_PLANS_API only.
 */
export const ADMIN_MEMBERS_PLANS_ROUTES = {
  ROOT: '/admin/admin_members/members_plans',
  DETAIL: null as ((id: string) => string) | null,
} as const;

export const ADMIN_MEMBERS_PLANS_API = {
  LIST: '/api/v1/admin/members/plans',
  KPIS: '/api/v1/admin/members/plans/kpis',
  DETAIL: (id: string): string => `/api/v1/admin/members/plans/${encodeURIComponent(id)}`,
  PRICING_RULES: '/api/v1/admin/members/plans/pricing-rules',
  SHIFTS: '/api/v1/admin/members/plans/shifts',
} as const;
