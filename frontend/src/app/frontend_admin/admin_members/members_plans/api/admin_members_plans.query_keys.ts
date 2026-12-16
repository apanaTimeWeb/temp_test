/** Dedicated query-key registry for this autonomous submodule. */

export interface AdminMembersPlansQueryScope {
  libraryId?: string | null;
  branchId?: string | null;
}

function normalizeScope(scope?: AdminMembersPlansQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
  };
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
} as const;
