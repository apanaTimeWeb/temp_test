// RESPONSIBILITY: Section-level React Error Boundary isolating form render failures from the brand and navigation shell.
'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { logger } from '@/lib/logger';

interface PublicAuthRegistrationErrorBoundaryProps {
  title: string;
  description: string;
  retryLabel: string;
  children: ReactNode;
}

interface PublicAuthRegistrationErrorBoundaryState {
  hasError: boolean;
}

/** Captures unexpected client render errors inside the registration form without leaking internal details. */
export default class PublicAuthRegistrationErrorBoundary extends Component<
  PublicAuthRegistrationErrorBoundaryProps,
  PublicAuthRegistrationErrorBoundaryState
> {
  state: PublicAuthRegistrationErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): PublicAuthRegistrationErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, info: ErrorInfo): void {
    logger.error('PublicAuthRegistration form render boundary triggered', {
      hasComponentStack: Boolean(info.componentStack),
    });
  }

  handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div
        role="alert"
        aria-live="assertive"
        className="space-y-4 rounded-2xl border border-danger bg-danger-bg p-6 text-center"
      >
        <h2 className="text-lg font-semibold text-text-primary">{this.props.title}</h2>
        <p className="text-sm text-text-secondary">{this.props.description}</p>
        <button
          type="button"
          onClick={this.handleRetry}
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          {this.props.retryLabel}
        </button>
      </div>
    );
  }
}
