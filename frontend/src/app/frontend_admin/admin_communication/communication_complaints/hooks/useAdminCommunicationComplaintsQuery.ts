'use client';
// DATA FLOW: communication_complaints route/container -> this hook -> owning module components; state and query updates return through explicit typed callbacks.

import { ADMIN_COMMUNICATION_QUERY_KEYS } from '@/app/frontend_admin/admin_communication/communication_complaints/api/admin_communication_complaints.query_keys';
import { fetchAdminCommunicationComplaints } from '@/app/frontend_admin/admin_communication/communication_complaints/api/admin_communication_complaints_api';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

/** Owns the module list query while leaving presentation and local filters in the view. */
export default function useAdminCommunicationComplaintsQuery(
  enabled = true,
  scope?: { libraryId?: string | null; branchId?: string | null }
) {
  const branchId = scope?.branchId ?? undefined;
  return useQuery({
    queryKey: ADMIN_COMMUNICATION_QUERY_KEYS.list({ resource: 'complaints' }, scope),
    queryFn: () => fetchAdminCommunicationComplaints(branchId ? { branchId } : undefined),
    enabled,
    placeholderData: keepPreviousData,
  });
}
