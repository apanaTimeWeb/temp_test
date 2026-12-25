'use client';
// DATA FLOW: members_enquiries route/container -> this hook -> admin_members_enquiries_api -> backend.
import {
  ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS,
  buildEnquiriesScopeKey,
} from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries.query_keys';
import {
  createAdminEnquiry,
  fetchAdminEnquiriesPage,
} from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries_api';
import type { Enquiry, EnquiryStatus } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import { matchesAdminEnquiriesEnquirySearch } from '@/app/frontend_admin/admin_members/members_enquiries/utils/AdminMembersEnquiriesTextUtils';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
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
    queryFn: async (): Promise<{ items: Enquiry[]; total: number; truncated: boolean }> => {
      const first = await fetchAdminEnquiriesPage(selectedBranchId, { page: 1, limit: 100 });
      const totalPages = Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? first.items.length) / 100)) || 1);
      const maxPages = Math.min(totalPages, 50);
      const byId = new Map<string, Enquiry>();
      for (const item of first.items) byId.set(item.id, item);
      for (let p = 2; p <= maxPages; p++) {
        const next = await fetchAdminEnquiriesPage(selectedBranchId, { page: p, limit: 100 });
        for (const item of next.items) byId.set(item.id, item);
      }
      return { items: Array.from(byId.values()), total: first.meta?.total ?? byId.size, truncated: totalPages > maxPages };
    },
    placeholderData: (previousData) => (isSameScope ? previousData : undefined),
  });

  const enquiries = useMemo(() => enquiriesQuery.data?.items ?? [], [enquiriesQuery.data]);

  const importMutation = useMutation({
    mutationFn: async (newLeads: Enquiry[]) => {
      const fallbackBranchId = selectedBranchId && selectedBranchId !== 'all' ? selectedBranchId : branches[0]?.id;
      if (!fallbackBranchId) {
        throw new Error('BRANCH_REQUIRED_FOR_IMPORT');
      }
      const settled: Array<Awaited<ReturnType<typeof createAdminEnquiry>>> = [];
      let firstError: unknown = null;
      let failedCount = 0;
      const BATCH_SIZE = 5;
      for (let i = 0; i < newLeads.length; i += BATCH_SIZE) {
        const chunk = newLeads.slice(i, i + BATCH_SIZE);
        const batchResults = await Promise.allSettled(
          chunk.map((lead) => {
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
        for (const r of batchResults) {
          if (r.status === 'fulfilled') settled.push(r.value);
          else { failedCount += 1; if (!firstError) firstError = r.reason; }
        }
      }
      if (settled.length === 0 && failedCount > 0) throw firstError;
      return settled;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.lists() });
    },
  });

  const branchScoped = useMemo(() => enquiries.filter((enquiry) => {
    if (!isAllBranches && selectedBranch) {
      if (enquiry.branchId) return enquiry.branchId === selectedBranch.id;
      if (!enquiry.preferredBranch) return false;
      const pref = enquiry.preferredBranch.trim().toLowerCase();
      const target = selectedBranch.name.trim().toLowerCase();
      return pref === target || pref === selectedBranch.id.trim().toLowerCase();
    }
    return true;
  }), [enquiries, isAllBranches, selectedBranch]);

  const filtered = useMemo(() => branchScoped.filter((enquiry) => {
    const matchSearch = matchesAdminEnquiriesEnquirySearch(enquiry, search);
    return matchSearch && (statusFilter === 'All' || enquiry.status === statusFilter);
  }), [branchScoped, search, statusFilter]);

  const colEnquiries = (status: EnquiryStatus) => filtered.filter((enquiry) => enquiry.status === status);

  return {
    router,
    enquiries,
    branchScoped,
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
