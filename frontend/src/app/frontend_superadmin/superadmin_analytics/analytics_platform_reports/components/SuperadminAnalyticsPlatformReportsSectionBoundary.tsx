// RESPONSIBILITY: Leaf-local React error boundary isolating section render faults inside analytics_platform_reports.
// FLOW: SuperadminAnalyticsPlatformReportsMain -> SuperadminAnalyticsPlatformReportsSectionBoundary -> retry fallback

'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';

interface SectionBoundaryProps {
  children: ReactNode;
  title?: string;
  retryLabel?: string;
}

interface SectionBoundaryState {
  hasError: boolean;
}

export default class SuperadminAnalyticsPlatformReportsSectionBoundary extends Component<
  SectionBoundaryProps,
  SectionBoundaryState
> {
  state: SectionBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error details intentionally withheld from client UI.
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="rounded-xl border border-danger-border bg-danger-bg p-5 text-xs text-danger-text space-y-2"
        >
          <p className="font-semibold">
            {this.props.title ?? 'This platform report section could not be displayed.'}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="rounded-lg border border-danger-border bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
          >
            {this.props.retryLabel ?? 'Retry section'}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
