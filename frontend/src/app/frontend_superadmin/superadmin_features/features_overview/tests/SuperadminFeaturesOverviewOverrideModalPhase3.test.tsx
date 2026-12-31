// @vitest-environment jsdom
// RESPONSIBILITY: Phase 3 behavioral tests for Core override lock, async error-retaining modal, branch override target label, and safe status/errorCode display.
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_superadmin/superadmin_features/features_overview/locales/superadmin_features_overview_en.json';
import SuperadminFeaturesOverviewOverrideModal from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewOverrideModal';
import SuperadminFeaturesOverviewModuleCard from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewModuleCard';
import { readFeaturesFailureMessage } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_envelope';
import type { ModuleDefinition, FeatureTenantOption } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';

const CORE_MOD: ModuleDefinition = {
  id: 'admin:dashboard-overview',
  key: 'dashboard-overview',
  name: 'Dashboard Overview',
  description: 'Core dashboard',
  category: 'core',
  iconName: 'LayoutDashboard',
  minPlanTier: 'Starter',
  portalScope: 'ADMIN',
  isCore: true,
  apiEndpoints: ['/api/v1/admin/dashboard'],
};

const ADDON_MOD: ModuleDefinition = {
  id: 'mod_lockers',
  key: 'lockers',
  name: 'Locker Management',
  description: 'Locker addon',
  category: 'operations',
  iconName: 'Box',
  minPlanTier: 'Professional',
  portalScope: 'BOTH',
  isCore: false,
  apiEndpoints: ['/api/v1/library/lockers'],
};

const TENANTS: FeatureTenantOption[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Patna Study Hub',
    code: 'LIB-PAT-0001',
    planTier: 'Starter',
    branches: [{ id: '22222222-2222-4222-8222-222222222222', name: 'Main Branch', code: 'BR-PAT-0001' }],
  },
];

describe('Phase 3: features_overview Custom Override Fixes', () => {
  it('disables Manage Custom Override button on Core modules with Core — Always On label', () => {
    const onOpenOverride = vi.fn();
    render(
      <SuperadminFeaturesOverviewModuleCard
        module={CORE_MOD}
        state={{
          moduleId: CORE_MOD.id,
          platformDefault: true,
          starterPlanAllowed: true,
          professionalPlanAllowed: true,
          enterprisePlanAllowed: true,
        }}
        effective={{
          moduleId: CORE_MOD.id,
          moduleName: CORE_MOD.name,
          isPlatformAllowed: true,
          isPlanAllowed: true,
          override: null,
          effectiveAllowed: true,
          reason: 'Core module',
        }}
        isGlobalScope={true}
        onTogglePlatformDefault={vi.fn()}
        onOpenOverride={onOpenOverride}
      />,
    );
    const btn = screen.getByTestId('superadmin_features-override-btn-admin:dashboard-overview') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.textContent).toContain('Core — Always On');
    fireEvent.click(btn);
    expect(onOpenOverride).not.toHaveBeenCalled();
  });

  it('keeps override modal open and shows safe inline alert on API failure', async () => {
    const onClose = vi.fn();
    const onSave = vi.fn(async () => ({
      ok: false,
      errorMessage: 'You do not have permission to perform this action. (HTTP 403) [FEATURE.OVERRIDE.FORBIDDEN]',
    }));

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminFeaturesOverviewOverrideModal
          module={ADDON_MOD}
          tenants={TENANTS}
          overrides={[]}
          currentTenantId={TENANTS[0].id}
          onClose={onClose}
          onSave={onSave}
          onDelete={vi.fn()}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText('Branch Scope (Feature Override Target)')).toBeTruthy();
    expect(screen.getByText(/does not change the subscription plan or billing/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Audit Justification/i), {
      target: { value: 'VIP customer 30-day complimentary locker access' },
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId('superadmin_features-override-save-btn'));
    });

    await waitFor(() => {
      expect(screen.getByTestId('superadmin_features-override-error').textContent).toContain('HTTP 403');
    });
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText('Custom Exception Override')).toBeTruthy();
  });

  it('appends safe statusCode and errorCode in readFeaturesFailureMessage without leaking raw messages', () => {
    expect(
      readFeaturesFailureMessage(
        { success: false, statusCode: 403, errorCode: 'FEATURE.FORBIDDEN', message: 'SQL stack trace' },
        'Override save failed.',
      ),
    ).toBe('You do not have permission to perform this action. (HTTP 403) [FEATURE.FORBIDDEN]');
  });
});
