'use client';

// RESPONSIBILITY: Contain rendering failures within the members_alumni feature subtree.
import { ManagerMembersAlumniErrorFallback } from '@/app/frontend_manager/manager_members/members_alumni/components/manager_members_alumni_error_boundary/ManagerMembersAlumniErrorFallback';
import type { ManagerMembersAlumniErrorBoundaryProps, ManagerMembersAlumniErrorBoundaryState } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import { logger } from '@/lib/logger';
import { Component, type ErrorInfo } from 'react';

export class ManagerMembersAlumniErrorBoundary extends Component<ManagerMembersAlumniErrorBoundaryProps, ManagerMembersAlumniErrorBoundaryState> {
  public state: ManagerMembersAlumniErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ManagerMembersAlumniErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error('Alumni subtree error boundary caught error', { name: error.name });
    this.props.onError?.(error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return <ManagerMembersAlumniErrorFallback onRetry={() => this.setState({ hasError: false })} />;
    }
    return this.props.children;
  }
}
