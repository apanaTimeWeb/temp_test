// RESPONSIBILITY: Leaf-local React error boundary isolating section render faults inside security_password_policy.
// FLOW: SuperadminSecurityPasswordPolicyPageClient -> SuperadminSecurityPasswordPolicySectionBoundary -> safe retry fallback

'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';

interface SectionBoundaryProps {
  children: ReactNode;
  title?: string;
}

interface SectionBoundaryState {
  hasError: boolean;
}

export default class SuperadminSecurityPasswordPolicySectionBoundary extends Component<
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
          className="rounded-xl border border-danger bg-danger-bg p-5 text-xs text-danger-text space-y-2"
        >
          <p className="font-semibold">
            {this.props.title ?? 'This password policy section could not be displayed.'}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex min-h-11 items-center rounded-lg border border-danger bg-card px-3 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
          >
            Retry section
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
