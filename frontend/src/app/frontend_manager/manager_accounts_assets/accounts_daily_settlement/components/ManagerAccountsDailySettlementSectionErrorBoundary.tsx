'use client';
// RESPONSIBILITY: Isolates render crashes within an individual UI section (KPIs or table) with a safe localized retry UI.

import { reportAdminError } from '@/lib/errorMonitoring';
import { logger } from '@/lib/logger';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface SectionErrorBoundaryProps {
  sectionName: string;
  fallbackTitle: string;
  retryLabel: string;
  children: ReactNode;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

/**
 * @description Section-scoped React error boundary preventing one failing widget from crashing the entire route.
 * @dependencies Requires host @/lib/errorMonitoring and @/lib/logger.
 * @edge-case Never exposes raw error.message or stack traces to end users.
 */
export class ManagerAccountsDailySettlementSectionErrorBoundary extends Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  state: SectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    reportAdminError(error, { module: `manager_accounts_daily_settlement:${this.props.sectionName}` });
    logger.error('Section error boundary caught render failure', {
      section: this.props.sectionName,
      componentStack: info.componentStack,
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
        className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-danger bg-danger-bg p-6 text-center"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-card text-danger-text border border-danger">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <p className="text-sm font-semibold text-danger-text">{this.props.fallbackTitle}</p>
        <button
          type="button"
          onClick={this.handleReset}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
        >
          <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{this.props.retryLabel}</span>
        </button>
      </div>
    );
  }
}
