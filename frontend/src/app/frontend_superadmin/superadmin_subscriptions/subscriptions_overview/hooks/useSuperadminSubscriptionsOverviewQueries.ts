// RESPONSIBILITY: Own TanStack Query v5 server reads (list, plans catalog, libraries catalog) for subscriptions_overview (<= 150L).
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
import {
  unwrapSubscriptionArray,
  unwrapSubscriptionObject,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewEnvelope';
import {
  normalizeSubscriptionRecord,
  type SubscriptionLibraryCatalogItem,
  type SubscriptionPlanCatalogItem,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewNormalizers';

export type { SubscriptionLibraryCatalogItem, SubscriptionPlanCatalogItem };

export interface SubscriptionsOverviewListParams {
  search?: string;
  status?: string;
  plan?: string;
  cycle?: string;
  page: number;
  limit: number;
}

export function useSuperadminSubscriptionsOverviewQueries(
  listParams: SubscriptionsOverviewListParams,
  shouldLoadLibraries: boolean,
  scope: SubscriptionsOverviewQueryScope = {},
) {
  const listQuery = useQuery({
    queryKey: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.scopedList(scope, { ...listParams }),
    queryFn: async () => {
      const res = await fetchSubscriptionsOverview({ ...listParams });
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        throw new Error('SUBSCRIPTIONS_LOAD_FAILED');
      }
      const obj = unwrapSubscriptionObject(res);
      const rawItems = (obj && Array.isArray(obj.items) ? obj.items : unwrapSubscriptionArray(res)) ?? null;
      if (!rawItems) throw new Error('SUBSCRIPTIONS_LOAD_FAILED');
      const summaryParsed = obj?.summary ? SubscriptionOverviewSummarySchema.safeParse(obj.summary) : null;
      return {
        items: rawItems.map(normalizeSubscriptionRecord),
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
      return (unwrapSubscriptionArray(res) ?? [])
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
    enabled: true,
    staleTime: 120_000,
  });

  const librariesQuery = useQuery({
    queryKey: [...SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.all, 'libraries'],
    queryFn: async (): Promise<SubscriptionLibraryCatalogItem[]> => {
      const res = await fetchSubscriptionLibrariesCatalog();
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        throw new Error('LIBRARIES_LOAD_FAILED');
      }
      return (unwrapSubscriptionArray(res) ?? [])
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
    enabled: shouldLoadLibraries,
    staleTime: 60_000,
  });

  return { listQuery, plansQuery, librariesQuery };
}
