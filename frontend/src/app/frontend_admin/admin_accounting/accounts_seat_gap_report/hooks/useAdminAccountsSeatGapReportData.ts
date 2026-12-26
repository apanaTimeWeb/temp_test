// RESPONSIBILITY: Manage live seat-gap report loading and error surfacing for accounts_seat_gap_report.
// DATA FLOW: AdminAccountsSeatGapReportPage -> useAdminAccountsSeatGapReportData -> TanStack Query -> API -> backend controller.
import { fetchAdminSeatGapReportWithMeta } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/api/admin_accounts_seat_gap_report.api';
import {
  adminAccountsSeatGapReportQueryKeys,
  buildAccountsSeatGapReportScopeKey,
} from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/api/admin_accounts_seat_gap_report.query_keys';
import { resolveAdminAccountsSeatGapReportErrorMessage } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/utils/resolveAdminAccountsSeatGapReportErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';

export function useAdminAccountsSeatGapReportData(filters?: {
  shift?: string;
  status?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}) {
  const t = useTranslations('ADMIN_ACCOUNTING.SEAT_GAP');
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const [currentUser, setCurrentUser] = useState<ReturnType<typeof getCurrentUser>>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  useEffect(() => {
    setCurrentUser(getCurrentUser('admin'));
    setIsHydrated(true);
  }, []);
  const branchId = selectedBranchId && selectedBranchId !== 'ALL' && selectedBranchId !== 'all' ? selectedBranchId : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? currentUser?.libraryId ?? null;
  const userId = currentUser?.userId ?? null;
  const role = currentUser?.role ?? 'admin';
  const scope = useMemo(() => ({ role, libraryId, branchId: branchId ?? null, userId }), [role, libraryId, branchId, userId]);
  const scopeKey = buildAccountsSeatGapReportScopeKey(scope);
  const prevScopeRef = useRef(scopeKey);
  const scopeChanged = prevScopeRef.current !== scopeKey;
  useEffect(() => {
    prevScopeRef.current = scopeKey;
  }, [scopeKey]);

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
      fetchAdminSeatGapReportWithMeta({
        branchId,
        shift: filters?.shift,
        status: filters?.status,
        search: filters?.search,
        startDate: filters?.startDate,
        endDate: filters?.endDate,
      }),
    enabled: isHydrated && !isInvalidRange,
    placeholderData: (previousData) => (scopeChanged ? undefined : previousData),
  });

  const sourceRows = useMemo(() => (isInvalidRange ? [] : query.data?.rows ?? []), [isInvalidRange, query.data]);
  const totalMatchingSeats = isInvalidRange ? 0 : (query.data?.totalMatchingSeats ?? sourceRows.length);
  const isTruncated = !isInvalidRange && Boolean(query.data?.isTruncated);
  const errorMessage = isInvalidRange
    ? t('DATE_ORDER_ERROR')
    : query.isError
      ? resolveAdminAccountsSeatGapReportErrorMessage(query.error, {
          network: t('ERROR_NETWORK'),
          timeout: t('ERROR_TIMEOUT'),
          generic: t('LOAD_FAILED'),
        })
      : '';

  return {
    sourceRows,
    totalMatchingSeats,
    isTruncated,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: isInvalidRange || query.isError,
    errorMessage,
    refetch: () => (isInvalidRange ? Promise.resolve() : query.refetch()),
    selectedBranch,
    isAllBranches,
  };
}
