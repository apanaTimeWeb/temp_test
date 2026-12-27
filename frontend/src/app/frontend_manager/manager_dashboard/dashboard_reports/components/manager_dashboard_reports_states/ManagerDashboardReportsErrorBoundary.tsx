'use client';
// RESPONSIBILITY: Error boundary catching unexpected runtime render crashes inside dashboard reports.

import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Component, type ErrorInfo, type ReactNode } from 'react';

import { logger } from '@/lib/logger';

interface InnerProps {
  readonly children: ReactNode;
  readonly title: string;
  readonly description: string;
  readonly reloadLabel: string;
}

interface InnerState {
  readonly hasError: boolean;
}

class ReportsErrorBoundaryInner extends Component<InnerProps, InnerState> {
  public override state: InnerState = { hasError: false };

  public static getDerivedStateFromError(): InnerState {
    return { hasError: true };
  }

  public override componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Manager dashboard reports error boundary caught error', {
      name: error.name,
      componentStack: info.componentStack?.slice(0, 200),
    });
  }

  public override render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <section
        role="alert"
        data-testid="manager-reports-error-boundary"
        className="mx-auto my-8 max-w-lg rounded-2xl border border-border bg-card p-6 text-center shadow-card"
      >
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-danger-bg text-danger-text">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <h2 className="text-lg font-bold text-text-primary">{this.props.title}</h2>
        <p className="mt-2 text-sm text-text-secondary">{this.props.description}</p>
        <button
          type="button"
          onClick={() => this.setState({ hasError: false })}
          data-testid="manager-reports-error-reload"
          className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{this.props.reloadLabel}</span>
        </button>
      </section>
    );
  }
}

export function ManagerDashboardReportsErrorBoundary({ children }: { readonly children: ReactNode }) {
  const tErrors = useTranslations('manager.manager_reports.errors');
  return (
    <ReportsErrorBoundaryInner
      title={tErrors('GENERIC_TITLE')}
      description={tErrors('MODULE_ERROR')}
      reloadLabel={tErrors('RETRY')}
    >
      {children}
    </ReportsErrorBoundaryInner>
  );
}
