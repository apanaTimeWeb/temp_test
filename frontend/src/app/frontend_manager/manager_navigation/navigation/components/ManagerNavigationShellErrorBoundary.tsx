'use client';
// RESPONSIBILITY: Error boundary catching unexpected runtime render errors inside the manager navigation shell.

import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

import type {
  ManagerNavigationErrorBoundaryProps,
  ManagerNavigationErrorBoundaryState,
} from '@/app/frontend_manager/manager_navigation/navigation/types/ManagerNavigationNavigationComponentTypes';
import { logger } from '@/lib/logger';

export class ManagerNavigationShellErrorBoundary extends Component<
  ManagerNavigationErrorBoundaryProps,
  ManagerNavigationErrorBoundaryState
> {
  public override state: ManagerNavigationErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ManagerNavigationErrorBoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('Manager navigation shell boundary caught error', {
      message: error.message,
      componentStack: info.componentStack,
    });
  }

  private readonly handleReload = (): void => {
    this.setState({ hasError: false });
  };

  public override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <section
        role="alert"
        data-testid="manager_navigation-shell-error-boundary"
        className="mx-auto my-12 max-w-lg rounded-2xl border border-border bg-card p-6 text-center shadow-card"
      >
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-danger-bg text-danger-text">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <h1 className="text-lg font-bold text-text-primary">{this.props.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-text-secondary">{this.props.description}</p>
        <button
          type="button"
          onClick={this.handleReload}
          data-testid="manager_navigation-shell-error-reload"
          className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{this.props.reloadLabel}</span>
        </button>
      </section>
    );
  }
}
