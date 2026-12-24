// @vitest-environment jsdom
// RESPONSIBILITY: Phase 4 behavioral test verifying Parent Library active Plan, Branch/Seat/Locker quotas, Change Plan link, and Admin/Manager module preview.
import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import SuperadminBranchesOverviewParentPlanPreview from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewParentPlanPreview';

describe('Phase 4: SuperadminBranchesOverviewParentPlanPreview', () => {
  it('renders parent plan badge, remaining branch/seat/locker quotas, Change Plan link, and portal module chips', () => {
    render(
      <SuperadminBranchesOverviewParentPlanPreview
        library={{
          id: '11111111-1111-4111-8111-111111111111',
          name: 'Apex Library',
          plan: 'STARTER',
          planName: 'Starter Plan',
          planTier: 'Starter',
          subscriptionStatus: 'ACTIVE',
          maxBranchesAllowed: 2,
          branchLimit: 2,
          seatLimit: 150,
          lockerLimit: null,
          currentBranchCount: 1,
          usedSeats: 50,
          usedLockers: 12,
          adminModules: {
            enabled: [{ moduleId: 'admin:dashboard-overview', name: 'Dashboard Overview', domain: 'dashboard', isCore: true }],
            locked: [{ moduleId: 'admin:lockers-matrix', name: 'Locker Matrix', domain: 'lockers', isCore: false }],
          },
          managerModules: {
            enabled: [{ moduleId: 'manager:finance-collect-fee', name: 'Collect Fee', domain: 'finance', isCore: true }],
            locked: [{ moduleId: 'manager:lockers-management', name: 'Lockers', domain: 'lockers', isCore: false }],
          },
        }}
      />,
    );

    expect(screen.getByText('Library Plan: Starter Plan')).toBeTruthy();
    expect(screen.getByText('1 / 2')).toBeTruthy();
    expect(screen.getByText('50 / 150')).toBeTruthy();
    expect(screen.getByText('12 / Unlimited')).toBeTruthy();
    expect(screen.getByTestId('superadmin_branches_overview-change-plan-link').getAttribute('href')).toBe(
      '/superadmin/superadmin_subscriptions/subscriptions_overview',
    );
    expect(screen.getByTestId('superadmin_branches_overview-feature-overrides-link').getAttribute('href')).toBe(
      '/superadmin/superadmin_features/features_overview',
    );
    expect(screen.getByText('Locker Matrix')).toBeTruthy();
    expect(screen.getByText('Collect Fee')).toBeTruthy();
  });
});
