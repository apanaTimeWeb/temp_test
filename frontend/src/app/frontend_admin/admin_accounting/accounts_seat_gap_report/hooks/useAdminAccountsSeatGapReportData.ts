// RESPONSIBILITY: Manage live seat-gap report loading and error surfacing for accounts_seat_gap_report.
// DATA FLOW: AdminAccountsSeatGapReportPage -> useAdminAccountsSeatGapReportData -> TanStack Query -> API -> backend controller.
import { fetchAdminSeatGapReport } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/api/admin_accounts_seat_gap_report.api';
import { adminAccountsSeatGapReportQueryKeys } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/api/admin_accounts_seat_gap_report.query_keys';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

export function useAdminAccountsSeatGapReportData(filters?: { shift?: string; status?: string }) {
  const t = useTranslations('ADMIN_ACCOUNTING.SEAT_GAP');
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const branchId = selectedBranchId && selectedBranchId !== 'ALL' && selectedBranchId !== 'all' ? selectedBranchId : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? null;
  const scope = useMemo(() => ({ libraryId, branchId: branchId ?? null }), [libraryId, branchId]);

  const query = useQuery({
    queryKey: adminAccountsSeatGapReportQueryKeys.list(scope, {
      shift: filters?.shift,
      status: filters?.status,
    }),
    queryFn: () =>
      fetchAdminSeatGapReport({
        branchId,
        shift: filters?.shift,
        status: filters?.status,
      }),
    placeholderData: keepPreviousData,
  });

  const sourceRows = useMemo(() => query.data ?? [], [query.data]);

  return {
    sourceRows,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.error instanceof Error ? query.error.message : t('LOAD_FAILED'),
    refetch: () => query.refetch(),
    selectedBranch,
    isAllBranches,
  };
}
