'use client';
// RESPONSIBILITY: Section-level React ErrorBoundary isolating attendance_staff UI failures (Rule 9).

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { logger } from '@/lib/logger';
import { reportAdminError } from '@/lib/errorMonitoring';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  readonly children: ReactNode;
  readonly title: string;
  readonly description: string;
  readonly retryLabel: string;
}

interface State {
  readonly hasError: boolean;
}

export class ManagerAttendanceStaffErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('attendance_staff section boundary error', { componentStack: info.componentStack });
    reportAdminError(error, { module: 'manager_attendance_staff' });
  }

  override render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div
        role="alert"
        data-testid="manager_attendance_staff-error-boundary"
        className="rounded-xl border border-danger bg-danger-bg p-6 text-center space-y-3"
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-danger bg-card text-danger-text">
          <AlertTriangle size={20} strokeWidth={2} aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-text-primary">{this.props.title}</h2>
        <p className="text-sm text-text-secondary">{this.props.description}</p>
        <button
          type="button"
          onClick={() => this.setState({ hasError: false })}
          className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
          <span>{this.props.retryLabel}</span>
        </button>
      </div>
    );
  }
}
