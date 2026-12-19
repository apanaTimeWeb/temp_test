'use client';
// RESPONSIBILITY: Render the dashboard reports table card component with accessible empty and table states.
import ManagerDashboardReportsNativeTable from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_table_parts/ManagerDashboardReportsNativeTable';
import type { ManagerDashboardReportsTableCardProps } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsComponentTypes';
import { useTranslations } from 'next-intl';
export type { ManagerDashboardReportsTableCardProps };

export function ManagerDashboardReportsTableCard<T extends object>({
  title,
  rows,
  columns,
  getRowKey,
  height,
  emptyMessage,
}: ManagerDashboardReportsTableCardProps<T>) {
  const tManagerUi = useTranslations('manager.manager_reports.ui');
  return (
    <div className="mgr-card">
      <div className="mgr-card-header">
        <h3 className="mgr-section-title">{title}</h3>
      </div>
      {rows.length === 0 ? (
        <p className="p-6 text-sm text-text-secondary" role="status">
          {emptyMessage}
        </p>
      ) : (
        <div className={`mgr-grid-height-${height}`}>
          <ManagerDashboardReportsNativeTable
            label={title}
            rows={rows}
            columns={columns}
            getRowKey={getRowKey}
            labels={{
              previous: tManagerUi('previous_page'),
              next: tManagerUi('next_page'),
              range: (start, end, total) => tManagerUi('pagination_range', { start, end, total }),
            }}
          />
        </div>
      )}
    </div>
  );
}
