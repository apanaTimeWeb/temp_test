'use client';
// RESPONSIBILITY: Section-level React Error Boundary isolating KPI, filter, and table failures.
import { reportAdminError } from '@/lib/errorMonitoring';
import { logger } from '@/lib/logger';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface SectionErrorBoundaryProps {
  sectionName: string;
  title: string;
  retryLabel: string;
  children: ReactNode;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

export class ManagerAccountsExpensesSectionErrorBoundary extends Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  state: SectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('accounts_expenses section boundary caught error', {
      section: this.props.sectionName,
      componentStack: info.componentStack,
    });
    reportAdminError(error, {
      module: 'manager_accounts_expenses',
    });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-danger bg-danger-bg p-4"
      >
        <div className="flex items-center gap-3">
          <AlertTriangle size={18} strokeWidth={2} className="shrink-0 text-danger-text" aria-hidden="true" />
          <p className="text-xs font-semibold text-danger-text">{this.props.title}</p>
        </div>
        <button
          type="button"
          onClick={this.handleReset}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-danger bg-card px-4 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{this.props.retryLabel}</span>
        </button>
      </div>
    );
  }
}
