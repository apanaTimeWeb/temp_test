'use client';
// RESPONSIBILITY: Section-level React error boundary for superadmin_integrations/integrations_overview.

import React, { Component, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  sectionName: string;
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class SuperadminIntegrationsOverviewSectionBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <section
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger-border bg-danger-bg p-4 text-sm text-danger-text"
      >
        <div className="flex items-center gap-2.5">
          <AlertTriangle size={18} aria-hidden="true" className="shrink-0" />
          <div>
            <p className="font-semibold">Unable to render {this.props.sectionName}</p>
            <p className="text-xs text-danger-text">This section encountered an unexpected error. Retry to reload it.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => this.setState({ hasError: false })}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger-border bg-card px-3.5 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>Retry</span>
        </button>
      </section>
    );
  }
}
