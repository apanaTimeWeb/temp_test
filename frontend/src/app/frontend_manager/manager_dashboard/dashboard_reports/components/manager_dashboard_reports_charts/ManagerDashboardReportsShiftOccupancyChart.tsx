'use client';
// RESPONSIBILITY: Render independent shift occupancy percentages as a 0-100% bar chart (never normalizing unrelated % as donut shares).
import { ManagerDashboardReportsChartDataTable } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_table_parts/ManagerDashboardReportsChartDataTable';
import { useManagerDashboardReportsChartTheme } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/hooks/useManagerDashboardReportsChartTheme';
import type { ManagerDashboardReportsSeriesPoint } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsTypes';
import { formatManagerDashboardReportsPercent } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/utils/ManagerDashboardReportsCurrency';
import type { ApexOptions } from 'apexcharts';
import { useLocale, useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

export function ManagerDashboardReportsShiftOccupancyChart({ data }: { data: ManagerDashboardReportsSeriesPoint[] }) {
  const tManagerUi = useTranslations('manager.manager_reports.ui');
  const locale = useLocale();
  const chartTheme = useManagerDashboardReportsChartTheme();

  const options: ApexOptions = {
    chart: {
      type: 'bar',
      toolbar: { show: false },
      background: 'transparent',
      fontFamily: 'inherit',
    },
    theme: { mode: chartTheme.isDark ? 'dark' : 'light' },
    plotOptions: {
      bar: {
        horizontal: true,
        distributed: true,
        borderRadius: 4,
        barHeight: '60%',
      },
    },
    colors: chartTheme.donutSliceColors,
    xaxis: {
      categories: data.map((item) => item.name ?? ''),
      min: 0,
      max: 100,
      labels: {
        style: { colors: chartTheme.textSecondary },
        formatter: (val) => `${val}%`,
      },
      axisBorder: { color: chartTheme.grid },
    },
    yaxis: {
      labels: { style: { colors: chartTheme.textSecondary } },
    },
    grid: {
      borderColor: chartTheme.grid,
      strokeDashArray: 4,
    },
    legend: { show: false },
    tooltip: {
      theme: chartTheme.isDark ? 'dark' : 'light',
      y: { formatter: (val) => formatManagerDashboardReportsPercent(Number(val), locale) },
    },
    dataLabels: {
      enabled: true,
      formatter: (val) => formatManagerDashboardReportsPercent(Number(val), locale),
    },
  };

  return (
    <div className="mgr-chart-card">
      <h3 className="mgr-chart-title">{tManagerUi('shift_wise_occupancy')}</h3>
      {data.length === 0 ? (
        <p className="p-6 text-sm text-text-secondary" role="status">{tManagerUi('no_report_data_available')}</p>
      ) : (
        <>
          <Chart
            type="bar"
            height={260}
            options={options}
            series={[{ name: tManagerUi('occupancy'), data: data.map((item) => item.value) }]}
          />
          <ManagerDashboardReportsChartDataTable
            caption={tManagerUi('shift_wise_occupancy')}
            rows={data.map((item) => ({
              label: item.name ?? item.date ?? item.day ?? '',
              value: formatManagerDashboardReportsPercent(item.value, locale),
            }))}
          />
        </>
      )}
    </div>
  );
}
