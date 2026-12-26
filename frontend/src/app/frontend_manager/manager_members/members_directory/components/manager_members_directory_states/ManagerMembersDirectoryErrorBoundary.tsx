'use client';
// RESPONSIBILITY: Module-local React ErrorBoundary catching unexpected render errors in Manager Members Directory.

import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ManagerMembersDirectoryErrorBoundaryProps {
  children: ReactNode;
}

interface ManagerMembersDirectoryErrorBoundaryState {
  hasError: boolean;
}

export class ManagerMembersDirectoryErrorBoundary extends Component<
  ManagerMembersDirectoryErrorBoundaryProps,
  ManagerMembersDirectoryErrorBoundaryState
> {
  state: ManagerMembersDirectoryErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ManagerMembersDirectoryErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error is rendered via accessible fallback; avoid console noise in production.
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          data-testid="manager_members_directory-error-boundary"
          className="rounded-2xl border border-border bg-card p-6 text-center shadow-card space-y-3"
        >
          <h2 className="text-lg font-semibold text-text-primary">Something went wrong</h2>
          <p className="text-sm text-text-secondary">
            Unable to display the members directory section. Please retry.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            Retry
          </button>
        </section>
      );
    }
    return this.props.children;
  }
}
