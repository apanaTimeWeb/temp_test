// RESPONSIBILITY: Manage live seat-gap report loading and error surfacing for accounts_seat_gap_report.
// DATA FLOW: AdminAccountsSeatGapReportPage -> useAdminAccountsSeatGapReportData -> TanStack Query -> API -> backend controller.
import { fetchAdminSeatGapReport } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/api/admin_accounts_seat_gap_report.api';
import { adminAccountsSeatGapReportQueryKeys } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/api/admin_accounts_seat_gap_report.query_keys';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { ApiResponseError } from '@/lib/apiSchema';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

export function useAdminAccountsSeatGapReportData(filters?: {
  shift?: string;
  status?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}) {
  const t = useTranslations('ADMIN_ACCOUNTING.SEAT_GAP');
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const branchId = selectedBranchId && selectedBranchId !== 'ALL' && selectedBranchId !== 'all' ? selectedBranchId : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? null;
  const scope = useMemo(() => ({ libraryId, branchId: branchId ?? null }), [libraryId, branchId]);
  const isInvalidRange = Boolean(filters?.startDate && filters?.endDate && filters.startDate > filters.endDate);

  const query = useQuery({
    queryKey: adminAccountsSeatGapReportQueryKeys.list(scope, {
      shift: filters?.shift,
      status: filters?.status,
      search: filters?.search,
      startDate: filters?.startDate,
      endDate: filters?.endDate,
    }),
    queryFn: () =>
      fetchAdminSeatGapReport({
        branchId,
        shift: filters?.shift,
        status: filters?.status,
        search: filters?.search,
        startDate: filters?.startDate,
        endDate: filters?.endDate,
      }),
    enabled: !isInvalidRange,
    placeholderData: keepPreviousData,
  });

  const sourceRows = useMemo(() => query.data ?? [], [query.data]);

  return {
    sourceRows,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: isInvalidRange || query.isError,
    errorMessage: isInvalidRange ? t('DATE_ORDER_ERROR') : query.error instanceof ApiResponseError ? query.error.message : t('LOAD_FAILED'),
    refetch: () => query.refetch(),
    selectedBranch,
    isAllBranches,
  };
}
