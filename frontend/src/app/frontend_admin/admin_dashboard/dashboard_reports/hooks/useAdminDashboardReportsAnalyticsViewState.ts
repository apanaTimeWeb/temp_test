'use client';
// DATA FLOW: dashboard_reports route/container -> this hook or store -> owning module components; state and query updates return through explicit typed callbacks.

import { toast } from 'sonner';
import { fetchAdminDashboardReportsAnalytics } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/api/admin_dashboard_reports.api';
import { ADMIN_DASHBOARD_REPORTS_ANALYTICS_EMPTY_DATA } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/constants/admin_dashboard_reports.constants';
import { mapAdminDashboardReportRecordToDataset } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/utils/AdminDashboardReportsMapper';
import type {
  AdminDashboardReportsAnalyticsDataset,
  AdminDashboardReportsAnalyticsRange,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { useEffect, useMemo, useState } from 'react';

export default function useAdminDashboardReportsAnalyticsViewState() {
  const [range, setRange] = useState<AdminDashboardReportsAnalyticsRange>('last3Months');
  const [branch, setBranch] = useState('All Branches');
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const [data, setData] = useState<AdminDashboardReportsAnalyticsDataset>(ADMIN_DASHBOARD_REPORTS_ANALYTICS_EMPTY_DATA);

  // Effect contract: fetch live analytics reports on range or branch change; cleanup prevents stale state updates.
  useEffect(() => {
    let active = true;
    void fetchAdminDashboardReportsAnalytics({
      range,
      branchId: selectedBranchId !== 'all' ? selectedBranchId : undefined,
    })
      .then((records) => {
        if (!active || !Array.isArray(records) || records.length === 0) return;
        const first = records[0];
        if (first && typeof first === 'object') {
          setData(mapAdminDashboardReportRecordToDataset(first as Record<string, unknown>, range));
        }
      })
      .catch((err) => {
        if (active) {
          setData(ADMIN_DASHBOARD_REPORTS_ANALYTICS_EMPTY_DATA);
          toast.error(err instanceof Error ? err.message : 'Failed to load dashboard reports', {
            id: 'admin-dashboard-reports-load-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [range, selectedBranchId]);
  const branchOptions = useMemo(() => data.branchSummary.map((row) => row.branch), [data.branchSummary]);

  useEffect(() => {
    if (isAllBranches || !selectedBranch) {
      setBranch('All Branches');
    } else {
      const matched = branchOptions.find(
        (b) => b.toLowerCase().includes(selectedBranch.name.toLowerCase()) || selectedBranch.name.toLowerCase().includes(b.toLowerCase())
      );
      setBranch(matched ?? 'All Branches');
    }
  }, [selectedBranch, isAllBranches, branchOptions]);

  const filteredBranches = useMemo(() => branch === 'All Branches' ? data.branchSummary : data.branchSummary.filter((row) => row.branch === branch), [branch, data.branchSummary]);
  return { range, setRange, branch, setBranch, data, branchOptions, filteredBranches } as const;
}
