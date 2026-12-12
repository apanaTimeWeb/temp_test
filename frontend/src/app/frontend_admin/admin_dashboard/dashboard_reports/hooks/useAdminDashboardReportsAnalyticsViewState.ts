'use client';
// DATA FLOW: dashboard_reports route/container -> this hook or store -> owning module components; state and query updates return through explicit typed callbacks.

import { toast } from 'sonner';
import { fetchAdminDashboardReportsAnalytics } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/api/admin_dashboard_reports.api';
import { ADMIN_DASHBOARD_REPORTS_ANALYTICS_DEMO_DATA } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/config/admin_dashboard_reports.demo_data';
import { ADMIN_DASHBOARD_REPORTS_ANALYTICS_EMPTY_DATA } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/config/admin_dashboard_reports.url_config';
import { mapAdminDashboardReportRecordToDataset } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/utils/AdminDashboardReportsMapper';
import type {
  AdminDashboardReportsAnalyticsDataset,
  AdminDashboardReportsAnalyticsRange,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { useEffect, useMemo, useState } from 'react';

export default function useAdminDashboardReportsAnalyticsViewState(isDemoMode: boolean) {
  const [range, setRange] = useState<AdminDashboardReportsAnalyticsRange>('last3Months');
  const [branch, setBranch] = useState('All Branches');
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const [liveData, setLiveData] = useState<AdminDashboardReportsAnalyticsDataset>(ADMIN_DASHBOARD_REPORTS_ANALYTICS_EMPTY_DATA);

  // Effect contract: fetch live analytics reports when not in demo mode; cleanup prevents stale state updates.
  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminDashboardReportsAnalytics({
      range,
      branchId: selectedBranchId !== 'all' ? selectedBranchId : undefined,
    })
      .then((records) => {
        if (!active || !Array.isArray(records) || records.length === 0) return;
        const first = records[0];
        if (first && typeof first === 'object') {
          setLiveData(mapAdminDashboardReportRecordToDataset(first as Record<string, unknown>, range));
        }
      })
      .catch((err) => {
        if (active) {
          setLiveData(ADMIN_DASHBOARD_REPORTS_ANALYTICS_EMPTY_DATA);
          toast.error(err instanceof Error ? err.message : 'Failed to load dashboard reports', {
            id: 'admin-dashboard-reports-load-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [isDemoMode, range, selectedBranchId]);

  const data = useMemo(() => (isDemoMode ? ADMIN_DASHBOARD_REPORTS_ANALYTICS_DEMO_DATA : liveData), [isDemoMode, liveData]);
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
