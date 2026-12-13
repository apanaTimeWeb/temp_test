'use client';
// DATA FLOW: members_enquiries route/container -> this hook -> admin_members_enquiries_api -> backend.
import { fetchAdminEnquiries } from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries_api';
import type { Enquiry, EnquiryStatus } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import { matchesAdminEnquiriesEnquirySearch } from '@/app/frontend_admin/admin_members/members_enquiries/utils/AdminMembersEnquiriesTextUtils';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_hooks/useAdminApplicationInfrastructureUrlQueryState';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

/** @description Owns CRM enquiry pipeline view/search/filter state and derives filtered records for the view layer. */
export default function useAdminEnquiriesPage() {
  const router = useRouter();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [view, setView] = useAdminApplicationInfrastructureUrlQueryState<'kanban' | 'table'>('displayMode', 'table', { validValues: ['kanban', 'table'] });
  const [search, setSearch] = useAdminApplicationInfrastructureUrlQueryState<string>('search', '');
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<string>('statusFilter', 'All', { validValues: ['All', 'New', 'Visited', 'Interested', 'Converted', 'Lost'] });
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();

  // Effect contract: fetch live enquiries on branch change; cleanup prevents stale state updates.
  useEffect(() => {
    let active = true;
    void fetchAdminEnquiries(selectedBranchId)
      .then((rows) => {
        if (active) setEnquiries(rows);
      })
      .catch((err) => {
        if (active) {
          setEnquiries([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load enquiries', { id: 'admin-enquiries-load-error' });
        }
      });
    return () => {
      active = false;
    };
  }, [selectedBranchId]);

  const filtered = useMemo(() => enquiries.filter((enquiry) => {
    const matchBranch = isAllBranches || !selectedBranch || !enquiry.preferredBranch || enquiry.preferredBranch.toLowerCase().includes(selectedBranch.name.toLowerCase()) || selectedBranch.name.toLowerCase().includes(enquiry.preferredBranch.toLowerCase());
    const matchSearch = matchesAdminEnquiriesEnquirySearch(enquiry, search);
    return matchBranch && matchSearch && (statusFilter === 'All' || enquiry.status === statusFilter);
  }), [enquiries, search, statusFilter, isAllBranches, selectedBranch]);
  const colEnquiries = (status: EnquiryStatus) => filtered.filter((enquiry) => enquiry.status === status);
  return { router, enquiries, setEnquiries, view, setView, search, setSearch, statusFilter, setStatusFilter, filtered, colEnquiries } as const;
}
