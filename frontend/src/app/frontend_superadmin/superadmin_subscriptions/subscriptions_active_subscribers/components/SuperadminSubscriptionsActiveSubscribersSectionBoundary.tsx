// RESPONSIBILITY: Isolate runtime render failures inside individual subscriptions_active_subscribers UI sections without crashing the page.
// FLOW: PageClient section -> SuperadminSubscriptionsActiveSubscribersSectionBoundary -> localized inline recovery UI with Retry.
'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { logger } from '@/lib/logger';

export interface SuperadminSubscriptionsActiveSubscribersSectionBoundaryProps {
  sectionName: string;
  title: string;
  message: string;
  retryLabel: string;
  children: ReactNode;
}

interface SectionBoundaryState {
  hasError: boolean;
}

/**
 * Class-based React ErrorBoundary for independent data/UI sections in subscriptions_active_subscribers.
 */
export default class SuperadminSubscriptionsActiveSubscribersSectionBoundary extends Component<
  SuperadminSubscriptionsActiveSubscribersSectionBoundaryProps,
  SectionBoundaryState
> {
  state: SectionBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error('subscriptions_active_subscribers section render error', {
      section: this.props.sectionName,
      errorName: error.name,
      hasComponentStack: Boolean(info.componentStack),
    });
  }

  handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <section
        role="alert"
        data-testid={`superadmin-subscriptions-active-subscribers-section-error-${this.props.sectionName}`}
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger-border bg-danger-bg p-4 text-sm text-danger-text"
      >
        <div className="flex items-start gap-3 min-w-0">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h3 className="font-semibold text-text-primary">{this.props.title}</h3>
            <p className="text-xs text-danger-text">{this.props.message}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={this.handleRetry}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger-border bg-card px-3.5 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <RefreshCcw size={14} aria-hidden="true" />
          <span>{this.props.retryLabel}</span>
        </button>
      </section>
    );
  }
}
