// RESPONSIBILITY: Manage live seat-gap report loading and error surfacing for accounts_seat_gap_report.
// DATA FLOW: AdminAccountsSeatGapReportPage -> useAdminAccountsSeatGapReportData -> API -> backend controller.
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { fetchAdminSeatGapReport } from '@/app/frontend_admin/admin_accounts_assets/accounts_seat_gap_report/api/admin_accounts_seat_gap_report.api';
import { ADMIN_ACCOUNTING_SEAT_GAP_FIXTURES } from '@/app/frontend_admin/admin_accounts_assets/accounts_seat_gap_report/config/admin_accounts_seat_gap_report.demo_data';
import type { AdminAccountingSeatGapRow } from '@/app/frontend_admin/admin_accounts_assets/accounts_seat_gap_report/types/AdminAccountsSeatGapReportTypes';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';

export function useAdminAccountsSeatGapReportData() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const [liveRows, setLiveRows] = useState<AdminAccountingSeatGapRow[]>([]);

  // Effect contract: fetch live seat-gap report on branch change when not in demo mode; cleanup prevents stale updates.
  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminSeatGapReport(selectedBranchId)
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load seat gap report', {
            id: 'admin-seat-gap-load-error',
          });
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
        setLiveRows(mapped);
      })
      .catch((err) => {
        if (active) {
          setLiveRows([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load seat gap report', {
            id: 'admin-seat-gap-load-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [isDemoMode, selectedBranchId]);

  const sourceRows = useMemo(() => (isDemoMode ? ADMIN_ACCOUNTING_SEAT_GAP_FIXTURES : liveRows), [isDemoMode, liveRows]);

  return { isDemoMode, sourceRows, selectedBranch, isAllBranches };
}
