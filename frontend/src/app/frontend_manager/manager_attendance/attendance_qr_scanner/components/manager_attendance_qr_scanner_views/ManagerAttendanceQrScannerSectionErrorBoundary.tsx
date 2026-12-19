'use client';
// RESPONSIBILITY: Section-level React Error Boundary so one failing panel does not crash the scanner workspace.

import { logger } from '@/lib/logger';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface SectionErrorBoundaryProps {
  title: string;
  body: string;
  retryLabel: string;
  sectionName: string;
  children: ReactNode;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

export class ManagerAttendanceQrScannerSectionErrorBoundary extends Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  public state: SectionErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('manager_attendance_qr_scanner section error boundary caught failure', {
      section: this.props.sectionName,
      name: error.name,
      hasComponentStack: Boolean(info.componentStack),
    });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          className="rounded-2xl border border-danger bg-danger-bg p-5 text-center space-y-2"
        >
          <h3 className="text-sm font-bold text-danger-text">{this.props.title}</h3>
          <p className="text-xs text-text-secondary">{this.props.body}</p>
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex min-h-11 items-center rounded-xl border border-danger bg-card px-4 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
          >
            {this.props.retryLabel}
          </button>
        </section>
      );
    }
    return this.props.children;
  }
}
