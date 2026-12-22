'use client';
// RESPONSIBILITY: Section-level Error Boundary isolating KPI/toolbar/table failures so sibling sections remain usable.

import { logger } from '@/lib/logger';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import React from 'react';

interface SectionErrorBoundaryProps {
  children: React.ReactNode;
  sectionName: string;
  fallbackTitle: string;
  retryLabel: string;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

export class ManagerAssetsRegisterSectionErrorBoundary extends React.Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  public constructor(props: SectionErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  public static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(): void {
    logger.error('assets_register section render error', { section: this.props.sectionName });
  }

  public render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="rounded-2xl border border-danger bg-danger-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-danger-text">
            <AlertTriangle size={16} strokeWidth={2} aria-hidden="true" />
            <span>{this.props.fallbackTitle}</span>
          </div>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-danger bg-card text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
            <span>{this.props.retryLabel}</span>
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
