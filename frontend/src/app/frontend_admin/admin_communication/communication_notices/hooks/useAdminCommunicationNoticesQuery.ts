'use client';
// DATA FLOW: communication_notices route/container -> this hook -> owning module components; state and query updates return through explicit typed callbacks.

import { ADMIN_COMMUNICATION_QUERY_KEYS } from '@/app/frontend_admin/admin_communication/communication_notices/api/admin_communication_notices.query_keys';
import { fetchAdminCommunicationNotices } from '@/app/frontend_admin/admin_communication/communication_notices/api/admin_communication_notices_api';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

/** Owns the module list query while leaving presentation and local filters in the view. */
export default function useAdminCommunicationNoticesQuery(
  enabled = true,
  scope?: { libraryId?: string | null; branchId?: string | null }
) {
  const branchId = scope?.branchId ?? undefined;
  return useQuery({
    queryKey: ADMIN_COMMUNICATION_QUERY_KEYS.list({ resource: 'notices' }, scope),
    queryFn: () => fetchAdminCommunicationNotices(branchId ? { branchId } : undefined),
    enabled,
    placeholderData: keepPreviousData,
  });
}
