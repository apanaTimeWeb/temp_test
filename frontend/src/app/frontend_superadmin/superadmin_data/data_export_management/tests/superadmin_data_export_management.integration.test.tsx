// frontend/src/app/frontend_superadmin/superadmin_data/data_export_management/tests/superadmin_data_export_management.integration.test.tsx
/**
 * @file superadmin_data_export_management.integration.test.tsx
 * @description Integration tests for Tenant Export (Feature 4), Branch Export (Feature 5),
 * and Export Queue table.
 */

import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_superadmin/superadmin_data/data_export_management/locales/superadmin_data_export_management_en.json';
import { describe, it, expect, vi } from 'vitest';

vi.mock('@/app/frontend_superadmin/superadmin_data/data_export_management/api/superadmin_data_export_management.api', async () => {
  const fixtures = await import('@/app/frontend_superadmin/superadmin_data/data_export_management/mocks/fixtures/superadmin_data_export_management.fixtures');
  return {
    fetchExportOverview: vi.fn(async () => fixtures.MOCK_EXPORT_OVERVIEW),
    fetchExportJobs: vi.fn(async () => fixtures.MOCK_EXPORT_JOBS),
    fetchExportTenants: vi.fn(async () => fixtures.MOCK_EXPORT_TENANTS),
    fetchExportBranches: vi.fn(async () => fixtures.MOCK_EXPORT_BRANCHES),
    triggerDataExport: vi.fn(),
    cancelExportJob: vi.fn(),
  };
});

import { SuperadminDataExportManagementHarness } from '@/app/frontend_superadmin/superadmin_data/data_export_management/tests/harness/SuperadminDataExportManagementHarness';
import { SuperadminDataExportManagementMain } from '@/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementMain';

describe('SuperadminDataExportManagement Integration Tests', () => {
  it('renders Tenant Data Export card (Feature 4)', async () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminDataExportManagementHarness>
          <SuperadminDataExportManagementMain />
        </SuperadminDataExportManagementHarness>
      </NextIntlClientProvider>
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Tenant Library Data Export/i })
      ).toBeDefined();
      expect(screen.getByText(/Export Library Tenant Data/i)).toBeDefined();
    });
  });

  it('renders Branch Data Extraction card (Feature 5)', async () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminDataExportManagementHarness>
          <SuperadminDataExportManagementMain />
        </SuperadminDataExportManagementHarness>
      </NextIntlClientProvider>
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Branch-Specific Data Extraction/i })
      ).toBeDefined();
      expect(screen.getByText(/Export Branch Data/i)).toBeDefined();
    });
  });

  it('renders Export Jobs & Download Center table with job entries', async () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminDataExportManagementHarness>
          <SuperadminDataExportManagementMain />
        </SuperadminDataExportManagementHarness>
      </NextIntlClientProvider>
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Export Jobs & Download Center/i })
      ).toBeDefined();
      expect(screen.getByText('EXP-2026-11-20-001')).toBeDefined();
      expect(screen.getAllByText('Ready').length).toBeGreaterThan(0);
    });
  });

  it('opens export configuration modal when initiate export button is clicked', async () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminDataExportManagementHarness>
          <SuperadminDataExportManagementMain />
        </SuperadminDataExportManagementHarness>
      </NextIntlClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Export Library Tenant Data/i)).toBeDefined();
    });

    fireEvent.click(screen.getByText(/Export Library Tenant Data/i));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Configure Data Export Job/i })).toBeDefined();
      expect(screen.getByText(/Data Entities to Include/i)).toBeDefined();
    });
  });

  it('validates export request and response Zod schemas', async () => {
    const schemas = await import('@/app/frontend_superadmin/superadmin_data/data_export_management/schemas/superadmin_data_export_management.schemas');
    expect(
      schemas.CreateExportSchema.safeParse({
        scope: 'BRANCH',
        tenantId: '11111111-1111-4111-8111-111111111111',
        branchId: '',
        format: 'ENCRYPTED_ZIP',
        entities: ['catalogs'],
        reason: 'Valid compliance export',
      }).success
    ).toBe(false);
    expect(
      schemas.TenantOptionResponseSchema.safeParse({
        libraryId: '11111111-1111-4111-8111-111111111111',
        name: 'Central Library',
        code: 'CEN',
        totalBranches: 2,
        recordCount: 100,
      }).success
    ).toBe(true);
  });
});
