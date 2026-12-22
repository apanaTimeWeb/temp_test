'use client';
// DATA FLOW: communication_notices route/container -> this hook -> owning module components; state and query updates return through explicit typed callbacks.

import {
  ADMIN_COMMUNICATION_QUERY_KEYS,
  buildCommunicationNoticesScopeKey,
  type QueryTenantScope,
} from '@/app/frontend_admin/admin_communication/communication_notices/api/admin_communication_notices.query_keys';
import { fetchAdminCommunicationNotices } from '@/app/frontend_admin/admin_communication/communication_notices/api/admin_communication_notices_api';
import type { NoticePriority } from '@/app/frontend_admin/admin_communication/communication_notices/types/AdminCommunicationNoticesComponentTypes';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

export interface AdminCommunicationNoticesQueryFilters {
  search?: string;
  priority?: NoticePriority;
  activeOnly?: boolean;
  limit?: number;
}

/** Owns the module list query while leaving presentation and local filters in the view. */
export default function useAdminCommunicationNoticesQuery(
  enabled = true,
  scope?: QueryTenantScope,
  filters?: AdminCommunicationNoticesQueryFilters,
) {
  const scopeKey = buildCommunicationNoticesScopeKey(scope);
  const prevScopeRef = useRef(scopeKey);
  const scopeChanged = prevScopeRef.current !== scopeKey;
  useEffect(() => {
    prevScopeRef.current = scopeKey;
  }, [scopeKey]);

  const branchId = scope?.branchId ?? undefined;
  const search = filters?.search?.trim() || undefined;
  const limit = filters?.limit ?? 100;
  return useQuery({
    queryKey: ADMIN_COMMUNICATION_QUERY_KEYS.list(
      {
        resource: 'notices',
        search,
        priority: filters?.priority,
        activeOnly: filters?.activeOnly,
        limit,
      },
      scope,
    ),
    queryFn: () =>
      fetchAdminCommunicationNotices({
        branchId,
        search,
        priority: filters?.priority,
        activeOnly: filters?.activeOnly,
        limit,
      }),
    enabled,
    placeholderData: (previousData) => (scopeChanged ? undefined : previousData),
  });
}
