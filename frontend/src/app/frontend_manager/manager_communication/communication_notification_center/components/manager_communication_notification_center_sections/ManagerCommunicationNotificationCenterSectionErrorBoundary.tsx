'use client';
// RESPONSIBILITY: Section-level React Error Boundary isolating tab crashes inside notification center.

import { logger } from '@/lib/logger';
import { AlertTriangle } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallbackTitle: string;
  retryLabel: string;
}

interface State {
  hasError: boolean;
}

export class ManagerCommunicationNotificationCenterSectionErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('notification_center.section_error', {
      name: error.name,
      componentStack: info.componentStack?.slice(0, 200),
    });
  }

  public render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div
        role="alert"
        className="rounded-xl border border-danger bg-danger-bg p-6 text-center space-y-3"
      >
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-card text-danger-text">
          <AlertTriangle size={18} aria-hidden="true" />
        </div>
        <p className="text-sm font-semibold text-danger-text">{this.props.fallbackTitle}</p>
        <button
          type="button"
          onClick={() => this.setState({ hasError: false })}
          className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-xs font-semibold text-on-primary cursor-pointer"
        >
          {this.props.retryLabel}
        </button>
      </div>
    );
  }
}
