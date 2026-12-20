'use client';

// RESPONSIBILITY: Section-level error boundary isolating render failures inside branches_overview.
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { logger } from '@/lib/logger';

export interface SuperadminBranchesOverviewSectionBoundaryProps {
  sectionName: string;
  title?: string;
  message?: string;
  retryLabel?: string;
  children: ReactNode;
}

export default class SuperadminBranchesOverviewSectionBoundary extends Component<
  SuperadminBranchesOverviewSectionBoundaryProps,
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('branches_overview section render error', {
      section: this.props.sectionName,
      errorName: error.name,
      hasComponentStack: Boolean(info.componentStack),
    });
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <section role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger-border bg-danger-bg p-4 text-sm text-danger-text">
        <div className="flex items-start gap-3 min-w-0">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h3 className="font-semibold text-text-primary">{this.props.title ?? 'Section temporarily unavailable'}</h3>
            <p className="text-xs text-danger-text">{this.props.message ?? 'This section encountered an error. Retry to reload it.'}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => this.setState({ hasError: false })}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger-border bg-card px-3.5 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
        >
          <RefreshCcw size={14} aria-hidden="true" />
          <span>{this.props.retryLabel ?? 'Retry'}</span>
        </button>
      </section>
    );
  }
}
