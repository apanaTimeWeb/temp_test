'use client';
// DATA FLOW: members_enquiries route/container -> this hook -> admin_members_enquiries_api -> backend.
import {
  ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS,
  buildEnquiriesScopeKey,
} from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries.query_keys';
import {
  createAdminEnquiry,
  fetchAdminEnquiries,
} from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries_api';
import type { Enquiry, EnquiryStatus } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import { matchesAdminEnquiriesEnquirySearch } from '@/app/frontend_admin/admin_members/members_enquiries/utils/AdminMembersEnquiriesTextUtils';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef } from 'react';

/** @description Owns CRM enquiry pipeline view/search/filter state and derives filtered records for the view layer. */
export default function useAdminEnquiriesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [view, setView] = useAdminApplicationInfrastructureUrlQueryState<'kanban' | 'table'>('displayMode', 'table', { validValues: ['kanban', 'table'] });
  const [search, setSearch] = useAdminApplicationInfrastructureUrlQueryState<string>('search', '');
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<string>('statusFilter', 'All', { validValues: ['All', 'New', 'Visited', 'Interested', 'Converted', 'Lost'] });
  const { selectedBranch, selectedBranchId, branches, isAllBranches } = useAdminBranch();

  const currentUser = getCurrentUser('admin');
  const scope = useMemo(
    () => ({
      libraryId: currentUser?.libraryId ?? selectedBranch?.libraryId ?? null,
      branchId: selectedBranchId ?? 'all',
      userId: currentUser?.userId ?? 'anon',
      role: currentUser?.role ?? 'admin',
    }),
    [currentUser?.libraryId, currentUser?.role, currentUser?.userId, selectedBranch?.libraryId, selectedBranchId],
  );
  const scopeKey = buildEnquiriesScopeKey(scope);
  const prevScopeKeyRef = useRef<string>(scopeKey);
  const isSameScope = prevScopeKeyRef.current === scopeKey;
  useEffect(() => {
    prevScopeKeyRef.current = scopeKey;
  }, [scopeKey]);

  const enquiriesQuery = useQuery({
    queryKey: ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.list(scope),
    queryFn: () => fetchAdminEnquiries(selectedBranchId, { limit: 100 }),
    placeholderData: (previousData) => (isSameScope ? previousData : undefined),
  });

  const enquiries = useMemo(() => enquiriesQuery.data ?? [], [enquiriesQuery.data]);

  const importMutation = useMutation({
    mutationFn: async (newLeads: Enquiry[]) => {
      const fallbackBranchId = selectedBranchId && selectedBranchId !== 'all' ? selectedBranchId : branches[0]?.id;
      if (!fallbackBranchId) {
        throw new Error('BRANCH_REQUIRED_FOR_IMPORT');
      }
      const results = await Promise.all(
        newLeads.map((lead) => {
          const matchedBranch = lead.preferredBranch
            ? branches.find((b) => b.id === lead.preferredBranch || b.name.toLowerCase() === lead.preferredBranch?.toLowerCase())
            : undefined;
          return createAdminEnquiry(
            {
              branchId: matchedBranch?.id ?? fallbackBranchId,
              name: lead.name,
              phone: lead.phone,
              preferredShift: lead.shift || undefined,
              source: lead.source || undefined,
              handledBy: lead.handledBy || undefined,
              notes: lead.notes || undefined,
              enquiryDate: lead.enquiryDate || lead.addedDate || undefined,
            },
            createIdempotencyKey(),
          );
        }),
      );
      return results;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.lists() });
    },
  });

  const filtered = useMemo(() => enquiries.filter((enquiry) => {
    let matchBranch = true;
    if (!isAllBranches && selectedBranch) {
      if (enquiry.branchId) {
        matchBranch = enquiry.branchId === selectedBranch.id;
      } else if (!enquiry.preferredBranch) {
        matchBranch = false;
      } else {
        const pref = enquiry.preferredBranch.toLowerCase();
        const target = selectedBranch.name.toLowerCase();
        matchBranch = pref.includes(target) || target.includes(pref);
      }
    }
    const matchSearch = matchesAdminEnquiriesEnquirySearch(enquiry, search);
    return matchBranch && matchSearch && (statusFilter === 'All' || enquiry.status === statusFilter);
  }), [enquiries, search, statusFilter, isAllBranches, selectedBranch]);

  const colEnquiries = (status: EnquiryStatus) => filtered.filter((enquiry) => enquiry.status === status);

  return {
    router,
    enquiries,
    enquiriesQuery,
    isLoading: enquiriesQuery.isLoading,
    isError: enquiriesQuery.isError,
    error: enquiriesQuery.error,
    refetch: enquiriesQuery.refetch,
    importEnquiries: importMutation.mutateAsync,
    isImporting: importMutation.isPending,
    view,
    setView,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    filtered,
    colEnquiries,
  } as const;
}
