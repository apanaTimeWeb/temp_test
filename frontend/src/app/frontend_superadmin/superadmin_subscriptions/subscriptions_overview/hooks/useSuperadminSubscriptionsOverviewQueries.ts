// RESPONSIBILITY: Own TanStack Query v5 server reads (list & plans catalog) for subscriptions_overview.
// DATA FLOW: useSuperadminSubscriptionsOverview -> useSuperadminSubscriptionsOverviewQueries -> api -> backend controllers.
'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  fetchSubscriptionLibrariesCatalog,
  fetchSubscriptionPlansCatalog,
  fetchSubscriptionsOverview,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api';
import {
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS,
  type SubscriptionsOverviewQueryScope,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.query_keys';
import { SubscriptionOverviewSummarySchema } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/SuperadminSubscriptionsOverviewResponseSchema';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import {
  unwrapSubscriptionArray,
  unwrapSubscriptionObject,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewEnvelope';

export interface SubscriptionPlanCatalogItem {
  id?: string;
  name: string;
  price: number;
  branches: number;
}

export interface SubscriptionLibraryCatalogItem {
  id: string;
  name: string;
  code: string;
  city: string;
  contactEmail: string | null;
  status: string;
}

export interface SubscriptionsOverviewListParams {
  search?: string;
  status?: string;
  page: number;
  limit: number;
}

function normalizeRecord(raw: unknown): SuperadminSubscriptionRecord {
  const r = (raw ?? {}) as Record<string, unknown>;
  const rawCycle = String(r.displayCycle ?? r.billingCycle ?? r.cycle ?? '').toUpperCase();
  return {
    ...(r as unknown as SuperadminSubscriptionRecord),
    id: String(r.id ?? ''),
    tenant: String(r.tenant ?? r.libraryName ?? ''),
    plan: String(r.plan ?? r.planName ?? ''),
    cycle: rawCycle === 'YEARLY' ? 'Yearly' : 'Monthly',
    status: (r.displayStatus ?? r.status ?? '') as SuperadminSubscriptionRecord['status'],
    mrr: Number(r.mrr ?? 0),
    branchesCount: Number(r.branchesCount ?? 0),
  };
}

/**
 * Queries paginated subscriptions and (when enabled) the live SaaS plan catalog from verified owning endpoints.
 */
export function useSuperadminSubscriptionsOverviewQueries(
  listParams: SubscriptionsOverviewListParams,
  shouldLoadPlans: boolean,
  scope: SubscriptionsOverviewQueryScope = {},
) {
  const listQuery = useQuery({
    queryKey: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.scopedList(scope, {
      search: listParams.search,
      status: listParams.status,
      page: listParams.page,
      limit: listParams.limit,
    }),
    queryFn: async () => {
      const res = await fetchSubscriptionsOverview({
        search: listParams.search,
        status: listParams.status,
        page: listParams.page,
        limit: listParams.limit,
      });
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        throw new Error('SUBSCRIPTIONS_LOAD_FAILED');
      }
      const obj = unwrapSubscriptionObject(res);
      const rawItems = (obj && Array.isArray(obj.items) ? obj.items : unwrapSubscriptionArray(res)) ?? null;
      if (!rawItems) {
        throw new Error('SUBSCRIPTIONS_LOAD_FAILED');
      }
      const summaryParsed = obj?.summary ? SubscriptionOverviewSummarySchema.safeParse(obj.summary) : null;
      return {
        items: rawItems.map(normalizeRecord),
        total: obj && typeof obj.total === 'number' ? obj.total : rawItems.length,
        summary: summaryParsed?.success ? summaryParsed.data : undefined,
      };
    },
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    gcTime: 300_000,
  });

  const plansQuery = useQuery({
    queryKey: [...SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.all, 'plans'],
    queryFn: async (): Promise<SubscriptionPlanCatalogItem[]> => {
      const res = await fetchSubscriptionPlansCatalog();
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        throw new Error('PLANS_LOAD_FAILED');
      }
      const raw = unwrapSubscriptionArray(res) ?? [];
      return raw
        .map((item) => {
          const rec = (item ?? {}) as Record<string, unknown>;
          const name = String(rec.name ?? rec.planName ?? rec.title ?? '').trim();
          if (!name) return null;
          const price =
            typeof rec.monthlyPriceMinor === 'number'
              ? Math.round(rec.monthlyPriceMinor / 100)
              : Number(rec.monthlyPrice ?? rec.price ?? 0);
          const branches = Number(rec.maxBranches ?? rec.branchLimit ?? rec.branches ?? 1);
          const id = typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : undefined;
          return {
            ...(id ? { id } : {}),
            name,
            price: Number.isFinite(price) ? price : 0,
            branches: Number.isFinite(branches) && branches > 0 ? branches : 1,
          };
        })
        .filter((p): p is SubscriptionPlanCatalogItem => p !== null);
    },
    enabled: shouldLoadPlans,
    staleTime: 120_000,
  });

  const librariesQuery = useQuery({
    queryKey: [...SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.all, 'libraries'],
    queryFn: async (): Promise<SubscriptionLibraryCatalogItem[]> => {
      const res = await fetchSubscriptionLibrariesCatalog();
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        throw new Error('LIBRARIES_LOAD_FAILED');
      }
      const raw = unwrapSubscriptionArray(res) ?? [];
      return raw
        .map((item) => {
          const rec = (item ?? {}) as Record<string, unknown>;
          const id = String(rec.id ?? '').trim();
          const name = String(rec.name ?? '').trim();
          if (!id || !name) return null;
          return {
            id,
            name,
            code: String(rec.code ?? ''),
            city: String(rec.city ?? ''),
            contactEmail: typeof rec.contactEmail === 'string' ? rec.contactEmail : null,
            status: String(rec.status ?? 'ACTIVE'),
          };
        })
        .filter((l): l is SubscriptionLibraryCatalogItem => l !== null);
    },
    enabled: shouldLoadPlans,
    staleTime: 60_000,
  });

  return { listQuery, plansQuery, librariesQuery };
}
