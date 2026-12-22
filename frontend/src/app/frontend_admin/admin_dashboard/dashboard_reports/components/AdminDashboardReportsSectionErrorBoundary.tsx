'use client';
// RESPONSIBILITY: Isolates render/runtime failures inside a single dashboard_reports section without crashing sibling charts/tables.
import type { AdminDashboardReportsSectionErrorBoundaryProps } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import { reportAdminError } from '@/lib/errorMonitoring';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';

interface SectionBoundaryState {
  hasError: boolean;
}

class SectionBoundaryClass extends React.Component<
  AdminDashboardReportsSectionErrorBoundaryProps & {
    title: string;
    description: string;
    retryLabel: string;
  },
  SectionBoundaryState
> {
  constructor(
    props: AdminDashboardReportsSectionErrorBoundaryProps & {
      title: string;
      description: string;
      retryLabel: string;
    },
  ) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): SectionBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    reportAdminError(error, {
      module: `admin_dashboard/dashboard_reports:${this.props.sectionName}`,
    });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-danger bg-danger-bg p-5 text-danger-text"
        >
          <div className="flex items-start gap-3 min-w-0">
            <AlertTriangle size={18} strokeWidth={2} className="shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold break-words">{this.props.title}</h2>
              <p className="text-xs mt-0.5 break-words">{this.props.description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={this.handleReset}
            data-testid={`admin_dashboard_reports-section-retry-${this.props.sectionName}`}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-danger bg-card px-4 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{this.props.retryLabel}</span>
          </button>
        </section>
      );
    }
    return this.props.children;
  }
}

/** Wraps an independent reports section with a localized Error Boundary and Retry button. */
export function AdminDashboardReportsSectionErrorBoundary({
  sectionName,
  children,
}: AdminDashboardReportsSectionErrorBoundaryProps) {
  const t = useTranslations('ADMIN_REPORTS');
  return (
    <SectionBoundaryClass
      sectionName={sectionName}
      title={t('SECTION_ERROR_TITLE')}
      description={t('SECTION_ERROR_DESCRIPTION')}
      retryLabel={t('SECTION_ERROR_RETRY')}
    >
      {children}
    </SectionBoundaryClass>
  );
}
