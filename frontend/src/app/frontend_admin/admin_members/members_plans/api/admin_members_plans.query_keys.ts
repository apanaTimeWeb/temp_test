/** Dedicated tenant-, branch-, role-, and user-scoped query-key registry for admin_members/members_plans. */

export interface AdminMembersPlansQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string;
  readonly role?: string;
}

function normalizeScope(scope?: AdminMembersPlansQueryScope) {
  const base = {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
  };
  if (scope?.userId !== undefined || scope?.role !== undefined) {
    return {
      ...base,
      userId: scope?.userId ?? 'anon',
      role: scope?.role ?? 'admin',
    } as const;
  }
  return base;
}

export function buildPlansScopeKey(scope?: AdminMembersPlansQueryScope): string {
  return `${scope?.role ?? 'admin'}|${scope?.userId ?? 'anon'}|${scope?.libraryId ?? 'all'}|${scope?.branchId ?? 'all'}`;
}

export const ADMIN_PLANS_QUERY_KEYS = {
  all: ['admin_plans'] as const,
  lists: () => [...ADMIN_PLANS_QUERY_KEYS.all, 'list'] as const,
  list: (
    scope?: AdminMembersPlansQueryScope,
    filters?: Readonly<Record<string, string | number | boolean | undefined>>,
  ) => [...ADMIN_PLANS_QUERY_KEYS.lists(), normalizeScope(scope), filters ?? {}] as const,
  details: () => [...ADMIN_PLANS_QUERY_KEYS.all, 'detail'] as const,
  detail: (resourceId: string, scope?: AdminMembersPlansQueryScope) =>
    [...ADMIN_PLANS_QUERY_KEYS.details(), normalizeScope(scope), resourceId] as const,
  pricingRules: (scope?: AdminMembersPlansQueryScope) =>
    [...ADMIN_PLANS_QUERY_KEYS.all, 'pricing-rules', normalizeScope(scope)] as const,
  shifts: (scope?: AdminMembersPlansQueryScope, branchId?: string | null) =>
    [...ADMIN_PLANS_QUERY_KEYS.all, 'shifts', normalizeScope(scope), branchId ?? 'all'] as const,
  kpis: (scope?: AdminMembersPlansQueryScope) =>
    [...ADMIN_PLANS_QUERY_KEYS.all, 'kpis', normalizeScope(scope)] as const,
} as const;
