// RESPONSIBILITY: Manage live seat-gap report loading and error surfacing for accounts_seat_gap_report.
// DATA FLOW: AdminAccountsSeatGapReportPage -> useAdminAccountsSeatGapReportData -> API -> backend controller.
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { fetchAdminSeatGapReport } from '@/app/frontend_admin/admin_accounts_assets/accounts_seat_gap_report/api/admin_accounts_seat_gap_report.api';
import type { AdminAccountingSeatGapRow } from '@/app/frontend_admin/admin_accounts_assets/accounts_seat_gap_report/types/AdminAccountsSeatGapReportTypes';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';

export function useAdminAccountsSeatGapReportData() {
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const [sourceRows, setSourceRows] = useState<AdminAccountingSeatGapRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadSeatGap = useCallback(async (isMounted?: () => boolean) => {
    setIsLoading(true);
    setIsError(false);
    setErrorMessage(null);
    try {
      const res = await fetchAdminSeatGapReport(selectedBranchId);
      if (isMounted && !isMounted()) return;
      if (!res.success) {
        const msg = res.message || 'Failed to load seat gap report';
        setIsError(true);
        setErrorMessage(msg);
        toast.error(msg, { id: 'admin-seat-gap-load-error' });
        return;
      }
      if (!res.data) return;
      const rows = Array.isArray(res.data.rows) ? (res.data.rows as Array<Record<string, unknown>>) : [];
      const mapped: AdminAccountingSeatGapRow[] = rows.map((r) => {
        const lastOcc = String(r.lastOccupiedDate ?? '').slice(0, 10) || '—';
        const revLossMinor = Number(r.revenueLossMinor ?? 0);
        return {
          seatNo: String(r.seatCode ?? r.seatId ?? '—'),
          floor: String(r.floorLabel ?? 'Ground Floor'),
          shift: String(r.shiftName ?? 'Morning') as AdminAccountingSeatGapRow['shift'],
          lastOccupied: lastOcc,
          lastOccupiedDate: lastOcc,
          gapDays: Number(r.gapDays ?? 0),
          dailyRateMinor: Number(r.estimatedDailyRateMinor ?? 0),
          revenueLoss: Math.round(revLossMinor / 100),
          revenueLossMinor: revLossMinor,
          status: r.status === 'maintenance' ? 'maintenance' : 'vacant',
          branchName: r.branchName ? String(r.branchName) : undefined,
        };
      });
      setSourceRows(mapped);
    } catch (err) {
      if (isMounted && !isMounted()) return;
      const msg = err instanceof Error ? err.message : 'Failed to load seat gap report';
      setSourceRows([]);
      setIsError(true);
      setErrorMessage(msg);
      toast.error(msg, { id: 'admin-seat-gap-load-error' });
    } finally {
      if (!isMounted || isMounted()) setIsLoading(false);
    }
  }, [selectedBranchId]);

  useEffect(() => {
    let active = true;
    void loadSeatGap(() => active);
    return () => { active = false; };
  }, [loadSeatGap]);

  return { sourceRows, isLoading, isError, errorMessage, refetch: () => loadSeatGap(), selectedBranch, isAllBranches };
}
