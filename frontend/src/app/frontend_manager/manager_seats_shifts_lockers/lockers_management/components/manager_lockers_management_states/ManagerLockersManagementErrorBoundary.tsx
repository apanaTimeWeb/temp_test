'use client';
// RESPONSIBILITY: Section-level ErrorBoundary catching render errors in lockers_management without white-screening.

import { logger } from '@/lib/logger';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ManagerLockersManagementErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    logger.error('ManagerLockersManagement section render error', {
      message: error.message,
      componentStack: info.componentStack?.slice(0, 500),
    });
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="p-8 rounded-2xl border border-danger bg-card text-center space-y-3" role="alert">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-bg text-danger border border-danger">
          <AlertTriangle size={18} strokeWidth={2} />
        </div>
        <h2 className="text-base font-bold text-text-primary">Unable to display Lockers Management</h2>
        <p className="text-xs text-text-secondary">An unexpected rendering issue occurred. Please retry.</p>
        <button
          type="button"
          onClick={() => this.setState({ hasError: false })}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-on-primary cursor-pointer"
        >
          <RotateCcw size={14} /> Retry
        </button>
      </div>
    );
  }
}
