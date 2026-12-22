'use client';
// RESPONSIBILITY: Render an accessible expandable data table fallback for dashboard reports charts.
import type { ManagerDashboardReportsChartDataRow, ManagerDashboardReportsChartDataTableProps } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsComponentTypes';
import { useTranslations } from 'next-intl';
export type { ManagerDashboardReportsChartDataRow };

export function ManagerDashboardReportsChartDataTable({ caption, rows }: ManagerDashboardReportsChartDataTableProps) {
  const tManagerUi = useTranslations('manager.manager_reports.ui');
  if (rows.length === 0) return null;
  return (
    <details className="mgr-chart-data-details">
      <summary>{tManagerUi('view_chart_data')}</summary>
      <div className="w-full overflow-x-auto">
        <table className="mgr-chart-data-table">
          <caption className="sr-only">{caption}</caption>
          <thead className="whitespace-nowrap">
            <tr>
              <th scope="col">{tManagerUi('chart_category')}</th>
              <th scope="col">{tManagerUi('chart_value')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={`${row.label}-${index}`}>
                <th scope="row">{row.label}</th>
                <td>{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
