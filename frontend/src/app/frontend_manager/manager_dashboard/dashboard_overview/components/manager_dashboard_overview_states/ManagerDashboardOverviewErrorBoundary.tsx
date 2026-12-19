'use client';
// RESPONSIBILITY: Contain rendering failures within dashboard overview widgets with structured logging.

import { ManagerDashboardOverviewErrorFallback } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_error_boundary/ManagerDashboardOverviewErrorFallback';
import type {
  ManagerDashboardOverviewErrorBoundaryProps,
  ManagerDashboardOverviewErrorBoundaryState,
} from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewComponentTypes';
import { logger } from '@/lib/logger';
import { Component, type ErrorInfo } from 'react';

export class ManagerDashboardOverviewErrorBoundary extends Component<
  ManagerDashboardOverviewErrorBoundaryProps,
  ManagerDashboardOverviewErrorBoundaryState
> {
  public state: ManagerDashboardOverviewErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ManagerDashboardOverviewErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error('dashboard_overview.section_error', {
      name: error.name,
      componentStack: errorInfo.componentStack?.slice(0, 200),
    });
    this.props.onError?.(error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return <ManagerDashboardOverviewErrorFallback onRetry={() => this.setState({ hasError: false })} />;
    }
    return this.props.children;
  }
}
