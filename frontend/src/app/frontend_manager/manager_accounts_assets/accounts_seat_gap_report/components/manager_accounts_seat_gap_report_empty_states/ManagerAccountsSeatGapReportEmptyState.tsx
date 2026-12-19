// RESPONSIBILITY: Accessible module-owned empty-state surface for accounts_seat_gap_report.
import type { ManagerAccountsSeatGapReportEmptyStateProps } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';

export function ManagerAccountsSeatGapReportEmptyState({
  children,
  className = 'flex flex-col items-center justify-center gap-3 py-8 text-center',
  testId = 'manager_accounts_seat_gap_report-empty-state',
}: ManagerAccountsSeatGapReportEmptyStateProps) {
  return (
    <div role="status" aria-live="polite" data-testid={testId} className={className}>
      {children}
    </div>
  );
}
